import { motion } from "framer-motion";
import { useState } from "react";
import DareModal from "./DareModal";

export default function PartnerView({ assignment, roomId, roomName, drawStarted }) {
  const [revealedForId, setRevealedForId] = useState(null);
  const [showDareModal, setShowDareModal] = useState(false);

  const assignmentKey = assignment?.partnerId ?? "none";
  const isRevealed = revealedForId === assignmentKey;

  if (!drawStarted) return null;

  if (!assignment) {
    return (
      <div className="p-6 rounded-3xl bg-slate-900/40 backdrop-blur-xl border border-white/10 text-center">
        <div className="text-4xl mb-3">❄️</div>
        <h3 className="text-xl font-bold text-white mb-2">Waiting for Assignment</h3>
        <p className="text-white/60">The draw is done, but we're still fetching your match...</p>
      </div>
    );
  }

  return (
    <>
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900/80 to-blue-950/80 backdrop-blur-xl border border-cyan-500/30 shadow-2xl p-8 text-center group"
      >
        {/* Decorative Background Elements */}
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-cyan-500 via-blue-500 to-cyan-500 opacity-50" />
        <div className="absolute -top-10 -right-10 w-32 h-32 bg-cyan-500/20 rounded-full blur-3xl group-hover:bg-cyan-500/30 transition-colors" />
        <div className="absolute -bottom-10 -left-10 w-32 h-32 bg-blue-500/20 rounded-full blur-3xl group-hover:bg-blue-500/30 transition-colors" />

        <div className="relative z-10">
          <div className="mb-4 inline-block p-3 rounded-full bg-white/5 border border-white/10 shadow-inner">
            <span className="text-4xl filter drop-shadow-lg">🎁</span>
          </div>

          <h2 className="text-sm font-bold text-cyan-300 uppercase tracking-widest mb-1">
            Your Secret Assignment
          </h2>
          <h3 className="text-3xl font-black text-white mb-6 drop-shadow-md">
            {roomName}
          </h3>

          {!isRevealed ? (
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setRevealedForId(assignmentKey)}
              className="w-full py-4 rounded-2xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold text-lg shadow-lg shadow-cyan-900/50 transition-all border border-white/10 flex items-center justify-center gap-2"
            >
              <span>❄️</span> Tap to Reveal <span>❄️</span>
            </motion.button>
          ) : (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              <div className="p-6 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm">
                <p className="text-sm text-white/50 mb-2 uppercase tracking-wide">You are gifting to</p>
                <p className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 to-blue-300 drop-shadow-sm">
                  {assignment.partnerName}
                </p>
              </div>

              {assignment.partnerWishlist && assignment.partnerWishlist.length > 0 ? (
                <div className="text-left bg-black/20 rounded-xl p-4 border border-white/5">
                  <p className="text-sm text-cyan-200 font-bold mb-3 flex items-center gap-2">
                    <span>📝</span> Their Wishlist
                  </p>
                  <ul className="space-y-2">
                    {assignment.partnerWishlist.map((item, i) => (
                      <li key={i} className="flex items-start gap-2 text-white/90 text-sm">
                        <span className="text-cyan-500 mt-1">•</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-white/5 border border-white/5 text-sm text-white/50 italic">
                  No wishlist items yet... Time to get creative! 🎨
                </div>
              )}

              <button
                onClick={() => setShowDareModal(true)}
                className="w-full py-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-cyan-200 font-semibold transition flex items-center justify-center gap-2 text-sm"
              >
                <span>😈</span> Send a Festive Dare
              </button>
            </motion.div>
          )}
        </div>
      </motion.div>

      <DareModal
        isOpen={showDareModal}
        onClose={() => setShowDareModal(false)}
        partnerName={assignment.partnerName}
        partnerId={assignment.partnerId}
        roomId={roomId}
      />
    </>
  );
}
