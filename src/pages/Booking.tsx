import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Header } from '../components/layout/Header';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Card } from '../components/ui/Card';
import { ToastContainer } from '../components/ui/Toast';
import { Loader2, CheckCircle, AlertCircle, Phone, Clock, MapPin } from 'lucide-react';
import { useQueueStore } from '../stores/queueStore';
import { api } from '../lib/api';
import { addToast } from '../stores/queueStore';

export function Booking() {
  const navigate = useNavigate();
  const { locale, setCurrentPatient } = useQueueStore();

  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [bookingData, setBookingData] = useState<{ token: number; estimatedWait: number } | null>(null);

  const validatePhone = (value: string): boolean => {
    // Indian phone number: 10 digits
    return /^\d{10}$/.test(value);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess(false);

    if (!validatePhone(phone)) {
      setError(locale === 'bn' ? 'সঠিক ১০ সংখ্যার ফোন নম্বর দিন' : 'Enter a valid 10-digit phone number');
      return;
    }

    setLoading(true);
    try {
      const response = await api.createBooking({ phone });
      if (response.success && response.token) {
        setBookingData({ token: response.token, estimatedWait: response.estimatedWait || 0 });
        setSuccess(true);
        setCurrentPatient({
          id: `patient-${response.token}`,
          name: '',
          phone,
          token: response.token,
          status: response.status || 'BOOKED',
          bookingTime: new Date().toISOString(),
          estimatedWait: response.estimatedWait,
        } as any);
        addToast({
          type: 'success',
          title: locale === 'bn' ? 'বুকিং সফল' : 'Booking Successful',
          message: locale === 'bn' ? `আপনার টোকেন: #${response.token}` : `Your token: #${response.token}`,
        });
        setTimeout(() => {
          navigate('/');
        }, 2000);
      } else if (response.waitlistPosition) {
        setError(locale === 'bn' ? `স্লট পূর্ণ। অপেক্ষাকুল পজিশন: ${response.waitlistPosition}` : `Slots full. Waitlist position: ${response.waitlistPosition}`);
      } else {
        setError(response.message || (locale === 'bn' ? 'বুকিং ব্যর্থ' : 'Booking failed'));
      }
    } catch (err) {
      setError(locale === 'bn' ? 'সার্ভার ত্রুটি। আবার চেষ্টা করুন।' : 'Server error. Try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    navigate('/');
  };

  if (success && bookingData) {
    return (
      <div className="min-h-screen bg-neutral-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md p-8 text-center animate-slide-up">
          <div className="mx-auto mb-6 w-20 h-20 bg-success/10 rounded-full flex items-center justify-center">
            <CheckCircle className="h-10 w-10 text-success" />
          </div>
          <h1 className="text-h1 font-bold mb-2">{locale === 'bn' ? 'বুকিং নিশ্চিত!' : 'Booking Confirmed!'}</h1>
          <p className="text-body text-neutral-500 mb-6">
            {locale === 'bn' ? 'আপনার অ্যাপয়েন্টমেন্ট নিশ্চিত হয়েছে।' : 'Your appointment is confirmed.'}
          </p>
          <div className="bg-primary/5 rounded-xl p-6 mb-6">
            <p className="text-caption text-neutral-500 uppercase tracking-wide mb-1">{locale === 'bn' ? 'আপনার টোকেন' : 'Your Token'}</p>
            <p className="token-display text-display-xl font-bold text-primary">#{bookingData.token}</p>
            <p className="mt-2 text-body-sm text-neutral-600">
              {locale === 'bn' ? `অনুমানিক অপেক্ষা: ${bookingData.estimatedWait} মিনিট` : `Est. wait: ${bookingData.estimatedWait} min`}
            </p>
          </p>
          </div>
          <p className="text-body-sm text-neutral-500 mb-6">
            {locale === 'bn' ? 'সকাল ৬টা থেকে ৮টা পর্যন্ত ক্লিনিকে আসুন।' : 'Visit clinic between 6-8 AM.'}
          </p>
          <Button variant="primary" size="lg" className="w-full" onClick={handleBack}>
            <span>{locale === 'bn' ? 'হোমে যান' : 'Go Home'}</span>
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-50">
      <Header title="Book Appointment" userRole="patient" />

      <main className="container-app pb-20">
        <div className="max-w-md mx-auto">
          <Card className="p-6 sm:p-8">
            <div className="text-center mb-8">
              <h1 className="text-h1 font-bold mb-2">{locale === 'bn' ? 'অ্যাপয়েন্টমেন্ট বুক করুন' : 'Book Appointment'}</h1>
              <p className="text-body text-neutral-500">
                {locale === 'bn' ? 'আপনার ফোন নম্বর দিয়ে সিরিয়াল নিন' : 'Enter your phone number to get a token'}
              </p>
            </div>

            <form onSubmit={handleSubmit}>
              <Input
                label={locale === 'bn' ? 'ফোন নম্বর' : 'Phone Number'}
                type="tel"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={10}
                value={phone}
                onChange={(e) => {
                  const cleaned = e.target.value.replace(/\D/g, '').slice(0, 10);
                  setPhone(cleaned);
                }}
                placeholder={locale === 'bn' ? '১০ সংখ্যার নম্বর' : '10 digit number'}
                error={error}
                helperText={locale === 'bn' ? 'বাংলাদেশি মোবাইল নম্বর (১০ ডিজিট)' : 'Indian mobile number (10 digits)'}
                autoComplete="tel"
                autoFocus
                disabled={loading}
              />

              {error && (
                <div className="mt-4 p-3 bg-error/10 border border-error/30 rounded-lg flex items-center gap-2 text-error animate-slide-up" role="alert">
                  <AlertCircle className="h-5 w-5 shrink-0" />
                  <span className="text-body-sm">{error}</span>
                </div>
              )}

              <Button
                variant="primary"
                size="lg"
                className="w-full mt-6"
                loading={loading}
              >
                {loading ? (locale === 'bn' ? 'প্রক্রিয়া চলছে...' : 'Processing...') : (locale === 'bn' ? 'বুক করুন' : 'Book Now')}
              </Button>
            </form>

            <div className="mt-6 space-y-3 text-center">
              <p className="text-body-sm text-neutral-500 flex items-center justify-center gap-1">
                <Clock className="h-4 w-4" />
                <span>{locale === 'bn' ? 'নিবন্ধন সময়: সকাল ৬:০০ – ৮:০০' : 'Registration: 6:00 – 8:00 AM'}</span>
              </p>
              <p className="text-body-sm text-neutral-500 flex items-center justify-center gap-1">
                <MapPin className="h-4 w-4" />
                <span>{locale === 'bn' ? 'দৈনিক সীমা: ২৫ জন' : 'Daily limit: 25 patients'}</span>
              </p>
            </div>

            <Button variant="ghost" size="md" className="w-full mt-4" onClick={handleBack}>
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="19" y1="12" x2="5" y2="12" />
                <polyline points="12 19 5 12 12 5" />
              </svg>
              {locale === 'bn' ? 'ফিরে যান' : 'Back'}
            </Button>
          </Card>
        </div>
      </main>

      <ToastContainer toasts={useQueueStore.getState().toasts} onClose={useQueueStore.getState().removeToast} />
    </div>
  );
}