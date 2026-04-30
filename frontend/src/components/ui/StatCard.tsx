import { LucideIcon } from 'lucide-react';
import clsx from 'clsx';

interface Props {
  title: string;
  value: string | number;
  change?: string;
  changeType?: 'up' | 'down' | 'neutral';
  icon: LucideIcon;
  iconColor?: string;
  subtitle?: string;
}

export default function StatCard({ title, value, change, changeType = 'neutral', icon: Icon, iconColor = 'text-purple-400', subtitle }: Props) {
  return (
    <div className="stat-card animate-slide-up">
      <div className="flex items-start justify-between">
        <div className={clsx('p-2.5 rounded-xl bg-glass-200', iconColor.replace('text-', 'border-') + '/20')}>
          <Icon className={clsx('w-5 h-5', iconColor)} />
        </div>
        {change && (
          <span className={clsx('text-xs font-medium px-2 py-0.5 rounded-full', {
            'text-emerald-400 bg-emerald-500/10': changeType === 'up',
            'text-red-400 bg-red-500/10': changeType === 'down',
            'text-gray-400 bg-gray-500/10': changeType === 'neutral',
          })}>
            {changeType === 'up' ? '↑' : changeType === 'down' ? '↓' : '•'} {change}
          </span>
        )}
      </div>
      <div>
        <p className="text-white/50 text-sm">{title}</p>
        <p className="text-2xl font-bold text-white mt-1">{value}</p>
        {subtitle && <p className="text-white/40 text-xs mt-0.5">{subtitle}</p>}
      </div>
    </div>
  );
}
