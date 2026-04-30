import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './store/authStore';
import LoginPage from './pages/LoginPage';
import AdminLayout from './components/layout/AdminLayout';
import AgentLayout from './components/layout/AgentLayout';
import MerchantLayout from './components/layout/MerchantLayout';
import AdminDashboard from './pages/admin/Dashboard';
import AdminAgents from './pages/admin/Agents';
import AdminMerchants from './pages/admin/Merchants';
import AdminTransactions from './pages/admin/Transactions';
import AdminPaymentMethods from './pages/admin/PaymentMethods';
import AdminCommissions from './pages/admin/Commissions';
import AgentDashboard from './pages/agent/Dashboard';
import AgentTransactions from './pages/agent/Transactions';
import AgentWallets from './pages/agent/Wallets';
import MerchantDashboard from './pages/merchant/Dashboard';
import MerchantTransactions from './pages/merchant/Transactions';
import MerchantApiKeys from './pages/merchant/ApiKeys';

function ProtectedRoute({ children, allowedRoles }: { children: React.ReactNode; allowedRoles: string[] }) {
  const { isAuthenticated, user } = useAuthStore();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (!user || !allowedRoles.includes(user.role)) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function RoleRedirect() {
  const { user, isAuthenticated } = useAuthStore();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (user?.role === 'ADMIN') return <Navigate to="/admin/dashboard" replace />;
  if (user?.role === 'AGENT') return <Navigate to="/agent/dashboard" replace />;
  if (user?.role === 'MERCHANT') return <Navigate to="/merchant/dashboard" replace />;
  return <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/" element={<RoleRedirect />} />

      {/* Admin Routes */}
      <Route path="/admin" element={
        <ProtectedRoute allowedRoles={['ADMIN']}><AdminLayout /></ProtectedRoute>
      }>
        <Route path="dashboard" element={<AdminDashboard />} />
        <Route path="agents" element={<AdminAgents />} />
        <Route path="merchants" element={<AdminMerchants />} />
        <Route path="transactions" element={<AdminTransactions />} />
        <Route path="payment-methods" element={<AdminPaymentMethods />} />
        <Route path="commissions" element={<AdminCommissions />} />
        <Route index element={<Navigate to="dashboard" replace />} />
      </Route>

      {/* Agent Routes */}
      <Route path="/agent" element={
        <ProtectedRoute allowedRoles={['AGENT', 'ADMIN']}><AgentLayout /></ProtectedRoute>
      }>
        <Route path="dashboard" element={<AgentDashboard />} />
        <Route path="transactions" element={<AgentTransactions />} />
        <Route path="wallets" element={<AgentWallets />} />
        <Route index element={<Navigate to="dashboard" replace />} />
      </Route>

      {/* Merchant Routes */}
      <Route path="/merchant" element={
        <ProtectedRoute allowedRoles={['MERCHANT', 'ADMIN']}><MerchantLayout /></ProtectedRoute>
      }>
        <Route path="dashboard" element={<MerchantDashboard />} />
        <Route path="transactions" element={<MerchantTransactions />} />
        <Route path="api-keys" element={<MerchantApiKeys />} />
        <Route index element={<Navigate to="dashboard" replace />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
