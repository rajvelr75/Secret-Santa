import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";

import { useAuth } from "../hooks/useAuth";
import { useRoom } from "../hooks/useRoom";
import { pushToast } from "./Notifications";
import { startSecretSantaDraw } from "../lib/secretSantaLogic";

export default function HostLobby({ roomId }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { participants, activeRoom, actions } = useRoom();
  const [countdown, setCountdown] = useState(null);
  const [busy, setBusy] = useState(false);
  const [removingId, setRemovingId] = useState(null);
  const [deletingRoom, setDeletingRoom] = useState(false);

  const playingParticipants = participants.filter(
    (p) => !p.isOrganizerOnly && p.status === "ready" && p.uid !== activeRoom?.hostUid
  );

  // Include host if they're playing
  const allPlayingParticipants = participants.filter(
    (p) => !p.isOrganizerOnly && p.status === "ready"
  );

  const canStart = allPlayingParticipants.length >= 2 && !activeRoom?.drawState?.started;

  useEffect(() => {
    if (!activeRoom?.countdown || !activeRoom?.autoStart) return;

    const targetTime = new Date(activeRoom.countdown).getTime();
    const interval = setInterval(() => {
      const now = Date.now();
      const remaining = targetTime - now;

      if (remaining <= 0) {
        clearInterval(interval);
        if (activeRoom?.autoStart && canStart && !busy) {
          handleStartDraw();
        }
        setCountdown(null);
      } else {
        const hours = Math.floor(remaining / (1000 * 60 * 60));
        const minutes = Math.floor((remaining % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((remaining % (1000 * 60)) / 1000);
        setCountdown({ hours, minutes, seconds });
      }
    }, 1000);

    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeRoom?.countdown, activeRoom?.autoStart, canStart, busy]);

  const handleStartDraw = async () => {
    if (!canStart) {
      pushToast({
        tone: "danger",
        title: "Cannot start",
        message: "Need at least 2 participants.",
      });
      return;
    }
    setBusy(true);
    try {
      // Use new non-encrypted draw function (simpler, no encryption keys needed)
      await startSecretSantaDraw(roomId);
      pushToast({
        tone: "success",
        title: "Draw complete!",
        message: "All participants can now see their assignments."
      });
    } catch (error) {
      pushToast({ tone: "danger", title: "Draw failed", message: error.message });
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveParticipant = async (participantUid, participantName) => {
    if (!confirm(`Remove ${participantName} from this room? They will no longer have access.`)) {
      return;
    }
    setRemovingId(participantUid);
    try {
      await actions.removeParticipant(roomId, participantUid);
    } catch (error) {
      pushToast({ tone: "danger", title: "Failed to remove", message: error.message });
    } finally {
      setRemovingId(null);
    }
  };

  const isHost = activeRoom?.hostUid === user?.uid;
  if (!isHost) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="space-y-4"
    >
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-lg font-bold text-white flex items-center gap-2">
          <span>👑</span> Host Controls
        </h3>
        <div className="text-xs font-mono text-white/50 bg-white/5 px-2 py-1 rounded">
          {allPlayingParticipants.length} Players
        </div>
      </div>

      {countdown && (
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="rounded-xl border border-cyan-400/40 bg-cyan-400/10 p-3 text-center"
        >
          <p className="text-xs uppercase text-cyan-300 font-bold tracking-wider mb-1">Auto-start in</p>
          <p className="text-2xl font-mono text-white font-bold">
            {String(countdown.hours).padStart(2, "0")}:
            {String(countdown.minutes).padStart(2, "0")}:
            {String(countdown.seconds).padStart(2, "0")}
          </p>
        </motion.div>
      )}

      {/* Action Buttons Grid */}
      <div className="grid grid-cols-1 gap-3">
        {canStart && (
          <motion.button
            whileTap={{ scale: 0.98 }}
            onClick={handleStartDraw}
            disabled={busy}
            className="w-full bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 py-3 rounded-xl text-white font-bold shadow-lg transition-all flex items-center justify-center gap-2"
          >
            {busy ? <span className="animate-spin">⏳</span> : "🎲"}
            {busy ? "Starting..." : "Start Draw"}
          </motion.button>
        )}

        {!canStart && !activeRoom?.drawState?.started && (
          <div className="text-center p-3 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-200 text-sm">
            {allPlayingParticipants.length < 2
              ? "Need 2+ players to start"
              : "Draw completed"}
          </div>
        )}
      </div>

      {/* Quick Participant Management */}
      {participants.length > 0 && (
        <div className="border-t border-white/10 pt-4 mt-4">
          <p className="text-xs text-white/40 uppercase tracking-wider mb-3 font-semibold">Manage Players</p>
          <div className="space-y-1 max-h-40 overflow-y-auto pr-1 custom-scrollbar">
            {participants.map((participant) => {
              if (participant.uid === activeRoom?.hostUid) return null;
              return (
                <div
                  key={participant.id}
                  className="flex items-center justify-between p-2 rounded-lg hover:bg-white/5 transition group"
                >
                  <span className="text-sm text-white/80 truncate max-w-[120px]">
                    {participant.displayName ?? "Unknown"}
                  </span>
                  <button
                    onClick={() => handleRemoveParticipant(participant.uid || participant.id, participant.displayName)}
                    disabled={removingId === (participant.uid || participant.id) || activeRoom?.drawState?.started}
                    className="text-xs text-red-400 hover:text-red-300 opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    {removingId === (participant.uid || participant.id) ? "..." : "Remove"}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Delete Room - Subtle */}
      <div className="pt-2">
        <button
          onClick={async () => {
            if (!confirm("Are you sure you want to delete this room? This action cannot be undone.")) {
              return;
            }
            setDeletingRoom(true);
            try {
              await actions.deleteRoom(roomId);
              navigate("/", { replace: true });
            } catch (error) {
              pushToast({ tone: "danger", title: "Error", message: error.message });
            } finally {
              setDeletingRoom(false);
            }
          }}
          disabled={deletingRoom}
          className="w-full py-2 text-xs text-red-400/60 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors flex items-center justify-center gap-1"
        >
          <span>🗑️</span> Delete Room
        </button>
      </div>
    </motion.div>
  );
}
