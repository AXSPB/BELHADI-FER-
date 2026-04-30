import { useEffect, useState } from 'react';
import { RefreshCw, Search, Download } from 'lucide-react';
import StatusBadge from '../../components/ui/StatusBadge';
import Pagination from '../../components/ui/Pagination';
import { PageLoader } from '../../components/ui/LoadingSpinner';
import { Transaction } from '../../types';
import api, { formatCurrency, formatDate } from '../../utils/api';
import toast from 'react-hot-toast';

const TABS = ['ALL', 'PENDING', 'CONFIRMED', 'REJECTED'];

export default function MerchantTransactions() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('ALL');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: '20' });
      if (tab !== 'ALL') params.set('status', tab);
      const { data } = await api.get(`/merchant/transactions?${params}`);
      if (data.success) { setTransactions(data.data); setTotal(data.meta.total); setTotalPages(data.meta.totalPages); }
    } catch { toast.error('Failed to load'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [tab, page]);

  const filtered = transactions.filter(t => !search || t.orderId.includes(search) || t.playerId.includes(search));

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-white">Transaction Logs</h2>
          <p className="text-white/40 text-sm">{total.toLocaleString()} total records</p>
        </div>
        <div className="flex gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search..." className="input-field pl-9 w-48 text-sm" />
          </div>
          <button className="btn-secondary flex items-center gap-2 text-sm"><Download className="w-4 h-4" />Export</button>
          <button onClick={load} className="btn-secondary p-2.5"><RefreshCw className="w-4 h-4" /></button>
        </div>
      </div>

      <div className="flex gap-1 p-1 bg-glass-100 rounded-xl w-fit">
        {TABS.map(t => (
          <button key={t} onClick={() => { setTab(t); setPage(1); }}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${tab === t ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white' : 'text-white/50 hover:text-white'}`}
          >{t}</button>
        ))}
      </div>

      <div className="glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-white/10">
                {['Order ID', 'External ID', 'Amount', 'Net', 'Method', 'Country', 'Player', 'Status', 'Date'].map(h => (
                  <th key={h} className="text-left px-4 py-3 text-white/40 text-xs font-semibold uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={9} className="py-16 text-center"><PageLoader /></td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={9} className="py-16 text-center text-white/30">No transactions</td></tr>
              ) : filtered.map((t) => (
                <tr key={t.id} className="table-row">
                  <td className="px-4 py-3.5 font-mono text-xs text-white">{t.orderId}</td>
                  <td className="px-4 py-3.5 font-mono text-xs text-white/40">{t.externalOrderId || '—'}</td>
                  <td className="px-4 py-3.5 text-sm font-semibold text-white">{formatCurrency(t.amount, t.currency)}</td>
                  <td className="px-4 py-3.5 text-sm text-emerald-400">{formatCurrency(t.netAmount, t.currency)}</td>
                  <td className="px-4 py-3.5">
                    <span className="text-xs bg-glass-200 px-2 py-1 rounded-lg text-white/60">{t.paymentMethod?.code || '—'}</span>
                  </td>
                  <td className="px-4 py-3.5 text-sm text-white/60">{t.country}</td>
                  <td className="px-4 py-3.5 font-mono text-xs text-white/50">{t.playerId.slice(0, 12)}...</td>
                  <td className="px-4 py-3.5"><StatusBadge status={t.status} /></td>
                  <td className="px-4 py-3.5 text-xs text-white/40">{formatDate(t.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="px-4 pb-4">
          <Pagination page={page} totalPages={totalPages} total={total} limit={20} onPageChange={setPage} />
        </div>
      </div>
    </div>
  );
}
