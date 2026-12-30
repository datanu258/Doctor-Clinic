import { cn } from '../../lib/utils';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Check, AlertCircle, Clock, XCircle, User, Phone } from 'lucide-react';
import type { Patient, TokenStatus } from '../../types';

interface TokenCardProps {
  patient: Patient;
  onCheckIn?: () => void;
  onCancel?: () => void;
  onView?: () => void;
  showActions?: boolean;
  compact?: boolean;
  locale?: 'bn' | 'en';
}

export function TokenCard({
  patient,
  onCheckIn,
  onCancel,
  onView,
  showActions = true,
  compact = false,
  locale = 'bn',
}: TokenCardProps) {
  const statusColors: Record<TokenStatus, 'success' | 'warning' | 'error' | 'neutral' | 'info'> = {
    BOOKED: 'success',
    CALLED: 'warning',
    CHECKED_IN: 'info',
    COMPLETED: 'neutral',
    CANCELLED: 'error',
    WAITLIST: 'warning',
    NO_SHOW_CANCELLED: 'error',
  };

  const statusLabels: Record<TokenStatus, { bn: string; en: string }> = {
    BOOKED: { bn: 'বুকড', en: 'Booked' },
    CALLED: { bn: 'ডাকা হয়েছে', en: 'Called' },
    CHECKED_IN: { bn: 'চেক-ইন', en: 'Checked In' },
    COMPLETED: { bn: 'সম্পন্ন', en: 'Completed' },
    CANCELLED: { bn: 'বাতিল', en: 'Cancelled' },
    WAITLIST: { bn: 'অপেক্ষাকুল', en: 'Waitlist' },
    NO_SHOW_CANCELLED: { bn: 'নো-শো বাতিল', en: 'No-Show' },
  };

  const getStatusIcon = (status: TokenStatus) => {
    switch (status) {
      case 'BOOKED':
      case 'CHECKED_IN':
        return <Check className="h-4 w-4" />;
      case 'CALLED':
        return <AlertCircle className="h-4 w-4" />;
      case 'COMPLETED':
        return <Check className="h-4 w-4" />;
      case 'CANCELLED':
      case 'NO_SHOW_CANCELLED':
        return <XCircle className="h-4 w-4" />;
      case 'WAITLIST':
        return <Clock className="h-4 w-4" />;
      default:
        return <Clock className="h-4 w-4" />;
    }
  };

  if (compact) {
    return (
      <div className={cn('flex items-center gap-3 p-3 bg-white rounded-lg border border-neutral-200', patient.status === 'CALLED' && 'ring-2 ring-warning')}>
        <div className="flex items-center gap-2">
          <span className="token-display text-h2 font-bold text-primary">{patient.token}</span>
          <Badge variant={statusColors[patient.status]}>
            {getStatusIcon(patient.status)}
            {statusLabels[patient.status]?.[locale]}
          </Badge>
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-medium text-body truncate">{patient.name}</p>
          <p className="text-body-sm text-neutral-500">{patient.phone}</p>
        </div>
        {patient.estimatedWait && (
          <div className="flex items-center gap-1 text-body-sm text-neutral-600">
            <Clock className="h-4 w-4" />
            <span>{patient.estimatedWait} min</span>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className={cn('card p-4', patient.status === 'CALLED' && 'ring-2 ring-warning')}>
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex flex-col items-center gap-1 bg-primary/10 text-primary rounded-lg px-4 py-2 min-w-[80px]">
            <span className="text-caption text-neutral-500 uppercase">Token</span>
            <span className="token-display text-display-m font-bold">{patient.token}</span>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-body-lg font-semibold">{patient.name}</h3>
              <Badge variant={statusColors[patient.status]}>
                {getStatusIcon(patient.status)}
                {statusLabels[patient.status]?.[locale]}
              </Badge>
            </div>
            <div className="flex items-center gap-4 mt-1 text-body-sm text-neutral-500">
              <span className="flex items-center gap-1">
                <Phone className="h-4 w-4" />
                {patient.phone}
              </span>
              {patient.estimatedWait && (
                <span className="flex items-center gap-1">
                  <Clock className="h-4 w-4" />
                  {locale === 'bn' ? `অপেক্ষা: ${patient.estimatedWait} মিনিট` : `Wait: ${patient.estimatedWait} min`}
                </span>
              )}
            </div>
            {patient.isWalkIn && (
              <Badge variant="info" className="mt-2">
                <User className="h-3 w-3" />
                {locale === 'bn' ? 'ওক-ইন' : 'Walk-in'}
              </Badge>
            )}
          </div>
        </div>

        {showActions && (
          <div className="flex items-center gap-2 shrink-0">
            {patient.status === 'BOOKED' && onCheckIn && (
              <Button variant="primary" size="sm" onClick={onCheckIn} className="w-full sm:w-auto">
                {locale === 'bn' ? 'চেক-ইন' : 'Check In'}
              </Button>
            )}
            {patient.status === 'CALLED' && onCheckIn && (
              <Button variant="success" size="sm" onClick={onCheckIn} className="w-full sm:w-auto">
                {locale === 'bn' ? 'হাজির' : 'Present'}
              </Button>
            )}
            {patient.status === 'BOOKED' && onCancel && (
              <Button variant="ghost" size="sm" onClick={onCancel}>
                {locale === 'bn' ? 'বাতিল' : 'Cancel'}
              </Button>
            )}
            {onView && (
              <Button variant="ghost" size="sm" onClick={onView} aria-label={locale === 'bn' ? 'দেখুন' : 'View'}>
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}