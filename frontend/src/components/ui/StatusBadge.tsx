import clsx from 'clsx';

interface Props {
  status: string;
  size?: 'sm' | 'md';
}

const statusConfig: Record<string, { label: string; className: string }> = {
  PENDING:   { label: 'Pending',   className: 'bg-amber-500/20 text-amber-400 border border-amber-500/30' },
  CONFIRMED: { label: 'Confirmed', className: 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' },
  REJECTED:  { label: 'Rejected',  className: 'bg-red-500/20 text-red-400 border border-red-500/30' },
  EXPIRED:   { label: 'Expired',   className: 'bg-gray-500/20 text-gray-400 border border-gray-500/30' },
  DISPUTED:  { label: 'Disputed',  className: 'bg-orange-500/20 text-orange-400 border border-orange-500/30' },
  ACTIVE:    { label: 'Active',    className: 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' },
  INACTIVE:  { label: 'Inactive',  className: 'bg-gray-500/20 text-gray-400 border border-gray-500/30' },
  SUSPENDED: { label: 'Suspended', className: 'bg-red-500/20 text-red-400 border border-red-500/30' },
  DEPLETED:  { label: 'Depleted',  className: 'bg-orange-500/20 text-orange-400 border border-orange-500/30' },
};

export default function StatusBadge({ status, size = 'sm' }: Props) {
  const cfg = statusConfig[status] || { label: status, className: 'bg-gray-500/20 text-gray-400' };
  return (
    <span className={clsx(
      'status-badge',
      cfg.className,
      size === 'md' ? 'text-sm px-3 py-1' : 'text-xs px-2.5 py-0.5'
    )}>
      <span className="w-1.5 h-1.5 rounded-full bg-current opacity-80" />
      {cfg.label}
    </span>
  );
}
