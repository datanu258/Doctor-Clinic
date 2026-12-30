import type { Handler } from '@netlify/functions';
import { Server as SocketIOServer, Socket } from 'socket.io';
import { createServer } from 'http';

let io: SocketIOServer | null = null;

function getIO(): SocketIOServer {
  if (!io) {
    const httpServer = createServer();
    io = new SocketIOServer(httpServer, {
      cors: {
        origin: '*',
        methods: ['GET', 'POST'],
      },
      transports: ['websocket', 'polling'],
    });

    io.on('connection', (socket: Socket) => {
      console.log('Client connected:', socket.id);

      // Join room based on role
      socket.on('join', (room: string) => {
        socket.join(room);
        console.log(`Socket ${socket.id} joined room: ${room}`);
      });

      socket.on('leave', (room: string) => {
        socket.leave(room);
      });

      // Handle events from clients
      socket.on('queue:updated', (data) => {
        socket.to('reception').emit('queue:updated', data);
        socket.to('doctor').emit('queue:updated', data);
        socket.to('display').emit('display:sync', data);
      });

      socket.on('timer:update', (data) => {
        socket.to('doctor').emit('timer:update', data);
        socket.to('display').emit('display:sync', { timerSeconds: data.seconds, isPaused: data.isPaused });
      });

      socket.on('token:called', (data) => {
        socket.to('display').emit('display:sync', { currentToken: data.token, timerSeconds: 0 });
        socket.to('patient').emit('token:called', data);
      });

      socket.on('token:completed', (data) => {
        socket.to('display').emit('display:sync', { currentToken: null });
      });

      socket.on('patient:checked_in', (data) => {
        socket.to('display').emit('display:sync', { currentToken: data.token });
      });

      socket.on('disconnect', () => {
        console.log('Client disconnected:', socket.id);
      });
    });

    // Start HTTP server on a random port for local development
    // In production (Netlify), this won't be used as functions are serverless
    if (process.env.NODE_ENV === 'development') {
      const PORT = process.env.SOCKET_PORT || 3001;
      httpServer.listen(PORT, () => {
        console.log(`Socket.io server listening on port ${PORT}`);
      });
    }
  }
  return io;
}

const handler: Handler = async (event, context) => {
  // Netlify Functions don't support long-running WebSocket connections directly
  // This is a placeholder for the API endpoint that clients can use to get socket info
  // In production, you'd use a dedicated WebSocket service like:
  // - Pusher
  // - Ably
  // - Socket.io on a separate server (Railway, Render, Fly.io)
  // - Supabase Realtime

  return {
    statusCode: 200,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
    },
    body: JSON.stringify({
      message: 'Socket.io endpoint info',
      development: {
        url: `ws://localhost:${process.env.SOCKET_PORT || 3001}`,
        note: 'In production, use a dedicated WebSocket service',
      },
      production: {
        note: 'Configure Pusher/Ably/Supabase Realtime for real-time features',
        alternatives: [
          'Pusher (pusher.com)',
          'Ably (ably.com)',
          'Supabase Realtime (supabase.com)',
          'Socket.io on Railway/Render/Fly.io',
        ],
      },
      events: [
        'queue:updated',
        'timer:update',
        'token:called',
        'token:completed',
        'patient:checked_in',
        'display:sync',
        'offline',
        'online',
      ],
    }),
  };
};

export { handler };

// For local development, you can run the socket server separately:
// npx tsx netlify/functions/socket-dev.ts