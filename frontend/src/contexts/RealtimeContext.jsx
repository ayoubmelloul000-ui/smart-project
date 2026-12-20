// Temps réel : connexion Socket.IO authentifiée + notifications d'alertes
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';
import { ALERT_LABELS } from '../services/format';

const RealtimeContext = createContext(null);

export function RealtimeProvider({ children }) {
  const { user } = useAuth();
  const [connected, setConnected] = useState(false);
  const [toasts, setToasts] = useState([]);
  const bus = useRef(new EventTarget());

  const notify = useCallback((text, kind = 'ok') => {
    const id = Math.random().toString(36).slice(2);
    setToasts((t) => [...t.slice(-3), { id, text, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 6000);
  }, []);

  useEffect(() => {
    if (!user) return undefined;
    const socket = io({ auth: { token: localStorage.getItem('token') }, transports: ['websocket', 'polling'] });
    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => setConnected(false));
    for (const evt of ['measurement', 'device', 'alert', 'command', 'cycle', 'event']) {
      socket.on(evt, (data) => bus.current.dispatchEvent(new CustomEvent(evt, { detail: data })));
    }
    socket.on('alert', (a) => {
      if (a.status === 'NEW' && user.preferences?.alertNotifications !== false) {
        notify(`${ALERT_LABELS[a.type] || a.type} — ${a.message}`, a.severity);
      }
    });
    return () => socket.disconnect();
  }, [user, notify]);

  // Abonnement d'un composant à un type d'événement temps réel
  const subscribe = useCallback((evt, handler) => {
    const fn = (e) => handler(e.detail);
    bus.current.addEventListener(evt, fn);
    return () => bus.current.removeEventListener(evt, fn);
  }, []);

  return (
    <RealtimeContext.Provider value={{ connected, subscribe, notify }}>
      {children}
      <div className="toasts">
        {toasts.map((t) => <div key={t.id} className={`toast ${t.kind}`}>{t.text}</div>)}
      </div>
    </RealtimeContext.Provider>
  );
}

export const useRealtime = () => useContext(RealtimeContext);

// Hook pratique : useLive('measurement', (m) => ...)
export function useLive(evt, handler) {
  const { subscribe } = useRealtime();
  const ref = useRef(handler);
  ref.current = handler;
  useEffect(() => subscribe(evt, (d) => ref.current(d)), [evt, subscribe]);
}
