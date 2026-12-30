import type {
  BookingRequest,
  BookingResponse,
  CheckInRequest,
  CheckInResponse,
  ManualCheckInRequest,
  Patient,
  QueueState,
  TimerState,
  DisplayState,
  GeofenceConfig,
  ApiError,
} from '../types';

const API_BASE = import.meta.env.VITE_API_BASE || '/api';
const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || '/';

class ApiClient {
  private socket: WebSocket | null = null;
  private listeners: Map<string, Set<(data: unknown) => void>> = new Map();
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 10;
  private reconnectDelay = 5000;

  async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${API_BASE}${endpoint}`;
    const response = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });

    if (!response.ok) {
      const error: ApiError = await response.json().catch(() => ({
        code: 'UNKNOWN_ERROR',
        message: 'An unknown error occurred',
      }));
      throw new Error(error.message);
    }

    if (response.status === 204) {
      return undefined as T;
    }

    return response.json();
  }

  // Booking APIs
  async createBooking(data: BookingRequest): Promise<BookingResponse> {
    return this.request<BookingResponse>('/bookings', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getBooking(phone: string): Promise<Patient | null> {
    return this.request<Patient | null>(`/bookings/${encodeURIComponent(phone)}`);
  }

  async cancelBooking(token: number): Promise<void> {
    return this.request<void>(`/bookings/${token}/cancel`, { method: 'POST' });
  }

  // Check-in APIs
  async geofencedCheckIn(data: CheckInRequest): Promise<CheckInResponse> {
    return this.request<CheckInResponse>('/checkin', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async manualCheckIn(data: ManualCheckInRequest): Promise<CheckInResponse> {
    return this.request<CheckInResponse>('/checkin/manual', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async extendCheckIn(token: number, minutes: number): Promise<void> {
    return this.request<void>(`/checkin/${token}/extend`, {
      method: 'POST',
      body: JSON.stringify({ minutes }),
    });
  }

  // Queue APIs
  async getQueueState(): Promise<QueueState> {
    return this.request<QueueState>('/queue/live');
  }

  async callNextPatient(): Promise<void> {
    return this.request<void>('/queue/call', { method: 'POST' });
  }

  async pauseTimer(token: number): Promise<void> {
    return this.request<void>(`/queue/${token}/pause`, { method: 'POST' });
  }

  async resumeTimer(token: number): Promise<void> {
    return this.request<void>(`/queue/${token}/resume`, { method: 'POST' });
  }

  async completeConsultation(token: number): Promise<void> {
    return this.request<void>(`/queue/${token}/complete`, { method: 'POST' });
  }

  async addWalkIn(name: string): Promise<Patient> {
    return this.request<Patient>('/queue/walkin', {
      method: 'POST',
      body: JSON.stringify({ name }),
    });
  }

  // Display APIs
  async getDisplayState(): Promise<DisplayState> {
    return this.request<DisplayState>('/display/state');
  }

  async refreshDisplay(): Promise<void> {
    return this.request<void>('/display/refresh', { method: 'POST' });
  }

  async getGeofenceConfig(): Promise<GeofenceConfig> {
    return this.request<GeofenceConfig>('/config/geofence');
  }

  // WebSocket for real-time updates
  connectSocket(): Promise<void> {
    return new Promise((resolve, reject) => {
      if (this.socket?.readyState === WebSocket.OPEN) {
        resolve();
        return;
      }

      this.socket = new WebSocket(SOCKET_URL.replace(/^http/, 'ws'));

      this.socket.onopen = () => {
        this.reconnectAttempts = 0;
        resolve();
      };

      this.socket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          this.notifyListeners(data.type, data.payload);
        } catch (e) {
          console.error('Socket message parse error:', e);
        }
      };

      this.socket.onclose = () => {
        this.attemptReconnect();
      };

      this.socket.onerror = (error) => {
        console.error('Socket error:', error);
        if (this.reconnectAttempts === 0) {
          reject(new Error('Socket connection failed'));
        }
      };
    });
  }

  private attemptReconnect(): void {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error('Max reconnect attempts reached');
      return;
    }

    const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts);
    this.reconnectAttempts++;

    setTimeout(() => {
      this.connectSocket().catch(() => {});
    }, delay);
  }

  disconnectSocket(): void {
    if (this.socket) {
      this.socket.close();
      this.socket = null;
    }
    this.listeners.clear();
  }

  on(event: string, callback: (data: unknown) => void): () => void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(callback);

    return () => {
      this.listeners.get(event)?.delete(callback);
    };
  }

  private notifyListeners(event: string, data: unknown): void {
    this.listeners.get(event)?.forEach((callback) => callback(data));
  }

  // Event types
  static readonly EVENTS = {
    QUEUE_UPDATED: 'queue:updated',
    TIMER_UPDATE: 'timer:update',
    TOKEN_CALLED: 'token:called',
    TOKEN_COMPLETED: 'token:completed',
    PATIENT_CHECKED_IN: 'patient:checked_in',
    DISPLAY_SYNC: 'display:sync',
    OFFLINE: 'offline',
    ONLINE: 'online',
  } as const;
}

export const api = new ApiClient();