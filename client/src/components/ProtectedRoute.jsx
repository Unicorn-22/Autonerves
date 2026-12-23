import { useContext } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { AuthContext } from "../contexts/AuthContext";

const ProtectedRoute = ({ children, requiredRole, redirectTo }) => {
  const { user, isAuthenticated, loading } = useContext(AuthContext);
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to={redirectTo || (requiredRole === 'dealer' ? '/dealer/login' : '/login')} state={{ from: location }} replace />;
  }

  // The API enforces roles as well; this only keeps the UI consistent.
  if (requiredRole && user.role !== requiredRole && user.role !== "admin") {
    return (
      <div className="page text-center">
        <h1 className="mb-3 text-3xl font-bold">This page is for {requiredRole} accounts</h1>
        <p className="mb-6 text-muted-foreground">You are signed in as a {user.role}.</p>
        <Link to="/" className="text-copper-light">Back to home</Link>
      </div>
    );
  }

  return children;
};

export default ProtectedRoute;
