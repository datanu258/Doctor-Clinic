import { useEffect, useState } from 'react';
import { Header } from '../components/layout/Header';
import { TokenCard } from '../components/composite/TokenCard';
import { TimerDisplay } from '../components/composite/TimerDisplay';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { ToastContainer } from '../components/ui/Toast';
import { CheckCircle, Pause, Play, AlertTriangle, Clock, Loader2, HeartPulse, FileText, User, AlertCircle } from 'lucide-react';
import { useQueueStore } from '../stores/queueStore';
import { api } from '../lib/api';
import { formatTime, getStatusLabel } from '../lib/utils';
import type { Patient, TokenStatus } from '../types';

export function DoctorPanel() {
  const {
    queue,
    currentToken,
    timer,
    setTimer,
    isOnline,
    setOnline,
    locale,
    addToast,
    removeToast,
  } = useQueueStore();

  const [currentPatient, setCurrentPatient] = useState<Patient | null>(null);
  const [patientHistory, setPatientHistory] = useState<Patient[]>([]);
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Load current queue state
    api.getQueueState().then((state) => {
      const activePatients = state.patients.filter((p) => !['COMPLETED', 'CANCELLED', 'NO_SHOW_CANCELLED'].includes(p.status));
      useQueueStore.getState().setQueue(activePatients);
      useQueueStore.getState().setCurrentToken(state.currentToken);
      useQueueStore.getState().setNextTokens(state.nextTokens);

      // Find current patient
      if (state.currentToken) {
        const patient = activePatients.find((p) => p.token === state.currentToken);
        if (patient) {
          setCurrentPatient(patient);
        }
      }
      setOnline(true);
    }).catch(() => setOnline(false));

    // Connect WebSocket
    api.connectSocket().then(() => {
      const unsubQueue = api.on(api.EVENTS.QUEUE_UPDATED, (data: any) => {
        const activePatients = data.patients.filter((p: Patient) => !['COMPLETED', 'CANCELLED', 'NO_SHOW_CANCELLED'].includes(p.status));
        useQueueStore.getState().setQueue(activePatients);
        useQueueStore.getState().setCurrentToken(data.currentToken);
        useQueueStore.getState().setNextTokens(data.nextTokens);

        if (data.currentToken) {
          const patient = activePatients.find((p) => p.token === data.currentToken);
          if (patient) setCurrentPatient(patient);
        }
      });
      const unsubTimer = api.on(api.EVENTS.TIMER_UPDATE, (data: any) => {
        useQueueStore.getState().setTimer(data);
      });
      const unsubTokenCalled = api.on(api.EVENTS.TOKEN_CALLED, (data: any) => {
        const patient = activePatients.find((p) => p.token === data.token);
        if (patient) {
          setCurrentPatient({ ...patient, status: 'CALLED', calledTime: new Date().toISOString() });
        }
      });
      const unsubOnline = api.on(api.EVENTS.ONLINE, () => setOnline(true));
      const unsubOffline = api.on(api.EVENTS.OFFLINE, () => setOnline(false));

      return () => {
        unsubQueue();
        unsubTimer();
        unsubTokenCalled();
        unsubOnline();
        unsubOffline();
      };
    });

    return () => api.disconnectSocket();
  }, []);

  const handleCallNext = async () => {
    setLoading(true);
    try {
      await api.callNextPatient();
      addToast({
        type: 'success',
        title: locale === 'bn' ? 'পরবর্তী রোগী ডাকানো হয়েছে' : 'Next Patient Called',
      });
    } catch {
      addToast({ type: 'error', title: locale === 'bn' ? 'ব্যর্থ' : 'Failed' });
    } finally {
      setLoading(false);
    }
  };

  const handleCheckIn = async () => {
    if (!currentPatient) return;
    try {
      // In real app, this would be automatic when patient enters
      await api.manualCheckIn({ token: currentPatient.token, otp: '', receptionistId: 'doctor' });
      setCurrentPatient({ ...currentPatient, status: 'CHECKED_IN', checkInTime: new Date().toISOString() });
      // Start timer
      useQueueStore.getState().startTimer(currentPatient.token, 30 * 60, 25 * 60);
      addToast({
        type: 'success',
        title: locale === 'bn' ? 'রোগী হাজির' : 'Patient Present',
        message: locale === 'bn' ? 'টাইমার শুরু হয়েছে' : 'Timer started',
      });
    } catch {
      addToast({ type: 'error', title: locale === 'bn' ? 'ব্যর্থ' : 'Failed' });
    }
  };

  const handlePause = async () => {
    if (!currentPatient) return;
    try {
      await api.pauseTimer(currentPatient.token);
      useQueueStore.getState().pauseTimer();
      addToast({
        type: 'warning',
        title: locale === 'bn' ? 'টাইমার থেমানো হয়েছে' : 'Timer Paused',
      });
    } catch {
      addToast({ type: 'error', title: locale === 'bn' ? 'ব্যর্থ' : 'Failed' });
    }
  };

  const handleResume = async () => {
    if (!currentPatient) return;
    try {
      await api.resumeTimer(currentPatient.token);
      useQueueStore.getState().resumeTimer();
      addToast({
        type: 'success',
        title: locale === 'bn' ? 'টাইমার চালু হয়েছে' : 'Timer Resumed',
      });
    } catch {
      addToast({ type: 'error', title: locale === 'bn' ? 'ব্যর্থ' : 'Failed' });
    }
  };

  const handleComplete = async () => {
    if (!currentPatient) return;
    setLoading(true);
    try {
      await api.completeConsultation(currentPatient.token);
      // Save to history
      setPatientHistory((prev) => [
        { ...currentPatient, status: 'COMPLETED', completedTime: new Date().toISOString(), notes, duration: timer.seconds / 60 },
        ...prev,
      ]);
      setCurrentPatient(null);
      setNotes('');
      useQueueStore.getState().resetTimer();
      addToast({
        type: 'success',
        title: locale === 'bn' ? 'পরামর্শ সম্পন্ন' : 'Consultation Complete',
      });
    } catch {
      addToast({ type: 'error', title: locale === 'bn' ? 'ব্যর্থ' : 'Failed' });
    } finally {
      setLoading(false);
    }
  };

  const statusOrder: TokenStatus[] = ['CALLED', 'CHECKED_IN', 'BOOKED', 'WAITLIST'];
  const sortedQueue = [...queue].sort((a, b) => {
    const aIdx = statusOrder.indexOf(a.status);
    const bIdx = statusOrder.indexOf(b.status);
    if (aIdx !== bIdx) return aIdx - bIdx;
    return a.token - b.token;
  });

  const isWarning = timer.seconds >= timer.warningThreshold && timer.seconds < timer.maxSeconds;
  const isExceeded = timer.seconds >= timer.maxSeconds;

  return (
    <div className="min-h-screen bg-neutral-50">
      <Header title="Doctor Panel" userRole="doctor" />

      <main className="container-app pb-8">
        {/* Header Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          <Card className="p-4">
            <p className="text-caption text-neutral-500">{locale === 'bn' ? 'আজকের রোগী' : 'Today\'s Patients'}</p>
            <p className="text-display-m font-bold text-primary">{queue.length + patientHistory.length}/25</p>
          </Card>
          <Card className="p-4">
            <p className="text-caption text-neutral-500">{locale === 'bn' ? 'হল wybor' : 'Completed'}</p>
            <p className="text-display-m font-bold text-success">{patientHistory.length}</p>
          </Card>
          <Card className="p-4">
            <p className="text-caption text-neutral-500">{locale === 'bn' ? 'অপেক্ষা' : 'Waiting'}</p>
            <p className="text-display-m font-bold text-warning">{queue.filter(p => p.status !== 'COMPLETED').length}</p>
          </Card>
          <Card className="p-4">
            <p className="text-caption text-neutral-500">{locale === 'bn' ? 'স্ট্যাটাস' : 'Status'}</p>
            <div className="flex items-center gap-2">
              <span className="text-display-m font-bold">{isOnline ? '🟢' : '🔴'}</span>
              <span className="text-body font-medium">{isOnline ? (locale === 'bn' ? 'آنলাইন' : 'Online') : (locale === 'bn' ? 'অফলাইন' : 'Offline')}</span>
            </div>
          </Card>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Left: Current Patient */}
          <div className="lg:col-span-2 space-y-4">
            {/* Current Patient Card */}
            {currentPatient ? (
              <Card className="p-6">
                <div className="flex items-start justify-between gap-4 mb-6">
                  <div className="flex items-center gap-4">
                    <div className="flex flex-col items-center bg-primary/10 text-primary rounded-xl px-6 py-3 min-w-[120px]">
                      <span className="text-caption text-neutral-500 uppercase">{locale === 'bn' ? 'টোকেন' : 'Token'}</span>
                      <span className="token-display text-display-xl font-bold">{currentPatient.token}</span>
                    </div>
                    <div>
                      <div className="flex items-center gap-3 mb-1">
                        <h2 className="text-h2 font-bold">{currentPatient.name}</h2>
                        <Badge variant={
                          currentPatient.status === 'BOOKED' || currentPatient.status === 'CHECKED_IN' ? 'success' :
                          currentPatient.status === 'CALLED' ? 'warning' : 'neutral'
                        }>
                          {getStatusLabel(currentPatient.status, locale)}
                        </Badge>
                      </div>
                      <div className="flex flex-wrap gap-4 text-body-sm text-neutral-500">
                        <span className="flex items-center gap-1"><User className="h-4 w-4" /> #{currentPatient.token}</span>
                        <span className="flex items-center gap-1"><FileText className="h-4 w-4" /> {currentPatient.phone}</span>
                        {currentPatient.estimatedWait && (
                          <span className="flex items-center gap-1"><Clock className="h-4 w-4" /> {locale === 'bn' ? 'অপেক্ষা' : 'Wait'}: {currentPatient.estimatedWait} min</span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {currentPatient.status === 'CALLED' && (
                      <Button variant="success" size="lg" onClick={handleCheckIn} loading={loading}>
                        <CheckCircle className="h-5 w-5" />
                        <span>{locale === 'bn' ? 'রোগী হাজির' : 'Patient Here'}</span>
                      </Button>
                    )}
                    {currentPatient.status === 'BOOKED' && (
                      <Button variant="primary" size="lg" onClick={handleCallNext} loading={loading}>
                        <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                        </svg>
                        <span>{locale === 'bn' ? 'ডাকুন' : 'Call'}</span>
                      </Button>
                    )}
                  </div>
                </div>

                {/* Patient History */}
                {currentPatient.history && currentPatient.history.length > 0 && (
                  <div className="mb-6 p-4 bg-neutral-50 rounded-lg">
                    <h3 className="text-body font-semibold mb-3 flex items-center gap-2">
                      <HeartPulse className="h-5 w-5 text-primary" />
                      {locale === 'bn' ? 'রোগী ইতিহাস' : 'Patient History'}
                    </h3>
                    <div className="space-y-2 max-h-48 overflow-y-auto">
                      {currentPatient.history.slice(0, 5).map((h, i) => (
                        <div key={i} className="flex items-center justify-between p-2 bg-white rounded border">
                          <span className="text-body-sm">{formatDate(h.date)}</span>
                          <Badge variant="neutral">#{h.token}</Badge>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Notes */}
                <div className="mb-6">
                  <label className="label">{locale === 'bn' ? 'পরামর্শ নোট' : 'Consultation Notes'}</label>
                  <textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder={locale === 'bn' ? 'নোট লিখুন...' : 'Enter notes...'}
                    className="input min-h-[100px] resize-y font-sans"
                    rows={4}
                  />
                </div>

                {/* Timer Section */}
                <div className="border-t border-neutral-200 pt-6">
                  <TimerDisplay
                    seconds={timer.seconds}
                    maxSeconds={timer.maxSeconds}
                    warningThreshold={timer.warningThreshold}
                    isPaused={timer.isPaused}
                    isRunning={timer.isRunning}
                    size="lg"
                    showProgress={true}
                    showControls={true}
                    onPause={handlePause}
                    onResume={handleResume}
                    locale={locale}
                  />

                  {(isWarning || isExceeded) && (
                    <div className="mt-4 p-3 rounded-lg flex items-center gap-3"
                      style={{
                        backgroundColor: isExceeded ? 'rgba(220, 38, 38, 0.1)' : 'rgba(217, 119, 6, 0.1)',
                        borderColor: isExceeded ? 'rgba(220, 38, 38, 0.3)' : 'rgba(217, 119, 6, 0.3)',
                        borderWidth: '1px',
                      }}
                    >
                      {isExceeded ? (
                        <>
                          <AlertTriangle className="h-6 w-6 text-error shrink-0" />
                          <div>
                            <p className="font-semibold text-error">{locale === 'bn' ? 'সীমা অতিক্রম!' : 'Time Limit Exceeded!'}</p>
                            <p className="text-body-sm text-neutral-600">{locale === 'bn' ? '৩০ মিনিট পার হয়েছে। দয়া করে পরামর্শ সমাপ্তি করুন।' : '30 minutes exceeded. Please complete consultation.'}</p>
                          </div>
                        </>
                      ) : (
                        <>
                          <AlertTriangle className="h-6 w-6 text-warning shrink-0" />
                          <div>
                            <p className="font-semibold text-warning">{locale === 'bn' ? 'সতর্কতা: ২৫ মিনিট' : 'Warning: 25 Minutes'}</p>
                            <p className="text-body-sm text-neutral-600">{locale === 'bn' ? 'শেষ ৫ মিনিট বাকি।' : 'Last 5 minutes remaining.'}</p>
                          </div>
                        </>
                      )}
                    </div>
                  )}

                  {timer.isPaused && (
                    <div className="mt-4 p-3 rounded-lg bg-warning/10 border border-warning/30 flex items-center gap-3">
                      <Pause className="h-6 w-6 text-warning shrink-0" />
                      <div>
                        <p className="font-semibold text-warning">{locale === 'bn' ? 'টাইমার থেমে আছে' : 'Timer Paused'}</p>
                        <p className="text-body-sm text-neutral-600">{locale === 'bn' ? 'চালু করতে "চালু করুন" চাপুন।' : 'Press "Resume" to continue.'}</p>
                      </div>
                    </div>
                  )}

                  {/* Complete Button */}
                  {currentPatient.status === 'CHECKED_IN' && (
                    <Button
                      variant="primary"
                      size="lg"
                      className="w-full mt-4"
                      onClick={handleComplete}
                      loading={loading}
                    >
                      <CheckCircle className="h-5 w-5" />
                      <span>{locale === 'bn' ? 'পরামর্শ সমাপ্তি' : 'Complete Consultation'}</span>
                    </Button>
                  )}
                </div>
              </Card>
            ) : (
              <Card className="p-12 text-center">
                <div className="mx-auto mb-4 w-20 h-20 bg-neutral-100 rounded-full flex items-center justify-center">
                  <HeartPulse className="h-10 w-10 text-neutral-400" />
                </div>
                <h2 className="text-h2 font-bold mb-2">{locale === 'bn' ? 'কোনো রোগী নেই' : 'No Current Patient'}</h2>
                <p className="text-body text-neutral-500 mb-6 max-w-md mx-auto">
                  {locale === 'bn'
                    ? 'এখন কোনো রোগী চেক-ইন করা নেই। "পরবর্তী রোগী ডাকুন" চাপুন।'
                    : 'No patient checked in yet. Press "Call Next Patient" to begin.'}
                </p>
                <Button variant="primary" size="xl" onClick={handleCallNext} loading={loading}>
                  <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                  </svg>
                  <span className="text-body-lg">{locale === 'bn' ? 'পরবর্তী রোগী ডাকুন' : 'Call Next Patient'}</span>
                </Button>
              </Card>
            )}

            {/* Queue Overview */}
            <Card className="p-4">
              <h3 className="text-body-lg font-semibold mb-4 flex items-center gap-2">
                <Clock className="h-5 w-5 text-primary" />
                {locale === 'bn' ? 'কিউ ওভারভিউ' : 'Queue Overview'}
              </h3>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {sortedQueue.length === 0 ? (
                  <p className="text-center text-neutral-500 py-8">{locale === 'bn' ? 'কিউ খালি' : 'Queue is empty'}</p>
                ) : (
                  sortedQueue.slice(0, 10).map((patient) => (
                    <TokenCard key={patient.id} patient={patient} compact locale={locale} />
                  ))
                )}
              </div>
            </Card>
          </div>

          {/* Right: Timer & History */}
          <div className="space-y-4">
            {/* Timer Card */}
            <Card className="p-4 sticky top-24" style={{ maxHeight: 'calc(100vh - 120px)', overflow: 'auto' }}>
              <h3 className="text-body-lg font-semibold mb-4 flex items-center gap-2">
                <Clock className="h-5 w-5 text-primary" />
                {locale === 'bn' ? 'কনসালটেশন টাইমার' : 'Consultation Timer'}
              </h3>
              <TimerDisplay
                seconds={timer.seconds}
                maxSeconds={timer.maxSeconds}
                warningThreshold={timer.warningThreshold}
                isPaused={timer.isPaused}
                isRunning={timer.isRunning}
                size="md"
                showProgress={true}
                showControls={true}
                onPause={handlePause}
                onResume={handleResume}
                locale={locale}
              />
              <div className="mt-4 space-y-2 text-body-sm text-neutral-600">
                <div className="flex justify-between">
                  <span>{locale === 'bn' ? 'ব velocidad' : 'Elapsed'}</span>
                  <span className="font-mono font-semibold">{formatTime(timer.seconds)}</span>
                </div>
                <div className="flex justify-between">
                  <span>{locale === 'bn' ? 'সীমা' : 'Limit'}</span>
                  <span className="font-mono font-semibold">{formatTime(timer.maxSeconds)}</span>
                </div>
                <div className="flex justify-between">
                  <span>{locale === 'bn' ? 'সতর্কতা' : 'Warning'}</span>
                  <span className="font-mono font-semibold">{formatTime(timer.warningThreshold)}</span>
                </div>
              </div>
            </Card>

            {/* History */}
            <Card className="p-4">
              <h3 className="text-body-lg font-semibold mb-4 flex items-center gap-2">
                <HeartPulse className="h-5 w-5 text-primary" />
                {locale === 'bn' ? 'আজকের ইতিহাস' : 'Today\'s History'}
              </h3>
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {patientHistory.length === 0 ? (
                  <p className="text-center text-neutral-500 py-8">{locale === 'bn' ? 'এখনো কোনো ইতিহাস নেই' : 'No history yet'}</p>
                ) : (
                  patientHistory.map((patient, i) => (
                    <div key={i} className="p-3 bg-neutral-50 rounded-lg border border-neutral-100">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-medium">{patient.name}</span>
                        <Badge variant="neutral">#{patient.token}</Badge>
                      </div>
                      <div className="flex gap-4 text-body-sm text-neutral-500">
                        <span>{formatTime(patient.duration || 0)}</span>
                        <span>{formatDateTime(patient.completedTime || patient.checkInTime || '')}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </Card>
          </div>
        </div>
      </main>

      <ToastContainer toasts={useQueueStore.getState().toasts} onClose={removeToast} />
    </div>
  );
}

// Helper functions
function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

function formatDateTime(isoString: string): string {
  try {
    const date = new Date(isoString);
    return date.toLocaleTimeString('bn-BD', { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '—';
  }
}

function formatDate(isoString: string): string {
  try {
    const date = new Date(isoString);
    return date.toLocaleDateString('bn-BD', { day: '2-digit', month: 'short' });
  } catch {
    return '—';
  }
}