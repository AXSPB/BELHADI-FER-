import { useEffect, useState } from 'react';
import { Plus, RefreshCw, Globe, Percent } from 'lucide-react';
import Modal from '../../components/ui/Modal';
import { PageLoader } from '../../components/ui/LoadingSpinner';
import { Commission, Merchant } from '../../types';
import api from '../../utils/api';
import toast from 'react-hot-toast';

export default function AdminCommissions() {
  const [commissions, setCommissions] = useState<Commission[]>([]);
  const [merchants, setMerchants] = useState<Merchant[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ merchantId: '', country: '', paymentMethodCode: '', rate: '5', isGlobal: false });

  const load = async () => {
    setLoading(true);
    try {
      const [cRes, mRes] = await Promise.all([api.get('/admin/commissions'), api.get('/admin/merchants?limit=100')]);
      if (cRes.data.success) setCommissions(cRes.data.data);
      if (mRes.data.success) setMerchants(mRes.data.data);
    } catch { toast.error('Failed to load'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/admin/commissions', {
        ...form,
        rate: parseFloat(form.rate) / 100,
        merchantId: form.merchantId || undefined,
        country: form.country || undefined,
        paymentMethodCode: form.paymentMethodCode || undefined,
      });
      toast.success('Commission rule created');
      setShowCreate(false);
      load();
    } catch { toast.error('Failed to save commission'); }
    finally { setSubmitting(false); }
  };

  const COUNTRIES = [
    { code: 'DZ', name: '🇩🇿 Algeria' }, { code: 'MA', name: '🇲🇦 Morocco' },
    { code: 'EG', name: '🇪🇬 Egypt' }, { code: 'LY', name: '🇱🇾 Libya' },
    { code: 'MR', name: '🇲🇷 Mauritania' }, { code: 'IQ', name: '🇮🇶 Iraq' },
  ];

  const getPriority = (c: Commission) => {
    if (c.isGlobal) return 'Global Default';
    if (c.merchantId && c.country && c.paymentMethodCode) return 'Merchant + Country + Method';
    if (c.merchantId && c.country) return 'Merchant + Country';
    if (c.merchantId) return 'Merchant Only';
    if (c.country) return 'Country Only';
    return 'Unknown';
  };

  const priorityColor = (c: Commission) => {
    if (c.isGlobal) return 'bg-gray-500/20 text-gray-400';
    if (c.merchantId && c.country && c.paymentMethodCode) return 'bg-purple-500/20 text-purple-400';
    if (c.merchantId && c.country) return 'bg-blue-500/20 text-blue-400';
    if (c.merchantId) return 'bg-cyan-500/20 text-cyan-400';
    return 'bg-amber-500/20 text-amber-400';
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-white">Commission Rules</h2>
          <p className="text-white/40 text-sm">Higher specificity rules take priority</p>
        </div>
        <div className="flex gap-3">
          <button onClick={load} className="btn-secondary p-2.5"><RefreshCw className="w-4 h-4" /></button>
          <button onClick={() => setShowCreate(true)} className="btn-primary flex items-center gap-2"><Plus className="w-4 h-4" />Add Rule</button>
        </div>
      </div>

      {/* Priority Legend */}
      <div className="glass-card p-4">
        <p className="text-sm font-semibold text-white/60 uppercase tracking-wider mb-3">Priority Order (highest → lowest)</p>
        <div className="flex flex-wrap gap-2">
          {['Merchant + Country + Method', 'Merchant + Country', 'Merchant Only', 'Country Only', 'Global Default'].map((label, i) => (
            <div key={label} className="flex items-center gap-2 text-xs text-white/60">
              <span className="w-5 h-5 rounded-full bg-gradient-to-br from-purple-600 to-blue-600 flex items-center justify-center text-white font-bold text-xs">{i + 1}</span>
              {label}
              {i < 4 && <span className="text-white/20 mx-1">→</span>}
            </div>
          ))}
        </div>
      </div>

      {loading ? <PageLoader /> : (
        <div className="glass-card overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-white/10">
                {['Type', 'Merchant', 'Country', 'Method', 'Rate', 'Status'].map(h => (
                  <th key={h} className="text-left px-4 py-3 text-white/40 text-xs font-semibold uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {commissions.length === 0 ? (
                <tr><td colSpan={6} className="py-16 text-center text-white/30">No commission rules</td></tr>
              ) : commissions.map((c) => (
                <tr key={c.id} className="table-row">
                  <td className="px-4 py-3.5">
                    <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${priorityColor(c)}`}>{getPriority(c)}</span>
                  </td>
                  <td className="px-4 py-3.5 text-sm text-white/70">{c.merchant?.name || (c.isGlobal ? '—' : 'All')}</td>
                  <td className="px-4 py-3.5 text-sm text-white/70">{c.country || 'All'}</td>
                  <td className="px-4 py-3.5 text-sm text-white/50 font-mono">{c.paymentMethodCode || 'All'}</td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-1.5">
                      <Percent className="w-3.5 h-3.5 text-purple-400" />
                      <span className="text-white font-bold text-sm">{(c.rate * 100).toFixed(2)}%</span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    <span className={`text-xs px-2.5 py-1 rounded-full ${c.isActive ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'}`}>
                      {c.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal isOpen={showCreate} onClose={() => setShowCreate(false)} title="Create Commission Rule" size="md">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="flex items-center gap-3 p-3 rounded-xl bg-glass-200 border border-white/10">
            <input type="checkbox" id="isGlobal" checked={form.isGlobal} onChange={(e) => setForm({ ...form, isGlobal: e.target.checked })} className="w-4 h-4 accent-purple-600" />
            <label htmlFor="isGlobal" className="text-sm text-white/70">Global Default (applies to all)</label>
          </div>
          {!form.isGlobal && (
            <>
              <div>
                <label className="block text-sm text-white/60 mb-1.5">Merchant (optional)</label>
                <select value={form.merchantId} onChange={(e) => setForm({ ...form, merchantId: e.target.value })} className="input-field text-sm">
                  <option value="">All Merchants</option>
                  {merchants.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm text-white/60 mb-1.5">Country (optional)</label>
                <select value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} className="input-field text-sm">
                  <option value="">All Countries</option>
                  {COUNTRIES.map(c => <option key={c.code} value={c.code}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm text-white/60 mb-1.5">Payment Method Code (optional)</label>
                <input value={form.paymentMethodCode} onChange={(e) => setForm({ ...form, paymentMethodCode: e.target.value })} placeholder="e.g. DZ_BARIDIMOB" className="input-field text-sm" />
              </div>
            </>
          )}
          <div>
            <label className="block text-sm text-white/60 mb-1.5">Commission Rate (%)</label>
            <div className="relative">
              <input type="number" step="0.01" min="0" max="100" value={form.rate} onChange={(e) => setForm({ ...form, rate: e.target.value })} placeholder="5" className="input-field pr-10" required />
              <Percent className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setShowCreate(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={submitting} className="btn-primary">{submitting ? 'Saving...' : 'Save Rule'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
