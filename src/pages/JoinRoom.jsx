import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

import AppHeader from "../components/AppHeader.jsx";
import WishlistEditor from "../components/WishlistEditor.jsx";
import { pushToast } from "../components/Notifications.jsx";
import { useAuth } from "../hooks/useAuth.jsx";
import { useRoom } from "../hooks/useRoom.jsx";

export default function JoinRoom() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, profile, publicKey } = useAuth();
  const { actions } = useRoom();

  const [roomCode, setRoomCode] = useState(() => (searchParams.get("code") || "").toUpperCase());
  const [wishlist, setWishlist] = useState([]);
  const [displayName, setDisplayName] = useState(profile?.displayName ?? "");
  const [email, setEmail] = useState(profile?.email ?? "");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (profile?.displayName && !displayName) {
      setDisplayName(profile.displayName);
    }
    if (profile?.email && !email) {
      setEmail(profile.email);
    }
  }, [profile?.displayName, profile?.email, displayName, email]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setBusy(true);

    // Ensure displayName is not empty
    const finalDisplayName = displayName.trim() || profile?.displayName || user?.email?.split("@")[0] || "Participant";

    try {
      const roomId = await actions.joinRoom({
        roomCode,
        wishlist,
        displayName: finalDisplayName,
        email: email.trim() || profile?.email || user?.email || "",
        participantPublicKey: publicKey,
      });

      if (roomId) {
        navigate(`/room/${roomId}`);
      } else {
        pushToast({
          tone: "success",
          title: "Joined room",
          message: "Room key will be distributed automatically by the host.",
        });
      }
    } catch (error) {
      pushToast({
        tone: "danger",
        title: "Unable to join",
        message: error.message,
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-950 to-black px-4 py-16 text-white">
      <AppHeader showBack backPath="/" />

      <div className="mx-auto max-w-3xl space-y-12 pt-20">

        {/* HEADER */}
        <header className="text-center space-y-3">
          <p className="text-sm uppercase tracking-[0.35em] text-white/40">
            Join Room
          </p>
          <h1 className="text-4xl md:text-5xl font-display font-bold drop-shadow">
            Enter the code from your host
          </h1>
          <p className="text-white/60 max-w-xl mx-auto">
            Join your Secret Santa group and submit your wishlist. Your identity and wishlist stay encrypted.
          </p>
        </header>

        {/* FORM */}
        <form
          onSubmit={handleSubmit}
          className="rounded-3xl bg-white/10 border border-white/10 shadow-xl backdrop-blur-md p-8 space-y-10"
        >

          {/* ROOM CODE */}
          <label className="space-y-2 block">
            <span className="text-sm text-white/70">Room Code</span>
            <input
              value={roomCode}
              onChange={(e) =>
                setRoomCode(e.target.value.toUpperCase())
              }
              placeholder="ABC123"
              required
              minLength={6}
              maxLength={8}
              className="w-full rounded-2xl border border-white/20 bg-white/10 px-4 py-4 tracking-[0.5em] text-2xl text-center focus:ring-2 focus:ring-accent transition"
            />
          </label>

          {/* DISPLAY NAME + EMAIL */}
          <div className="grid gap-6 md:grid-cols-2">
            <label className="space-y-2">
              <span className="text-sm text-white/70">Display name</span>
              <input
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Festive Fox"
                required
                className="rounded-2xl border border-white/20 bg-white/10 px-4 py-3 focus:ring-2 focus:ring-accent transition w-full"
              />
            </label>

            <label className="space-y-2">
              <span className="text-sm text-white/70">
                Email
              </span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                className="rounded-2xl border border-white/20 bg-white/10 px-4 py-3 focus:ring-2 focus:ring-accent transition w-full"
              />
            </label>
          </div>

          {/* WISHLIST EDITOR */}
          <WishlistEditor
            label="Your wishlist"
            value={wishlist}
            onChange={setWishlist}
          />

          {/* SUBMIT BUTTON */}
          <button
            type="submit"
            disabled={busy || !publicKey}
            className="w-full bg-accent hover:bg-accent/80 text-black font-semibold py-3 rounded-2xl shadow-xl transition disabled:opacity-50"
          >
            {busy ? "Joining..." : "Join Room"}
          </button>
        </form>
      </div>
    </main>
  );
}
