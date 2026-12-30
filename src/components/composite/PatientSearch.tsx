import { useState, useCallback, useEffect } from 'react';
import { cn } from '../../lib/utils';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import { TokenCard } from './TokenCard';
import { Badge } from '../ui/Badge';
import { Search, X, Clock, UserPlus, Loader2 } from 'lucide-react';
import type { Patient } from '../../types';

interface PatientSearchProps {
  onSelect: (patient: Patient) => void;
  recentPatients?: Patient[];
  loading?: boolean;
  locale?: 'bn' | 'en';
}

export function PatientSearch({ onSelect, recentPatients = [], loading, locale = 'bn' }: PatientSearchProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Patient[]>([]);
  const [showRecent, setShowRecent] = useState(true);
  const [searchLoading, setSearchLoading] = useState(false);

  const debouncedSearch = useCallback(
    debounce(async (searchQuery: string) => {
      if (searchQuery.length < 2) {
        setResults([]);
        setShowRecent(true);
        return;
      }
      setSearchLoading(true);
      setShowRecent(false);
      try {
        // In real app, this would call an API
        // const data = await api.searchPatients(searchQuery);
        // setResults(data);
        // Mock results for demo
        const mockResults: Patient[] = [
          {
            id: '1',
            name: 'Rita Das',
            phone: '9876543210',
            token: 12,
            status: 'BOOKED',
            bookingTime: new Date().toISOString(),
            estimatedWait: 22,
          },
          {
            id: '2',
            name: 'Amit Roy',
            phone: '9123456789',
            token: 13,
            status: 'BOOKED',
            bookingTime: new Date().toISOString(),
            estimatedWait: 35,
          },
        ].filter((p) =>
          p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          p.phone.includes(searchQuery)
        );
        setResults(mockResults);
      } catch (error) {
        console.error('Search failed:', error);
      } finally {
        setSearchLoading(false);
      }
    }, 300),
    []
  );

  useEffect(() => {
    debouncedSearch(query);
  }, [query, debouncedSearch]);

  const handleSelect = (patient: Patient) => {
    onSelect(patient);
    setQuery('');
    setResults([]);
    setShowRecent(true);
  };

  const handleClear = () => {
    setQuery('');
    setResults([]);
    setShowRecent(true);
  };

  return (
    <div className="w-full">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-neutral-400" aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => setShowRecent(false)}
          placeholder={locale === 'bn' ? 'নাম বা ফোন নম্বর দিয়ে খুঁজুন...' : 'Search by name or phone...'}
          className="input pl-10 pr-10"
          aria-label={locale === 'bn' ? 'রোগী খুঁজুন' : 'Search patients'}
          disabled={loading}
        />
        {query && (
          <button
            onClick={handleClear}
            className="absolute right-3 top-1/2 -translate-y-1/2 p-1 hover:bg-neutral-100 rounded transition-colors"
            aria-label={locale === 'bn' ? 'মুছুন' : 'Clear'}
          >
            <X className="h-5 w-5 text-neutral-400" />
          </button>
        )}
      </div>

      {showRecent && recentPatients.length > 0 && !query && (
        <div className="mt-4" role="region" aria-label={locale === 'bn' ? 'সাম্প্রতিক রোগী' : 'Recent Patients'}>
          <h4 className="text-body-sm font-medium text-neutral-500 mb-2 flex items-center gap-2">
            <Clock className="h-4 w-4" />
            {locale === 'bn' ? 'সাম্প্রতিক' : 'Recent'}
          </h4>
          <div className="flex flex-col gap-2">
            {recentPatients.slice(0, 5).map((patient) => (
              <TokenCard
                key={patient.id}
                patient={patient}
                compact
                onCheckIn={() => handleSelect(patient)}
                onView={() => handleSelect(patient)}
                locale={locale}
              />
            ))}
          </div>
        </div>
      )}

      {searchLoading && (
        <div className="mt-4 flex items-center justify-center gap-2 p-4">
          <Loader2 className="h-5 w-5 animate-spin-slow text-primary" />
          <span className="text-body-sm text-neutral-500">{locale === 'bn' ? 'খুঁজছি...' : 'Searching...'}</span>
        </div>
      )}

      {results.length > 0 && (
        <div className="mt-4" role="region" aria-label={locale === 'bn' ? 'ফলাফল' : 'Results'}>
          <h4 className="text-body-sm font-medium text-neutral-500 mb-2">{locale === 'bn' ? 'ফলাফল' : 'Results'}</h4>
          <div className="flex flex-col gap-2">
            {results.map((patient) => (
              <TokenCard
                key={patient.id}
                patient={patient}
                compact
                onCheckIn={() => handleSelect(patient)}
                onView={() => handleSelect(patient)}
                locale={locale}
              />
            ))}
          </div>
        </div>
      )}

      {query && !loading && !searchLoading && results.length === 0 && !showRecent && (
        <div className="mt-4 p-4 text-center bg-neutral-50 rounded-lg">
          <p className="text-body text-neutral-500 mb-3">
            {locale === 'bn' ? 'কোনো রোগী পাওয়া যায়নি' : 'No patients found'}
          </p>
          <Button variant="primary" size="sm" onClick={() => handleSelect({
            id: 'new',
            name: '',
            phone: query,
            token: 0,
            status: 'BOOKED' as const,
            bookingTime: new Date().toISOString(),
            isWalkIn: true,
          })}>
            <UserPlus className="h-4 w-4" />
            {locale === 'bn' ? 'ওক-ইন হিসেবে যোগ করুন' : 'Add as Walk-in'}
          </Button>
        </div>
      )}
    </div>
  );
}

function debounce<T extends (...args: unknown[]) => unknown>(fn: T, delay: number): (...args: Parameters<T>) => void {
  let timeoutId: ReturnType<typeof setTimeout>;
  return (...args: Parameters<T>) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => fn(...args), delay);
  };
}