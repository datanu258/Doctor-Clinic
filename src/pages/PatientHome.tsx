import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Header } from '../components/layout/Header';
import { TokenCard } from '../components/composite/TokenCard';
import { TimerDisplay } from '../components/composite/TimerDisplay';
import { GeofenceBanner, GeofenceSuccess } from '../components/composite/GeofenceBanner';
import { OTPInput } from '../components/composite/OTPInput';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { ToastContainer } from '../components/ui/Toast';
import { MapPin, Clock, AlertCircle, CheckCircle, Loader2, RefreshCw, MapPinCheck } from 'lucide-react';
import { useQueueStore } from '../stores/queueStore';
import { api } from '../lib/api';
import { formatTime, toBengaliNumerals, getStatusLabel } from '../lib/utils';
import type { Patient, CheckInResponse, LocationData } from '../types';

export function PatientHome() {
  const navigate = useNavigate();
  const {
    currentPatient,
    setCurrentPatient,
    currentToken,
    timer,
    display,
    isOnline,
    locale,
    addToast,
    removeToast,
    saveOfflineData,
  } = useQueueStore();

  const [checkingIn, setCheckingIn] = useState(false);
  const [geofenceResult, setGeofenceResult] = useState<CheckInResponse | null>(null);
  const [showOTP, setShowOTP] = useState(false);
  const [otpValue, setOtpValue] = useState('');
  const [otpLoading, setOtpLoading] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  // Simulate geolocation check on mount
  useEffect(() => {
    if (!currentPatient || currentPatient.status !== 'BOOKED') return;
    // Auto-check location permission
    if ('geolocation' in navigator) {
      navigator.permissions.query({ name: 'geolocation' }).then((result) => {
        if (result.state === 'denied') {
          setLocationError('Location permission denied. Please enable in browser settings.');
        }
      });
    }
  }, [currentPatient]);

  const handleCheckIn = async () => {
    if (!currentPatient) return;

    setCheckingIn(true);
    setLocationError(null);

    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0,
        });
      });

      const { latitude, longitude, accuracy } = position.coords;

      const response = await api.geofencedCheckIn({
        token: currentPatient.token,
        latitude,
        longitude,
        accuracy,
      });

      setGeofenceResult(response);

      if (response.success) {
        setCurrentPatient({ ...currentPatient, status: response.status });
        addToast({
          type: 'success',
          title: locale === 'bn' ? 'চেক-ইন সফল' : 'Check-in Successful',
          message: locale === 'bn' ? 'আপনার টোকেন নিশ্চিত হয়েছে।' : 'Your token is confirmed.',
        });
        saveOfflineData();
      } else if (response.softFail) {
        // Show soft fail banner - user needs to confirm
      }
    } catch (error) {
      if (error instanceof GeolocationPositionError) {
        switch (error.code) {
          case error.PERMISSION_DENIED:
            setLocationError(locale === 'bn' ? 'লোকেশন অনুমতি দেয়া হয়নি। ব্রাউজার সেটিংস থেকে অন করুন।' : 'Location permission denied. Enable in browser settings.');
            break;
          case error.TIMEOUT:
            setLocationError(locale === 'bn' ? 'লোকেশন পাওয়া যায়নি। আবার চেষ্টা করুন।' : 'Location request timed out. Try again.');
            break;
          default:
            setLocationError(locale === 'bn' ? 'লোকেশন ত্রুটি। আবার চেষ্টা করুন।' : 'Location error. Try again.');
        }
      } else {
        setLocationError(locale === 'bn' ? 'চেক-ইন ব্যর্থ হয়েছে। আবার চেষ্টা করুন।' : 'Check-in failed. Try again.');
      }
    } finally {
      setCheckingIn(false);
    }
  };

  const handleOTPSubmit = async () => {
    if (!currentPatient || otpValue.length !== 4) return;

    setOtpLoading(true);
    try {
      const response = await api.manualCheckIn({
        token: currentPatient.token,
        otp: otpValue,
        receptionistId: 'patient-self',
      });

      if (response.success) {
        setCurrentPatient({ ...currentPatient, status: response.status });
        setShowOTP(false);
        setOtpValue('');
        addToast({
          type: 'success',
          title: locale === 'bn' ? 'চেক-ইন সফল' : 'Check-in Successful',
          message: locale === 'bn' ? 'ওটিপি দিয়ে যাচাই সম্পন্ন।' : 'OTP verification complete.',
        });
        saveOfflineData();
      } else {
        addToast({
          type: 'error',
          title: locale === 'bn' ? 'ভুল ওটিপি' : 'Invalid OTP',
          message: response.message,
        });
      }
    } catch (error) {
      addToast({
        type: 'error',
        title: locale === 'bn' ? 'ত্রুটি' : 'Error',
        message: locale === 'bn' ? 'ওটিপি যাচাই ব্যর্থ। আবার চেষ্টা করুন।' : 'OTP verification failed. Try again.',
      });
    } finally {
      setOtpLoading(false);
    }
  };

  const handleGeofenceConfirm = () => {
    if (geofenceResult?.softFail) {
      // User confirmed they're inside - retry check-in
      handleCheckIn();
    }
  };

  const handleGeofenceDismiss = () => {
    setGeofenceResult(null);
  };

  const handleShowOTP = () => {
    setShowOTP(true);
    setGeofenceResult(null);
  };

  // Estimate wait time based on queue position
  const estimatedWait = currentPatient?.estimatedWait ?? 0;

  return (
    <div className="min-h-screen bg-neutral-50">
      <Header title="ClinicQueue" userRole="patient" />

      <main className="container-app pb-20">
        {/* Offline Banner */}
        {!isOnline && (
          <div className="mb-4 p-3 bg-warning/10 border border-warning/30 rounded-lg flex items-center justify-between animate-slide-up" role="alert">
            <div className="flex items-center gap-2 text-warning">
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="1" y1="1" x2="23" y2="23" />
                <path d="M16.72 11.06A10.94 10.94 0 0 1 19 12.55" />
                <path d="M5 12.55a10.94 10.94 0 0 1 5.17-2.39" />
                <path d="M10.71 5.05A16 16 0 0 1 22.58 9" />
                <path d="M1.42 9a15.91 15.91 0 0 1 4.7-2.88" />
                <path d="M8.53 16.11a6 6 0 0 1 6.95 0" />
                <line x1="12" y1="20" x2="12.01" y2="20" />
              </svg>
              <span className="font-medium">{locale === 'bn' ? 'অফলাইন মোড' : 'Offline Mode'}</span>
            </div>
            <Button variant="ghost" size="sm" onClick={() => window.location.reload()}>
              <RefreshCw className="h-4 w-4" />
              <span>{locale === 'bn' ? 'রিফ্রেশ' : 'Refresh'}</span>
            </Button>
          </div>
        )}

        {/* Location Error */}
        {locationError && (
          <div className="mb-4 p-3 bg-error/10 border border-error/30 rounded-lg flex items-center gap-2 text-error animate-slide-up" role="alert">
            <AlertCircle className="h-5 w-5 shrink-0" />
            <span className="text-body-sm">{locationError}</span>
          </div>
        )}

        {/* Token Card */}
        {currentPatient ? (
          <TokenCard
            patient={currentPatient}
            onCheckIn={handleCheckIn}
            onCancel={() => {
              if (confirm(locale === 'bn' ? 'আপনি কি নিশ্চিতভাবে বাতিল করতে চান?' : 'Are you sure you want to cancel?')) {
                navigate('/cancelled');
              }
            }}
            onView={() => navigate('/history')}
            showActions={['BOOKED', 'CALLED'].includes(currentPatient.status)}
            locale={locale}
          />
        ) : (
          <Card className="text-center py-12">
            <div className="mx-auto mb-4 w-16 h-16 bg-neutral-100 rounded-full flex items-center justify-center">
              <MapPin className="h-8 w-8 text-neutral-400" />
            </div>
            <h2 className="text-h2 font-bold mb-2">{locale === 'bn' ? 'কোনো টোকেন নেই' : 'No Active Token'}</h2>
            <p className="text-body text-neutral-500 mb-6">
              {locale === 'bn' ? 'আপনার কাছে আজকের জন্য কোনো বুকিং নেই।' : 'You have no booking for today.'}
            </p>
            <Button variant="primary" size="lg" onClick={() => navigate('/booking')}>
              <MapPinCheck className="h-5 w-5" />
              {locale === 'bn' ? 'আপয়েন্টমেন্ট বুক করুন' : 'Book Appointment'}
            </Button>
          </Card>
        )}

        {/* Display Mirror - Live Timer */}
        {currentPatient && ['CALLED', 'CHECKED_IN'].includes(currentPatient.status) && (
          <Card className="mt-4" variant="hover">
            <div className="p-4">
              <h3 className="text-body font-semibold mb-3 flex items-center gap-2">
                <Clock className="h-5 w-5 text-primary" />
                {locale === 'bn' ? 'লাইভ ডিসপ্লে' : 'Live Display'}
              </h3>
              <TimerDisplay
                seconds={display.timerSeconds}
                maxSeconds={timer.maxSeconds}
                warningThreshold={timer.warningThreshold}
                isPaused={display.isPaused}
                isRunning={timer.isRunning}
                size="md"
                showProgress={true}
                showControls={false}
                locale={locale}
              />
              <p className="text-caption text-neutral-500 text-center mt-2">
                {locale === 'bn' ? 'এটি ক্লিনিকের ডিসপ্লের প্রতিবিম্ব' : 'This mirrors the clinic display'}
              </p>
            </div>
          </Card>
        )}

        {/* Quick Actions */}
        {currentPatient && (
          <div className="mt-4 grid grid-cols-3 gap-3">
            <Button variant="secondary" size="full" onClick={() => navigate('/history')}>
              <Clock className="h-5 w-5" />
              <span>{locale === 'bn' ? 'ইতিহাস' : 'History'}</span>
            </Button>
            <Button variant="secondary" size="full" onClick={() => navigate('/settings')}>
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="3" />
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
              </svg>
              <span>{locale === 'bn' ? 'সেটিংস' : 'Settings'}</span>
            </Button>
            <Button variant="ghost" size="full" onClick={() => navigate('/help')}>
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
                <line x1="12" y1="17" x2="12.01" y2="17" />
              </svg>
              <span>{locale === 'bn' ? 'সাহায্য' : 'Help'}</span>
            </Button>
          </div>
        )}

        {/* Clinic Info Footer */}
        <div className="mt-8 pt-6 border-t border-neutral-200 text-center">
          <p className="text-body-sm text-neutral-500 flex items-center justify-center gap-2">
            <MapPin className="h-4 w-4" />
            <span>Dr. P.K. Mahato Clinic</span>
          </p>
          <p className="text-body-sm text-neutral-500 flex items-center justify-center gap-2 mt-1">
            <Clock className="h-4 w-4" />
            <span>{locale === 'bn' ? 'সকাল ৮:০০ – দুপুর ৩:০০' : '8:00 AM – 3:00 PM'}</span>
          </p>
          <p className="text-caption text-neutral-400 mt-2">
            {locale === 'bn' ? 'দৈনিক সীমা: ২৫ জন রোগী' : 'Daily limit: 25 patients'}
          </p>
        </div>
      </main>

      {/* Modals */}
      {geofenceResult && (
        <GeofenceBanner
          distance={geofenceResult.distance || 0}
          accuracy={geofenceResult.distance || 0}
          allowed={geofenceResult.success}
          softFail={geofenceResult.softFail || false}
          loading={checkingIn}
          onConfirm={handleGeofenceConfirm}
          onDismiss={handleGeofenceDismiss}
          onRetry={handleCheckIn}
          locale={locale}
        />
      )}

      {geofenceResult?.success && (
        <GeofenceSuccess onClose={() => setGeofenceResult(null)} locale={locale} />
      )}

      {showOTP && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="card p-6 max-w-md w-full animate-slide-up">
            <div className="flex items-center gap-3 mb-4 text-primary">
              <MapPinCheck className="h-8 w-8 shrink-0" />
              <h3 className="text-h2 font-bold">{locale === 'bn' ? 'ওটিপি যাচাই' : 'OTP Verification'}</h3>
            </div>
            <p className="text-body text-neutral-600 mb-6">
              {locale === 'bn'
                ? 'রিসেপশনিস্ট থেকে ৪-সংখ্যার কোড নিন এবং নিচে লিখুন।'
                : 'Get 4-digit code from receptionist and enter below.'}
            </p>
            <OTPInput
              value={otpValue}
              onChange={setOtpValue}
              onSubmit={handleOTPSubmit}
              loading={otpLoading}
              autoFocus
              locale={locale}
            />
            <div className="mt-6 flex gap-3">
              <Button variant="secondary" size="full" onClick={() => setShowOTP(false)}>
                {locale === 'bn' ? 'বাতিল' : 'Cancel'}
              </Button>
            </div>
          </div>
        </div>
      )}

      <ToastContainer toasts={useQueueStore.getState().toasts} onClose={removeToast} />
    </div>
  );
}