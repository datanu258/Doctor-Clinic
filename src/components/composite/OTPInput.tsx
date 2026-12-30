import { useRef, useEffect, useCallback } from 'react';
import { cn } from '../../lib/utils';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import { Loader2, CheckCircle, AlertCircle } from 'lucide-react';

interface OTPInputProps {
  length?: number;
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  loading?: boolean;
  error?: string;
  success?: boolean;
  autoFocus?: boolean;
  locale?: 'bn' | 'en';
}

export function OTPInput({
  length = 4,
  value,
  onChange,
  onSubmit,
  loading,
  error,
  success,
  autoFocus = true,
  locale = 'bn',
}: OTPInputProps) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent, index: number) => {
      if (e.key === 'Backspace' && !value[index] && index > 0) {
        refs.current[index - 1]?.focus();
      } else if (e.key === 'ArrowLeft' && index > 0) {
        refs.current[index - 1]?.focus();
      } else if (e.key === 'ArrowRight' && index < length - 1) {
        refs.current[index + 1]?.focus();
      } else if (e.key === 'Enter') {
        onSubmit();
      }
    },
    [value, length, onSubmit]
  );

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>, index: number) => {
      const newValue = e.target.value.replace(/\D/g, '');
      if (newValue.length > 1) return;

      const newArr = value.split('');
      newArr[index] = newValue;
      const joined = newArr.join('');
      onChange(joined);

      if (newValue && index < length - 1) {
        refs.current[index + 1]?.focus();
      } else if (!newValue && index > 0) {
        refs.current[index - 1]?.focus();
      }

      if (joined.length === length) {
        onSubmit();
      }
    },
    [value, length, onChange, onSubmit]
  );

  useEffect(() => {
    if (autoFocus) {
      refs.current[0]?.focus();
    }
  }, [autoFocus]);

  return (
    <div className="flex items-center justify-center gap-2 sm:gap-3" role="group" aria-label={locale === 'bn' ? 'ওটিপি কোড' : 'OTP Code'}>
      {Array.from({ length }, (_, i) => (
        <input
          key={i}
          ref={(el) => (refs.current[i] = el)}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={1}
          value={value[i] || ''}
          onChange={(e) => handleChange(e, i)}
          onKeyDown={(e) => handleKeyDown(e, i)}
          onPaste={(e) => {
            e.preventDefault();
            const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, length);
            if (pasted.length === length) {
              onChange(pasted);
              onSubmit();
            }
          }}
          disabled={loading || success}
          className={cn(
            'w-12 h-12 sm:w-14 sm:h-14 text-center text-h1 font-mono font-bold rounded-lg border-2 transition-all duration-fast',
            success
              ? 'border-success bg-success/5 text-success'
              : error
              ? 'border-error bg-error/5 text-error'
              : value[i]
              ? 'border-primary bg-primary/5 text-primary'
              : 'border-neutral-200 bg-white text-neutral-900 hover:border-neutral-300 focus:border-primary focus:ring-2 focus:ring-primary/20'
          )}
          aria-label={`${locale === 'bn' ? 'ডিজিট' : 'Digit'} ${i + 1}`}
          autoComplete="one-time-code"
        />
      ))}
      {(success || error) && (
        <div className="absolute -bottom-10 left-1/2 -translate-x-1/2 flex items-center gap-1 text-caption font-medium">
          {success ? (
            <>
              <CheckCircle className="h-4 w-4 text-success" />
              <span className="text-success">{locale === 'bn' ? 'যাচাই সম্পন্ন' : 'Verified'}</span>
            </>
          ) : (
            <>
              <AlertCircle className="h-4 w-4 text-error" />
              <span className="text-error">{error}</span>
            </>
          )}
        </div>
      )}
    </div>
  );
}