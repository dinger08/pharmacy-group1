import type { ReactNode } from 'react';
import { createBrowserRouter, RouterProvider, type RouteObject } from 'react-router-dom';
import { AdminLayout } from './components/layout/AdminLayout';
import { ProtectedRoute } from './components/layout/ProtectedRoute';
import { RootLayout } from './components/layout/RootLayout';
import About from './routes/About';
import BookService from './routes/BookService';
import Bookings from './routes/Bookings';
import Cart from './routes/Cart';
import Checkout from './routes/Checkout';
import Home from './routes/Home';
import Login from './routes/Login';
import MedicineDetail from './routes/MedicineDetail';
import NotFound from './routes/NotFound';
import OrderDetail from './routes/OrderDetail';
import Orders from './routes/Orders';
import Services from './routes/Services';
import Shop from './routes/Shop';

const customer = (el: ReactNode) => <ProtectedRoute role="customer">{el}</ProtectedRoute>;

export const routes: RouteObject[] = [
  {
    path: '/admin',
    element: (
      <ProtectedRoute role="pharmacist">
        <AdminLayout />
      </ProtectedRoute>
    ),
    children: [
      // Admin pages (and Recharts) are code-split so customers don't download them.
      { index: true, lazy: async () => ({ Component: (await import('./routes/admin/Overview')).default }) },
      { path: 'prescriptions', lazy: async () => ({ Component: (await import('./routes/admin/Prescriptions')).default }) },
      { path: 'orders', lazy: async () => ({ Component: (await import('./routes/admin/AdminOrders')).default }) },
      { path: 'orders/:id', lazy: async () => ({ Component: (await import('./routes/admin/AdminOrderDetail')).default }) },
      { path: 'inventory', lazy: async () => ({ Component: (await import('./routes/admin/Inventory')).default }) },
      { path: 'bookings', lazy: async () => ({ Component: (await import('./routes/admin/AdminBookings')).default }) },
      { path: 'settings', lazy: async () => ({ Component: (await import('./routes/admin/Settings')).default }) },
      { path: '*', element: <NotFound /> },
    ],
  },
  {
    path: '/',
    element: <RootLayout />,
    children: [
      { index: true, element: <Home /> },
      { path: 'shop', element: <Shop /> },
      { path: 'medicine/:id', element: <MedicineDetail /> },
      { path: 'cart', element: <Cart /> },
      { path: 'checkout', element: customer(<Checkout />) },
      { path: 'orders', element: customer(<Orders />) },
      { path: 'orders/:id', element: customer(<OrderDetail />) },
      { path: 'services', element: <Services /> },
      { path: 'services/book/:serviceId', element: customer(<BookService />) },
      { path: 'bookings', element: customer(<Bookings />) },
      { path: 'login', element: <Login /> },
      { path: 'about', element: <About /> },
      { path: '*', element: <NotFound /> },
    ],
  },
];

const router = createBrowserRouter(routes);

export default function App() {
  return <RouterProvider router={router} />;
}

