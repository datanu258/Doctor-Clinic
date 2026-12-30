import { cn } from '../../lib/utils';
import { TimerDisplay } from './TimerDisplay';
import { Badge } from '../ui/Badge';
import { Wifi, WifiOff, AlertCircle } from 'lucide-react';

interface DisplayHeaderProps {
  currentToken: number | null;
  timerSeconds: number;
  isPaused: boolean;
  maxSeconds: number;
  warningThreshold: number;
  isRunning: boolean;
  status: 'CALLED' | 'CHECKED_IN' | 'COMPLETED' | null;
  isOnline: boolean;
  lastSync: string | null;
  locale?: 'bn' | 'en';
}

export function DisplayHeader({
  currentToken,
  timerSeconds,
  isPaused,
  maxSeconds,
  warningThreshold,
  isRunning,
  status,
  isOnline,
  lastSync,
  locale = 'bn',
}: DisplayHeaderProps) {
  const statusLabels = {
    CALLED: { bn: 'ডাকা হয়েছে', en: 'Called' },
    CHECKED_IN: { bn: 'চেক-ইন', en: 'Checked In' },
    COMPLETED: { bn: 'সম্পন্ন', en: 'Completed' },
  };

  return (
    <header className="px-6 py-4 sm:py-6 border-b border-neutral-200">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          {currentToken !== null && (
            <div className="flex flex-col items-center bg-primary/5 text-primary rounded-xl px-6 py-3 min-w-[140px] shadow-display">
              <span className="text-caption text-neutral-500 uppercase tracking-wide">
                {locale === 'bn' ? 'এখন সেবা' : 'Now Serving'}
              </span>
              <span className="token-display text-display-xl font-bold">
                {currentToken}
              </span>
            </div>
          )}

          {(status && currentToken) && (
            <Badge variant="info" className="self-center">
              {statusLabels[status]?.[locale]}
            </Badge>
          )}
        </div>

        <TimerDisplay
          seconds={timerSeconds}
          maxSeconds={maxSeconds}
          warningThreshold={warningThreshold}
          isPaused={isPaused}
          isRunning={isRunning}
          size="lg"
          showProgress={true}
          showControls={false}
          locale={locale}
        />

        <div className="flex items-center gap-3 ml-auto shrink-0">
          <div
            className={cn(
              'flex items-center gap-1.5 px-3 py-1.5 rounded-full text-caption font-medium',
              isOnline
                ? 'bg-success/10 text-success'
                : 'bg-error/10 text-error animate-pulse-soft'
            )}
          >
            {isOnline ? (
              <>
                <Wifi className="h-4 w-4" />
                <span>{locale === 'bn' ? 'آنলাইন' : 'Online'}</span>
              </>
            ) : (
              <>
                <WifiOff className="h-4 w-4" />
                <span>{locale === 'bn' ? 'অফলাইন' : 'Offline'}</span>
              </>
            )}
          </div>

          {!isOnline && lastSync && (
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-warning/10 text-warning text-caption font-medium animate-pulse-soft">
              <AlertCircle className="h-4 w-4" />
              <span>
                {locale === 'bn' ? 'সিঙ্ক হিট' : 'Last sync'}:
                {new Date(lastSync).toLocaleTimeString(locale === 'bn' ? 'bn-BD' : 'en-US', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}