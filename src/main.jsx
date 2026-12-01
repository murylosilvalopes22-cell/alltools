import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import { PreferencesProvider } from './contexts/PreferencesContext.jsx'
import { AuthProvider } from './contexts/AuthContext.jsx'
import './index.css'

const reloadOnceWithGuard = (storageKey, cooldownMs = 15000) => {
  try {
    const last = Number(sessionStorage.getItem(storageKey) || 0);
    if (last && Date.now() - last < cooldownMs) {
      return false;
    }
    sessionStorage.setItem(storageKey, String(Date.now()));
  } catch {
    // ignore storage errors
  }
  window.location.reload();
  return true;
};

window.addEventListener('vite:preloadError', (event) => {
  event.preventDefault();
  reloadOnceWithGuard('suporte_chunk_reload_at');
});

if ('serviceWorker' in navigator) {
  navigator.serviceWorker
    .getRegistrations()
    .then((registrations) => Promise.all(registrations.map((reg) => reg.unregister())))
    .catch(() => {});
}

if ('caches' in window) {
  caches.keys().then((keys) => {
    keys
      .filter((key) => key.startsWith('workbox-precache'))
      .forEach((key) => caches.delete(key));
  }).catch(() => {});
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AuthProvider>
      <PreferencesProvider>
        <App />
      </PreferencesProvider>
    </AuthProvider>
  </React.StrictMode>,
)
