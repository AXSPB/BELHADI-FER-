import { Outlet, useLocation } from 'react-router-dom';
import { LayoutDashboard, ArrowLeftRight, Wallet } from 'lucide-react';
import Sidebar, { NavItem } from './Sidebar';
import TopBar from './TopBar';
import ChatWidget from '../chat/ChatWidget';

const navItems: NavItem[] = [
  { label: 'Dashboard', path: '/agent/dashboard', icon: LayoutDashboard },
  { label: 'Transactions', path: '/agent/transactions', icon: ArrowLeftRight },
  { label: 'My Wallets', path: '/agent/wallets', icon: Wallet },
];

const titles: Record<string, string> = {
  '/agent/dashboard': 'Agent Dashboard',
  '/agent/transactions': 'My Transactions',
  '/agent/wallets': 'Payment Wallets',
};

export default function AgentLayout() {
  const { pathname } = useLocation();
  return (
    <div className="flex h-screen overflow-hidden bg-dark-400">
      <Sidebar items={navItems} logo="Agent Portal" />
      <div className="flex-1 flex flex-col overflow-hidden">
        <TopBar title={titles[pathname] || 'Agent'} />
        <main className="flex-1 overflow-y-auto p-6">
          <Outlet />
        </main>
      </div>
      <ChatWidget />
    </div>
  );
}
