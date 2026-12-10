import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";

import { useAuth } from "../hooks/useAuth.jsx";
import { pushToast } from "./Notifications.jsx";

export default function AuthForm({ mode = "login" }) {
  const isRegister = mode === "register";
  const { actions } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const rawRedirect = searchParams.get("redirect");
  const safeRedirect =
    rawRedirect && rawRedirect.startsWith("/") && !rawRedirect.startsWith("//")
      ? rawRedirect
      : "/";
  const [form, setForm] = useState({
    email: "",
    password: "",
    displayName: "",
  });
  const [busy, setBusy] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      if (isRegister) {
        await actions.register({
          email: form.email,
          password: form.password,
          displayName: form.displayName,
        });
        pushToast({ tone: "success", title: "Account ready", message: "Your encryption keys are stored securely." });
        if (actions.logout) {
          await actions.logout();
        }
        const loginTarget = rawRedirect
          ? `/login?redirect=${encodeURIComponent(safeRedirect)}`
          : "/login";
        navigate(loginTarget, { replace: true });
      } else {
        await actions.login({ email: form.email, password: form.password });
        pushToast({ tone: "success", title: "Welcome back", message: "Private key unlocked for this session." });
        navigate(safeRedirect, { replace: true });
      }
    } catch (error) {
      console.error(error);
      pushToast({ tone: "danger", title: "Auth failed", message: error.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto mt-12 max-w-md p-8">
      <h1 className="text-3xl font-bold text-white">{isRegister ? "Create account" : "Welcome back"}</h1>
      <p className="mt-2 text-sm text-cyan-100/60">
        {isRegister ? "Generate your Secret Santa identity" : "Unlock your encrypted profile"}
      </p>

      <form className="mt-8 flex flex-col gap-4" onSubmit={handleSubmit}>
        {isRegister && (
          <div>
            <label className="text-sm font-medium text-cyan-200/80">Display name</label>
            <input
              className="mt-2 w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-white placeholder:text-white/20 focus:border-cyan-400 focus:outline-none transition-colors"
              name="displayName"
              value={form.displayName}
              onChange={handleChange}
              placeholder="Snowflake Sage"
              required
            />
          </div>
        )}
        <div>
          <label className="text-sm font-medium text-cyan-200/80">Email</label>
          <input
            className="mt-2 w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-white placeholder:text-white/20 focus:border-cyan-400 focus:outline-none transition-colors"
            type="email"
            name="email"
            value={form.email}
            onChange={handleChange}
            placeholder="you@example.com"
            required
          />
        </div>
        <div>
          <label className="text-sm font-medium text-cyan-200/80">Password</label>
          <input
            className="mt-2 w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-white placeholder:text-white/20 focus:border-cyan-400 focus:outline-none transition-colors"
            type="password"
            name="password"
            value={form.password}
            onChange={handleChange}
            placeholder="••••••••"
            minLength={10}
            required
          />
        </div>
        <button
          type="submit"
          disabled={busy}
          className="btn-primary flex items-center justify-center gap-2 disabled:opacity-70 mt-4 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white border-none"
        >
          {busy ? "Processing..." : isRegister ? "Register" : "Login"}
        </button>
      </form>

      <div className="mt-6 text-center text-sm text-cyan-100/50">
        {isRegister ? (
          <span>
            Already have an account?{" "}
            <Link
              className="text-cyan-400 hover:text-cyan-300 transition-colors"
              to={rawRedirect ? `/login?redirect=${encodeURIComponent(safeRedirect)}` : "/login"}
            >
              Sign in
            </Link>
          </span>
        ) : (
          <span>
            Need an account?{" "}
            <Link
              className="text-cyan-400 hover:text-cyan-300 transition-colors"
              to={rawRedirect ? `/register?redirect=${encodeURIComponent(safeRedirect)}` : "/register"}
            >
              Register
            </Link>
          </span>
        )}
      </div>
    </div>
  );
}
