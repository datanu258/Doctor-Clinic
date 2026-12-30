import { useEffect, useState } from 'react';
import { Header } from '../components/layout/Header';
import { DisplayHeader } from '../components/composite/DisplayHeader';
import { NextUpList } from '../components/composite/NextUpList';
import { TimerDisplay } from '../components/composite/TimerDisplay';
import { useQueueStore } from '../stores/queueStore';
import { api } from '../lib/api';
import { Wifi, WifiOff, AlertCircle, RotateCcw } from 'lucide-react';
import { formatTime } from '../lib/utils';

export function WaitingRoomDisplay() {
  const {
    display,
    setDisplay,
    isOnline,
    setOnline,
    locale,
  } = useQueueStore();

  const [mounted, setMounted] = useState(false);
  const [reconnecting, setReconnecting] = useState(false);

  useEffect(() => {
    setMounted(true);
    // Force fullscreen on TV/kiosk
    if (typeof document !== 'undefined') {
      document.body.style.overflow = 'hidden';
    }

    // Initial fetch
    api.getDisplayState().then((state) => {
      setDisplay({
        currentToken: state.currentToken,
        timerSeconds: state.timerSeconds,
        isPaused: state.isPaused,
        nextTokens: state.nextTokens,
        clinicName: state.clinicName,
        doctorName: state.doctorName,
        room: state.room,
        hours: state.hours,
        isOnline: true,
        lastSync: new Date().toISOString(),
      });
    }).catch(() => {
      setOnline(false);
    });

    // Connect WebSocket for real-time updates
    api.connectSocket().then(() => {
      setOnline(true);
      const unsubQueue = api.on(api.EVENTS.DISPLAY_SYNC, (data: any) => {
        setDisplay({ ...data, isOnline: true, lastSync: new Date().toISOString() });
      });
      const unsubOnline = api.on(api.EVENTS.ONLINE, () => setOnline(true));
      const unsubOffline = api.on(api.EVENTS.OFFLINE, () => setOnline(false));

      return () => {
        unsubQueue();
        unsubOnline();
        unsubOffline();
      };
    });

    return () => {
      api.disconnectSocket();
    };
  }, [setDisplay, setOnline]);

  const handleManualRefresh = async () => {
    setReconnecting(true);
    try {
      const state = await api.getDisplayState();
      setDisplay({
        currentToken: state.currentToken,
        timerSeconds: state.timerSeconds,
        isPaused: state.isPaused,
        nextTokens: state.nextTokens,
        isOnline: true,
        lastSync: new Date().toISOString(),
      });
      setOnline(true);
    } catch {
      setOnline(false);
    } finally {
      setReconnecting(false);
    }
  };

  if (!mounted) {
    return (
      <div className="min-h-screen bg-neutral-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-16 h-16 border-4 border-primary/20 border-t-primary rounded-full animate-spin-slow" />
          <p className="text-body text-neutral-500">Loading display...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-50 flex flex-col" style={{ overflow: 'hidden' }}>
      {/* Hidden header for keyboard shortcuts - press 'H' to show */}
      <Header
        title="Display"
        showMenu={false}
        userRole="display"
        style={{ position: 'absolute', top: '-100px', pointerEvents: 'none' }}
      />

      <DisplayHeader
        currentToken={display.currentToken}
        timerSeconds={display.timerSeconds}
        isPaused={display.isPaused}
        maxSeconds={30 * 60}
        warningThreshold={25 * 60}
        isRunning={display.timerSeconds > 0 && !display.isPaused}
        status={display.currentToken ? 'CALLED' : null}
        isOnline={display.isOnline}
        lastSync={display.lastSync}
        locale={locale}
      />

      <main className="flex-1 flex flex-col items-center justify-center p-6 sm:p-12" style={{ minHeight: 'calc(100vh - 200px)' }}>
        {display.currentToken !== null ? (
          <>
            <div className="mb-8 sm:mb-12 text-center">
              <p className="text-body-lg text-neutral-500 mb-2 uppercase tracking-wider">
                {locale === 'bn' ? 'এখন সেবা' : 'Now Serving'}
              </p>
              <div className="inline-flex items-center gap-4">
                <span className="token-display text-display-xl font-bold text-primary">
                  {display.currentToken}
                </span>
                <span className="text-display-m font-bold text-primary hidden sm:inline">
                  {locale === 'bn' ? 'নম্বর' : 'Token'}
                </span>
              </div>
            </div>

            <TimerDisplay
              seconds={display.timerSeconds}
              maxSeconds={30 * 60}
              warningThreshold={25 * 60}
              isPaused={display.isPaused}
              isRunning={display.timerSeconds > 0 && !display.isPaused}
              size="display"
              showProgress={true}
              showControls={false}
              locale={locale}
            />

            <p className="mt-6 text-body text-neutral-500 text-center max-w-2xl">
              {locale === 'bn'
                ? 'ডাক্তার্বাবু রোগী দেখছেন। দয়া করে আপনার টোকেন নম্বর ঘোষণা হওয়ার জন্য অপেক্ষা করুন।'
                : 'Doctor is consulting a patient. Please wait for your token number to be called.'}
            </p>
          </>
        ) : (
          <div className="text-center py-12">
            <div className="mx-auto mb-6 w-24 h-24 bg-neutral-100 rounded-full flex items-center justify-center">
              <svg className="h-12 w-12 text-neutral-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              </svg>
            </div>
            <h2 className="text-h2 font-bold text-neutral-900 mb-2">
              {locale === 'bn' ? 'কোনো রোগী নেই' : 'No Patient Called'}
            </h2>
            <p className="text-body text-neutral-500 max-w-md mx-auto">
              {locale === 'bn'
                ? 'ডাক্তার এখনো কোনো রোগী ডাকেননি। নিচে আগামী টোকেনগুলো দেখুন।'
                : 'Doctor has not called any patient yet. See upcoming tokens below.'}
            </p>
          </div>
        )}

        <NextUpList
          tokens={display.nextTokens}
          currentToken={display.currentToken}
          maxVisible={6}
          locale={locale}
        />
      </main>

      <footer className="px-6 py-4 border-t border-neutral-200 bg-white">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4 text-body-sm text-neutral-500">
            <span className="font-medium">{display.clinicName}</span>
            <span>|</span>
            <span>{display.doctorName}</span>
            <span>|</span>
            <span>{display.room}</span>
            <span>|</span>
            <span>{display.hours}</span>
          </div>

          <div className="flex items-center gap-4">
            <div className={`
              flex items-center gap-2 px-3 py-1.5 rounded-full text-caption font-medium
              ${display.isOnline ? 'bg-success/10 text-success' : 'bg-error/10 text-error animate-pulse-soft'}
            `}>
              {display.isOnline ? (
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

            {!display.isOnline && (
              <button
                onClick={handleManualRefresh}
                disabled={reconnecting}
                className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-warning/10 text-warning text-caption font-medium hover:bg-warning/20 transition-colors disabled:opacity-50"
              >
                <RotateCcw className={cn('h-4 w-4', reconnecting && 'animate-spin-slow')} />
                <span>{locale === 'bn' ? 'ম্যানুয়াল রিফ্রেশ' : 'Manual Refresh'}</span>
              </button>
            )}

            {!display.isOnline && display.lastSync && (
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-warning/10 text-warning text-caption font-medium animate-pulse-soft">
                <AlertCircle className="h-4 w-4" />
                <span>
                  {locale === 'bn' ? 'সিঙ্ক হিট' : 'Last sync'}:
                  {new Date(display.lastSync).toLocaleTimeString(locale === 'bn' ? 'bn-BD' : 'en-US', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}

// Keyboard shortcut: Press 'R' to refresh, 'F' for fullscreen
if (typeof window !== 'undefined') {
  window.addEventListener('keydown', (e) => {
    if (e.key === 'r' || e.key === 'R') {
      if (!e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        // Trigger refresh via store or custom event
        window.dispatchEvent(new CustomEvent('display:refresh'));
      }
    }
    if (e.key === 'f' || e.key === 'F') {
      if (!e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        if (!document.fullscreenElement) {
          document.documentElement.requestFullscreen().catch(() => {});
        } else {
          document.exitFullscreen().catch(() => {});
        }
      }
    }
  });
}