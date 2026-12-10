import { useCallback, useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { doc, updateDoc } from "firebase/firestore";

import AppHeader from "../components/AppHeader";
import DaresReceived from "../components/DaresReceived";
import DrawAnimation from "../components/DrawAnimation";
import HostLobby from "../components/HostLobby";
import { pushToast } from "../components/Notifications";
import PartnerView from "../components/PartnerView";
import Snowfall from "../components/Snowfall";
import WishlistEditor from "../components/WishlistEditor";
import { useAuth } from "../hooks/useAuth";
import { useRoom } from "../hooks/useRoom";
import { db } from "../lib/firebaseClient";
import { startSecretSantaDraw } from "../lib/secretSantaLogic";
import CountdownTimer from "../components/CountdownTimer";

export default function Room() {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const { user, needsUnlock, actions: authActions } = useAuth();
  const { activeRoomId, activeRoom, participants, assignment, dares, loadingRoom, actions } = useRoom();
  const [showDrawAnimation, setShowDrawAnimation] = useState(false);
  const [wishlist, setWishlist] = useState([]);
  const [savingWishlist, setSavingWishlist] = useState(false);
  const [unlockPassword, setUnlockPassword] = useState("");
  const [unlocking, setUnlocking] = useState(false);

  useEffect(() => {
    actions.setActiveRoomId(roomId);
  }, [roomId, actions]);

  useEffect(() => {
    // Only show reveal animation the very first time for this user + assignment
    const assignmentId = assignment?.partnerId;
    if (!user?.uid || !assignmentId || !activeRoom?.drawState?.started) return;

    const currentParticipant = participants.find(
      (p) => p.uid === user.uid || p.id === user.uid
    );
    if (!currentParticipant) return;

    const storageKey = `secret_santa_seen_${roomId}_${user.uid}_${assignmentId}`;
    const hasSeenLocally = localStorage.getItem(storageKey) === "true";
    const hasSeenInDb = currentParticipant.seenRevealKey === storageKey;

    if (hasSeenLocally || hasSeenInDb) {
      if (!hasSeenLocally) {
        localStorage.setItem(storageKey, "true");
      }
      return;
    }

    localStorage.setItem(storageKey, "true");
    setShowDrawAnimation(true);
    updateDoc(doc(db, "rooms", roomId, "participants", user.uid), {
      seenRevealKey: storageKey,
    }).catch((error) => {
      console.warn("Failed to persist reveal state:", error);
    });
  }, [assignment?.partnerId, activeRoom?.drawState?.started, participants, roomId, user?.uid]);

  const handleAnimationComplete = useCallback(() => {
    setShowDrawAnimation(false);
  }, []);

  useEffect(() => {
    if (loadingRoom || activeRoomId !== roomId || !activeRoom) return;
    if (!user) {
      navigate(`/login?redirect=${encodeURIComponent(`/room/${roomId}`)}`, { replace: true });
      return;
    }
    const isRoomHost = activeRoom.hostUid === user.uid;
    const isMember =
      isRoomHost ||
      (Array.isArray(activeRoom.memberIds) && activeRoom.memberIds.includes(user.uid));
    if (!isMember && !activeRoom.drawState?.started && activeRoom.roomCode) {
      navigate(`/join?code=${encodeURIComponent(activeRoom.roomCode)}`, { replace: true });
    }
  }, [loadingRoom, activeRoomId, roomId, activeRoom, user, navigate]);

  const handleInviteFriends = async () => {
    if (!user) {
      navigate(`/login?redirect=${encodeURIComponent(`/room/${roomId}`)}`);
      return;
    }
    const inviteUrl = activeRoom?.roomCode
      ? `${window.location.origin}/join?code=${encodeURIComponent(activeRoom.roomCode)}`
      : window.location.href;
    try {
      await navigator.clipboard.writeText(inviteUrl);
      pushToast({
        tone: "success",
        title: "Invite link copied!",
        message: "Friends will be asked to log in before joining.",
      });
    } catch {
      alert(`Share this invite link: ${inviteUrl}`);
    }
  };

  const handleWishlistUpdate = async () => {
    setSavingWishlist(true);
    try {
      await actions.updateWishlist(roomId, wishlist);
    } catch (error) {
      console.error("Failed to update wishlist", error);
      pushToast({ tone: "danger", title: "Save failed", message: error.message });
    } finally {
      setSavingWishlist(false);
    }
  };

  if (loadingRoom || activeRoomId !== roomId) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-violet-950 via-purple-900 to-black text-white">
        <div className="animate-spin rounded-full border-b-2 border-purple-400 h-16 w-16" />
      </main>
    );
  }

  if (!activeRoom) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 text-white p-6 text-center">
        <div className="text-5xl mb-4">❄️</div>
        <h1 className="text-2xl font-bold mb-2">Room not found</h1>
        <p className="text-white/60 mb-6">This room may have been deleted or the link is invalid.</p>
        <button
          onClick={() => navigate("/")}
          className="px-6 py-3 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 font-semibold transition"
        >
          Back to Home
        </button>
      </main>
    );
  }

  const isHost = activeRoom.hostUid === user?.uid;
  const isMember =
    isHost ||
    (Array.isArray(activeRoom.memberIds) && activeRoom.memberIds.includes(user?.uid));

  if (!isMember && activeRoom.drawState?.started) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 text-white p-6 text-center">
        <div className="text-5xl mb-4">🎁</div>
        <h1 className="text-2xl font-bold mb-2">Draw already completed</h1>
        <p className="text-white/60 mb-6">This Secret Santa room has already drawn assignments.</p>
        <button
          onClick={() => navigate("/")}
          className="px-6 py-3 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 font-semibold transition"
        >
          Back to Home
        </button>
      </main>
    );
  }

  const myParticipant = participants.find(
    (p) => p.uid === user?.uid || p.id === user?.uid
  );
  const currentWishlist = myParticipant?.wishlist ?? [];

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 text-white relative overflow-hidden font-sans selection:bg-cyan-500/30">
      <Snowfall />

      <AppHeader showBack backPath="/" />

      {/* Unlock Keys Modal */}
      {activeRoom?.drawState?.started && needsUnlock && !assignment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="bg-slate-900 border-2 border-cyan-500/50 rounded-3xl p-8 max-w-md w-full mx-4 shadow-2xl">
            <h2 className="text-2xl font-bold text-white mb-4">🔐 Unlock Your Account</h2>
            <p className="text-white/80 mb-6">
              The draw is complete, but you need to unlock your encryption keys to see your assignment.
            </p>
            <form onSubmit={async (e) => {
              e.preventDefault();
              setUnlocking(true);
              try {
                await authActions.unlockPrivateKeyWithPassword(unlockPassword);
                setUnlockPassword("");
              } catch (error) {
                alert("Failed to unlock: " + error.message);
              } finally {
                setUnlocking(false);
              }
            }}>
              <input
                type="password"
                value={unlockPassword}
                onChange={(e) => setUnlockPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/20 text-white placeholder:text-white/40 mb-4 focus:border-cyan-400 focus:outline-none"
                required
                autoFocus
              />
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => navigate("/")}
                  className="flex-1 py-3 rounded-xl bg-slate-700 hover:bg-slate-600 transition"
                >
                  Go Back
                </button>
                <button
                  type="submit"
                  disabled={unlocking}
                  className="flex-1 py-3 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 transition disabled:opacity-50"
                >
                  {unlocking ? "Unlocking..." : "Unlock"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showDrawAnimation && assignment && (
        <DrawAnimation
          partnerName={assignment.partnerName}
          onComplete={handleAnimationComplete}
        />
      )}

      <div className="max-w-7xl mx-auto px-4 py-8 pt-24 relative z-10">

        {/* DASHBOARD HEADER */}
        <header className="mb-8 grid gap-6 md:grid-cols-[1fr_auto] items-end">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <span className="px-3 py-1 rounded-full bg-white/10 border border-white/10 text-xs font-medium uppercase tracking-wider text-cyan-200">
                {activeRoom.groupName ?? "Secret Santa Group"}
              </span>
              {activeRoom.drawState?.started ? (
                <span className="px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-500/30 text-xs font-bold uppercase tracking-wider text-emerald-300 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" /> Draw Complete
                </span>
              ) : (
                <span className="px-3 py-1 rounded-full bg-amber-500/20 border border-amber-500/30 text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" /> Waiting for Host
                </span>
              )}
            </div>

            <div className="flex items-baseline gap-4 flex-wrap">
              <h1 className="text-5xl md:text-6xl font-black text-white tracking-tight drop-shadow-xl">
                {activeRoom.roomCode}
              </h1>
              <button
                onClick={() => {
                  navigator.clipboard.writeText(activeRoom.roomCode);
                  alert("Room code copied!");
                }}
                className="text-sm text-white/40 hover:text-white/80 transition-colors flex items-center gap-1 cursor-pointer group"
              >
                <span className="group-hover:underline">Click to copy code</span> 📋
              </button>
            </div>
          </div>

          {/* Host Actions (Redraw) */}
          {activeRoom.drawState?.started && isHost && (
            <button
              onClick={async () => {
                if (!confirm("Are you sure you want to redraw? This will generate new random assignments for all participants.")) {
                  return;
                }
                try {
                  await startSecretSantaDraw(roomId);
                  alert("Redraw complete! All participants have new assignments.");
                } catch (error) {
                  console.error("Redraw failed:", error);
                  alert("Redraw failed: " + error.message);
                }
              }}
              className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white/70 hover:text-white transition flex items-center gap-2 text-sm font-medium"
            >
              <span>🔄</span> Redraw Assignments
            </button>
          )}
        </header>

        {/* BENTO GRID LAYOUT */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

          {/* LEFT COLUMN: Sidebar (Wishlist & Host Controls) */}
          <div className="lg:col-span-4 space-y-6">

            {/* PARTNER REVEAL CARD (Top priority if draw done) */}
            {activeRoom.drawState?.started && (
              <div className="lg:col-span-4">
                <PartnerView
                  assignment={assignment}
                  roomId={roomId}
                  roomName={activeRoom.groupName ?? "Room"}
                  drawStarted={activeRoom.drawState?.started}
                />
              </div>
            )}

            {/* WISHLIST EDITOR */}
            {!(isHost && activeRoom.hostMode === "organizer") && (
              <div className="rounded-3xl bg-slate-900/40 backdrop-blur-md border border-white/10 p-6 shadow-xl relative overflow-hidden group">
                <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity text-6xl rotate-12">📝</div>

                <h2 className="text-xl font-bold text-white mb-1 flex items-center gap-2">
                  <span>Your Wishlist</span>
                </h2>
                <p className="text-sm text-white/50 mb-6">Help your Santa pick the perfect gift!</p>

                <WishlistEditor
                  key={`${roomId}-${myParticipant ? "ready" : "init"}`}
                  value={currentWishlist}
                  onChange={setWishlist}
                />

                <button
                  onClick={handleWishlistUpdate}
                  className="mt-4 w-full py-3 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-semibold shadow-lg transition-all transform active:scale-95 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  disabled={savingWishlist || (!wishlist.length && !currentWishlist.length)}
                >
                  <span>💾</span> {savingWishlist ? "Saving..." : "Save to Santa"}
                </button>
              </div>
            )}

            {/* HOST CONTROLS */}
            {isHost && (
              <div className="rounded-3xl bg-slate-900/40 backdrop-blur-md border border-white/10 p-1 shadow-xl">
                <HostLobby roomId={roomId} />
              </div>
            )}

            {/* DARES (If draw done) */}
            {activeRoom.drawState?.started && (
              <DaresReceived dares={dares} />
            )}
          </div>

          {/* RIGHT COLUMN: Participants Grid */}
          <div className="lg:col-span-8">
            <div className="rounded-3xl bg-slate-900/40 backdrop-blur-md border border-white/10 p-6 shadow-xl min-h-[500px]">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-white flex items-center gap-3">
                  <span>Participants</span>
                  <span className="px-2 py-0.5 rounded-full bg-white/10 text-sm font-mono text-white/70">
                    {participants.length}
                  </span>
                </h2>



                {/* Invite Button */}
                <button
                  onClick={handleInviteFriends}
                  className="text-xs font-bold uppercase tracking-wider text-cyan-400 hover:text-cyan-300 transition-colors flex items-center gap-1"
                >
                  <span>+</span> Invite Friends
                </button>
              </div>

              {participants.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-64 text-center text-white/40">
                  <div className="text-4xl mb-4 opacity-50">📭</div>
                  <p>The room is empty.</p>
                  <p className="text-sm mt-1">Share the code to invite friends!</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {participants.map((participant) => {
                    const name = participant.displayName || participant.name || "Unknown";
                    const wishlistCount = Array.isArray(participant.wishlist) ? participant.wishlist.length : 0;
                    const initial = name !== "Unknown" ? name[0]?.toUpperCase() : "?";
                    const isMe = participant.uid === user?.uid;

                    return (
                      <div
                        key={participant.id || participant.uid}
                        className={`group relative p-4 rounded-2xl border transition-all duration-300 ${isMe
                          ? "bg-cyan-900/20 border-cyan-500/30 hover:bg-cyan-900/30"
                          : "bg-white/5 border-white/5 hover:bg-white/10 hover:border-white/10"
                          }`}
                      >
                        <div className="flex items-center gap-4">
                          <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-xl font-bold shadow-inner ${isMe
                            ? "bg-gradient-to-br from-cyan-500 to-blue-600 text-white"
                            : "bg-gradient-to-br from-slate-700 to-slate-600 text-white/80"
                            }`}>
                            {initial}
                          </div>

                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="font-bold text-white truncate">
                                {name} {isMe && <span className="text-cyan-400/50 text-xs font-normal">(You)</span>}
                              </p>
                              {participant.isHost && (
                                <span className="text-xs" title="Host">👑</span>
                              )}
                            </div>

                            <div className="flex items-center gap-3 mt-1 text-xs font-medium">
                              {participant.status === "ready" ? (
                                <span className="text-emerald-400 flex items-center gap-1">
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span> Ready
                                </span>
                              ) : (
                                <span className="text-white/30">Joined</span>
                              )}

                              <span className="text-white/30">•</span>

                              <span className={`${wishlistCount > 0 ? "text-cyan-300" : "text-white/30"}`}>
                                {wishlistCount} wishes
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Gift Reveal Countdown */}
            {activeRoom.drawState?.started && activeRoom.countdown && (
              <div className="mt-6 rounded-3xl bg-slate-900/40 backdrop-blur-md border border-white/10 p-8 shadow-xl text-center">
                <h3 className="text-lg font-bold text-white/60 uppercase tracking-widest mb-4">
                  Gift Reveal in
                </h3>
                <CountdownTimer targetDate={activeRoom.countdown} size="large" />
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
