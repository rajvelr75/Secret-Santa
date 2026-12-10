import { Navigate, Route, Routes, useLocation } from "react-router-dom";

import LoadingScreen from "../components/LoadingScreen.jsx";
import Home from "../pages/Home.jsx";
import HostCreate from "../pages/HostCreate.jsx";
import JoinRoom from "../pages/JoinRoom.jsx";
import Login from "../pages/Login.jsx";
import Register from "../pages/Register.jsx";
import Room from "../pages/Room.jsx";
import { useAuth } from "../hooks/useAuth.jsx";

const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <LoadingScreen />;
  if (!user) {
    const redirect = `${location.pathname}${location.search}`;
    return <Navigate to={`/login?redirect=${encodeURIComponent(redirect)}`} replace />;
  }
  return children;
};

export default function AppRouter() {
  return (
    <Routes>
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Home />
          </ProtectedRoute>
        }
      />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route
        path="/host/new"
        element={
          <ProtectedRoute>
            <HostCreate />
          </ProtectedRoute>
        }
      />
      <Route
        path="/join"
        element={
          <ProtectedRoute>
            <JoinRoom />
          </ProtectedRoute>
        }
      />
      <Route
        path="/room/:roomId"
        element={
          <ProtectedRoute>
            <Room />
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}