import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { format, formatDistanceToNow, parseISO, isValid } from 'date-fns';
import { bn } from 'date-fns/locale';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

export function formatTimeLong(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  if (hours > 0) {
    return `${hours}h ${mins}m ${secs}s`;
  }
  return `${mins}m ${secs}s`;
}

export function formatDateTime(isoString: string, locale: 'bn' | 'en' = 'bn'): string {
  try {
    const date = parseISO(isoString);
    if (!isValid(date)) return '—';
    return format(date, locale === 'bn' ? 'PPpp' : 'PPpp', { locale: locale === 'bn' ? bn : undefined });
  } catch {
    return '—';
  }
}

export function formatDate(isoString: string, locale: 'bn' | 'en' = 'bn'): string {
  try {
    const date = parseISO(isoString);
    if (!isValid(date)) return '—';
    return format(date, locale === 'bn' ? 'PP' : 'PP', { locale: locale === 'bn' ? bn : undefined });
  } catch {
    return '—';
  }
}

export function formatRelativeTime(isoString: string, locale: 'bn' | 'en' = 'bn'): string {
  try {
    const date = parseISO(isoString);
    if (!isValid(date)) return '—';
    return formatDistanceToNow(date, { addSuffix: true, locale: locale === 'bn' ? bn : undefined });
  } catch {
    return '—';
  }
}

export function toBengaliNumerals(num: number | string): string {
  const bengaliDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  return String(num).replace(/\d/g, (d) => bengaliDigits[parseInt(d, 10)]);
}

export function maskPhone(phone: string): string {
  if (phone.length <= 4) return phone;
  return phone.slice(0, -4).replace(/\d/g, '*') + phone.slice(-4);
}

export function calculateDistance(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371000; // Earth radius in meters
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function generateOTP(length = 4): string {
  return Math.floor(10 ** (length - 1) + Math.random() * 9 * 10 ** (length - 1)).toString();
}

export function debounce<T extends (...args: unknown[]) => unknown>(
  fn: T,
  delay: number
): (...args: Parameters<T>) => void {
  let timeoutId: ReturnType<typeof setTimeout>;
  return (...args: Parameters<T>) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => fn(...args), delay);
  };
}

export function throttle<T extends (...args: unknown[]) => unknown>(
  fn: T,
  limit: number
): (...args: Parameters<T>) => void {
  let inThrottle = false;
  return (...args: Parameters<T>) => {
    if (!inThrottle) {
      fn(...args);
      inThrottle = true;
      setTimeout(() => (inThrottle = false), limit);
    }
  };
}

export function getStatusColor(status: string): string {
  switch (status) {
    case 'BOOKED':
    case 'CHECKED_IN':
      return 'success';
    case 'CALLED':
    case 'WAITLIST':
      return 'warning';
    case 'COMPLETED':
      return 'neutral';
    case 'CANCELLED':
    case 'NO_SHOW_CANCELLED':
      return 'error';
    default:
      return 'neutral';
  }
}

export function getStatusLabel(status: string, locale: 'bn' | 'en' = 'bn'): string {
  const labels: Record<string, { bn: string; en: string }> = {
    BOOKED: { bn: 'বুকড', en: 'Booked' },
    CALLED: { bn: 'ডাকা হয়েছে', en: 'Called' },
    CHECKED_IN: { bn: 'চেক-ইন করা হয়েছে', en: 'Checked In' },
    COMPLETED: { bn: 'সম্পন্ন', en: 'Completed' },
    CANCELLED: { bn: 'বাতিল', en: 'Cancelled' },
    WAITLIST: { bn: 'অপেক্ষাকুল', en: 'Waitlist' },
    NO_SHOW_CANCELLED: { bn: 'নো-শো বাতিল', en: 'No-Show Cancelled' },
  };
  return labels[status]?.[locale] ?? status;
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}