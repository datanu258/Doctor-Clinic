import type { Handler, HandlerEvent, HandlerContext } from '@netlify/functions';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_ANON_KEY!
);

interface BookingRequest {
  phone: string;
  preferredSlot?: string;
}

interface CheckInRequest {
  token: number;
  latitude: number;
  longitude: number;
  accuracy: number;
}

interface ManualCheckInRequest {
  token: number;
  otp: string;
  receptionistId: string;
}

const GEOFENCE_CENTER_LAT = parseFloat(process.env.VITE_GEOFENCE_CENTER_LAT || '22.5726');
const GEOFENCE_CENTER_LNG = parseFloat(process.env.VITE_GEOFENCE_CENTER_LNG || '88.3639');
const GEOFENCE_RADIUS = parseInt(process.env.VITE_GEOFENCE_RADIUS_METERS || '100');
const SOFT_FAIL_THRESHOLD = parseInt(process.env.VITE_GEOFENCE_SOFT_FAIL_THRESHOLD || '50');
const MAX_CONSULTATION_MINUTES = parseInt(process.env.VITE_MAX_CONSULTATION_MINUTES || '30');
const DAILY_SLOT_LIMIT = parseInt(process.env.VITE_DAILY_SLOT_LIMIT || '25');

function calculateDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function generateOTP(): string {
  return Math.floor(1000 + Math.random() * 9000).toString();
}

function getTodayISO(): string {
  return new Date().toISOString().split('T')[0];
}

const handler: Handler = async (event: HandlerEvent, _context: HandlerContext) => {
  const path = event.path.replace('/.netlify/functions/api', '');
  const method = event.httpMethod;

  // CORS headers
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Content-Type': 'application/json',
  };

  if (method === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  try {
    // Booking endpoints
    if (path === '/bookings' && method === 'POST') {
      const body: BookingRequest = JSON.parse(event.body || '{}');
      const today = getTodayISO();

      // Check daily limit
      const { count } = await supabase
        .from('bookings')
        .select('*', { count: 'exact', head: true })
        .eq('booking_date', today)
        .neq('status', 'CANCELLED');

      if ((count || 0) >= DAILY_SLOT_LIMIT) {
        // Check waitlist
        const { data: waitlist } = await supabase
          .from('bookings')
          .select('*')
          .eq('booking_date', today)
          .eq('status', 'WAITLIST')
          .order('waitlist_position', { ascending: true });

        return {
          statusCode: 200,
          headers,
          body: JSON.stringify({
            success: false,
            message: 'Daily slots full',
            waitlistPosition: (waitlist?.length || 0) + 1,
          }),
        };
      }

      // Check existing booking
      const { data: existing } = await supabase
        .from('bookings')
        .select('*')
        .eq('phone', body.phone)
        .eq('booking_date', today)
        .neq('status', 'CANCELLED')
        .single();

      if (existing) {
        return {
          statusCode: 200,
          headers,
          body: JSON.stringify({
            success: false,
            message: 'Already booked',
            token: existing.token,
          }),
        };
      }

      // Create booking
      const { data: maxToken } = await supabase
        .from('bookings')
        .select('token')
        .eq('booking_date', today)
        .order('token', { ascending: false })
        .limit(1)
        .single();

      const token = (maxToken?.token || 0) + 1;

      const { data: booking, error } = await supabase
        .from('bookings')
        .insert({
          phone: body.phone,
          token,
          status: 'BOOKED',
          booking_date: today,
          booking_time: new Date().toISOString(),
          estimated_wait: token * 7, // rough estimate
        })
        .select()
        .single();

      if (error) throw error;

      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          success: true,
          token: booking.token,
          status: booking.status,
          estimatedWait: booking.estimated_wait,
          message: 'Booking confirmed',
        }),
      };
    }

    if (path.startsWith('/bookings/') && method === 'GET') {
      const phone = path.split('/bookings/')[1];
      const today = getTodayISO();

      const { data } = await supabase
        .from('bookings')
        .select('*')
        .eq('phone', phone)
        .eq('booking_date', today)
        .neq('status', 'CANCELLED')
        .order('token', { ascending: true })
        .limit(1)
        .single();

      return {
        statusCode: 200,
        headers,
        body: JSON.stringify(data || null),
      };
    }

    if (path.match(/^\/bookings\/\d+\/cancel$/) && method === 'POST') {
      const token = parseInt(path.match(/\/bookings\/(\d+)\/cancel/)?.[1] || '0');
      const today = getTodayISO();

      await supabase
        .from('bookings')
        .update({ status: 'CANCELLED' })
        .eq('token', token)
        .eq('booking_date', today);

      // Trigger cascade if needed
      // ... cascade logic here

      return { statusCode: 200, headers, body: JSON.stringify({ success: true }) };
    }

    // Check-in endpoints
    if (path === '/checkin' && method === 'POST') {
      const body: CheckInRequest = JSON.parse(event.body || '{}');
      const today = getTodayISO();

      const distance = calculateDistance(
        body.latitude,
        body.longitude,
        GEOFENCE_CENTER_LAT,
        GEOFENCE_CENTER_LNG
      );

      const { data: booking } = await supabase
        .from('bookings')
        .select('*')
        .eq('token', body.token)
        .eq('booking_date', today)
        .single();

      if (!booking) {
        return {
          statusCode: 404,
          headers,
          body: JSON.stringify({ success: false, message: 'Booking not found' }),
        };
      }

      if (distance > GEOFENCE_RADIUS) {
        return {
          statusCode: 200,
          headers,
          body: JSON.stringify({
            success: false,
            message: 'Outside clinic radius',
            distance: Math.round(distance),
            rejected: true,
          }),
        };
      }

      const softFail = body.accuracy > SOFT_FAIL_THRESHOLD && distance <= GEOFENCE_RADIUS;

      if (softFail) {
        return {
          statusCode: 200,
          headers,
          body: JSON.stringify({
            success: false,
            message: 'GPS accuracy low',
            distance: Math.round(distance),
            accuracy: Math.round(body.accuracy),
            softFail: true,
          }),
        };
      }

      // Success
      await supabase
        .from('bookings')
        .update({
          status: 'CHECKED_IN',
          check_in_time: new Date().toISOString(),
        })
        .eq('token', body.token)
        .eq('booking_date', today);

      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          success: true,
          status: 'CHECKED_IN',
          message: 'Check-in successful',
          distance: Math.round(distance),
        }),
      };
    }

    if (path === '/checkin/manual' && method === 'POST') {
      const body: ManualCheckInRequest = JSON.parse(event.body || '{}');
      const today = getTodayISO();

      // In real app, verify OTP with receptionist session
      // For now, accept any 4-digit OTP
      if (body.otp.length !== 4 || !/^\d{4}$/.test(body.otp)) {
        return {
          statusCode: 400,
          headers,
          body: JSON.stringify({ success: false, message: 'Invalid OTP' }),
        };
      }

      await supabase
        .from('bookings')
        .update({
          status: 'CHECKED_IN',
          check_in_time: new Date().toISOString(),
        })
        .eq('token', body.token)
        .eq('booking_date', today);

      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          success: true,
          status: 'CHECKED_IN',
          message: 'Manual check-in successful',
        }),
      };
    }

    // Queue endpoints
    if (path === '/queue/live' && method === 'GET') {
      const today = getTodayISO();

      const { data: patients } = await supabase
        .from('bookings')
        .select('*')
        .eq('booking_date', today)
        .order('token', { ascending: true });

      const activePatients = patients?.filter((p) => !['COMPLETED', 'CANCELLED', 'NO_SHOW_CANCELLED'].includes(p.status)) || [];
      const waitlistPatients = patients?.filter((p) => p.status === 'WAITLIST') || [];

      const currentToken = activePatients.find((p) => p.status === 'CALLED' || p.status === 'CHECKED_IN')?.token || null;
      const nextTokens = activePatients
        .filter((p) => p.status === 'BOOKED')
        .map((p) => p.token)
        .slice(0, 5);

      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          patients: activePatients,
          currentToken,
          nextTokens,
          totalBooked: patients?.filter((p) => p.status !== 'WAITLIST' && p.status !== 'CANCELLED').length || 0,
          totalWaitlist: waitlistPatients.length,
          clinicStatus: 'OPEN',
          lastUpdated: new Date().toISOString(),
        }),
      };
    }

    if (path === '/queue/call' && method === 'POST') {
      const today = getTodayISO();

      // Get next BOOKED patient
      const { data: nextPatient } = await supabase
        .from('bookings')
        .select('*')
        .eq('booking_date', today)
        .eq('status', 'BOOKED')
        .order('token', { ascending: true })
        .limit(1)
        .single();

      if (nextPatient) {
        await supabase
          .from('bookings')
          .update({
            status: 'CALLED',
            called_time: new Date().toISOString(),
          })
          .eq('token', nextPatient.token)
          .eq('booking_date', today);
      }

      return { statusCode: 200, headers, body: JSON.stringify({ success: true }) };
    }

    if (path.match(/^\/queue\/\d+\/pause$/) && method === 'POST') {
      const token = parseInt(path.match(/\/queue\/(\d+)\/pause/)?.[1] || '0');
      const today = getTodayISO();

      // Timer pause is handled client-side, just notify
      return { statusCode: 200, headers, body: JSON.stringify({ success: true }) };
    }

    if (path.match(/^\/queue\/\d+\/resume$/) && method === 'POST') {
      return { statusCode: 200, headers, body: JSON.stringify({ success: true }) };
    }

    if (path.match(/^\/queue\/\d+\/complete$/) && method === 'POST') {
      const token = parseInt(path.match(/\/queue\/(\d+)\/complete/)?.[1] || '0');
      const today = getTodayISO();

      await supabase
        .from('bookings')
        .update({
          status: 'COMPLETED',
          completed_time: new Date().toISOString(),
        })
        .eq('token', token)
        .eq('booking_date', today);

      return { statusCode: 200, headers, body: JSON.stringify({ success: true }) };
    }

    if (path === '/queue/walkin' && method === 'POST') {
      const { name } = JSON.parse(event.body || '{}');
      const today = getTodayISO();

      const { data: maxToken } = await supabase
        .from('bookings')
        .select('token')
        .eq('booking_date', today)
        .order('token', { ascending: false })
        .limit(1)
        .single();

      const token = (maxToken?.token || 0) + 1;

      const { data } = await supabase
        .from('bookings')
        .insert({
          name,
          token,
          status: 'WAITING',
          booking_date: today,
          booking_time: new Date().toISOString(),
          is_walk_in: true,
        })
        .select()
        .single();

      return {
        statusCode: 200,
        headers,
        body: JSON.stringify(data),
      };
    }

    // Display endpoints
    if (path === '/display/state' && method === 'GET') {
      const today = getTodayISO();

      const { data: patients } = await supabase
        .from('bookings')
        .select('*')
        .eq('booking_date', today)
        .order('token', { ascending: true });

      const activePatients = patients?.filter((p) => !['COMPLETED', 'CANCELLED', 'NO_SHOW_CANCELLED'].includes(p.status)) || [];

      const currentToken = activePatients.find((p) => p.status === 'CALLED' || p.status === 'CHECKED_IN')?.token || null;
      const nextTokens = activePatients.filter((p) => p.status === 'BOOKED').map((p) => p.token).slice(0, 5);

      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          currentToken,
          timerSeconds: 0,
          isPaused: false,
          nextTokens,
          clinicName: 'Dr. P.K. Mahato Clinic',
          doctorName: 'Dr. P.K. Mahato',
          room: 'Room 1',
          hours: '8:00 AM – 3:00 PM',
          isOnline: true,
          lastSync: new Date().toISOString(),
        }),
      };
    }

    if (path === '/display/refresh' && method === 'POST') {
      // Trigger display refresh via WebSocket broadcast
      return { statusCode: 200, headers, body: JSON.stringify({ success: true }) };
    }

    if (path === '/config/geofence' && method === 'GET') {
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          centerLat: GEOFENCE_CENTER_LAT,
          centerLng: GEOFENCE_CENTER_LNG,
          radiusMeters: GEOFENCE_RADIUS,
          softFailThreshold: SOFT_FAIL_THRESHOLD,
          hardFailThreshold: GEOFENCE_RADIUS,
        }),
      };
    }

    // Not found
    return {
      statusCode: 404,
      headers,
      body: JSON.stringify({ error: 'Not found' }),
    };
  } catch (error) {
    console.error('API Error:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: 'Internal server error' }),
    };
  }
};

export { handler };