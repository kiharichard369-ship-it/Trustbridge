import React from 'react';
import { Navigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { selectAuthUser, selectAuthToken } from '../redux/authSlice';

const ProtectedRoute = ({ children, requiredRole }) => {
  const user = useSelector(selectAuthUser);
  const token = useSelector(selectAuthToken);

  // No authentication
  if (!token || !user) {
    return <Navigate to="/login" replace />;
  }

  // Check role if specified
  if (requiredRole && !requiredRole.includes(user.user_role)) {
    return <Navigate to="/unauthorized" replace />;
  }

  return children;
};

export default ProtectedRoute;