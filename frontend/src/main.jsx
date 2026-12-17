import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Toaster } from 'react-hot-toast';
import { getDefaultStore } from 'jotai';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '@/config/firebase';
import { userAtom } from '@/atoms/app.atom';
import './index.css';
import App from './App.jsx';

// Keep userAtom in sync with Firebase auth state across page reloads
if (auth) {
  const store = getDefaultStore();
  onAuthStateChanged(auth, (user) => {
    store.set(userAtom, user ?? null);
  });
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
    <Toaster position="top-right" />
  </StrictMode>
);
