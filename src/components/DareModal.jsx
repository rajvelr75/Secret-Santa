import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

import { sendDareEmail, sendDareViaCloud } from "../lib/api";
import { pushToast } from "./Notifications";
import { useRoom } from "../hooks/useRoom";

export default function DareModal({ isOpen, onClose, partnerEmail, partnerName, partnerId, roomId, roomName }) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const { actions } = useRoom();

  const handleSubmit = async (event) => {
    event.preventDefault();
    console.log("🚀 Submitting dare:", { partnerEmail, partnerName, message });

    if (!partnerEmail) {
      pushToast({ tone: "warning", title: "No Email Found", message: "This partner doesn't have an email address linked." });
      return;
    }

    if (!message.trim() || message.length > 250) return;
    setBusy(true);
    try {
      // Save dare to Firestore
      await actions.sendDare(roomId, partnerId, message.trim());

      // Send email notification via EmailJS
      await sendDareEmail({
        toEmail: partnerEmail,
        message: message.trim(),
        subject: `Secret Santa Dare from ${roomName}`,
        senderDisplayName: "Your Secret Santa",
        roomName,
      });
      pushToast({ tone: "success", title: "Dare sent", message: "Your partner will receive an email and see it in their room." });
      setMessage("");
      onClose();
    } catch (error) {
      console.error(error);
      pushToast({ tone: "danger", title: "Failed to send", message: error.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="relative z-10 w-full max-w-md"
          >
            <div className="rounded-3xl bg-slate-900/95 border border-cyan-500/30 p-8 shadow-2xl shadow-cyan-900/20">
              <h2 className="mb-2 text-2xl font-bold text-white flex items-center gap-2">
                <span>❄️</span> Send a Dare
              </h2>
              <p className="mb-6 text-sm text-cyan-100/60">
                Send an anonymous dare to <span className="font-bold text-cyan-300">{partnerName}</span>
              </p>
              <form onSubmit={handleSubmit} className="space-y-4">
                <textarea
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  placeholder="Write your dare here (max 250 characters)..."
                  className="w-full rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-white placeholder:text-white/30 focus:border-cyan-400 focus:outline-none focus:ring-1 focus:ring-cyan-400/50 transition-all resize-none"
                  rows={4}
                  maxLength={250}
                  required
                />
                <div className="flex justify-between items-center text-xs text-cyan-100/40">
                  <span>Be creative! 🎨</span>
                  <span>{message.length}/250</span>
                </div>
                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="flex-1 py-3 rounded-xl border border-white/10 text-white/60 hover:text-white hover:bg-white/5 transition font-medium"
                    disabled={busy}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-3 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold shadow-lg shadow-cyan-900/20 transition disabled:opacity-50 disabled:cursor-not-allowed"
                    disabled={busy || !message.trim()}
                  >
                    {busy ? "Sending..." : "Send Dare 📨"}
                  </button>
                </div>
              </form>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
