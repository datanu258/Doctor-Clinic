import { useState, useEffect } from 'react';
import { Header } from '../components/layout/Header';
import { TokenCard } from '../components/composite/TokenCard';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Calendar, Clock, ChevronDown, ChevronUp } from 'lucide-react';
import { useQueueStore } from '../stores/queueStore';
import { formatDate, formatTime, toBengaliNumerals } from '../lib/utils';
import type { Patient } from '../types';

export function History() {
  const { locale } = useQueueStore();
  const [history, setHistory] = useState<Patient[]>([]);
  const [expanded, setExpanded] = useState<string | null>(null);

  useEffect(() => {
    // Load from localStorage or API
    const stored = localStorage.getItem('patient-history');
    if (stored) {
      try {
        setHistory(JSON.parse(stored));
      } catch {
        setHistory([]);
      }
    }
    // Mock data for demo
    if (history.length === 0) {
      setHistory([
        {
          id: '1',
          name: 'Rita Das',
          phone: '9876543210',
          token: 12,
          status: 'COMPLETED',
          bookingTime: '2026-01-15T06:15:00Z',
          checkInTime: '2026-01-15T09:30:00Z',
          completedTime: '2026-01-15T09:48:00Z',
          estimatedWait: 22,
          duration: 18,
        },
        {
          id: '2',
          name: 'Rita Das',
          phone: '9876543210',
          token: 8,
          status: 'COMPLETED',
          bookingTime: '2026-01-08T06:10:00Z',
          checkInTime: '2026-01-08T10:00:00Z',
          completedTime: '2026-01-08T10:22:00Z',
          estimatedWait: 35,
          duration: 22,
        },
        {
          id: '3',
          name: 'Rita Das',
          phone: '9876543210',
          token: 3,
          status: 'CANCELLED',
          bookingTime: '2026-01-01T06:05:00Z',
          estimatedWait: 15,
        },
      ]);
    }
  }, []);

  const groupedHistory = history.reduce((acc, patient) => {
    const date = formatDate(patient.bookingTime || patient.completedTime || patient.checkInTime || '');
    if (!acc[date]) acc[date] = [];
    acc[date].push(patient);
    return acc;
  }, {} as Record<string, Patient[]>);

  const statusColors: Record<string, 'success' | 'warning' | 'error' | 'neutral' | 'info'> = {
    BOOKED: 'success',
    CALLED: 'warning',
    CHECKED_IN: 'info',
    COMPLETED: 'success',
    CANCELLED: 'error',
    WAITLIST: 'warning',
    NO_SHOW_CANCELLED: 'error',
  };

  const statusLabels: Record<string, { bn: string; en: string }> = {
    BOOKED: { bn: 'বুকড', en: 'Booked' },
    CALLED: { bn: 'ডাকা হয়েছে', en: 'Called' },
    CHECKED_IN: { bn: 'চেক-ইন', en: 'Checked In' },
    COMPLETED: { bn: 'সম্পন্ন', en: 'Completed' },
    CANCELLED: { bn: 'বাতিল', en: 'Cancelled' },
    WAITLIST: { bn: 'অপেক্ষাকুল', en: 'Waitlist' },
    NO_SHOW_CANCELLED: { bn: 'নো-শো বাতিল', en: 'No-Show' },
  };

  return (
    <div className="min-h-screen bg-neutral-50">
      <Header title="History" userRole="patient" />

      <main className="container-app pb-20">
        <div className="max-w-2xl mx-auto">
          <div className="flex items-center justify-between mb-6">
            <h1 className="page-title">{locale === 'bn' ? 'আপনার ইতিহাস' : 'Your History'}</h1>
            <Badge variant="info">{history.length} {locale === 'bn' ? 'ভিজিট' : 'visits'}</Badge>
          </div>

          {history.length === 0 ? (
            <Card className="text-center py-12">
              <div className="mx-auto mb-4 w-16 h-16 bg-neutral-100 rounded-full flex items-center justify-center">
                <Calendar className="h-8 w-8 text-neutral-400" />
              </div>
              <h2 className="text-h2 font-bold mb-2">{locale === 'bn' ? 'কোনো ইতিহাস নেই' : 'No History Yet'}</h2>
              <p className="text-body text-neutral-500 mb-6">
                {locale === 'bn'
                  ? 'আপনার প্রথম অ্যাপয়েন্টমেন্ট বুক করুন।'
                  : 'Book your first appointment to see history.'}
              </p>
              <Button variant="primary" size="lg" onClick={() => window.history.back()}>
                {locale === 'bn' ? 'বুক করুন' : 'Book Now'}
              </Button>
            </Card>
          ) : (
            <div className="space-y-6">
              {Object.entries(groupedHistory).map(([date, patients]) => (
                <Card key={date} className="overflow-hidden">
                  <div className="px-4 py-3 bg-neutral-50 border-b border-neutral-200">
                    <div className="flex items-center justify-between">
                      <span className="text-body font-semibold text-neutral-900">{date}</span>
                      <Badge variant="neutral">{patients.length} {locale === 'bn' ? 'অ্যাপয়েন্টমেন্ট' : 'appointments'}</Badge>
                    </div>
                  </div>
                  <div className="divide-y divide-neutral-100">
                    {patients.map((patient) => (
                      <TokenCard
                        key={patient.id}
                        patient={patient}
                        compact
                        showActions={false}
                        locale={locale}
                      />
                    ))}
                  </div>
                </Card>
              ))}
            </div>
          )}

          <div className="mt-8 text-center">
            <Button variant="ghost" onClick={() => window.history.back()}>
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="19" y1="12" x2="5" y2="12" />
                <polyline points="12 19 5 12 12 5" />
              </svg>
              {locale === 'bn' ? 'ফিরে যান' : 'Back'}
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
}