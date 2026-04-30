import { Bell, User, Search } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';

interface Props { title: string; }

export default function TopBar({ title }: Props) {
  const { user } = useAuthStore();

  return (
    <header className="h-16 bg-dark-200/50 border-b border-white/5 flex items-center px-6 gap-4 backdrop-blur-sm sticky top-0 z-10">
      <div className="flex-1">
        <h1 className="font-semibold text-white text-lg">{title}</h1>
      </div>

      <div className="flex items-center gap-3">
        <div className="relative hidden md:flex items-center">
          <Search className="absolute left-3 w-4 h-4 text-white/30" />
          <input
            type="text"
            placeholder="Search..."
            className="bg-glass-100 border border-white/10 rounded-xl pl-9 pr-4 py-2 text-sm text-white placeholder-white/30 focus:outline-none focus:border-purple-500/50 w-48 transition-all focus:w-64"
          />
        </div>

        <button className="relative p-2 rounded-xl hover:bg-glass-200 transition-colors">
          <Bell className="w-5 h-5 text-white/60" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-purple-500 rounded-full" />
        </button>

        <div className="flex items-center gap-2.5 pl-3 border-l border-white/10">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-purple-600 to-blue-600 flex items-center justify-center">
            <User className="w-4 h-4 text-white" />
          </div>
          <div className="hidden md:block">
            <p className="text-sm font-medium text-white leading-tight">{user?.firstName} {user?.lastName}</p>
            <p className="text-xs text-white/40 leading-tight capitalize">{user?.role?.toLowerCase()}</p>
          </div>
        </div>
      </div>
    </header>
  );
}
