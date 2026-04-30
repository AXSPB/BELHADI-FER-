import { useEffect, useState } from 'react';
import { Users, Building2, ArrowLeftRight, DollarSign, TrendingUp, Clock, AlertCircle, Activity } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell, Legend } from 'recharts';
import StatCard from '../../components/ui/StatCard';
import { PageLoader } from '../../components/ui/LoadingSpinner';
import api, { formatCurrency } from '../../utils/api';
import toast from 'react-hot-toast';

interface DashboardStats {
  totalMerchants: number;
  totalAgents: number;
  activeAgents: number;
  todayTransactions: number;
  pendingTransactions: number;
  totalVolume: number;
  totalRevenue: number;
  last7days: Array<{ _sum: { amount: number }; _count: number; createdAt: string }>;
}

const COLORS = ['#8b5cf6', '#3b82f6', '#10b981', '#f59e0b', '#ef4444'];

export default function AdminDashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/admin/stats')
      .then((res) => { if (res.data.success) setStats(res.data.data); })
      .catch(() => toast.error('Failed to load stats'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <PageLoader />;
  if (!stats) return <div className="text-white/40 text-center py-20">No data available</div>;

  const chartData = stats.last7days.map((d, i) => ({
    day: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][i] || `D${i + 1}`,
    volume: d._sum?.amount || 0,
    count: d._count || 0,
  }));

  const mockCountryData = [
    { name: 'Algeria', value: 40, color: '#8b5cf6' },
    { name: 'Morocco', value: 25, color: '#3b82f6' },
    { name: 'Egypt', value: 20, color: '#10b981' },
    { name: 'Iraq', value: 10, color: '#f59e0b' },
    { name: 'Other', value: 5, color: '#6b7280' },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Volume" value={formatCurrency(stats.totalVolume)} icon={DollarSign} iconColor="text-purple-400" change="+12.5%" changeType="up" subtitle="All time confirmed" />
        <StatCard title="Revenue" value={formatCurrency(stats.totalRevenue)} icon={TrendingUp} iconColor="text-blue-400" change="+8.2%" changeType="up" subtitle="Platform commission" />
        <StatCard title="Today's TXNs" value={stats.todayTransactions.toLocaleString()} icon={ArrowLeftRight} iconColor="text-cyan-400" change="+32" changeType="up" />
        <StatCard title="Pending" value={stats.pendingTransactions.toLocaleString()} icon={Clock} iconColor="text-amber-400" subtitle="Awaiting confirmation" />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Active Merchants" value={stats.totalMerchants} icon={Building2} iconColor="text-emerald-400" />
        <StatCard title="Total Agents" value={stats.totalAgents} icon={Users} iconColor="text-purple-400" />
        <StatCard title="Active Agents" value={stats.activeAgents} icon={Activity} iconColor="text-green-400" />
        <StatCard title="Inactive Agents" value={stats.totalAgents - stats.activeAgents} icon={AlertCircle} iconColor="text-red-400" />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Volume Chart */}
        <div className="glass-card p-6 lg:col-span-2">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="font-semibold text-white">Transaction Volume</h3>
              <p className="text-white/40 text-sm">Last 7 days</p>
            </div>
            <span className="text-xs text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full">Live</span>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={chartData.length ? chartData : Array(7).fill({ day: '', volume: 0, count: 0 })}>
              <defs>
                <linearGradient id="volumeGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="day" tick={{ fill: 'rgba(255,255,255,0.4)', fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: 'rgba(255,255,255,0.4)', fontSize: 12 }} axisLine={false} tickLine={false} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
              <Tooltip contentStyle={{ background: '#1e1e2e', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', color: '#fff' }} />
              <Area type="monotone" dataKey="volume" stroke="#8b5cf6" fill="url(#volumeGrad)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Country Distribution */}
        <div className="glass-card p-6">
          <h3 className="font-semibold text-white mb-2">By Country</h3>
          <p className="text-white/40 text-sm mb-4">Volume distribution</p>
          <ResponsiveContainer width="100%" height={180}>
            <PieChart>
              <Pie data={mockCountryData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={3} dataKey="value">
                {mockCountryData.map((entry, index) => (
                  <Cell key={index} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ background: '#1e1e2e', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', color: '#fff' }} />
            </PieChart>
          </ResponsiveContainer>
          <div className="space-y-2 mt-2">
            {mockCountryData.map((item) => (
              <div key={item.name} className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full" style={{ background: item.color }} />
                  <span className="text-white/60">{item.name}</span>
                </div>
                <span className="text-white font-medium">{item.value}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Transactions & Agent Status */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-card p-6">
          <h3 className="font-semibold text-white mb-4">Daily Transaction Count</h3>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={chartData.length ? chartData : Array(7).fill({ day: '', count: 0 })}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="day" tick={{ fill: 'rgba(255,255,255,0.4)', fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: 'rgba(255,255,255,0.4)', fontSize: 12 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: '#1e1e2e', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', color: '#fff' }} />
              <Bar dataKey="count" fill="#3b82f6" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="glass-card p-6">
          <h3 className="font-semibold text-white mb-4">System Health</h3>
          <div className="space-y-4">
            {[
              { label: 'Agent Coverage', value: stats.totalAgents > 0 ? Math.round((stats.activeAgents / stats.totalAgents) * 100) : 0, color: 'bg-emerald-500' },
              { label: 'Transaction Success Rate', value: 92, color: 'bg-blue-500' },
              { label: 'Webhook Delivery', value: 98, color: 'bg-purple-500' },
              { label: 'System Uptime', value: 99.9, color: 'bg-cyan-500' },
            ].map(({ label, value, color }) => (
              <div key={label}>
                <div className="flex justify-between text-sm mb-1.5">
                  <span className="text-white/60">{label}</span>
                  <span className="text-white font-medium">{value}%</span>
                </div>
                <div className="h-1.5 bg-glass-200 rounded-full overflow-hidden">
                  <div className={`h-full ${color} rounded-full transition-all duration-700`} style={{ width: `${value}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
