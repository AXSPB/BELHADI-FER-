import { useEffect, useState } from 'react';
import { Key, RefreshCw, Copy, Eye, EyeOff, Webhook, CheckCircle, AlertCircle, Clock } from 'lucide-react';
import Modal from '../../components/ui/Modal';
import { PageLoader } from '../../components/ui/LoadingSpinner';
import { Merchant } from '../../types';
import api, { formatDate } from '../../utils/api';
import toast from 'react-hot-toast';

interface WebhookLog {
  id: string;
  url: string;
  success: boolean;
  statusCode?: number;
  attempt: number;
  createdAt: string;
}

export default function MerchantApiKeys() {
  const [merchant, setMerchant] = useState<Merchant | null>(null);
  const [apiSecret, setApiSecret] = useState('');
  const [webhookLogs, setWebhookLogs] = useState<WebhookLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [showSecret, setShowSecret] = useState(false);
  const [showRegenerateModal, setShowRegenerateModal] = useState(false);
  const [webhookUrl, setWebhookUrl] = useState('');
  const [regenerating, setRegenerating] = useState(false);
  const [savingWebhook, setSavingWebhook] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [dRes, lRes] = await Promise.all([api.get('/merchant/dashboard'), api.get('/merchant/webhook-logs')]);
      if (dRes.data.success) {
        setMerchant(dRes.data.data.merchant);
        setWebhookUrl(dRes.data.data.merchant.webhookUrl || '');
      }
      if (lRes.data.success) setWebhookLogs(lRes.data.data);
    } catch { toast.error('Failed to load'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copied!`);
  };

  const handleRegenerate = async () => {
    setRegenerating(true);
    try {
      const { data } = await api.post('/merchant/regenerate-key');
      if (data.success) {
        setMerchant(prev => prev ? { ...prev, apiKey: data.data.apiKey } : null);
        setApiSecret(data.data.apiSecret);
        toast.success('API credentials regenerated');
        setShowRegenerateModal(false);
      }
    } catch { toast.error('Failed to regenerate'); }
    finally { setRegenerating(false); }
  };

  const handleSaveWebhook = async () => {
    setSavingWebhook(true);
    try {
      await api.put('/merchant/webhook', { webhookUrl });
      toast.success('Webhook URL saved');
      load();
    } catch { toast.error('Failed to save webhook'); }
    finally { setSavingWebhook(false); }
  };

  if (loading) return <PageLoader />;
  if (!merchant) return null;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* API Credentials */}
      <div className="glass-card p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="font-semibold text-white text-lg">API Credentials</h3>
            <p className="text-white/40 text-sm mt-0.5">Use these to authenticate API requests</p>
          </div>
          <button onClick={() => setShowRegenerateModal(true)} className="btn-danger flex items-center gap-2 text-sm">
            <RefreshCw className="w-4 h-4" />Regenerate Keys
          </button>
        </div>

        <div className="space-y-4">
          {/* API Key */}
          <div className="p-4 rounded-xl bg-glass-200 border border-white/10">
            <div className="flex items-center justify-between mb-1.5">
              <div className="flex items-center gap-2">
                <Key className="w-4 h-4 text-purple-400" />
                <span className="text-sm font-medium text-white/70">API Key</span>
              </div>
              <button onClick={() => copyToClipboard(merchant.apiKey, 'API Key')} className="flex items-center gap-1.5 text-xs text-white/40 hover:text-white transition-colors">
                <Copy className="w-3.5 h-3.5" /> Copy
              </button>
            </div>
            <code className="text-sm font-mono text-purple-300 break-all">{merchant.apiKey}</code>
          </div>

          {/* API Secret */}
          <div className="p-4 rounded-xl bg-glass-200 border border-white/10">
            <div className="flex items-center justify-between mb-1.5">
              <div className="flex items-center gap-2">
                <Key className="w-4 h-4 text-blue-400" />
                <span className="text-sm font-medium text-white/70">API Secret</span>
              </div>
              <div className="flex items-center gap-3">
                <button onClick={() => setShowSecret(!showSecret)} className="text-xs text-white/40 hover:text-white transition-colors">
                  {showSecret ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
                {apiSecret && (
                  <button onClick={() => copyToClipboard(apiSecret, 'API Secret')} className="flex items-center gap-1.5 text-xs text-white/40 hover:text-white transition-colors">
                    <Copy className="w-3.5 h-3.5" /> Copy
                  </button>
                )}
              </div>
            </div>
            {apiSecret ? (
              <code className="text-sm font-mono text-blue-300">{showSecret ? apiSecret : '•'.repeat(40)}</code>
            ) : (
              <p className="text-sm text-white/30 italic">Regenerate to view new secret</p>
            )}
          </div>

          {/* Usage */}
          <div className="p-4 rounded-xl bg-glass-100 border border-white/5">
            <p className="text-sm font-medium text-white/60 mb-3">API Usage Example</p>
            <pre className="text-xs text-emerald-400 font-mono overflow-x-auto">
{`GET /api/get-agent?country=DZ&payment_method=DZ_BARIDIMOB&amount=10000
X-Api-Key: ${merchant.apiKey}

POST /api/submit-payment
X-Api-Key: ${merchant.apiKey}
Content-Type: application/json`}
            </pre>
          </div>
        </div>
      </div>

      {/* Webhook Configuration */}
      <div className="glass-card p-6">
        <div className="flex items-center gap-3 mb-6">
          <Webhook className="w-5 h-5 text-blue-400" />
          <div>
            <h3 className="font-semibold text-white text-lg">Webhook Configuration</h3>
            <p className="text-white/40 text-sm">Receive real-time payment updates</p>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm text-white/60 mb-2">Webhook URL</label>
            <div className="flex gap-3">
              <input
                type="url"
                value={webhookUrl}
                onChange={(e) => setWebhookUrl(e.target.value)}
                placeholder="https://your-platform.com/webhook"
                className="input-field flex-1"
              />
              <button onClick={handleSaveWebhook} disabled={savingWebhook} className="btn-primary px-5 whitespace-nowrap">
                {savingWebhook ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>

          {/* Payload Sample */}
          <div className="p-4 rounded-xl bg-glass-100 border border-white/5">
            <p className="text-xs text-white/40 mb-2 uppercase tracking-wider">Webhook Payload</p>
            <pre className="text-xs text-amber-400/80 font-mono overflow-x-auto">
{JSON.stringify({
  event: "payment.update",
  order_id: "TXN-ABC123",
  external_order_id: "your-order-id",
  player_id: "player_123",
  amount: 10000,
  currency: "DZD",
  status: "confirmed",
  timestamp: Date.now()
}, null, 2)}
            </pre>
            <p className="text-xs text-white/30 mt-3">Signature: <code className="text-purple-400">X-LocalPay-Signature: HMAC-SHA256</code></p>
          </div>
        </div>
      </div>

      {/* Webhook Logs */}
      <div className="glass-card p-6">
        <h3 className="font-semibold text-white mb-4">Webhook Delivery Log</h3>
        {webhookLogs.length === 0 ? (
          <p className="text-white/30 text-center py-8">No webhook deliveries yet</p>
        ) : (
          <div className="space-y-2">
            {webhookLogs.map((log) => (
              <div key={log.id} className="flex items-center justify-between p-3 rounded-xl bg-glass-100 border border-white/5">
                <div className="flex items-center gap-3">
                  {log.success
                    ? <CheckCircle className="w-4 h-4 text-emerald-400" />
                    : <AlertCircle className="w-4 h-4 text-red-400" />}
                  <div>
                    <p className="text-sm text-white truncate max-w-xs">{log.url}</p>
                    <p className="text-xs text-white/30">Attempt {log.attempt} · {log.statusCode ? `HTTP ${log.statusCode}` : 'No response'}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`text-xs px-2 py-0.5 rounded-full ${log.success ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'}`}>
                    {log.success ? 'Delivered' : 'Failed'}
                  </span>
                  <span className="text-xs text-white/30 flex items-center gap-1"><Clock className="w-3 h-3" />{formatDate(log.createdAt)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Regenerate Confirmation */}
      <Modal isOpen={showRegenerateModal} onClose={() => setShowRegenerateModal(false)} title="Regenerate API Credentials" size="sm">
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-red-400 font-medium text-sm">Warning</p>
              <p className="text-red-400/70 text-sm mt-1">Regenerating will invalidate your current API key immediately. Update your integration before confirming.</p>
            </div>
          </div>
          <div className="flex justify-end gap-3">
            <button onClick={() => setShowRegenerateModal(false)} className="btn-secondary">Cancel</button>
            <button onClick={handleRegenerate} disabled={regenerating} className="btn-danger">
              {regenerating ? 'Regenerating...' : 'Yes, Regenerate'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
