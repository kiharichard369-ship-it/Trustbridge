import React, { useEffect, useMemo } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { restoreAuth, selectAuthUser } from './redux/authSlice';

import Navigation from './components/Navigation';
import ProtectedRoute from './components/ProtectedRoute';

// Auth Pages
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';

// Consumer Pages
import ConsumerDashboard from './pages/ConsumerDashboard';
import BrowseProducts from './pages/BrowseProducts';
import ProductDetail from './pages/ProductDetail';
import ShoppingCart from './pages/ShoppingCart';
import PriceComparison from './pages/PriceComparison';

// Merchant Pages
import MerchantDashboard from './pages/MerchantDashboard';
import ProductUploadPage from './pages/ProductUploadPage';
import MerchantProductsList from './pages/MerchantProductsList';
import EditProduct from './pages/EditProduct';

// Admin Pages
import AdminDashboard from './pages/AdminDashboard';
import VerificationQueue from './pages/VerificationQueue';
import AdminUsersManagement from './pages/AdminUsersManagement';
import LoginActivityMonitor from './pages/LoginActivityMonitor';
import FraudAlertsManagement from './pages/FraudAlertsManagement';
import MarketIntelligence from './pages/MarketIntelligence';

import './App.css';

// Admin Protected Route Component
const AdminRoute = ({ children }) => {
  const user = useSelector(selectAuthUser);

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.user_role !== 'admin') {
    return <Navigate to="/consumer/dashboard" replace />;
  }

  return children;
};

function App() {
  const dispatch = useDispatch();
  const user = useSelector(selectAuthUser);

  // Restore auth on app mount
  useEffect(() => {
    dispatch(restoreAuth());
  }, [dispatch]);

  // Memoize default redirect to prevent unnecessary recalculations
  const defaultRedirect = useMemo(() => {
    return user ? '/consumer/dashboard' : '/login';
  }, [user]);

  return (
    <Router>
      {user && <Navigation />}
      <Routes>
        {/* Public routes */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* Consumer Routes */}
        <Route
          path="/consumer/dashboard"
          element={
            <ProtectedRoute requiredRole={['consumer']}>
              <ConsumerDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/cart"
          element={
            <ProtectedRoute requiredRole={['consumer']}>
              <ShoppingCart />
            </ProtectedRoute>
          }
        />
        <Route
          path="/consumer/cart"
          element={
            <ProtectedRoute requiredRole={['consumer']}>
              <ShoppingCart />
            </ProtectedRoute>
          }
        />
        <Route
          path="/products"
          element={
            <ProtectedRoute requiredRole={['consumer']}>
              <BrowseProducts />
            </ProtectedRoute>
          }
        />
        <Route
          path="/consumer/browse"
          element={
            <ProtectedRoute requiredRole={['consumer']}>
              <BrowseProducts />
            </ProtectedRoute>
          }
        />
        <Route
          path="/product/:product_id"
          element={
            <ProtectedRoute requiredRole={['consumer']}>
              <ProductDetail />
            </ProtectedRoute>
          }
        />
        <Route
          path="/consumer/product/:product_id"
          element={
            <ProtectedRoute requiredRole={['consumer']}>
              <ProductDetail />
            </ProtectedRoute>
          }
        />
        <Route
          path="/price-comparison"
          element={
            <ProtectedRoute requiredRole={['consumer']}>
              <PriceComparison />
            </ProtectedRoute>
          }
        />

        {/* Merchant Routes */}
        <Route
          path="/merchant/dashboard"
          element={
            <ProtectedRoute requiredRole={['merchant']}>
              <MerchantDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/merchant/upload-product"
          element={
            <ProtectedRoute requiredRole={['merchant']}>
              <ProductUploadPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/merchant/product/new"
          element={
            <ProtectedRoute requiredRole={['merchant']}>
              <ProductUploadPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/merchant/products"
          element={
            <ProtectedRoute requiredRole={['merchant']}>
              <MerchantProductsList />
            </ProtectedRoute>
          }
        />
        <Route
          path="/merchant/product/:product_id/edit"
          element={
            <ProtectedRoute requiredRole={['merchant']}>
              <EditProduct />
            </ProtectedRoute>
          }
        />

        {/* Admin Routes */}
        <Route path="/admin/dashboard" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
        <Route path="/admin/verification" element={<AdminRoute><VerificationQueue /></AdminRoute>} />
        <Route path="/admin/users" element={<AdminRoute><AdminUsersManagement /></AdminRoute>} />
        <Route path="/admin/login-activity" element={<AdminRoute><LoginActivityMonitor /></AdminRoute>} />
        <Route path="/admin/fraud-alerts" element={<AdminRoute><FraudAlertsManagement /></AdminRoute>} />
        <Route path="/admin/market-intelligence" element={<AdminRoute><MarketIntelligence /></AdminRoute>} />

        {/* Default routes */}
        <Route path="/" element={<Navigate to={defaultRedirect} replace />} />
        <Route path="/unauthorized" element={<div className="page-placeholder"><h1>Access Denied</h1></div>} />
        <Route path="*" element={<Navigate to={defaultRedirect} replace />} />
      </Routes>
    </Router>
  );
}

export default App;