import { cn } from '../../lib/utils';
import { Button } from '../ui/Button';
import { MapPin, X, AlertCircle, CheckCircle, Loader2 } from 'lucide-react';
import type { CheckInResponse } from '../../types';

interface GeofenceBannerProps {
  distance: number;
  accuracy: number;
  allowed: boolean;
  softFail: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onDismiss: () => void;
  onRetry?: () => void;
  locale?: 'bn' | 'en';
}

export function GeofenceBanner({
  distance,
  accuracy,
  allowed,
  softFail,
  loading,
  onConfirm,
  onDismiss,
  onRetry,
  locale = 'bn',
}: GeofenceBannerProps) {
  const isHardFail = distance > 100 || accuracy > 100;
  const isSoftFail = softFail && !isHardFail;

  if (allowed && !isSoftFail) return null;

  const distanceKm = (distance / 1000).toFixed(1);
  const accuracyDisplay = accuracy < 1000 ? `${Math.round(accuracy)}m` : `${(accuracy / 1000).toFixed(1)}km`;

  if (isHardFail) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
        <div className="card p-6 max-w-md w-full animate-slide-up">
          <div className="flex items-center gap-3 mb-4 text-error">
            <AlertCircle className="h-8 w-8 shrink-0" />
            <h3 className="text-h2 font-bold">
              {locale === 'bn'
                ? 'ক্লিনিকের বাইরে আছেন'
                : 'Outside Clinic Radius'}
            </h3>
          </div>
          <p className="text-body mb-4">
            {locale === 'bn'
              ? `আপনি ক্লিনিক থেকে ${distanceKm} কিমি দূরে আছেন। দয়া করে ক্লিনিকের ১০০ মিটারের মধ্যে আসুন।`
              : `You are ${distanceKm}km from the clinic. Please come within 100m radius.`}
          </p>
          <div className="text-body-sm text-neutral-500 mb-6 p-3 bg-neutral-50 rounded-lg">
            <p className="font-medium mb-1">{locale === 'bn' ? 'লোকেশন বিবরণ:' : 'Location Details:'}</p>
            <p>{locale === 'bn' ? 'দূরত্ব' : 'Distance'}: {distanceKm} km</p>
            <p>{locale === 'bn' ? 'GPS নির্ভুলতা' : 'GPS Accuracy'}: {accuracyDisplay}</p>
          </div>
          <div className="flex gap-3">
            <Button
              variant="primary"
              size="full"
              onClick={onRetry}
              disabled={loading}
              loading={loading}
            >
              {locale === 'bn' ? 'আবার চেষ্টা করুন' : 'Try Again'}
            </Button>
            <Button variant="ghost" size="full" onClick={onDismiss}>
              {locale === 'bn' ? 'বাতিল' : 'Cancel'}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (isSoftFail) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
        <div className="card p-6 max-w-md w-full animate-slide-up">
          <div className="flex items-center gap-3 mb-4 text-warning">
            <MapPin className="h-8 w-8 shrink-0" />
            <h3 className="text-h2 font-bold">
              {locale === 'bn' ? 'GPS সিগন্যাল দুর্বল' : 'Weak GPS Signal'}
            </h3>
          </div>
          <p className="text-body mb-4">
            {locale === 'bn'
              ? `GPS নির্ভুলতা ${accuracyDisplay}। আপনি কি ক্লিনিকের ভিতরে আছেন?`
              : `GPS accuracy is ${accuracyDisplay}. Are you inside the clinic?`}
          </p>
          <div className="text-body-sm text-neutral-500 mb-6 p-3 bg-neutral-50 rounded-lg">
            <p>{locale === 'bn' ? 'দূরত্ব' : 'Distance'}: {Math.round(distance)}m</p>
            <p>{locale === 'bn' ? 'নির্ভুলতা' : 'Accuracy'}: {accuracyDisplay}</p>
          </div>
          <div className="flex gap-3">
            <Button
              variant="primary"
              size="full"
              onClick={onConfirm}
              disabled={loading}
              loading={loading}
            >
              <CheckCircle className="h-4 w-4" />
              {locale === 'bn' ? 'হ্যাঁ, আমি ভিতরে আছি' : 'Yes, I am Inside'}
            </Button>
            <Button variant="secondary" size="full" onClick={onDismiss}>
              <X className="h-4 w-4" />
              {locale === 'bn' ? 'না, এখনও বাইরে' : 'No, Still Outside'}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return null;
}

interface GeofenceSuccessProps {
  onClose: () => void;
  locale?: 'bn' | 'en';
  autoClose?: boolean;
}

export function GeofenceSuccess({ onClose, locale = 'bn', autoClose = true }: GeofenceSuccessProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div className="card p-6 max-w-md w-full animate-slide-up text-center">
        <div className="mx-auto mb-4 w-16 h-16 bg-success/10 rounded-full flex items-center justify-center">
          <CheckCircle className="h-8 w-8 text-success" />
        </div>
        <h3 className="text-h2 font-bold text-success mb-2">
          {locale === 'bn' ? 'চেক-ইন সফল' : 'Check-In Successful'}
        </h3>
        <p className="text-body text-neutral-600">
          {locale === 'bn'
            ? 'আপনার টোকেন নিশ্চিত হয়েছে। ডিসপ্লে টাইমার শুরু হয়েছে।'
            : 'Your token is confirmed. Display timer started.'}
        </p>
      </div>
    </div>
  );
}