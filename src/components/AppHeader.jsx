import { useNavigate } from "react-router-dom";

import { useAuth } from "../hooks/useAuth";

export default function AppHeader({ showBack = false, backPath = "/" }) {
  const { user, actions } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await actions.logout();
      navigate("/login", { replace: true });
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  const handleBack = () => {
    navigate(backPath);
  };

  if (!user) return null;

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-black/40 backdrop-blur-md border-b border-white/10">
      <div className="mx-auto max-w-7xl px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-4">
          {showBack && (
            <button
              onClick={handleBack}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white/90 hover:text-white transition"
            >
              <span>←</span>
              <span>Back</span>
            </button>
          )}
          <h1 className="text-xl font-semibold tracking-wider text-white">
            🎁 SecretSanta
          </h1>
        </div>

        <div className="flex items-center gap-4">
          <span className="text-white/60 text-sm hidden md:block">
            {user.email}
          </span>
          <button
            onClick={handleLogout}
            className="px-4 py-2 rounded-xl bg-red-600/80 hover:bg-red-600 text-white font-medium transition shadow-lg active:scale-95"
          >
            Logout
          </button>
        </div>
      </div>
    </nav>
  );
}

