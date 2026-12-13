import { useState } from 'react';
import { useAuth } from './auth';
import { AdminPage } from './pages/AdminPage';
import { AuthPage } from './pages/AuthPage';
import { EventsPage } from './pages/EventPage';
import { MyBookingsPage } from './pages/MyBookingPage';

type Tab = 'events' | 'bookings' | 'admin';

export default function App() {
  const { user, logout } = useAuth();
  const [tab, setTab] = useState<Tab>('events');
  if (!user) return <AuthPage />;

  const tabs: [Tab, string][] = [['events', 'Events'], ['bookings', 'My Bookings'], ...(user.role === 'admin' ? [['admin', 'Admin'] as [Tab, string]] : [])];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <header className="sticky top-0 z-10 bg-white/90 shadow-sm backdrop-blur">
        <nav className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-3">
          <span className="text-lg font-bold text-indigo-600">TicketHub</span>
          <div className="flex gap-1">
            {tabs.map(([key, label]) => (
              <button key={key} onClick={() => setTab(key)}
                className={`rounded-lg px-3 py-1.5 text-sm font-medium ${tab === key ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-100'}`}>
                {label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-3 text-sm">
            <span className="hidden text-slate-500 sm:inline">{user.name}</span>
            <button onClick={logout} className="text-rose-600 hover:underline">Log out</button>
          </div>
        </nav>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">
        {tab === 'events' && <EventsPage />}
        {tab === 'bookings' && <MyBookingsPage />}
        {tab === 'admin' && user.role === 'admin' && <AdminPage />}
      </main>
    </div>
  );
}
