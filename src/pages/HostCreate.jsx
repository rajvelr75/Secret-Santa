import { useState } from "react";
import { useNavigate } from "react-router-dom";

import AppHeader from "../components/AppHeader.jsx";
import WishlistEditor from "../components/WishlistEditor.jsx";
import { pushToast } from "../components/Notifications.jsx";
import { useAuth } from "../hooks/useAuth.jsx";
import { useRoom } from "../hooks/useRoom.jsx";

export default function HostCreate() {
  const navigate = useNavigate();
  const { profile, publicKey, loading } = useAuth();
  const { actions } = useRoom();

  const [wishlist, setWishlist] = useState([]);
  const [form, setForm] = useState({
    groupName: "",
    hostMode: "player",
    countdown: "",
    autoStart: false,
  });
  const [busy, setBusy] = useState(false);

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setBusy(true);

    try {
      const roomId = await actions.createRoom({
        groupName: form.groupName,
        hostMode: form.hostMode,
        countdown: form.countdown,
        autoStart: form.autoStart,
        wishlist,
      });

      navigate(`/room/${roomId}`);
    } catch (error) {
      pushToast({
        tone: "danger",
        title: "Room creation failed",
        message: error.message,
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-900 to-black px-4 py-16 text-white">
      <AppHeader showBack backPath="/" />

      <div className="mx-auto max-w-3xl space-y-12 pt-20">

        {/* HEADER */}
        <header className="text-center space-y-3">
          <p className="text-sm uppercase tracking-[0.35em] text-white/40">
            Host Setup
          </p>
          <h1 className="text-4xl md:text-5xl font-display font-bold drop-shadow">
            Let’s spin up a room,
            <span className="text-accent ml-2">
              {profile?.displayName ?? "friend"}
            </span>
          </h1>

          <p className="text-white/60 max-w-xl mx-auto">
            Configure your Secret Santa room. Add your wishlist, choose how you want to participate, and set an optional countdown.
          </p>

          {/* Loading state for encryption keys */}
          {!loading && !publicKey && (
            <div className="mt-4 p-4 rounded-xl bg-yellow-900/30 border border-yellow-500/30">
              <p className="text-yellow-200 text-sm">
                ⚠️ Encryption keys are loading... Please wait a moment before creating a room.
              </p>
            </div>
          )}
        </header>

        {/* FORM */}
        <form
          onSubmit={handleSubmit}
          className="rounded-3xl bg-white/10 border border-white/10 shadow-xl backdrop-blur-md p-8 space-y-10"
        >
          {/* GROUP NAME + COUNTDOWN */}
          <div className="grid gap-6 md:grid-cols-2">
            <label className="space-y-2">
              <span className="text-sm text-white/70">Group name</span>
              <input
                name="groupName"
                required
                value={form.groupName}
                onChange={handleChange}
                placeholder="Engineering Elves 2025"
                className="rounded-2xl border border-white/20 bg-white/10 px-4 py-3 focus:ring-2 focus:ring-accent transition w-full"
              />
            </label>

            <label className="space-y-2">
              <span className="text-sm text-white/70">Countdown (optional)</span>
              <input
                type="datetime-local"
                name="countdown"
                value={form.countdown}
                onChange={handleChange}
                className="rounded-2xl border border-white/20 bg-white/10 px-4 py-3 focus:ring-2 focus:ring-accent transition w-full"
              />
            </label>
          </div>

          {/* HOST MODE & AUTOSTART */}
          <div className="grid gap-6 md:grid-cols-2">
            <label className="space-y-2">
              <span className="text-sm text-white/70">Host mode</span>
              <select
                name="hostMode"
                value={form.hostMode}
                onChange={handleChange}
                className="rounded-2xl border border-white/20 bg-white/10 px-4 py-3 w-full focus:ring-2 focus:ring-accent transition"
              >
                <option value="player">I'm playing + organizing</option>
                <option value="organizer">Only organizing (not playing)</option>
              </select>
            </label>

            <label className="flex items-center gap-3 text-sm text-white/70 mt-7 md:mt-0">
              <input
                type="checkbox"
                name="autoStart"
                checked={form.autoStart}
                onChange={handleChange}
                className="size-5 rounded border-white/30 bg-white/10 focus:ring-accent"
              />
              Auto-start the draw when countdown expires
            </label>
          </div>

          {/* WISHLIST EDITOR */}
          {form.hostMode !== "organizer" && (
            <WishlistEditor
              label="Your wishlist"
              value={wishlist}
              onChange={setWishlist}
            />
          )}

          {/* SUBMIT BUTTON */}
          <button
            type="submit"
            disabled={busy || !publicKey}
            className="w-full bg-accent hover:bg-accent/80 text-black font-semibold py-3 rounded-2xl shadow-xl transition disabled:opacity-50"
          >
            {busy ? "Encrypting..." : !publicKey ? "Loading keys..." : "Create Room"}
          </button>
        </form>
      </div>
    </main>
  );
}
