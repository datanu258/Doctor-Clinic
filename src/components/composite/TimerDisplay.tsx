import { cn } from '../../lib/utils';
import { formatTime } from '../../lib/utils';
import { Pause, Play, AlertTriangle, Clock } from 'lucide-react';

interface TimerDisplayProps {
  seconds: number;
  maxSeconds: number;
  warningThreshold: number;
  isPaused: boolean;
  isRunning: boolean;
  onPause?: () => void;
  onResume?: () => void;
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'display';
  showProgress?: boolean;
  showControls?: boolean;
  locale?: 'bn' | 'en';
}

export function TimerDisplay({
  seconds,
  maxSeconds,
  warningThreshold,
  isPaused,
  isRunning,
  onPause,
  onResume,
  size = 'md',
  showProgress = true,
  showControls = false,
  locale = 'bn',
}: TimerDisplayProps) {
  const progress = maxSeconds > 0 ? (seconds / maxSeconds) * 100 : 0;
  const isWarning = seconds >= warningThreshold && seconds < maxSeconds;
  const isExceeded = seconds >= maxSeconds;

  const sizeClasses = {
    sm: 'text-body-lg',
    md: 'text-h2',
    lg: 'text-display-m',
    xl: 'text-display-l',
    display: 'text-display-xl',
  };

  const getRingColor = () => {
    if (isExceeded) return 'text-error';
    if (isWarning) return 'text-warning';
    if (isPaused) return 'text-warning';
    return 'text-success';
  };

  const getBgColor = () => {
    if (isExceeded) return 'bg-error/10';
    if (isWarning) return 'bg-warning/10';
    if (isPaused) return 'bg-warning/10';
    return 'bg-success/10';
  };

  return (
    <div className={cn('flex flex-col items-center gap-4', size === 'display' && 'gap-6')}>
      <div className="relative">
        {showProgress && (
          <svg className="w-16 h-16 sm:w-24 sm:h-24 md:w-32 md:h-32 lg:w-40 lg:h-40" viewBox="0 0 100 100">
            <circle
              cx="50"
              cy="50"
              r="45"
              fill="none"
              stroke="currentColor"
              strokeWidth="8"
              className={cn(getBgColor().replace('bg-', 'text-').replace('/10', ''), 'opacity-20')}
            />
            <circle
              cx="50"
              cy="50"
              r="45"
              fill="none"
              stroke="currentColor"
              strokeWidth="8"
              strokeDasharray={`${progress} 100`}
              strokeDashoffset="25"
              strokeLinecap="round"
              className={cn(getRingColor(), 'transition-all duration-base')}
              style={{ transform: 'rotate(-90deg)', transformOrigin: '50% 50%' }}
            />
          </svg>
        )}
        <div className="absolute inset-0 flex items-center justify-center">
          <span className={cn('timer-display font-bold', sizeClasses[size], getRingColor())}>
            {formatTime(seconds)}
          </span>
        </div>
      </div>

      {showControls && (onPause || onResume) && (
        <div className="flex items-center gap-3">
          {isPaused && isRunning ? (
            <Button
              variant="success"
              size="sm"
              onClick={onResume}
              aria-label={locale === 'bn' ? 'চালু করুন' : 'Resume'}
            >
              <Play className="h-5 w-5" />
              <span>{locale === 'bn' ? 'চালু' : 'Resume'}</span>
            </Button>
          ) : (
            <Button
              variant="ghost"
              size="sm"
              onClick={onPause}
              aria-label={locale === 'bn' ? 'থামান' : 'Pause'}
            >
              <Pause className="h-5 w-5" />
              <span>{locale === 'bn' ? 'থামান' : 'Pause'}</span>
            </Button>
          )}
        </div>
      )}

      {(isWarning || isExceeded || isPaused) && (
        <div
          className={cn(
            'flex items-center gap-2 px-3 py-1 rounded-full text-caption font-medium',
            isExceeded && 'bg-error/10 text-error',
            isWarning && 'bg-warning/10 text-warning animate-pulse-soft',
            isPaused && !isWarning && !isExceeded && 'bg-warning/10 text-warning'
          )}
          role="status"
          aria-live="polite"
        >
          {isExceeded && (
            <>
              <AlertTriangle className="h-4 w-4" />
              <span>{locale === 'bn' ? 'সীমা অতিক্রম' : 'Time Exceeded'}</span>
            </>
          )}
          {isWarning && !isExceeded && (
            <>
              <Clock className="h-4 w-4" />
              <span>{locale === 'bn' ? 'সতর্কতা: ২৫ মিনিট' : 'Warning: 25 min'}</span>
            </>
          )}
          {isPaused && !isWarning && !isExceeded && (
            <>
              <Pause className="h-4 w-4" />
              <span>{locale === 'bn' ? 'থেমে আছে' : 'Paused'}</span>
            </>
          )}
        </div>
      )}
    </div>
  );
}