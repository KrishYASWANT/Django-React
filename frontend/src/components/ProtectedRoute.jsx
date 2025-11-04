import { Navigate } from "react-router";
import { jwtDecode } from "jwt-decode";   // ✅ fixed import
import { REFRESH_TOKEN, ACCESS_TOKEN } from "../constants";
import api from "../api";
import { useState, useEffect } from "react";

const ProtectedRoute = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const ok = await auth();
      if (mounted) setIsAuthenticated(ok);
    })();
    return () => (mounted = false);
  }, []);

  const refreshToken = async () => {
    const refresh = localStorage.getItem(REFRESH_TOKEN);
    if (!refresh) return false;
    try {
      const res = await api.post("/api/token/refresh/", { refresh });
      if (res.status === 200 && res.data?.access) {
        localStorage.setItem(ACCESS_TOKEN, res.data.access);
        return true;
      }
      return false;
    } catch (err) {
      console.error("Failed to refresh token", err);
      return false;
    }
  };

  const auth = async () => {
    const token = localStorage.getItem(ACCESS_TOKEN);
    if (!token) return false;
    try {
      const decoded = jwtDecode(token);  // ✅ fixed usage
      const tokenExpiration = decoded.exp;
      const now = Date.now() / 1000;

      if (tokenExpiration < now) {
        const refreshed = await refreshToken();
        return refreshed;
      } else {
        return true;
      }
    } catch (err) {
      console.error("Invalid token", err);
      return await refreshToken();
    }
  };

  if (isAuthenticated === null) return <div>Loading...</div>;
  return isAuthenticated ? children : <Navigate to="/login" replace />;
};

export default ProtectedRoute;
