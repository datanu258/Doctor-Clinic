import { Link, useLocation } from 'react-router-dom';
import { cn } from '../../lib/utils';
import { Menu, X, Bell, User, Globe, CheckCircle } from 'lucide-react';
import { useState } from 'react';
import { useQueueStore } from '../../stores/queueStore';
import { Button } from '../ui/Button';

interface HeaderProps {
  title: string;
  showMenu?: boolean;
  onMenuClick?: () => void;
  userRole?: 'patient' | 'receptionist' | 'doctor' | 'display';
}

export function Header({ title, showMenu = true, onMenuClick, userRole = 'patient' }: HeaderProps) {
  const location = useLocation();
  const { locale, setLocale, isOnline, toasts, removeToast } = useQueueStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = userRole === 'patient' ? [
    { path: '/', label: locale === 'bn' ? 'হোম' : 'Home', icon: null },
    { path: '/history', label: locale === 'bn' ? 'ইতিহাস' : 'History', icon: null },
    { path: '/settings', label: locale === 'bn' ? 'সেটিংস' : 'Settings', icon: null },
  ] : userRole === 'receptionist' ? [
    { path: '/reception', label: locale === 'bn' ? 'কিউ' : 'Queue', icon: null },
    { path: '/reception/display', label: locale === 'bn' ? 'ডিসপ্লে' : 'Display', icon: null },
    { path: '/reception/reports', label: locale === 'bn' ? 'রিপোর্ট' : 'Reports', icon: null },
  ] : userRole === 'doctor' ? [
    { path: '/doctor', label: locale === 'bn' ? 'পরামর্শ' : 'Consultation', icon: null },
    { path: '/doctor/history', label: locale === 'bn' ? 'ইতিহাস' : 'History', icon: null },
  ] : [];

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-neutral-200">
      <nav className="container-app flex items-center justify-between gap-4 h-16" aria-label="Main navigation">
        <div className="flex items-center gap-4">
          {showMenu && (
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-lg hover:bg-neutral-100 transition-colors"
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          )}
          <Link to={userRole === 'patient' ? '/' : userRole === 'receptionist' ? '/reception' : '/doctor'} className="flex items-center gap-2">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
              <CheckCircle className="h-5 w-5 text-white" />
            </div>
            <span className="text-body-lg font-bold text-primary hidden sm:block">ClinicQueue</span>
          </Link>
        </div>

        <div className={cn('flex-1 lg:flex lg:items-center lg:justify-center', mobileMenuOpen ? 'block' : 'hidden lg:flex')}>
          <div className="flex items-center gap-1 lg:gap-2">
            {navItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className={cn(
                  'px-3 py-2 rounded-lg text-body-sm font-medium transition-colors',
                  location.pathname === item.path
                    ? 'bg-primary/10 text-primary'
                    : 'text-neutral-600 hover:bg-neutral-100'
                )}
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 lg:gap-4">
          <div className="hidden sm:flex items-center gap-1">
            <button
              onClick={() => setLocale(locale === 'bn' ? 'en' : 'bn')}
              className={cn(
                'px-3 py-1.5 rounded-md text-body-sm font-medium transition-colors',
                locale === 'bn'
                  ? 'bg-primary text-white'
                  : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
              )}
              aria-pressed={locale === 'bn'}
            >
              বাংলা
            </button>
            <button
              onClick={() => setLocale(locale === 'en' ? 'bn' : 'en')}
              className={cn(
                'px-3 py-1.5 rounded-md text-body-sm font-medium transition-colors',
                locale === 'en'
                  ? 'bg-primary text-white'
                  : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
              )}
              aria-pressed={locale === 'en'}
            >
              English
            </button>
          </div>

          <div className="relative">
            <button
              className={cn(
                'p-2 rounded-lg transition-colors relative',
                isOnline ? 'text-success' : 'text-error animate-pulse-soft'
              )}
              aria-label={isOnline ? 'Online' : 'Offline'}
            >
              {isOnline ? (
                <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M5 12.55a11 11 0 0 1 14.08 0" />
                  <path d="M1.42 9a16 16 0 0 1 21.16 0" />
                  <path d="M8.53 16.11a6 6 0 0 1 6.95 0" />
                  <line x1="12" y1="20" x2="12.01" y2="20" />
                </svg>
              ) : (
                <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="1" y1="1" x2="23" y2="23" />
                  <path d="M16.72 11.06A10.94 10.94 0 0 1 19 12.55" />
                  <path d="M5 12.55a10.94 10.94 0 0 1 5.17-2.39" />
                  <path d="M10.71 5.05A16 16 0 0 1 22.58 9" />
                  <path d="M1.42 9a15.91 15.91 0 0 1 4.7-2.88" />
                  <path d="M8.53 16.11a6 6 0 0 1 6.95 0" />
                  <line x1="12" y1="20" x2="12.01" y2="20" />
                </svg>
              )}
            </button>
          </div>

          {toasts.length > 0 && (
            <button
              className="relative p-2 rounded-lg text-neutral-600 hover:bg-neutral-100 transition-colors"
              aria-label={`${toasts.length} notifications`}
            >
              <Bell className="h-6 w-6" />
              <span className="absolute -top-1 -right-1 w-5 h-5 bg-error text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                {toasts.length > 9 ? '9+' : toasts.length}
              </span>
            </button>
          )}

          <div className="hidden sm:block w-px h-6 bg-neutral-200 mx-1" />

          <Link to={userRole === 'patient' ? '/settings' : '/reception/settings'} className="p-2 rounded-lg hover:bg-neutral-100 transition-colors" aria-label="Settings">
            <User className="h-6 w-6 text-neutral-600" />
          </Link>
        </div>
      </nav>

      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-neutral-200 p-4">
          <div className="flex flex-col gap-2">
            {navItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setMobileMenuOpen(false)}
                className={cn(
                  'px-3 py-2 rounded-lg text-body font-medium',
                  location.pathname === item.path
                    ? 'bg-primary/10 text-primary'
                    : 'text-neutral-600'
                )}
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}