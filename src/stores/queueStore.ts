import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Patient, TokenStatus, QueueState, TimerState, DisplayState, ToastMessage, OfflineData } from '../types';

interface QueueStore {
  // Patient data
  currentPatient: Patient | null;
  queue: Patient[];
  waitlist: Patient[];

  // Queue state
  currentToken: number | null;
  nextTokens: number[];
  clinicStatus: 'OPEN' | 'CLOSING_SOON' | 'CLOSED';
  totalBooked: number;
  totalWaitlist: number;
  lastUpdated: string | null;

  // Timer state
  timer: TimerState;

  // Display state
  display: DisplayState;

  // UI state
  isOnline: boolean;
  isLoading: boolean;
  error: string | null;
  toasts: ToastMessage[];

  // Offline data
  offlineData: OfflineData | null;

  // Language
  locale: 'bn' | 'en';

  // Actions
  setCurrentPatient: (patient: Patient | null) => void;
  setQueue: (patients: Patient[]) => void;
  setWaitlist: (patients: Patient[]) => void;
  updatePatientStatus: (token: number, status: TokenStatus, extra?: Partial<Patient>) => void;
  setCurrentToken: (token: number | null) => void;
  setNextTokens: (tokens: number[]) => void;
  setClinicStatus: (status: 'OPEN' | 'CLOSING_SOON' | 'CLOSED') => void;
  setTotals: (booked: number, waitlist: number) => void;
  setLastUpdated: (date: string) => void;

  // Timer actions
  setTimer: (timer: Partial<TimerState>) => void;
  startTimer: (token: number, maxSeconds: number, warningThreshold: number) => void;
  pauseTimer: () => void;
  resumeTimer: () => void;
  resetTimer: () => void;
  tickTimer: () => void;

  // Display actions
  setDisplay: (display: Partial<DisplayState>) => void;
  syncDisplayFromQueue: () => void;

  // Online/Offline
  setOnline: (online: boolean) => void;
  saveOfflineData: () => void;
  loadOfflineData: () => void;
  clearOfflineData: () => void;

  // Loading/Error
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;

  // Toasts
  addToast: (toast: Omit<ToastMessage, 'id'>) => void;
  removeToast: (id: string) => void;

  // Locale
  setLocale: (locale: 'bn' | 'en') => void;

  // Reset
  resetStore: () => void;
}

const initialTimerState: TimerState = {
  token: null,
  seconds: 0,
  maxSeconds: 30 * 60, // 30 minutes
  warningThreshold: 25 * 60, // 25 minutes
  isPaused: false,
  isRunning: false,
  startedAt: null,
  pausedAt: null,
};

const initialDisplayState: DisplayState = {
  currentToken: null,
  timerSeconds: 0,
  isPaused: false,
  nextTokens: [],
  clinicName: 'Dr. P.K. Mahato Clinic',
  doctorName: 'Dr. P.K. Mahato',
  room: 'Room 1',
  hours: '8:00 AM – 3:00 PM',
  isOnline: true,
  lastSync: null,
};

const initialState = {
  currentPatient: null,
  queue: [],
  waitlist: [],
  currentToken: null,
  nextTokens: [],
  clinicStatus: 'OPEN' as const,
  totalBooked: 0,
  totalWaitlist: 0,
  lastUpdated: null,
  timer: initialTimerState,
  display: initialDisplayState,
  isOnline: true,
  isLoading: false,
  error: null,
  toasts: [],
  offlineData: null,
  locale: 'bn' as const,
};

export const useQueueStore = create<QueueStore>()(
  persist(
    (set, get) => ({
      ...initialState,

      setCurrentPatient: (patient) => set({ currentPatient: patient }),

      setQueue: (patients) => set({ queue: patients }),

      setWaitlist: (patients) => set({ waitlist: patients }),

      updatePatientStatus: (token, status, extra) =>
        set((state) => ({
          queue: state.queue.map((p) =>
            p.token === token ? { ...p, status, ...extra } : p
          ),
          waitlist: state.waitlist.map((p) =>
            p.token === token ? { ...p, status, ...extra } : p
          ),
          currentPatient:
            state.currentPatient?.token === token
              ? { ...state.currentPatient, status, ...extra }
              : state.currentPatient,
        })),

      setCurrentToken: (token) => set({ currentToken: token }),

      setNextTokens: (tokens) => set({ nextTokens: tokens }),

      setClinicStatus: (status) => set({ clinicStatus: status }),

      setTotals: (booked, waitlist) => set({ totalBooked: booked, totalWaitlist: waitlist }),

      setLastUpdated: (date) => set({ lastUpdated: date }),

      setTimer: (timer) =>
        set((state) => ({
          timer: { ...state.timer, ...timer },
        })),

      startTimer: (token, maxSeconds, warningThreshold) =>
        set((state) => ({
          timer: {
            ...state.timer,
            token,
            seconds: 0,
            maxSeconds,
            warningThreshold,
            isPaused: false,
            isRunning: true,
            startedAt: new Date().toISOString(),
            pausedAt: null,
          },
          display: {
            ...state.display,
            currentToken: token,
            timerSeconds: 0,
            isPaused: false,
          },
        })),

      pauseTimer: () =>
        set((state) => ({
          timer: {
            ...state.timer,
            isPaused: true,
            isRunning: false,
            pausedAt: new Date().toISOString(),
          },
          display: {
            ...state.display,
            isPaused: true,
          },
        })),

      resumeTimer: () =>
        set((state) => ({
          timer: {
            ...state.timer,
            isPaused: false,
            isRunning: true,
            pausedAt: null,
          },
          display: {
            ...state.display,
            isPaused: false,
          },
        })),

      resetTimer: () =>
        set((state) => ({
          timer: { ...initialTimerState },
          display: {
            ...state.display,
            currentToken: null,
            timerSeconds: 0,
            isPaused: false,
          },
        })),

      tickTimer: () =>
        set((state) => {
          if (!state.timer.isRunning || state.timer.isPaused) return state;
          const newSeconds = state.timer.seconds + 1;
          return {
            timer: { ...state.timer, seconds: newSeconds },
            display: { ...state.display, timerSeconds: newSeconds },
          };
        }),

      setDisplay: (display) =>
        set((state) => ({
          display: { ...state.display, ...display },
        })),

      syncDisplayFromQueue: () =>
        set((state) => ({
          display: {
            ...state.display,
            currentToken: state.currentToken,
            nextTokens: state.nextTokens,
            lastSync: new Date().toISOString(),
            isOnline: state.isOnline,
          },
        })),

      setOnline: (online) =>
        set((state) => ({
          isOnline: online,
          display: { ...state.display, isOnline: online },
        })),

      saveOfflineData: () =>
        set((state) => ({
          offlineData: {
            token: state.currentToken,
            status: state.currentPatient?.status ?? 'BOOKED',
            timerSeconds: state.timer.seconds,
            lastSync: new Date().toISOString(),
            patients: state.queue,
          },
        })),

      loadOfflineData: () => {
        const data = get().offlineData;
        if (data) {
          set({
            currentToken: data.token,
            timer: { ...state.timer, seconds: data.timerSeconds },
            display: { ...state.display, currentToken: data.token, timerSeconds: data.timerSeconds },
          });
        }
      },

      clearOfflineData: () => set({ offlineData: null }),

      setLoading: (loading) => set({ isLoading: loading }),

      setError: (error) => set({ error }),

      addToast: (toast) =>
        set((state) => ({
          toasts: [
            ...state.toasts,
            { ...toast, id: `toast-${Date.now()}-${Math.random().toString(36).substr(2, 9)}` },
          ],
        })),

      removeToast: (id) =>
        set((state) => ({
          toasts: state.toasts.filter((t) => t.id !== id),
        })),

      setLocale: (locale) => set({ locale }),

      resetStore: () => set(initialState),
    }),
    {
      name: 'clinic-queue-storage',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        locale: state.locale,
        offlineData: state.offlineData,
      }),
    }
  )
);