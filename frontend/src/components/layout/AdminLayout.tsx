import { Outlet, useLocation } from 'react-router-dom';
import { LayoutDashboard, Users, Building2, ArrowLeftRight, CreditCard, Percent, MessageSquare } from 'lucide-react';
import Sidebar, { NavItem } from './Sidebar';
import TopBar from './TopBar';
import ChatWidget from '../chat/ChatWidget';

const navItems: NavItem[] = [
  { label: 'Dashboard', path: '/admin/dashboard', icon: LayoutDashboard },
  { label: 'Agents', path: '/admin/agents', icon: Users },
  { label: 'Merchants', path: '/admin/merchants', icon: Building2 },
  { label: 'Transactions', path: '/admin/transactions', icon: ArrowLeftRight },
  { label: 'Payment Methods', path: '/admin/payment-methods', icon: CreditCard },
  { label: 'Commissions', path: '/admin/commissions', icon: Percent },
];

const titles: Record<string, string> = {
  '/admin/dashboard': 'Dashboard',
  '/admin/agents': 'Agent Management',
  '/admin/merchants': 'Merchant Management',
  '/admin/transactions': 'Transactions',
  '/admin/payment-methods': 'Payment Methods',
  '/admin/commissions': 'Commission Settings',
};

export default function AdminLayout() {
  const { pathname } = useLocation();
  const title = titles[pathname] || 'Admin Panel';

  return (
    <div className="flex h-screen overflow-hidden bg-dark-400">
      <Sidebar items={navItems} logo="LocalPay Hub" />
      <div className="flex-1 flex flex-col overflow-hidden">
        <TopBar title={title} />
        <main className="flex-1 overflow-y-auto p-6">
          <Outlet />
        </main>
      </div>
      <ChatWidget />
    </div>
  );
}
