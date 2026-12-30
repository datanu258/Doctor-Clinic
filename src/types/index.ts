export type TokenStatus =
  | 'BOOKED'
  | 'CALLED'
  | 'CHECKED_IN'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'WAITLIST'
  | 'NO_SHOW_CANCELLED';

export type UserRole = 'patient' | 'receptionist' | 'doctor' | 'display';

export interface Patient {
  id: string;
  name: string;
  phone: string;
  token: number;
  status: TokenStatus;
  bookingTime: string; // ISO string
  checkInTime?: string;
  calledTime?: string;
  completedTime?: string;
  estimatedWait?: number; // minutes
  isWalkIn?: boolean;
  waitlistPosition?: number;
  notes?: string;
  history?: PatientHistory[];
}

export interface PatientHistory {
  date: string;
  token: number;
  status: TokenStatus;
  duration?: number; // minutes
  notes?: string;
}

export interface BookingRequest {
  phone: string;
  preferredSlot?: string; // '6:00-8:00' etc
}

export interface BookingResponse {
  success: boolean;
  token?: number;
  status?: TokenStatus;
  estimatedWait?: number;
  message: string;
  waitlistPosition?: number;
}

export interface CheckInRequest {
  token: number;
  latitude: number;
  longitude: number;
  accuracy: number;
}

export interface ManualCheckInRequest {
  token: number;
  otp: string;
  receptionistId: string;
}

export interface CheckInResponse {
  success: boolean;
  status: TokenStatus;
  message: string;
  distance?: number;
  softFail?: boolean;
}

export interface QueueState {
  patients: Patient[];
  currentToken: number | null;
  nextTokens: number[];
  totalBooked: number;
  totalWaitlist: number;
  clinicStatus: 'OPEN' | 'CLOSING_SOON' | 'CLOSED';
  lastUpdated: string;
}

export interface TimerState {
  token: number | null;
  seconds: number;
  maxSeconds: number;
  warningThreshold: number;
  isPaused: boolean;
  isRunning: boolean;
  startedAt: string | null;
  pausedAt: string | null;
}

export interface GeofenceConfig {
  centerLat: number;
  centerLng: number;
  radiusMeters: number;
  softFailThreshold: number; // accuracy in meters
  hardFailThreshold: number;
}

export interface DisplayState {
  currentToken: number | null;
  timerSeconds: number;
  isPaused: boolean;
  nextTokens: number[];
  clinicName: string;
  doctorName: string;
  room: string;
  hours: string;
  isOnline: boolean;
  lastSync: string | null;
}

export interface ApiError {
  code: string;
  message: string;
  details?: Record<string, unknown>;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'warning' | 'error' | 'info';
  title: string;
  message?: string;
  duration?: number;
  action?: {
    label: string;
    onClick: () => void;
  };
}

export interface LocationData {
  latitude: number;
  longitude: number;
  accuracy: number;
  timestamp: number;
}

export interface OfflineData {
  token: number | null;
  status: TokenStatus;
  timerSeconds: number;
  lastSync: string;
  patients: Patient[];
}