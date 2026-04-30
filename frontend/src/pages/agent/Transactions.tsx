import { useEffect, useState } from 'react';
import { RefreshCw, Check, X } from 'lucide-react';
import StatusBadge from '../../components/ui/StatusBadge';
import Pagination from '../../components/ui/Pagination';
import { PageLoader } from '../../components/ui/LoadingSpinner';
import { Transaction } from '../../types';
import api, { formatCurrency, formatDate } from '../../utils/api';
import toast from 'react-hot-toast';

const TABS = ['ALL', 'PENDING', 'CONFIRMED', 'REJECTED'];

export default function AgentTransactions() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('ALL');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [actionId, setActionId] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: '20' });
      if (tab !== 'ALL') params.set('status', tab);
      const url = tab === 'PENDING' ? `/agent/transactions/pending?${params}` : `/agent/transactions?${params}`;
      const { data } = await api.get(url);
      if (data.success) { setTransactions(data.data); setTotal(data.meta.total); setTotalPages(data.meta.totalPages); }
    } catch { toast.error('Failed to load'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [tab, page]);

  const handleAction = async (txnId: string, action: 'confirm' | 'reject') => {
    setActionId(txnId);
    try {
      await api.post(`/transactions/${txnId}/${action}`, action === 'reject' ? { reason: 'Agent rejected' } : {});
      toast.success(`Transaction ${action}ed`);
      load();
    } catch { toast.error(`Failed to ${action}`); }
    finally { setActionId(null); }
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-white">My Transactions</h2>
          <p className="text-white/40 text-sm">{total} total records</p>
        </div>
        <button onClick={load} className="btn-secondary p-2.5"><RefreshCw className="w-4 h-4" /></button>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-glass-100 rounded-xl w-fit">
        {TABS.map(t => (
          <button
            key={t}
            onClick={() => { setTab(t); setPage(1); }}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${tab === t ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white shadow-neon-purple' : 'text-white/50 hover:text-white'}`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="glass-card overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-white/10">
              {['Order', 'Amount', 'Earnings', 'Method', 'Player', 'Status', 'Date', 'Action'].map(h => (
                <th key={h} className="text-left px-4 py-3 text-white/40 text-xs font-semibold uppercase tracking-wider">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={8} className="py-16 text-center"><PageLoader /></td></tr>
            ) : transactions.length === 0 ? (
              <tr><td colSpan={8} className="py-16 text-center text-white/30">No transactions</td></tr>
            ) : transactions.map((t) => (
              <tr key={t.id} className="table-row">
                <td className="px-4 py-3.5">
                  <p className="font-mono text-xs text-white">{t.orderId}</p>
                </td>
                <td className="px-4 py-3.5 text-sm font-semibold text-white">{formatCurrency(t.amount, t.currency)}</td>
                <td className="px-4 py-3.5 text-sm text-emerald-400">{formatCurrency(t.agentEarning, t.currency)}</td>
                <td className="px-4 py-3.5">
                  <span className="text-xs bg-glass-200 px-2 py-1 rounded-lg text-white/60">{t.paymentMethod?.code || '—'}</span>
                </td>
                <td className="px-4 py-3.5 text-sm text-white/60 font-mono">{t.playerId.slice(0, 12)}...</td>
                <td className="px-4 py-3.5"><StatusBadge status={t.status} /></td>
                <td className="px-4 py-3.5 text-xs text-white/40">{formatDate(t.createdAt)}</td>
                <td className="px-4 py-3.5">
                  {t.status === 'PENDING' && (
                    <div className="flex gap-1.5">
                      <button
                        onClick={() => handleAction(t.id, 'reject')}
                        disabled={actionId === t.id}
                        className="p-1.5 rounded-lg hover:bg-red-500/20 text-red-400/60 hover:text-red-400 transition-colors"
                        title="Reject"
                      ><X className="w-4 h-4" /></button>
                      <button
                        onClick={() => handleAction(t.id, 'confirm')}
                        disabled={actionId === t.id}
                        className="p-1.5 rounded-lg hover:bg-emerald-500/20 text-emerald-400/60 hover:text-emerald-400 transition-colors"
                        title="Confirm"
                      ><Check className="w-4 h-4" /></button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="px-4 pb-4">
          <Pagination page={page} totalPages={totalPages} total={total} limit={20} onPageChange={setPage} />
        </div>
      </div>
    </div>
  );
}
