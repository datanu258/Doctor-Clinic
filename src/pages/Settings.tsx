import { useState } from 'react';
import { Header } from '../components/layout/Header';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Badge } from '../components/ui/Badge';
import { Toggle, Bell, Shield, Globe, Trash2, Download, Upload, Moon, Sun, Monitor } from 'lucide-react';
import { useQueueStore } from '../stores/queueStore';
import { addToast, removeToast } from '../stores/queueStore';

export function Settings() {
  const { locale, setLocale, isOnline, toasts, removeToast } = useQueueStore();

  const [notifications, setNotifications] = useState(true);
  const [darkMode, setDarkMode] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [language, setLanguage] = useState(locale);

  const handleLanguageChange = (lang: 'bn' | 'en') => {
    setLanguage(lang);
    setLocale(lang);
  };

  const handleExportData = () => {
    const data = {
      locale,
      notifications,
      darkMode,
      autoRefresh,
      soundEnabled,
      exportDate: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `clinic-queue-settings-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportData = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target?.result as string);
        if (data.locale) setLanguage(data.locale);
        if (data.notifications !== undefined) setNotifications(data.notifications);
        if (data.darkMode !== undefined) setDarkMode(data.darkMode);
        if (data.autoRefresh !== undefined) setAutoRefresh(data.autoRefresh);
        if (data.soundEnabled !== undefined) setSoundEnabled(data.soundEnabled);
        addToast({
          type: 'success',
          title: locale === 'bn' ? 'সেটিংস আমদানি হয়েছে' : 'Settings Imported',
        });
      } catch {
        addToast({
          type: 'error',
          title: locale === 'bn' ? 'ফাইল পড়া যায়নি' : 'Could not read file',
        });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleClearData = () => {
    if (confirm(locale === 'bn' ? 'সব ডেটা মুছে ফেলা যাবে। নিশ্চিত?' : 'All data will be cleared. Are you sure?')) {
      localStorage.clear();
      addToast({
        type: 'success',
        title: locale === 'bn' ? 'ডেটা মুছে ফেলা হয়েছে' : 'Data Cleared',
      });
      window.location.reload();
    }
  };

  return (
    <div className="min-h-screen bg-neutral-50">
      <Header title="Settings" userRole="patient" />

      <main className="container-app pb-20">
        <div className="max-w-2xl mx-auto space-y-6">
          {/* Language */}
          <Card className="p-4">
            <h2 className="text-body-lg font-semibold mb-4 flex items-center gap-2">
              <Globe className="h-5 w-5 text-primary" />
              {locale === 'bn' ? 'ভাষা' : 'Language'}
            </h2>
            <div className="flex gap-3">
              <button
                onClick={() => handleLanguageChange('bn')}
                className={`
                  flex-1 py-3 px-4 rounded-lg font-semibold text-body transition-all duration-fast
                  ${language === 'bn'
                    ? 'bg-primary text-white shadow-md'
                    : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
                  }
                `}
              >
                বাংলা
              </button>
              <button
                onClick={() => handleLanguageChange('en')}
                className={`
                  flex-1 py-3 px-4 rounded-lg font-semibold text-body transition-all duration-fast
                  ${language === 'en'
                    ? 'bg-primary text-white shadow-md'
                    : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
                  }
                `}
              >
                English
              </button>
            </div>
          </Card>

          {/* Notifications */}
          <Card className="p-4">
            <h2 className="text-body-lg font-semibold mb-4 flex items-center gap-2">
              <Bell className="h-5 w-5 text-primary" />
              {locale === 'bn' ? 'নোটিফিকেশন' : 'Notifications'}
            </h2>
            <div className="space-y-4">
              <label className="flex items-center justify-between cursor-pointer">
                <span className="text-body">{locale === 'bn' ? 'পুশ নোটিফিকেশন' : 'Push Notifications'}</span>
                <button
                  role="switch"
                  aria-checked={notifications}
                  onClick={() => setNotifications(!notifications)}
                  className={`relative w-12 h-6 rounded-full transition-colors ${
                    notifications ? 'bg-primary' : 'bg-neutral-200'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow-md transition-transform ${
                      notifications ? 'translate-x-6' : 'translate-x-0'
                    }`}
                  />
                </button>
              </label>
              <label className="flex items-center justify-between cursor-pointer">
                <span className="text-body">{locale === 'bn' ? 'সাউন্ড' : 'Sound'}</span>
                <button
                  role="switch"
                  aria-checked={soundEnabled}
                  onClick={() => setSoundEnabled(!soundEnabled)}
                  className={`relative w-12 h-6 rounded-full transition-colors ${
                    soundEnabled ? 'bg-primary' : 'bg-neutral-200'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow-md transition-transform ${
                      soundEnabled ? 'translate-x-6' : 'translate-x-0'
                    }`}
                  />
                </button>
              </label>
            </div>
          </Card>

          {/* Display */}
          <Card className="p-4">
            <h2 className="text-body-lg font-semibold mb-4 flex items-center gap-2">
              <Monitor className="h-5 w-5 text-primary" />
              {locale === 'bn' ? 'ডিসপ্লে' : 'Display'}
            </h2>
            <div className="space-y-4">
              <label className="flex items-center justify-between cursor-pointer">
                <span className="text-body">{locale === 'bn' ? 'ডার্ক মোড' : 'Dark Mode'}</span>
                <button
                  role="switch"
                  aria-checked={darkMode}
                  onClick={() => setDarkMode(!darkMode)}
                  className={`relative w-12 h-6 rounded-full transition-colors ${
                    darkMode ? 'bg-primary' : 'bg-neutral-200'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow-md transition-transform ${
                      darkMode ? 'translate-x-6' : 'translate-x-0'
                    }`}
                  >
                    {darkMode ? <Moon className="h-4 w-4 text-yellow-500" /> : <Sun className="h-4 w-4 text-orange-500" />}
                  </span>
                </button>
              </label>
              <label className="flex items-center justify-between cursor-pointer">
                <span className="text-body">{locale === 'bn' ? 'স্বয়ংক্রিয় রিফ্রেশ' : 'Auto Refresh'}</span>
                <button
                  role="switch"
                  aria-checked={autoRefresh}
                  onClick={() => setAutoRefresh(!autoRefresh)}
                  className={`relative w-12 h-6 rounded-full transition-colors ${
                    autoRefresh ? 'bg-primary' : 'bg-neutral-200'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow-md transition-transform ${
                      autoRefresh ? 'translate-x-6' : 'translate-x-0'
                    }`}
                  />
                </button>
              </label>
            </div>
          </Card>

          {/* Privacy */}
          <Card className="p-4">
            <h2 className="text-body-lg font-semibold mb-4 flex items-center gap-2">
              <Shield className="h-5 w-5 text-primary" />
              {locale === 'bn' ? 'গোপনীয়তা' : 'Privacy'}
            </h2>
            <div className="space-y-3 text-body-sm text-neutral-600">
              <p>{locale === 'bn' ? 'আপনার লোকেশন ডেটা কেবল চেক-ইন ভেরিফিকেশনের জন্য ব্যবহৃত হয়।' : 'Your location data is used only for check-in verification.'}</p>
              <p>{locale === 'bn' ? 'ডেটা ২৪ ঘন্টার বেশি সার্ভারে সংরক্ষিত থাকে না।' : 'Data is not stored on server for more than 24 hours.'}</p>
              <p>{locale === 'bn' ? 'আপনি যেকোনো সময় ডেটা মুছে ফেলতে পারেন।' : 'You can delete your data at any time.'}</p>
            </div>
          </Card>

          {/* Data Management */}
          <Card className="p-4">
            <h2 className="text-body-lg font-semibold mb-4 flex items-center gap-2">
              <Download className="h-5 w-5 text-primary" />
              {locale === 'bn' ? 'ডেটা ব্যবস্থাপনা' : 'Data Management'}
            </h2>
            <div className="space-y-3">
              <Button variant="secondary" size="md" className="w-full justify-start" onClick={handleExportData}>
                <Download className="h-4 w-4" />
                <span>{locale === 'bn' ? 'সেটিংস এক্সপোর্ট করুন' : 'Export Settings'}</span>
              </Button>
              <div className="relative">
                <input
                  type="file"
                  accept=".json"
                  onChange={handleImportData}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  aria-label={locale === 'bn' ? 'সেটিংস ইমপোর্ট করুন' : 'Import Settings'}
                />
                <Button variant="secondary" size="md" className="w-full justify-start">
                  <Upload className="h-4 w-4" />
                  <span>{locale === 'bn' ? 'সেটিংস ইমপোর্ট করুন' : 'Import Settings'}</span>
                </Button>
              </div>
              <Button variant="destructive" size="md" className="w-full justify-start" onClick={handleClearData}>
                <Trash2 className="h-4 w-4" />
                <span>{locale === 'bn' ? 'সব ডেটা মুছুন' : 'Clear All Data'}</span>
              </Button>
            </div>
          </Card>

          {/* About */}
          <Card className="p-4">
            <h2 className="text-body-lg font-semibold mb-4 flex items-center gap-2">
              <svg className="h-5 w-5 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <path d="M12 16v-4" />
                <path d="M12 8h.01" />
              </svg>
              {locale === 'bn' ? 'অ্যাপ সম্পর্কে' : 'About'}
            </h2>
            <div className="space-y-2 text-body-sm text-neutral-600">
              <div className="flex justify-between">
                <span>{locale === 'bn' ? 'ভার্সন' : 'Version'}</span>
                <span className="font-medium">1.0.0</span>
              </div>
              <div className="flex justify-between">
                <span>{locale === 'bn' ? 'বিল্ড' : 'Build'}</span>
                <span className="font-medium">2026.12.31</span>
              </div>
              <div className="flex justify-between">
                <span>{locale === 'bn' ? 'ক্লিনিক' : 'Clinic'}</span>
                <span className="font-medium">Dr. P.K. Mahato</span>
              </div>
              <p className="pt-2 border-t border-neutral-200">
                {locale === 'bn'
                  ? 'অটোমেটেড কিউ ম্যানেজমেন্ট সিস্টেম। জিওফেন্সিং, লাইভ ডিসপ্লে এবং কনসালটেশন টাইমার সহ।'
                  : 'Automated Queue Management System with Geofencing, Live Display, and Consultation Timer.'}
              </p>
            </div>
          </Card>
        </div>
      </main>
    </div>
  );
}