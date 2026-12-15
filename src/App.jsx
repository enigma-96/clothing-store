import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Home from './pages/Home';
import ProductDetail from './pages/ProductDetail';
import Login from './pages/Login';
import Signup from './pages/Signup';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import Wishlist from './pages/Wishlist';
import Profile from './pages/Profile';
import OrderHistory from './pages/OrderHistory';
import Category from './pages/Category';
import './index.css';
import './styles/aura-ui.css';

import Footer from './components/Footer';
import MainLayout from './layouts/MainLayout';

// Lazy Load Admin Components for Security & Performance
const AdminMigration = lazy(() => import('./pages/AdminMigration'));
const AdminSignup = lazy(() => import('./pages/AdminSignup'));
const AdminLogin = lazy(() => import('./pages/AdminLogin'));
const Dashboard = lazy(() => import('./pages/admin/Dashboard'));
const Products = lazy(() => import('./pages/admin/Products'));
const Orders = lazy(() => import('./pages/admin/Orders'));
const Users = lazy(() => import('./pages/admin/Users'));
const Security = lazy(() => import('./pages/admin/Security'));
import AdminGateway from './components/AdminGateway';

import AdminRoute from './components/AdminRoute';
import SystemError from './pages/trap/SystemError';
import SysAdmin from './pages/trap/SysAdmin';
import CaptchaChallenge from './pages/CaptchaChallenge';
import NotFound from './pages/NotFound';




import { useSecurity } from './context/SecurityContext';

export default function App() {
  const { bridgeActive } = useSecurity();

  return (
    <div className="app">
      <Routes>
        {/* Hidden Kinetic Gateway - Securely verified via AdminGateway component */}
        <Route path="/gateway/:token/*" element={<AdminGateway />}>
          <Route index element={<Dashboard />} />
          <Route path="products" element={<Products />} />
          <Route path="orders" element={<Orders />} />
          <Route path="users" element={<Users />} />
          <Route path="security" element={<Security />} />
          <Route path="*" element={<Navigate to="." replace />} />
        </Route>

        {/* Public Routes */}
        <Route element={<MainLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/category/:id" element={<Category />} />
          <Route path="/product/:id" element={<ProductDetail />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/wishlist" element={<Wishlist />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/orders" element={<OrderHistory />} />
          <Route path="*" element={<NotFound />} />
        </Route>

        {/* Honeypot Traps (Standard Admin Paths) */}
        <Route path="/sysadmin" element={<SysAdmin />} />
        <Route path="/admin" element={<SystemError />} />
        <Route path="/admin-login" element={<SystemError />} />
        <Route path="/admin-signup" element={<SystemError />} />
        <Route path="/admin-setup" element={<SystemError />} />
        <Route path="/administrator" element={<SystemError />} />
        <Route path="/wp-admin" element={<SystemError />} />

        {/* Robots.txt Bait Traps - Now direct to SystemError for deception */}
        <Route path="/admin-portal" element={<SystemError />} />
        <Route path="/admin-keys" element={<SystemError />} />
        <Route path="/sensitive-data.txt" element={<SystemError />} />
        <Route path="/backup/db.sql" element={<SystemError />} />
        <Route path="/config/secrets.json" element={<SystemError />} />

        {/* Captcha Verification */}
        <Route path="/verify-human" element={<CaptchaChallenge />} />

        {/* Trap Routes - No Layout (Isolated) */}
        <Route path="/system-error" element={<SystemError />} />
        <Route path="/admin-old" element={<SystemError />} />
      </Routes>
    </div>
  );
}
