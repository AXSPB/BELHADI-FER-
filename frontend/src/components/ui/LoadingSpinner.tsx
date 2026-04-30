import clsx from 'clsx';

interface Props { size?: 'sm' | 'md' | 'lg'; className?: string; }

const sizes = { sm: 'w-4 h-4 border-2', md: 'w-8 h-8 border-2', lg: 'w-12 h-12 border-3' };

export default function LoadingSpinner({ size = 'md', className }: Props) {
  return (
    <div className={clsx('rounded-full border-white/20 border-t-purple-500 animate-spin', sizes[size], className)} />
  );
}

export function PageLoader() {
  return (
    <div className="flex items-center justify-center h-64">
      <div className="text-center">
        <LoadingSpinner size="lg" className="mx-auto mb-3" />
        <p className="text-white/40 text-sm">Loading...</p>
      </div>
    </div>
  );
}
