import { useEffect, useState } from 'react';
import { Plus, Search, RefreshCw, Globe, Key } from 'lucide-react';
import StatusBadge from '../../components/ui/StatusBadge';
import Modal from '../../components/ui/Modal';
import Pagination from '../../components/ui/Pagination';
import { PageLoader } from '../../components/ui/LoadingSpinner';
import { Merchant } from '../../types';
import api, { formatCurrency } from '../../utils/api';
import toast from 'react-hot-toast';

export default function AdminMerchants() {
  const [merchants, setMerchants] = useState<Merchant[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    email: '', password: '', firstName: '', lastName: '', name: '', website: '',
    webhookUrl: '', commissionRate: '2', dailyLimit: '10000000'
  });

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/admin/merchants?page=${page}&limit=15`);
      if (data.success) { setMerchants(data.data); setTotal(data.meta.total); setTotalPages(data.meta.totalPages); }
    } catch { toast.error('Failed to load merchants'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [page]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/admin/merchants', { ...form, commissionRate: parseFloat(form.commissionRate) / 100, dailyLimit: parseFloat(form.dailyLimit) });
      toast.success('Merchant created');
      setShowCreate(false);
      load();
    } catch (err: unknown) {
      toast.error((err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Failed');
    } finally { setSubmitting(false); }
  };

  const filtered = merchants.filter(m =>
    m.name.toLowerCase().includes(search.toLowerCase()) ||
    m.user?.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-white">Merchants</h2>
          <p className="text-white/40 text-sm">{total} platforms connected</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search merchants..." className="input-field pl-9 w-56 text-sm" />
          </div>
          <button onClick={load} className="btn-secondary p-2.5"><RefreshCw className="w-4 h-4" /></button>
          <button onClick={() => setShowCreate(true)} className="btn-primary flex items-center gap-2"><Plus className="w-4 h-4" />Add Merchant</button>
        </div>
      </div>

      <div className="glass-card overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-white/10">
              {['Merchant', 'Website', 'API Key', 'Commission', 'Daily Limit', 'Status', 'Actions'].map(h => (
                <th key={h} className="text-left px-4 py-3 text-white/40 text-xs font-semibold uppercase tracking-wider">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} className="py-16 text-center"><PageLoader /></td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={7} className="py-16 text-center text-white/30">No merchants found</td></tr>
            ) : filtered.map((m) => (
              <tr key={m.id} className="table-row">
                <td className="px-4 py-3.5">
                  <div>
                    <p className="font-medium text-white text-sm">{m.name}</p>
                    <p className="text-white/40 text-xs">{m.user?.email}</p>
                  </div>
                </td>
                <td className="px-4 py-3.5">
                  {m.website ? (
                    <a href={m.website} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-blue-400 hover:text-blue-300 text-sm">
                      <Globe className="w-3.5 h-3.5" /> {m.website.replace(/https?:\/\//, '')}
                    </a>
                  ) : <span className="text-white/30 text-sm">—</span>}
                </td>
                <td className="px-4 py-3.5">
                  <div className="flex items-center gap-2">
                    <Key className="w-3.5 h-3.5 text-white/30" />
                    <code className="text-xs text-white/50 font-mono">{m.apiKey?.slice(0, 20)}...</code>
                  </div>
                </td>
                <td className="px-4 py-3.5">
                  <span className="text-white/70 text-sm">{(m.commissionRate * 100).toFixed(1)}%</span>
                </td>
                <td className="px-4 py-3.5">
                  <span className="text-white/70 text-sm">{formatCurrency(m.dailyLimit)}/day</span>
                </td>
                <td className="px-4 py-3.5"><StatusBadge status={m.status} /></td>
                <td className="px-4 py-3.5">
                  <button className="text-white/40 hover:text-white text-sm transition-colors">Edit</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="px-4 pb-4">
          <Pagination page={page} totalPages={totalPages} total={total} limit={15} onPageChange={setPage} />
        </div>
      </div>

      <Modal isOpen={showCreate} onClose={() => setShowCreate(false)} title="Create New Merchant" size="lg">
        <form onSubmit={handleCreate} className="grid grid-cols-2 gap-4">
          {[
            { label: 'Contact First Name', key: 'firstName', type: 'text', placeholder: 'John' },
            { label: 'Contact Last Name', key: 'lastName', type: 'text', placeholder: 'Smith' },
            { label: 'Email', key: 'email', type: 'email', placeholder: 'merchant@example.com' },
            { label: 'Password', key: 'password', type: 'password', placeholder: '••••••••' },
            { label: 'Platform Name', key: 'name', type: 'text', placeholder: 'BetZone' },
            { label: 'Website', key: 'website', type: 'url', placeholder: 'https://...' },
            { label: 'Webhook URL', key: 'webhookUrl', type: 'url', placeholder: 'https://your-site/webhook' },
            { label: 'Commission Rate (%)', key: 'commissionRate', type: 'number', placeholder: '2' },
          ].map(({ label, key, type, placeholder }) => (
            <div key={key}>
              <label className="block text-sm text-white/60 mb-1.5">{label}</label>
              <input type={type} value={form[key as keyof typeof form]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} placeholder={placeholder} className="input-field text-sm" required={!['website', 'webhookUrl'].includes(key)} />
            </div>
          ))}
          <div className="col-span-2 flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setShowCreate(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={submitting} className="btn-primary">{submitting ? 'Creating...' : 'Create Merchant'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
