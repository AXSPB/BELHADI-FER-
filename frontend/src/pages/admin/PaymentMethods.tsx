import { useEffect, useState } from 'react';
import { Plus, RefreshCw, ToggleLeft, ToggleRight } from 'lucide-react';
import Modal from '../../components/ui/Modal';
import { PageLoader } from '../../components/ui/LoadingSpinner';
import { PaymentMethod, Country } from '../../types';
import api from '../../utils/api';
import toast from 'react-hot-toast';

const TYPE_COLORS: Record<string, string> = {
  mobile_wallet: 'bg-purple-500/20 text-purple-400',
  bank: 'bg-blue-500/20 text-blue-400',
  cash: 'bg-emerald-500/20 text-emerald-400',
  postal: 'bg-amber-500/20 text-amber-400',
  payment_network: 'bg-cyan-500/20 text-cyan-400',
  hawala: 'bg-orange-500/20 text-orange-400',
};

export default function AdminPaymentMethods() {
  const [methods, setMethods] = useState<PaymentMethod[]>([]);
  const [countries, setCountries] = useState<Country[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ countryId: '', name: '', nameAr: '', nameFr: '', code: '', type: 'mobile_wallet', instructions: '', minAmount: '0', maxAmount: '1000000' });
  const [activeCountry, setActiveCountry] = useState('all');

  const load = async () => {
    setLoading(true);
    try {
      const [mRes, cRes] = await Promise.all([api.get('/admin/payment-methods'), api.get('/admin/countries')]);
      if (mRes.data.success) setMethods(mRes.data.data);
      if (cRes.data.success) setCountries(cRes.data.data);
    } catch { toast.error('Failed to load data'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/admin/payment-methods', { ...form, minAmount: parseFloat(form.minAmount), maxAmount: parseFloat(form.maxAmount) });
      toast.success('Payment method created');
      setShowCreate(false);
      load();
    } catch (err: unknown) {
      toast.error((err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Failed');
    } finally { setSubmitting(false); }
  };

  const handleToggle = async (methodId: string) => {
    try {
      const method = methods.find(m => m.id === methodId);
      if (!method) return;
      await api.put(`/admin/payment-methods/${methodId}`, { isEnabled: !method.isEnabled });
      toast.success(`Method ${method.isEnabled ? 'disabled' : 'enabled'}`);
      load();
    } catch { toast.error('Failed to toggle'); }
  };

  const handleCountryToggle = async (countryId: string) => {
    try {
      const { data } = await api.post(`/admin/countries/${countryId}/toggle`);
      toast.success(data.message);
      load();
    } catch { toast.error('Failed to toggle country'); }
  };

  const filteredMethods = activeCountry === 'all' ? methods : methods.filter(m => m.country?.code === activeCountry);

  const groupedByCountry = filteredMethods.reduce((acc, method) => {
    const countryName = method.country?.name || 'Unknown';
    if (!acc[countryName]) acc[countryName] = { country: method.country!, methods: [] };
    acc[countryName].methods.push(method);
    return acc;
  }, {} as Record<string, { country: Country; methods: PaymentMethod[] }>);

  if (loading) return <PageLoader />;

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-white">Payment Methods</h2>
          <p className="text-white/40 text-sm">{methods.length} methods across {countries.length} countries</p>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={load} className="btn-secondary p-2.5"><RefreshCw className="w-4 h-4" /></button>
          <button onClick={() => setShowCreate(true)} className="btn-primary flex items-center gap-2"><Plus className="w-4 h-4" />Add Method</button>
        </div>
      </div>

      {/* Country Filter & Toggle */}
      <div className="glass-card p-4">
        <h3 className="text-sm font-semibold text-white/60 uppercase tracking-wider mb-3">Countries</h3>
        <div className="flex flex-wrap gap-3">
          {countries.map(c => (
            <div key={c.id} className={`flex items-center gap-3 px-4 py-2.5 rounded-xl border transition-all cursor-pointer ${c.isEnabled ? 'border-emerald-500/30 bg-emerald-500/10' : 'border-white/10 bg-glass-100'}`}
              onClick={() => setActiveCountry(activeCountry === c.code ? 'all' : c.code)}>
              <span className="text-lg">{c.flagEmoji}</span>
              <div>
                <p className="text-sm font-medium text-white">{c.name}</p>
                <p className="text-xs text-white/40">{c.currencyCode}</p>
              </div>
              <button
                onClick={(e) => { e.stopPropagation(); handleCountryToggle(c.id); }}
                className="ml-2"
              >
                {c.isEnabled
                  ? <ToggleRight className="w-5 h-5 text-emerald-400" />
                  : <ToggleLeft className="w-5 h-5 text-white/30" />}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Methods by Country */}
      {Object.entries(groupedByCountry).map(([countryName, { country, methods: cms }]) => (
        <div key={countryName} className="glass-card p-5">
          <div className="flex items-center gap-2 mb-4">
            <span className="text-2xl">{country?.flagEmoji}</span>
            <h3 className="font-semibold text-white">{countryName}</h3>
            <span className="text-white/30 text-sm">({cms.length} methods)</span>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {cms.map(method => (
              <div key={method.id} className={`p-3.5 rounded-xl border transition-all ${method.isEnabled ? 'border-white/15 bg-glass-100' : 'border-white/5 bg-glass-100/50 opacity-60'}`}>
                <div className="flex items-start justify-between mb-2">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${TYPE_COLORS[method.type] || 'bg-gray-500/20 text-gray-400'}`}>
                    {method.type.replace('_', ' ')}
                  </span>
                  <button onClick={() => handleToggle(method.id)} className="text-white/40 hover:text-white transition-colors">
                    {method.isEnabled ? <ToggleRight className="w-4 h-4 text-emerald-400" /> : <ToggleLeft className="w-4 h-4" />}
                  </button>
                </div>
                <p className="font-medium text-white text-sm">{method.name}</p>
                <p className="text-white/40 text-xs">{method.nameAr}</p>
                <p className="text-white/30 text-xs mt-1 font-mono">{method.code}</p>
              </div>
            ))}
          </div>
        </div>
      ))}

      <Modal isOpen={showCreate} onClose={() => setShowCreate(false)} title="Add Payment Method" size="lg">
        <form onSubmit={handleCreate} className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm text-white/60 mb-1.5">Country</label>
            <select value={form.countryId} onChange={(e) => setForm({ ...form, countryId: e.target.value })} className="input-field text-sm" required>
              <option value="">Select country</option>
              {countries.map(c => <option key={c.id} value={c.id}>{c.flagEmoji} {c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm text-white/60 mb-1.5">Type</label>
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="input-field text-sm">
              {Object.keys(TYPE_COLORS).map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
            </select>
          </div>
          {[
            { label: 'Name (EN)', key: 'name', placeholder: 'BaridiMob' },
            { label: 'Code', key: 'code', placeholder: 'DZ_BARIDIMOB' },
            { label: 'Name (AR)', key: 'nameAr', placeholder: 'بريدي موب' },
            { label: 'Name (FR)', key: 'nameFr', placeholder: 'BaridiMob' },
          ].map(({ label, key, placeholder }) => (
            <div key={key}>
              <label className="block text-sm text-white/60 mb-1.5">{label}</label>
              <input value={form[key as keyof typeof form]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} placeholder={placeholder} className="input-field text-sm" required />
            </div>
          ))}
          <div className="col-span-2">
            <label className="block text-sm text-white/60 mb-1.5">Instructions</label>
            <textarea value={form.instructions} onChange={(e) => setForm({ ...form, instructions: e.target.value })} placeholder="Payment instructions..." className="input-field text-sm h-20 resize-none" />
          </div>
          <div className="col-span-2 flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setShowCreate(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={submitting} className="btn-primary">{submitting ? 'Saving...' : 'Create Method'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
