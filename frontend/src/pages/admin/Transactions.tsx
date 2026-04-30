import { useEffect, useState } from 'react';
import { Search, RefreshCw, Filter, Download } from 'lucide-react';
import StatusBadge from '../../components/ui/StatusBadge';
import Pagination from '../../components/ui/Pagination';
import { PageLoader } from '../../components/ui/LoadingSpinner';
import { Transaction } from '../../types';
import api, { formatCurrency, formatDate } from '../../utils/api';
import toast from 'react-hot-toast';

const STATUS_OPTIONS = ['', 'PENDING', 'CONFIRMED', 'REJECTED', 'EXPIRED'];

export default function AdminTransactions() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: '20' });
      if (status) params.set('status', status);
      const { data } = await api.get(`/admin/transactions?${params}`);
      if (data.success) { setTransactions(data.data); setTotal(data.meta.total); setTotalPages(data.meta.totalPages); }
    } catch { toast.error('Failed to load transactions'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [page, status]);

  const filtered = transactions.filter(t =>
    !search || t.orderId.includes(search) || t.playerId.includes(search)
  );

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-white">Transactions</h2>
          <p className="text-white/40 text-sm">{total.toLocaleString()} total records</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search order ID..." className="input-field pl-9 w-48 text-sm" />
          </div>
          <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="input-field w-40 text-sm">
            {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s || 'All Status'}</option>)}
          </select>
          <button onClick={load} className="btn-secondary p-2.5"><RefreshCw className="w-4 h-4" /></button>
        </div>
      </div>

      {/* Summary Row */}
      <div className="grid grid-cols-4 gap-4">
        {[
          { label: 'Total', color: 'text-white', icon: '∑' },
          { label: 'Pending', color: 'text-amber-400', icon: '⏳' },
          { label: 'Confirmed', color: 'text-emerald-400', icon: '✓' },
          { label: 'Rejected', color: 'text-red-400', icon: '✗' },
        ].map(({ label, color, icon }) => (
          <button
            key={label}
            onClick={() => { setStatus(label === 'Total' ? '' : label.toUpperCase()); setPage(1); }}
            className={`glass-card p-4 text-left hover:border-white/20 transition-colors ${status === (label === 'Total' ? '' : label.toUpperCase()) ? 'border-purple-500/40' : ''}`}
          >
            <div className="flex items-center gap-2">
              <span className={color}>{icon}</span>
              <span className="text-white/50 text-sm">{label}</span>
            </div>
          </button>
        ))}
      </div>

      <div className="glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-white/10">
                {['Order ID', 'Merchant', 'Agent', 'Method', 'Amount', 'Commission', 'Status', 'Date'].map(h => (
                  <th key={h} className="text-left px-4 py-3 text-white/40 text-xs font-semibold uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={8} className="py-16 text-center"><PageLoader /></td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={8} className="py-16 text-center text-white/30">No transactions found</td></tr>
              ) : filtered.map((t) => (
                <tr key={t.id} className="table-row">
                  <td className="px-4 py-3.5">
                    <div>
                      <p className="font-mono text-xs text-white">{t.orderId}</p>
                      {t.externalOrderId && <p className="font-mono text-xs text-white/30">ext: {t.externalOrderId}</p>}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-sm text-white/70">{t.merchant?.name || '—'}</td>
                  <td className="px-4 py-3.5 text-sm text-white/70">{t.agent?.name || '—'}</td>
                  <td className="px-4 py-3.5">
                    <span className="text-xs bg-glass-200 px-2 py-1 rounded-lg text-white/60">
                      {t.paymentMethod?.code || '—'}
                    </span>
                  </td>
                  <td className="px-4 py-3.5">
                    <p className="text-sm font-semibold text-white">{formatCurrency(t.amount, t.currency)}</p>
                  </td>
                  <td className="px-4 py-3.5">
                    <p className="text-sm text-purple-400">{formatCurrency(t.commissionAmount, t.currency)}</p>
                  </td>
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
