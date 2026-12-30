# Dr. P.K. Mahato Clinic Queue Management System

A complete frontend solution for automated clinic wait time management with geofenced check-in, real-time waiting room display, and consultation duration timer.

## Features

### 🎯 Core Features
- **Patient Mobile App (PWA)** - Book appointments, geofenced check-in, live queue tracking
- **Reception Dashboard** - Queue management, manual check-in, walk-ins, display control
- **Doctor Panel** - Call next patient, pause/resume timer, consultation notes, history
- **Waiting Room Display** - Full-screen TV/kiosk view with live token & timer

### 🔧 Technical Highlights
- **Geofenced Check-in** - GPS verification with 100m radius, soft-fail (50-100m), OTP fallback
- **Real-time Sync** - WebSocket + HTTP fallback, auto-reconnect, offline mode
- **Consultation Timer** - Count-up timer with pause/resume, 25min warning, 30min max
- **PWA Ready** - Installable, offline-first with Service Worker caching
- **Accessibility** - WCAG 2.1 AA compliant, Bengali/English support
- **Responsive** - Mobile-first, works on phones, tablets, desktop, TV

## Quick Start

### Prerequisites
- Node.js 18+
- npm or yarn

### Installation

```bash
# Navigate to project
cd clinic-queue-system

# Install dependencies
npm install

# Copy environment variables
cp .env.example .env.local

# Start development server
npm run dev
```

The app will be available at `http://localhost:3000`

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `VITE_API_BASE` | Backend API URL | `/api` |
| `VITE_SOCKET_URL` | WebSocket server URL | `/` |
| `VITE_GEOFENCE_CENTER_LAT` | Clinic latitude | `22.5726` |
| `VITE_GEOFENCE_CENTER_LNG` | Clinic longitude | `88.3639` |
| `VITE_GEOFENCE_RADIUS_METERS` | Check-in radius | `100` |
| `VITE_MAX_CONSULTATION_MINUTES` | Max consultation time | `30` |
| `VITE_DAILY_SLOT_LIMIT` | Daily patient limit | `25` |

See `.env.example` for all options.

## Project Structure

```
src/
├── components/
│   ├── ui/              # Atomic components (Button, Input, Badge, Card, Toast)
│   ├── composite/       # Molecular components (TokenCard, TimerDisplay, GeofenceBanner, etc.)
│   └── layout/          # Layout components (Header)
├── pages/
│   ├── PatientHome.tsx  # Patient main view
│   ├── Booking.tsx      # Appointment booking
│   ├── History.tsx      # Visit history
│   ├── Settings.tsx     # App settings
│   ├── ReceptionDashboard.tsx  # Reception queue management
│   ├── DoctorPanel.tsx  # Doctor consultation panel
│   └── WaitingRoomDisplay.tsx  # TV/Kiosk display
├── stores/
│   └── queueStore.ts    # Zustand store with persistence
├── lib/
│   ├── api.ts           # API client + WebSocket
│   └── utils.ts         # Helper functions
├── types/
│   └── index.ts         # TypeScript types
├── styles/
│   └── index.css        # Tailwind + custom styles
├── App.tsx              # Router + layout switching
└── main.tsx             # Entry point
```

## Deployment

### Netlify (Recommended)

1. Push to GitHub
2. Connect repository to Netlify
3. Build settings:
   - Build command: `npm run build`
   - Publish directory: `dist`
4. Add environment variables in Netlify dashboard
5. Deploy!

### Vercel

```bash
npm i -g vercel
vercel
```

### Docker

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "run", "preview", "--", "--host", "0.0.0.0"]
```

```bash
docker build -t clinic-queue .
docker run -p 3000:3000 clinic-queue
```

## Routes

| Path | Role | Description |
|------|------|-------------|
| `/` | Patient | Home - token view, check-in |
| `/booking` | Patient | Book new appointment |
| `/history` | Patient | Visit history |
| `/settings` | Patient | App settings |
| `/reception` | Receptionist | Queue dashboard |
| `/reception/display` | Display | Waiting room TV view |
| `/doctor` | Doctor | Consultation panel |

## Tech Stack

- **Framework**: React 18 + TypeScript + Vite
- **Routing**: React Router 6
- **State**: Zustand + TanStack Query
- **Real-time**: Socket.io Client
- **Styling**: Tailwind CSS
- **PWA**: Vite PWA Plugin (Workbox)
- **Icons**: Lucide React
- **Date**: date-fns (with Bengali locale)
- **Storage**: IndexedDB (idb) + localStorage

## Accessibility

- WCAG 2.1 AA compliant
- Semantic HTML5
- ARIA labels & live regions
- Keyboard navigation
- Focus visible states
- Color contrast ≥ 4.5:1
- Reduced motion support
- Bengali + English support

## Browser Support

- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+
- Mobile browsers (iOS Safari, Chrome for Android)

## License

MIT License - Feel free to use for your clinic.

## Support

For issues or customization requests, please open a GitHub issue.