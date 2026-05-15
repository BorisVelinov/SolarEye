import { useAuth } from "@/provider/authProvider";
import { Navigate, Outlet } from "react-router";

export const ProtectedRoute = () => {
  const isDebugAuthBypassEnabled =
    import.meta.env.VITE_DEBUG_AUTH_BYPASS === "true";
  const { token } = useAuth();

  if (isDebugAuthBypassEnabled) {
    return <Outlet />;
  }

  // Check if the user is authenticated
  if (!token) {
    // If not authenticated, redirect to the login page
    return <Navigate to="/" />;
  }

  // If authenticated, render the child routes
  return <Outlet />;
};
