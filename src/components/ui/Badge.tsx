import { cn } from '../../lib/utils';

interface BadgeProps {
  className?: string;
  variant?: 'success' | 'warning' | 'error' | 'info' | 'neutral';
  children: React.ReactNode;
}

export function Badge({ className, variant = 'neutral', children }: BadgeProps) {
  const variantClasses = {
    success: 'bg-success/10 text-success',
    warning: 'bg-warning/10 text-warning',
    error: 'bg-error/10 text-error',
    info: 'bg-primary/10 text-primary',
    neutral: 'bg-neutral-100 text-neutral-600',
  };

  return (
    <span className={cn('inline-flex items-center gap-1 px-2.5 py-1 text-caption font-medium rounded-full', variantClasses[variant], className)}>
      {children}
    </span>
  );
}