import { useEffect, useState } from 'react';
import { Plus, Search, RefreshCw, DollarSign, Lock, Unlock, Wallet } from 'lucide-react';
import StatusBadge from '../../components/ui/StatusBadge';
import Modal from '../../components/ui/Modal';
import Pagination from '../../components/ui/Pagination';
import { PageLoader } from '../../components/ui/LoadingSpinner';
import { Agent } from '../../types';
import api, { formatCurrency } from '../../utils/api';
import toast from 'react-hot-toast';

export default function AdminAgents() {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [showBalance, setShowBalance] = useState<Agent | null>(null);
  const [balanceAmount, setBalanceAmount] = useState('');
  const [balanceType, setBalanceType] = useState<'CREDIT' | 'DEBIT'>('CREDIT');
  const [balanceDesc, setBalanceDesc] = useState('');
  const [form, setForm] = useState({ email: '', password: '', firstName: '', lastName: '', phone: '', country: 'DZ', commissionRate: '7', dailyLimit: '5000000' });
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/admin/agents?page=${page}&limit=15`);
      if (data.success) {
        setAgents(data.data);
        setTotal(data.meta.total);
        setTotalPages(data.meta.totalPages);
      }
    } catch { toast.error('Failed to load agents'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [page]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/admin/agents', { ...form, commissionRate: parseFloat(form.commissionRate) / 100, dailyLimit: parseFloat(form.dailyLimit) });
      toast.success('Agent created successfully');
      setShowCreate(false);
      load();
    } catch (err: unknown) {
      toast.error((err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Failed to create agent');
    } finally { setSubmitting(false); }
  };

  const handleBalanceAdjust = async () => {
    if (!showBalance || !balanceAmount) return;
    setSubmitting(true);
    try {
      await api.post(`/admin/agents/${showBalance.id}/balance`, { amount: parseFloat(balanceAmount), type: balanceType, description: balanceDesc });
      toast.success('Balance adjusted');
      setShowBalance(null);
      setBalanceAmount('');
      load();
    } catch { toast.error('Failed to adjust balance'); }
    finally { setSubmitting(false); }
  };

  const handleFreeze = async (agentId: string) => {
    if (!confirm('Freeze this agent?')) return;
    try {
      await api.post(`/admin/agents/${agentId}/freeze`);
      toast.success('Agent frozen');
      load();
    } catch { toast.error('Failed to freeze agent'); }
  };

  const filtered = agents.filter(a =>
    a.name.toLowerCase().includes(search.toLowerCase()) ||
    a.user?.email.toLowerCase().includes(search.toLowerCase())
  );

  const COUNTRIES: Record<string, string> = { DZ: '🇩🇿 Algeria', MA: '🇲🇦 Morocco', EG: '🇪🇬 Egypt', LY: '🇱🇾 Libya', MR: '🇲🇷 Mauritania', IQ: '🇮🇶 Iraq' };

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-white">Agents</h2>
          <p className="text-white/40 text-sm">{total} total agents</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search agents..." className="input-field pl-9 w-56 text-sm" />
          </div>
          <button onClick={load} className="btn-secondary p-2.5"><RefreshCw className="w-4 h-4" /></button>
          <button onClick={() => setShowCreate(true)} className="btn-primary flex items-center gap-2"><Plus className="w-4 h-4" />Add Agent</button>
        </div>
      </div>

      <div className="glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-white/10">
                {['Agent', 'Country', 'Balance', 'Commission', 'Performance', 'Status', 'Actions'].map(h => (
                  <th key={h} className="text-left px-4 py-3 text-white/40 text-xs font-semibold uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={7} className="py-16 text-center"><PageLoader /></td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={7} className="py-16 text-center text-white/30">No agents found</td></tr>
              ) : filtered.map((agent) => (
                <tr key={agent.id} className="table-row">
                  <td className="px-4 py-3.5">
                    <div>
                      <p className="font-medium text-white text-sm">{agent.name}</p>
                      <p className="text-white/40 text-xs">{agent.user?.email}</p>
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    <span className="text-sm text-white/70">{COUNTRIES[agent.country] || agent.country}</span>
                  </td>
                  <td className="px-4 py-3.5">
                    <div>
                      <p className={`text-sm font-semibold ${agent.balance > 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                        {formatCurrency(agent.balance)}
                      </p>
                      <p className="text-white/30 text-xs">of {formatCurrency(agent.dailyLimit)}/day</p>
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    <span className="text-white/70 text-sm">{(agent.commissionRate * 100).toFixed(1)}%</span>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-1.5 bg-glass-200 rounded-full overflow-hidden w-20">
                        <div className="h-full bg-gradient-to-r from-purple-500 to-blue-500 rounded-full" style={{ width: `${agent.performanceScore}%` }} />
                      </div>
                      <span className="text-white/50 text-xs">{agent.performanceScore.toFixed(0)}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5"><StatusBadge status={agent.status} /></td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-1.5">
                      <button onClick={() => setShowBalance(agent)} className="p-1.5 rounded-lg hover:bg-emerald-500/20 text-emerald-400/60 hover:text-emerald-400 transition-colors" title="Adjust Balance">
                        <DollarSign className="w-4 h-4" />
                      </button>
                      <button onClick={() => handleFreeze(agent.id)} className="p-1.5 rounded-lg hover:bg-red-500/20 text-red-400/60 hover:text-red-400 transition-colors" title="Freeze">
                        <Lock className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="px-4 pb-4">
          <Pagination page={page} totalPages={totalPages} total={total} limit={15} onPageChange={setPage} />
        </div>
      </div>

      {/* Create Agent Modal */}
      <Modal isOpen={showCreate} onClose={() => setShowCreate(false)} title="Create New Agent" size="lg">
        <form onSubmit={handleCreate} className="grid grid-cols-2 gap-4">
          {[
            { label: 'First Name', key: 'firstName', type: 'text', placeholder: 'Ahmed' },
            { label: 'Last Name', key: 'lastName', type: 'text', placeholder: 'Benali' },
            { label: 'Email', key: 'email', type: 'email', placeholder: 'agent@example.com' },
            { label: 'Password', key: 'password', type: 'password', placeholder: '••••••••' },
            { label: 'Phone', key: 'phone', type: 'tel', placeholder: '+213...' },
            { label: 'Commission Rate (%)', key: 'commissionRate', type: 'number', placeholder: '7' },
          ].map(({ label, key, type, placeholder }) => (
            <div key={key}>
              <label className="block text-sm text-white/60 mb-1.5">{label}</label>
              <input type={type} value={form[key as keyof typeof form]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} placeholder={placeholder} className="input-field text-sm" required={key !== 'phone'} />
            </div>
          ))}
          <div>
            <label className="block text-sm text-white/60 mb-1.5">Country</label>
            <select value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} className="input-field text-sm">
              {Object.entries(COUNTRIES).map(([code, name]) => <option key={code} value={code}>{name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm text-white/60 mb-1.5">Daily Limit</label>
            <input type="number" value={form.dailyLimit} onChange={(e) => setForm({ ...form, dailyLimit: e.target.value })} placeholder="5000000" className="input-field text-sm" />
          </div>
          <div className="col-span-2 flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setShowCreate(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={submitting} className="btn-primary">{submitting ? 'Creating...' : 'Create Agent'}</button>
          </div>
        </form>
      </Modal>

      {/* Balance Adjust Modal */}
      <Modal isOpen={!!showBalance} onClose={() => setShowBalance(null)} title={`Adjust Balance — ${showBalance?.name}`} size="sm">
        <div className="space-y-4">
          <div className="glass-card p-4 text-center">
            <p className="text-white/50 text-sm">Current Balance</p>
            <p className="text-2xl font-bold text-emerald-400 mt-1">{showBalance && formatCurrency(showBalance.balance)}</p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <button onClick={() => setBalanceType('CREDIT')} className={`py-2.5 rounded-xl border text-sm font-medium transition-all ${balanceType === 'CREDIT' ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-400' : 'border-white/10 text-white/50'}`}>Credit (+)</button>
            <button onClick={() => setBalanceType('DEBIT')} className={`py-2.5 rounded-xl border text-sm font-medium transition-all ${balanceType === 'DEBIT' ? 'bg-red-500/20 border-red-500/50 text-red-400' : 'border-white/10 text-white/50'}`}>Debit (−)</button>
          </div>
          <div>
            <label className="block text-sm text-white/60 mb-1.5">Amount</label>
            <input type="number" value={balanceAmount} onChange={(e) => setBalanceAmount(e.target.value)} placeholder="0" className="input-field" />
          </div>
          <div>
            <label className="block text-sm text-white/60 mb-1.5">Description (optional)</label>
            <input type="text" value={balanceDesc} onChange={(e) => setBalanceDesc(e.target.value)} placeholder="Reason..." className="input-field" />
          </div>
          <button onClick={handleBalanceAdjust} disabled={!balanceAmount || submitting} className={`w-full py-2.5 rounded-xl font-medium text-sm transition-all ${balanceType === 'CREDIT' ? 'btn-success' : 'btn-danger'}`}>
            {submitting ? 'Processing...' : `${balanceType === 'CREDIT' ? 'Credit' : 'Debit'} ${balanceAmount ? formatCurrency(parseFloat(balanceAmount)) : ''}`}
          </button>
        </div>
      </Modal>
    </div>
  );
}
