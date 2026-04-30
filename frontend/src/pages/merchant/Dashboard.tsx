import { useEffect, useState } from 'react';
import { ArrowLeftRight, CheckCircle, Clock, DollarSign, TrendingUp, ExternalLink } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import StatCard from '../../components/ui/StatCard';
import StatusBadge from '../../components/ui/StatusBadge';
import { PageLoader } from '../../components/ui/LoadingSpinner';
import { Merchant, Transaction } from '../../types';
import api, { formatCurrency, formatDate } from '../../utils/api';
import toast from 'react-hot-toast';

interface MerchantDashData {
  merchant: Merchant;
  stats: { todayTotal: number; pendingTotal: number; confirmedTotal: number; totalVolume: number };
  recentTransactions: Transaction[];
}

export default function MerchantDashboard() {
  const [data, setData] = useState<MerchantDashData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/merchant/dashboard')
      .then((res) => { if (res.data.success) setData(res.data.data); })
      .catch(() => toast.error('Failed to load dashboard'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <PageLoader />;
  if (!data) return null;

  const { merchant, stats, recentTransactions } = data;

  const mockChart = Array(7).fill(null).map((_, i) => ({
    day: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][i],
    volume: Math.random() * 500000 + 50000,
  }));

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Merchant Info Banner */}
      <div className="glass-card p-5 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-purple-600/30 to-blue-600/30 flex items-center justify-center text-2xl">
            🏢
          </div>
          <div>
            <h2 className="font-bold text-white text-xl">{merchant.name}</h2>
            {merchant.website && (
              <a href={merchant.website} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-blue-400 hover:text-blue-300 text-sm transition-colors">
                <ExternalLink className="w-3.5 h-3.5" /> {merchant.website.replace(/https?:\/\//, '')}
              </a>
            )}
          </div>
        </div>
        <div className="flex items-center gap-6 text-right">
          <div>
            <p className="text-white/40 text-xs">Commission</p>
            <p className="text-white font-bold">{(merchant.commissionRate * 100).toFixed(1)}%</p>
          </div>
          <div>
            <p className="text-white/40 text-xs">Daily Limit</p>
            <p className="text-white font-bold">{formatCurrency(merchant.dailyLimit)}</p>
          </div>
          <StatusBadge status={merchant.status} size="md" />
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Volume" value={formatCurrency(stats.totalVolume)} icon={DollarSign} iconColor="text-purple-400" change="+18.2%" changeType="up" />
        <StatCard title="Today's TXNs" value={stats.todayTotal} icon={ArrowLeftRight} iconColor="text-blue-400" />
        <StatCard title="Confirmed" value={stats.confirmedTotal} icon={CheckCircle} iconColor="text-emerald-400" />
        <StatCard title="Pending" value={stats.pendingTotal} icon={Clock} iconColor="text-amber-400" />
      </div>

      {/* Volume Chart */}
      <div className="glass-card p-6">
        <h3 className="font-semibold text-white mb-4">Volume (Last 7 Days)</h3>
        <ResponsiveContainer width="100%" height={200}>
          <AreaChart data={mockChart}>
            <defs>
              <linearGradient id="mGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
            <XAxis dataKey="day" tick={{ fill: 'rgba(255,255,255,0.4)', fontSize: 12 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill: 'rgba(255,255,255,0.4)', fontSize: 12 }} axisLine={false} tickLine={false} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
            <Tooltip contentStyle={{ background: '#1e1e2e', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', color: '#fff' }} />
            <Area type="monotone" dataKey="volume" stroke="#8b5cf6" fill="url(#mGrad)" strokeWidth={2} />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Recent Transactions */}
      <div className="glass-card p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-white">Recent Transactions</h3>
          <a href="/merchant/transactions" className="text-purple-400 hover:text-purple-300 text-sm transition-colors">View all →</a>
        </div>
        {recentTransactions.length === 0 ? (
          <p className="text-white/30 text-center py-8">No transactions yet</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-white/10">
                  {['Order ID', 'Amount', 'Method', 'Agent', 'Status', 'Date'].map(h => (
                    <th key={h} className="text-left px-3 py-2.5 text-white/40 text-xs font-semibold uppercase">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {recentTransactions.map((t) => (
                  <tr key={t.id} className="table-row">
                    <td className="px-3 py-3 font-mono text-xs text-white">{t.orderId}</td>
                    <td className="px-3 py-3 text-sm font-semibold text-white">{formatCurrency(t.amount, t.currency)}</td>
                    <td className="px-3 py-3">
                      <span className="text-xs bg-glass-200 px-2 py-1 rounded-lg text-white/60">{t.paymentMethod?.name || '—'}</span>
                    </td>
                    <td className="px-3 py-3 text-sm text-white/60">{t.agent?.name || '—'}</td>
                    <td className="px-3 py-3"><StatusBadge status={t.status} /></td>
                    <td className="px-3 py-3 text-xs text-white/40">{formatDate(t.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
