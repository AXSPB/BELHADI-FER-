import { useEffect, useState } from 'react';
import { Wallet, TrendingUp, Clock, CheckCircle, Toggle, AlertTriangle, ArrowUpRight } from 'lucide-react';
import StatCard from '../../components/ui/StatCard';
import StatusBadge from '../../components/ui/StatusBadge';
import { PageLoader } from '../../components/ui/LoadingSpinner';
import { Agent, Transaction, BalanceLog } from '../../types';
import api, { formatCurrency, formatDate } from '../../utils/api';
import toast from 'react-hot-toast';

interface DashboardData {
  agent: Agent;
  stats: { balance: number; pendingTransactions: number; todayConfirmed: number; totalEarnings: number };
  balanceLogs: BalanceLog[];
}

export default function AgentDashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [pendingTxns, setPendingTxns] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState(false);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const [dRes, pRes] = await Promise.all([
        api.get('/agent/dashboard'),
        api.get('/agent/transactions/pending?limit=5'),
      ]);
      if (dRes.data.success) setData(dRes.data.data);
      if (pRes.data.success) setPendingTxns(pRes.data.data);
    } catch { toast.error('Failed to load dashboard'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const toggleAvailability = async () => {
    if (!data) return;
    setToggling(true);
    try {
      await api.post('/agent/availability', { isAvailable: !data.agent.isAvailable });
      toast.success(`You are now ${!data.agent.isAvailable ? 'available' : 'unavailable'}`);
      load();
    } catch { toast.error('Failed to update availability'); }
    finally { setToggling(false); }
  };

  const handleConfirm = async (txnId: string) => {
    setConfirmingId(txnId);
    try {
      await api.post(`/transactions/${txnId}/confirm`);
      toast.success('Transaction confirmed!');
      load();
    } catch { toast.error('Failed to confirm transaction'); }
    finally { setConfirmingId(null); }
  };

  const handleReject = async (txnId: string) => {
    if (!confirm('Reject this transaction?')) return;
    setConfirmingId(txnId);
    try {
      await api.post(`/transactions/${txnId}/reject`, { reason: 'Agent rejected' });
      toast.success('Transaction rejected');
      load();
    } catch { toast.error('Failed to reject transaction'); }
    finally { setConfirmingId(null); }
  };

  if (loading) return <PageLoader />;
  if (!data) return null;

  const { agent, stats } = data;
  const balancePercent = Math.min(100, (stats.balance / agent.dailyLimit) * 100);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Balance Card - Hero */}
      <div className="glass-card p-6 border border-purple-500/20 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-purple-600/10 to-blue-600/5 pointer-events-none" />
        <div className="relative flex items-start justify-between">
          <div>
            <p className="text-white/50 text-sm flex items-center gap-2">
              <Wallet className="w-4 h-4" /> Liquidity Balance
            </p>
            <p className={`text-4xl font-bold mt-2 ${stats.balance > 0 ? 'text-white' : 'text-red-400'}`}>
              {formatCurrency(stats.balance)}
            </p>
            <div className="mt-3 flex items-center gap-3">
              <div className="flex-1 h-2 bg-glass-200 rounded-full overflow-hidden w-48">
                <div className={`h-full rounded-full transition-all ${balancePercent > 20 ? 'bg-gradient-to-r from-purple-500 to-blue-500' : 'bg-red-500'}`} style={{ width: `${balancePercent}%` }} />
              </div>
              <span className="text-white/40 text-xs">{balancePercent.toFixed(0)}% of daily cap</span>
            </div>
          </div>
          <div className="text-right">
            <div className={`flex items-center gap-2 mb-2 justify-end`}>
              <span className="text-sm text-white/50">Availability</span>
              <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${agent.isAvailable && agent.status === 'ACTIVE' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'}`}>
                {agent.isAvailable && agent.status === 'ACTIVE' ? '● Online' : '● Offline'}
              </span>
            </div>
            <button
              onClick={toggleAvailability}
              disabled={toggling}
              className={`px-4 py-2 rounded-xl text-sm font-medium border transition-all ${
                agent.isAvailable ? 'border-red-500/30 text-red-400 hover:bg-red-500/10' : 'border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10'
              }`}
            >
              {toggling ? 'Updating...' : agent.isAvailable ? 'Go Offline' : 'Go Online'}
            </button>
          </div>
        </div>

        {stats.balance <= 0 && (
          <div className="mt-4 flex items-center gap-2 p-3 rounded-xl bg-red-500/10 border border-red-500/20">
            <AlertTriangle className="w-4 h-4 text-red-400 flex-shrink-0" />
            <p className="text-red-400 text-sm">Your balance is depleted. Contact admin to top up your liquidity wallet.</p>
          </div>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Earnings" value={formatCurrency(stats.totalEarnings)} icon={TrendingUp} iconColor="text-emerald-400" subtitle="All time" />
        <StatCard title="Today Confirmed" value={stats.todayConfirmed} icon={CheckCircle} iconColor="text-blue-400" />
        <StatCard title="Pending" value={stats.pendingTransactions} icon={Clock} iconColor="text-amber-400" subtitle="Awaiting action" />
        <StatCard title="Commission Rate" value={`${(agent.commissionRate * 100).toFixed(1)}%`} icon={ArrowUpRight} iconColor="text-purple-400" subtitle="Per transaction" />
      </div>

      {/* Pending Transactions */}
      {pendingTxns.length > 0 && (
        <div className="glass-card p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-white">Pending Payments</h3>
            <span className="text-xs bg-amber-500/20 text-amber-400 px-2.5 py-1 rounded-full">{stats.pendingTransactions} pending</span>
          </div>
          <div className="space-y-3">
            {pendingTxns.map((txn) => (
              <div key={txn.id} className="flex items-center justify-between p-4 rounded-xl bg-glass-200 border border-white/5 hover:border-white/10 transition-colors">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-amber-500/20 flex items-center justify-center">
                    <Clock className="w-5 h-5 text-amber-400" />
                  </div>
                  <div>
                    <p className="font-medium text-white text-sm">{formatCurrency(txn.amount, txn.currency)}</p>
                    <p className="text-white/40 text-xs">{txn.paymentMethod?.name} · Player: {txn.playerId}</p>
                    <p className="text-white/30 text-xs font-mono">{txn.orderId}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <p className="text-white/30 text-xs mr-2">{formatDate(txn.createdAt)}</p>
                  <button
                    onClick={() => handleReject(txn.id)}
                    disabled={confirmingId === txn.id}
                    className="btn-danger py-1.5 px-3 text-xs"
                  >Reject</button>
                  <button
                    onClick={() => handleConfirm(txn.id)}
                    disabled={confirmingId === txn.id}
                    className="btn-success py-1.5 px-3 text-xs"
                  >{confirmingId === txn.id ? 'Processing...' : 'Confirm'}</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Balance History */}
      <div className="glass-card p-6">
        <h3 className="font-semibold text-white mb-4">Balance History</h3>
        {data.balanceLogs.length === 0 ? (
          <p className="text-white/30 text-center py-8">No balance history</p>
        ) : (
          <div className="space-y-2">
            {data.balanceLogs.map((log) => (
              <div key={log.id} className="flex items-center justify-between py-2.5 border-b border-white/5">
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm ${log.type === 'CREDIT' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'}`}>
                    {log.type === 'CREDIT' ? '+' : '−'}
                  </div>
                  <div>
                    <p className="text-sm text-white">{log.description || log.type}</p>
                    <p className="text-xs text-white/30">{log.reference} · {formatDate(log.createdAt)}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className={`text-sm font-semibold ${log.type === 'CREDIT' ? 'text-emerald-400' : 'text-red-400'}`}>
                    {log.type === 'CREDIT' ? '+' : '−'}{formatCurrency(log.amount)}
                  </p>
                  <p className="text-xs text-white/30">{formatCurrency(log.balanceAfter)}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
