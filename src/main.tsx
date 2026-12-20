import './bootstrap';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles/index.css';
import { RESEEDED_FLAG } from './lib/storage';
import { useAuthStore } from './store/authStore';
import { useBookingStore } from './store/bookingStore';
import { useCartStore } from './store/cartStore';
import { useCatalogueStore } from './store/catalogueStore';
import { useOrderStore } from './store/orderStore';
import { toast } from './store/uiStore';

// Tell the user when stored data was replaced because the schema changed.
try {
  if (sessionStorage.getItem(RESEEDED_FLAG)) {
    sessionStorage.removeItem(RESEEDED_FLAG);
    setTimeout(() => toast('The demo data format changed, so demo data was reset to the original seed.', 'info', 8000), 300);
  }
} catch {
  /* ignore */
}

// Cross-tab sync: when another tab writes a group1:* key, rehydrate the matching store.
window.addEventListener('storage', (e) => {
  if (!e.key?.startsWith('group1:')) return;
  if (e.key === 'group1:auth') void useAuthStore.persist.rehydrate();
  else if (e.key === 'group1:catalogue') void useCatalogueStore.persist.rehydrate();
  else if (e.key === 'group1:orders') void useOrderStore.persist.rehydrate();
  else if (e.key === 'group1:bookings') void useBookingStore.persist.rehydrate();
  else if (e.key === `group1:cart:${useCartStore.getState().owner}`) useCartStore.getState().reload();
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
