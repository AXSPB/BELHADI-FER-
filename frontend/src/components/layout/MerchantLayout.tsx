import { Outlet, useLocation } from 'react-router-dom';
import { LayoutDashboard, ArrowLeftRight, Key } from 'lucide-react';
import Sidebar, { NavItem } from './Sidebar';
import TopBar from './TopBar';

const navItems: NavItem[] = [
  { label: 'Dashboard', path: '/merchant/dashboard', icon: LayoutDashboard },
  { label: 'Transactions', path: '/merchant/transactions', icon: ArrowLeftRight },
  { label: 'API & Webhooks', path: '/merchant/api-keys', icon: Key },
];

const titles: Record<string, string> = {
  '/merchant/dashboard': 'Merchant Dashboard',
  '/merchant/transactions': 'Transaction Logs',
  '/merchant/api-keys': 'API & Webhook Settings',
};

export default function MerchantLayout() {
  const { pathname } = useLocation();
  return (
    <div className="flex h-screen overflow-hidden bg-dark-400">
      <Sidebar items={navItems} logo="Merchant Hub" />
      <div className="flex-1 flex flex-col overflow-hidden">
        <TopBar title={titles[pathname] || 'Merchant'} />
        <main className="flex-1 overflow-y-auto p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
