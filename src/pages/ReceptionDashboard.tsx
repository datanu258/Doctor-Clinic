import { useEffect, useState } from 'react';
import { Header } from '../components/layout/Header';
import { PatientSearch } from '../components/composite/PatientSearch';
import { TokenCard } from '../components/composite/TokenCard';
import { DisplayHeader } from '../components/composite/DisplayHeader';
import { TimerDisplay } from '../components/composite/TimerDisplay';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { ToastContainer } from '../components/ui/Toast';
import { Input } from '../components/ui/Input';
import { Plus, Search, Printer, RefreshCw, AlertCircle, MoreVertical, CheckCircle, Clock, UserPlus, ChevronDown } from 'lucide-react';
import { useQueueStore } from '../stores/queueStore';
import { api } from '../lib/api';
import { formatTime, getStatusLabel, toBengaliNumerals } from '../lib/utils';
import type { Patient, TokenStatus } from '../types';

export function ReceptionDashboard() {
  const {
    queue,
    waitlist,
    currentToken,
    nextTokens,
    clinicStatus,
    setClinicStatus,
    totalBooked,
    totalWaitlist,
    timer,
    display,
    setDisplay,
    isOnline,
    setOnline,
    locale,
    addToast,
    removeToast,
    syncDisplayFromQueue,
  } = useQueueStore();

  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [showWalkInModal, setShowWalkInModal] = useState(false);
  const [walkInName, setWalkInName] = useState('');
  const [extendingToken, setExtendingToken] = useState<number | null>(null);
  const [extendMinutes, setExtendMinutes] = useState(15);
  const [manualRefreshing, setManualRefreshing] = useState(false);

  useEffect(() => {
    // Load initial data
    api.getQueueState().then((state) => {
      const activePatients = state.patients.filter((p) => !['COMPLETED', 'CANCELLED', 'NO_SHOW_CANCELLED'].includes(p.status));
      const waitingPatients = state.patients.filter((p) => p.status === 'WAITLIST');

      useQueueStore.getState().setQueue(activePatients);
      useQueueStore.getState().setWaitlist(waitingPatients);
      useQueueStore.getState().setCurrentToken(state.currentToken);
      useQueueStore.getState().setNextTokens(state.nextTokens);
      useQueueStore.getState().setClinicStatus(state.clinicStatus);
      useQueueStore.getState().setTotals(state.totalBooked, state.totalWaitlist);
      useQueueStore.getState().setLastUpdated(state.lastUpdated);
      useQueueStore.getState().syncDisplayFromQueue();
      setOnline(true);
    }).catch(() => {
      setOnline(false);
      addToast({
        type: 'error',
        title: locale === 'bn' ? 'সার্ভার সংযোগ ব্যর্থ' : 'Server Connection Failed',
        message: locale === 'bn' ? 'কিউ ডেটা লোড করা যায়নি।' : 'Failed to load queue data.',
      });
    });

    // Connect WebSocket
    api.connectSocket().then(() => {
      const unsubQueue = api.on(api.EVENTS.QUEUE_UPDATED, (data: any) => {
        const activePatients = data.patients.filter((p: Patient) => !['COMPLETED', 'CANCELLED', 'NO_SHOW_CANCELLED'].includes(p.status));
        const waitingPatients = data.patients.filter((p: Patient) => p.status === 'WAITLIST');
        useQueueStore.getState().setQueue(activePatients);
        useQueueStore.getState().setWaitlist(waitingPatients);
        useQueueStore.getState().setCurrentToken(data.currentToken);
        useQueueStore.getState().setNextTokens(data.nextTokens);
        useQueueStore.getState().setClinicStatus(data.clinicStatus);
        useQueueStore.getState().setTotals(data.totalBooked, data.totalWaitlist);
        useQueueStore.getState().setLastUpdated(data.lastUpdated);
        useQueueStore.getState().syncDisplayFromQueue();
      });
      const unsubTimer = api.on(api.EVENTS.TIMER_UPDATE, (data: any) => {
        useQueueStore.getState().setTimer(data);
      });
      const unsubOnline = api.on(api.EVENTS.ONLINE, () => setOnline(true));
      const unsubOffline = api.on(api.EVENTS.OFFLINE, () => setOnline(false));

      return () => {
        unsubQueue();
        unsubTimer();
        unsubOnline();
        unsubOffline();
      };
    });

    return () => {
      api.disconnectSocket();
    };
  }, [addToast, setOnline, locale]);

  const handleCheckIn = async (token: number) => {
    try {
      await api.manualCheckIn({ token, otp: '', receptionistId: 'reception' });
      addToast({
        type: 'success',
        title: locale === 'bn' ? 'চেক-ইন সফল' : 'Check-in Successful',
        message: `Token #${token} ${locale === 'bn' ? 'চেক-ইন করা হয়েছে' : 'checked in'}`,
      });
      setSelectedPatient(null);
    } catch (error) {
      addToast({
        type: 'error',
        title: locale === 'bn' ? 'চেক-ইন ব্যর্থ' : 'Check-in Failed',
      });
    }
  };

  const handleExtend = async (token: number) => {
    if (extendingToken !== token) {
      setExtendingToken(token);
      return;
    }
    try {
      await api.extendCheckIn(token, extendMinutes);
      addToast({
        type: 'success',
        title: locale === 'bn' ? 'সময় বড়ানো হয়েছে' : 'Time Extended',
        message: `Token #${token} +${extendMinutes} ${locale === 'bn' ? 'মিনিট' : 'min'}`,
      });
      setExtendingToken(null);
    } catch {
      addToast({ type: 'error', title: locale === 'bn' ? 'ব্যর্থ' : 'Failed' });
    }
  };

  const handleCallNext = async () => {
    try {
      await api.callNextPatient();
      addToast({
        type: 'success',
        title: locale === 'bn' ? 'পরবর্তী রোগী ডাকানো হয়েছে' : 'Next Patient Called',
      });
    } catch {
      addToast({ type: 'error', title: locale === 'bn' ? 'ব্যর্থ' : 'Failed' });
    }
  };

  const handleComplete = async (token: number) => {
    try {
      await api.completeConsultation(token);
      addToast({
        type: 'success',
        title: locale === 'bn' ? 'পরামর্শ সম্পন্ন' : 'Consultation Complete',
      });
    } catch {
      addToast({ type: 'error', title: locale === 'bn' ? 'ব্যর্থ' : 'Failed' });
    }
  };

  const handleWalkIn = async () => {
    if (!walkInName.trim()) return;
    try {
      await api.addWalkIn(walkInName.trim());
      setShowWalkInModal(false);
      setWalkInName('');
      addToast({
        type: 'success',
        title: locale === 'bn' ? 'ওক-ইন যোগ হয়েছে' : 'Walk-in Added',
      });
    } catch {
      addToast({ type: 'error', title: locale === 'bn' ? 'ব্যর্থ' : 'Failed' });
    }
  };

  const handleRefresh = async () => {
    setManualRefreshing(true);
    try {
      const state = await api.getQueueState();
      const activePatients = state.patients.filter((p) => !['COMPLETED', 'CANCELLED', 'NO_SHOW_CANCELLED'].includes(p.status));
      const waitingPatients = state.patients.filter((p) => p.status === 'WAITLIST');
      useQueueStore.getState().setQueue(activePatients);
      useQueueStore.getState().setWaitlist(waitingPatients);
      useQueueStore.getState().setCurrentToken(state.currentToken);
      useQueueStore.getState().setNextTokens(state.nextTokens);
      addToast({ type: 'success', title: locale === 'bn' ? 'রিফ্রেশ সম্পন্ন' : 'Refreshed' });
    } catch {
      addToast({ type: 'error', title: locale === 'bn' ? 'রিফ্রেশ ব্যর্থ' : 'Refresh Failed' });
    } finally {
      setManualRefreshing(false);
    }
  };

  const handleDisplayRefresh = async () => {
    try {
      await api.refreshDisplay();
      addToast({ type: 'success', title: locale === 'bn' ? 'ডিসপ্লে রিফ্রেশ' : 'Display Refreshed' });
    } catch {
      addToast({ type: 'error', title: locale === 'bn' ? 'ডিসপ্লে রিফ্রেশ ব্যর্থ' : 'Display Refresh Failed' });
    }
  };

  const statusOrder: TokenStatus[] = ['CALLED', 'CHECKED_IN', 'BOOKED', 'WAITLIST'];
  const sortedQueue = [...queue].sort((a, b) => {
    const aIdx = statusOrder.indexOf(a.status);
    const bIdx = statusOrder.indexOf(b.status);
    if (aIdx !== bIdx) return aIdx - bIdx;
    return a.token - b.token;
  });

  return (
    <div className="min-h-screen bg-neutral-50">
      <Header title="Reception Dashboard" userRole="receptionist" />

      <div className="container-app pb-8">
        {/* Stats Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          <Card className="p-4">
            <p className="text-caption text-neutral-500">{locale === 'bn' ? 'আজকের বুকিং' : 'Today\'s Bookings'}</p>
            <p className="text-display-m font-bold text-primary">{totalBooked}/25</p>
          </Card>
          <Card className="p-4">
            <p className="text-caption text-neutral-500">{locale === 'bn' ? 'অপেক্ষাকুল' : 'Waitlist'}</p>
            <p className="text-display-m font-bold text-warning">{totalWaitlist}</p>
          </Card>
          <Card className="p-4">
            <p className="text-caption text-neutral-500">{locale === 'bn' ? 'বর্তমান টোকেন' : 'Current Token'}</p>
            <p className="text-display-m font-bold text-primary">{currentToken ?? '—'}</p>
          </Card>
          <Card className="p-4">
            <p className="text-caption text-neutral-500">{locale === 'bn' ? 'ডিসপ্লে' : 'Display'}</p>
            <div className="flex items-center gap-2">
              <span className="text-display-m font-bold">{isOnline ? '🟢' : '🔴'}</span>
              <span className="text-body font-medium">{isOnline ? (locale === 'bn' ? 'آنলাইন' : 'Online') : (locale === 'bn' ? 'অফলাইন' : 'Offline')}</span>
            </div>
          </Card>
        </div>

        {/* Main Content */}
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Left: Queue List */}
          <div className="lg:col-span-2 space-y-4">
            {/* Search & Actions */}
            <Card className="p-4">
              <div className="flex flex-col sm:flex-row gap-4 mb-4">
                <PatientSearch
                  onSelect={setSelectedPatient}
                  recentPatients={queue.slice(0, 5)}
                  locale={locale}
                />
                <div className="flex gap-2 shrink-0">
                  <Button variant="primary" onClick={() => setShowWalkInModal(true)}>
                    <UserPlus className="h-4 w-4" />
                    <span>{locale === 'bn' ? 'ওক-ইন' : 'Walk-in'}</span>
                  </Button>
                  <Button variant="secondary" onClick={handleRefresh} loading={manualRefreshing}>
                    <RefreshCw className={cn('h-4 w-4', manualRefreshing && 'animate-spin-slow')} />
                    <span>{locale === 'bn' ? 'রিফ্রেশ' : 'Refresh'}</span>
                  </Button>
                </div>
              </div>

              {/* Selected Patient Actions */}
              {selectedPatient && (
                <div className="p-4 bg-primary/5 rounded-lg border border-primary/20 animate-slide-up">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-body-lg font-semibold">
                      {selectedPatient.name} <span className="font-normal text-primary">(#{selectedPatient.token})</span>
                    </h3>
                    <button onClick={() => setSelectedPatient(null)} className="text-neutral-400 hover:text-neutral-600">
                      <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {selectedPatient.status === 'BOOKED' && (
                      <Button variant="primary" size="sm" onClick={() => handleCheckIn(selectedPatient.token)}>
                        <CheckCircle className="h-4 w-4" />
                        {locale === 'bn' ? 'চেক-ইন' : 'Check In'}
                      </Button>
                    )}
                    {selectedPatient.status === 'CALLED' && (
                      <Button variant="success" size="sm" onClick={() => handleCheckIn(selectedPatient.token)}>
                        <CheckCircle className="h-4 w-4" />
                        {locale === 'bn' ? 'হাজির' : 'Present'}
                      </Button>
                    )}
                    {['BOOKED', 'CALLED'].includes(selectedPatient.status) && (
                      <>
                        <Button variant="secondary" size="sm" onClick={() => setExtendingToken(selectedPatient.token)}>
                          <Clock className="h-4 w-4" />
                          {locale === 'bn' ? 'সময় বড়ান' : 'Extend'}
                        </Button>
                        <Button variant="destructive" size="sm" onClick={() => { if (confirm('Cancel?')) handleCheckIn(selectedPatient.token); }}>
                          <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                          {locale === 'bn' ? 'বাতিল' : 'Cancel'}
                        </Button>
                      </>
                    )}
                  </div>
                  {extendingToken === selectedPatient.token && (
                    <div className="mt-3 flex items-center gap-2">
                      <select value={extendMinutes} onChange={(e) => setExtendMinutes(Number(e.target.value))} className="input w-auto">
                        <option value={15}>15 min</option>
                        <option value={30}>30 min</option>
                        <option value={60}>60 min</option>
                      </select>
                      <Button variant="primary" size="sm" onClick={() => handleExtend(selectedPatient.token)}>
                        {locale === 'bn' ? 'লাগু করুন' : 'Apply'}
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => setExtendingToken(null)}>{locale === 'bn' ? 'বাতিল' : 'Cancel'}</Button>
                    </div>
                  )}
                </div>
              )}

              {/* Queue Table */}
              <div className="overflow-x-auto">
                <table className="w-full" role="table">
                  <thead>
                    <tr className="border-b border-neutral-200">
                      <th className="text-left p-3 text-caption font-semibold text-neutral-500 uppercase tracking-wider">{locale === 'bn' ? 'টোকেন' : 'Token'}</th>
                      <th className="text-left p-3 text-caption font-semibold text-neutral-500 uppercase tracking-wider">{locale === 'bn' ? 'নাম' : 'Name'}</th>
                      <th className="text-left p-3 text-caption font-semibold text-neutral-500 uppercase tracking-wider hidden sm:table-cell">{locale === 'bn' ? 'ফোন' : 'Phone'}</th>
                      <th className="text-left p-3 text-caption font-semibold text-neutral-500 uppercase tracking-wider">{locale === 'bn' ? 'স্ট্যাটাস' : 'Status'}</th>
                      <th className="text-left p-3 text-caption font-semibold text-neutral-500 uppercase tracking-wider hidden md:table-cell">{locale === 'bn' ? 'অপেক্ষা' : 'Wait'}</th>
                      <th className="text-right p-3 text-caption font-semibold text-neutral-500 uppercase tracking-wider">{locale === 'bn' ? 'ক্রিয়া' : 'Actions'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {sortedQueue.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="text-center py-8 text-neutral-500">
                          {locale === 'bn' ? 'কিউ খালি' : 'Queue is empty'}
                        </td>
                      </tr>
                    ) : (
                      sortedQueue.map((patient) => (
                        <tr key={patient.id} className={patient.status === 'CALLED' ? 'bg-primary/5' : ''}>
                          <td className="p-3 token-display text-h2 font-bold text-primary">{patient.token}</td>
                          <td className="p-3 font-medium">{patient.name}</td>
                          <td className="p-3 text-body-sm text-neutral-500 hidden sm:table-cell">{patient.phone}</td>
                          <td className="p-3">
                            <Badge variant={
                              patient.status === 'BOOKED' || patient.status === 'CHECKED_IN' ? 'success' :
                              patient.status === 'CALLED' || patient.status === 'WAITLIST' ? 'warning' :
                              patient.status === 'COMPLETED' ? 'neutral' : 'error'
                            }>
                              {getStatusLabel(patient.status, locale)}
                            </Badge>
                          </td>
                          <td className="p-3 text-body-sm text-neutral-500 hidden md:table-cell">
                            {patient.estimatedWait ? `${patient.estimatedWait} min` : '—'}
                          </td>
                          <td className="p-3 text-right">
                            <div className="flex items-center justify-end gap-1">
                              {patient.status === 'BOOKED' && (
                                <Button variant="primary" size="sm" onClick={() => handleCheckIn(patient.token)}>
                                  {locale === 'bn' ? 'চেক-ইন' : 'Check In'}
                                </Button>
                              )}
                              {patient.status === 'CALLED' && (
                                <Button variant="success" size="sm" onClick={() => handleCheckIn(patient.token)}>
                                  {locale === 'bn' ? 'হাজির' : 'Present'}
                                </Button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>

                {waitlist.length > 0 && (
                  <div className="mt-4 pt-4 border-t border-neutral-200">
                    <h4 className="text-body-sm font-semibold text-neutral-500 mb-3 flex items-center gap-2">
                      <Clock className="h-4 w-4" />
                      {locale === 'bn' ? 'অপেক্ষাকুল তালিকা' : 'Waitlist'}
                    </h4>
                    <div className="flex flex-col gap-2">
                      {waitlist.map((patient) => (
                        <TokenCard key={patient.id} patient={patient} compact locale={locale} />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </Card>
          </div>

          {/* Right: Display Preview & Controls */}
          <div className="space-y-4">
            {/* Display Preview */}
            <Card className="p-4">
              <h3 className="text-body-lg font-semibold mb-4 flex items-center gap-2">
                <svg className="h-5 w-5 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="2" y="3" width="20" height="14" rx="2" />
                  <path d="M8 21h8" />
                  <path d="M12 17v4" />
                </svg>
                {locale === 'bn' ? 'ডিসপ্লে প্রিভিউ' : 'Display Preview'}
              </h3>
              <DisplayHeader
                currentToken={display.currentToken}
                timerSeconds={display.timerSeconds}
                isPaused={display.isPaused}
                maxSeconds={timer.maxSeconds}
                warningThreshold={timer.warningThreshold}
                isRunning={timer.isRunning}
                status={display.currentToken ? 'CALLED' : null}
                isOnline={isOnline}
                lastSync={display.lastSync}
                locale={locale}
              />
              <NextUpList tokens={nextTokens} currentToken={currentToken} maxVisible={4} locale={locale} />
            </Card>

            {/* Doctor Controls */}
            <Card className="p-4">
              <h3 className="text-body-lg font-semibold mb-4 flex items-center gap-2">
                <svg className="h-5 w-5 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                </svg>
                {locale === 'bn' ? 'ডাক্তার কন্ট্রোল' : 'Doctor Controls'}
              </h3>
              <div className="space-y-3">
                <Button variant="primary" size="lg" className="w-full" onClick={handleCallNext}>
                  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                  </svg>
                  <span className="text-body-lg">{locale === 'bn' ? 'পরবর্তী রোগী ডাকুন' : 'Call Next Patient'}</span>
                </Button>
                <Button variant="secondary" size="md" className="w-full" onClick={handleDisplayRefresh}>
                  <RefreshCw className="h-4 w-4" />
                  <span>{locale === 'bn' ? 'ডিসপ্লে রিফ্রেশ' : 'Refresh Display'}</span>
                </Button>
              </div>
            </Card>

            {/* Timer Status */}
            {timer.isRunning && (
              <Card className="p-4">
                <h3 className="text-body-lg font-semibold mb-3">{locale === 'bn' ? 'লাইভ টাইমার' : 'Live Timer'}</h3>
                <TimerDisplay
                  seconds={timer.seconds}
                  maxSeconds={timer.maxSeconds}
                  warningThreshold={timer.warningThreshold}
                  isPaused={timer.isPaused}
                  isRunning={timer.isRunning}
                  size="md"
                  showProgress={true}
                  showControls={true}
                  onPause={() => api.pauseTimer(timer.token!)}
                  onResume={() => api.resumeTimer(timer.token!)}
                  locale={locale}
                />
              </Card>
            )}

            {/* Clinic Status */}
            <Card className="p-4">
              <h3 className="text-body-lg font-semibold mb-3">{locale === 'bn' ? 'ক্লিনিক স্ট্যাটাস' : 'Clinic Status'}</h3>
              <select
                value={clinicStatus}
                onChange={(e) => setClinicStatus(e.target.value as 'OPEN' | 'CLOSING_SOON' | 'CLOSED')}
                className="input"
              >
                <option value="OPEN">{locale === 'bn' ? 'খোলা' : 'Open'}</option>
                <option value="CLOSING_SOON">{locale === 'bn' ? 'বন্ধ হওয়ার সোময়' : 'Closing Soon'}</option>
                <option value="CLOSED">{locale === 'bn' ? 'বন্ধ' : 'Closed'}</option>
              </select>
            </Card>
          </div>
        </div>
      </div>

      {/* Walk-in Modal */}
      {showWalkInModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="card p-6 max-w-md w-full animate-slide-up">
            <h3 className="text-h2 font-bold mb-4">{locale === 'bn' ? 'ওক-ইন রোগী যোগ করুন' : 'Add Walk-in Patient'}</h3>
            <Input
              label={locale === 'bn' ? 'রোগীর নাম' : 'Patient Name'}
              value={walkInName}
              onChange={(e) => setWalkInName(e.target.value)}
              placeholder={locale === 'bn' ? 'নাম লিখুন' : 'Enter name'}
              autoFocus
            />
            <div className="mt-6 flex gap-3">
              <Button variant="secondary" size="full" onClick={() => { setShowWalkInModal(false); setWalkInName(''); }}>
                {locale === 'bn' ? 'বাতিল' : 'Cancel'}
              </Button>
              <Button variant="primary" size="full" onClick={handleWalkIn}>
                {locale === 'bn' ? 'যোগ করুন' : 'Add'}
              </Button>
            </div>
          </div>
        </div>
      )}

      <ToastContainer toasts={useQueueStore.getState().toasts} onClose={removeToast} />
    </div>
  );
}