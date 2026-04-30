import { useEffect, useState } from 'react';
import { Plus, RefreshCw, ToggleLeft, ToggleRight, Wallet } from 'lucide-react';
import Modal from '../../components/ui/Modal';
import { PageLoader } from '../../components/ui/LoadingSpinner';
import { AgentWallet, PaymentMethod, Agent } from '../../types';
import api from '../../utils/api';
import toast from 'react-hot-toast';

export default function AgentWallets() {
  const [wallets, setWallets] = useState<AgentWallet[]>([]);
  const [methods, setMethods] = useState<PaymentMethod[]>([]);
  const [agent, setAgent] = useState<Agent | null>(null);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ paymentMethodId: '', accountNumber: '', accountName: '', instructions: '', dailyLimit: '1000000' });

  const load = async () => {
    setLoading(true);
    try {
      const [dRes, mRes] = await Promise.all([api.get('/agent/dashboard'), api.get('/admin/payment-methods').catch(() => ({ data: { data: [] } }))]);
      if (dRes.data.success) {
        setAgent(dRes.data.data.agent);
        setWallets(dRes.data.data.agent.wallets || []);
      }
      if (mRes.data.success || mRes.data.data) setMethods(mRes.data.data || []);
    } catch { toast.error('Failed to load wallets'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/agent/wallets', { ...form, dailyLimit: parseFloat(form.dailyLimit) });
      toast.success('Wallet added');
      setShowCreate(false);
      setForm({ paymentMethodId: '', accountNumber: '', accountName: '', instructions: '', dailyLimit: '1000000' });
      load();
    } catch (err: unknown) {
      toast.error((err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Failed to add wallet');
    } finally { setSubmitting(false); }
  };

  const handleToggle = async (walletId: string, current: boolean) => {
    try {
      await api.put(`/agent/wallets/${walletId}`, { isActive: !current });
      toast.success(`Wallet ${!current ? 'activated' : 'deactivated'}`);
      load();
    } catch { toast.error('Failed to toggle wallet'); }
  };

  if (loading) return <PageLoader />;

  const COUNTRY_FLAG: Record<string, string> = { DZ: '🇩🇿', MA: '🇲🇦', EG: '🇪🇬', LY: '🇱🇾', MR: '🇲🇷', IQ: '🇮🇶' };

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-white">Payment Wallets</h2>
          <p className="text-white/40 text-sm">{wallets.length} wallet accounts configured</p>
        </div>
        <div className="flex gap-3">
          <button onClick={load} className="btn-secondary p-2.5"><RefreshCw className="w-4 h-4" /></button>
          <button onClick={() => setShowCreate(true)} className="btn-primary flex items-center gap-2"><Plus className="w-4 h-4" />Add Wallet</button>
        </div>
      </div>

      {/* Agent Country Info */}
      {agent && (
        <div className="glass-card p-4 flex items-center gap-4">
          <span className="text-3xl">{COUNTRY_FLAG[agent.country] || '🌍'}</span>
          <div>
            <p className="font-medium text-white">Your Country: {agent.country}</p>
            <p className="text-white/40 text-sm">Only payment methods for {agent.country} are assigned to you</p>
          </div>
        </div>
      )}

      {wallets.length === 0 ? (
        <div className="glass-card p-16 text-center">
          <Wallet className="w-12 h-12 text-white/20 mx-auto mb-4" />
          <h3 className="text-white font-medium mb-2">No wallets yet</h3>
          <p className="text-white/40 text-sm mb-6">Add your payment accounts to start receiving payments</p>
          <button onClick={() => setShowCreate(true)} className="btn-primary">Add Your First Wallet</button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {wallets.map((wallet) => (
            <div key={wallet.id} className={`glass-card-hover p-5 ${!wallet.isActive ? 'opacity-60' : ''}`}>
              <div className="flex items-start justify-between mb-4">
                <div className="p-2.5 rounded-xl bg-gradient-to-br from-purple-600/20 to-blue-600/20">
                  <Wallet className="w-5 h-5 text-purple-400" />
                </div>
                <button onClick={() => handleToggle(wallet.id, wallet.isActive)}>
                  {wallet.isActive
                    ? <ToggleRight className="w-6 h-6 text-emerald-400" />
                    : <ToggleLeft className="w-6 h-6 text-white/30" />}
                </button>
              </div>
              <div className="space-y-2">
                <p className="font-semibold text-white">{wallet.paymentMethod?.name}</p>
                <div>
                  <p className="text-xs text-white/40">Account Name</p>
                  <p className="text-sm text-white">{wallet.accountName}</p>
                </div>
                <div>
                  <p className="text-xs text-white/40">Account Number</p>
                  <p className="text-sm font-mono text-purple-300">{wallet.accountNumber}</p>
                </div>
                {wallet.instructions && (
                  <div>
                    <p className="text-xs text-white/40">Instructions</p>
                    <p className="text-xs text-white/60 mt-0.5">{wallet.instructions}</p>
                  </div>
                )}
              </div>
              <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between">
                <span className={`text-xs px-2.5 py-1 rounded-full ${wallet.isActive ? 'bg-emerald-500/20 text-emerald-400' : 'bg-gray-500/20 text-gray-400'}`}>
                  {wallet.isActive ? 'Active' : 'Inactive'}
                </span>
                <span className="text-xs text-white/30">Limit: {(wallet.dailyLimit / 1000000).toFixed(1)}M/day</span>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal isOpen={showCreate} onClose={() => setShowCreate(false)} title="Add Payment Wallet" size="md">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-sm text-white/60 mb-1.5">Payment Method</label>
            <select value={form.paymentMethodId} onChange={(e) => setForm({ ...form, paymentMethodId: e.target.value })} className="input-field text-sm" required>
              <option value="">Select method</option>
              {methods.filter(m => m.isEnabled).map(m => (
                <option key={m.id} value={m.id}>{m.country?.flagEmoji} {m.name} ({m.code})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm text-white/60 mb-1.5">Account Name</label>
            <input value={form.accountName} onChange={(e) => setForm({ ...form, accountName: e.target.value })} placeholder="Full name on account" className="input-field" required />
          </div>
          <div>
            <label className="block text-sm text-white/60 mb-1.5">Account Number / Wallet ID</label>
            <input value={form.accountNumber} onChange={(e) => setForm({ ...form, accountNumber: e.target.value })} placeholder="Account number or phone" className="input-field font-mono" required />
          </div>
          <div>
            <label className="block text-sm text-white/60 mb-1.5">Instructions (optional)</label>
            <textarea value={form.instructions} onChange={(e) => setForm({ ...form, instructions: e.target.value })} placeholder="Transfer instructions for players..." className="input-field h-20 resize-none text-sm" />
          </div>
          <div>
            <label className="block text-sm text-white/60 mb-1.5">Daily Limit</label>
            <input type="number" value={form.dailyLimit} onChange={(e) => setForm({ ...form, dailyLimit: e.target.value })} placeholder="1000000" className="input-field" />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setShowCreate(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={submitting} className="btn-primary">{submitting ? 'Saving...' : 'Add Wallet'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
