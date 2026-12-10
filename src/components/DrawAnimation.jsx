import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import confetti from "canvas-confetti";

const RANDOM_NAMES = ["Alice", "Bob", "Charlie", "Diana", "Emma", "Frank", "Grace", "Henry"];
const SPARKLE_POSITIONS = [
  { top: "12%", left: "18%" },
  { top: "24%", left: "78%" },
  { top: "48%", left: "8%" },
  { top: "62%", left: "86%" },
  { top: "82%", left: "22%" },
  { top: "76%", left: "72%" },
];

export default function DrawAnimation({ onComplete, partnerName }) {
  const [revealed, setRevealed] = useState(false);
  const [shuffling, setShuffling] = useState(true);
  const [currentName, setCurrentName] = useState("");
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    // Shuffle through random names
    if (!shuffling) return undefined;

    const timeouts = [];
    const interval = setInterval(() => {
      setCurrentName(RANDOM_NAMES[Math.floor(Math.random() * RANDOM_NAMES.length)]);
    }, 100);

    // Stop shuffling after 2.5 seconds and reveal
    const mainTimer = setTimeout(() => {
      clearInterval(interval);
      setShuffling(false);
      setCurrentName(partnerName);

      // Wait a tiny bit then reveal
      const revealTimer = setTimeout(() => {
        setRevealed(true);

        // Confetti explosion!
        confetti({
          particleCount: 150,
          spread: 80,
          origin: { y: 0.6 },
          colors: ['#06b6d4', '#3b82f6', '#ffffff', '#6366f1'], // Cyan, Blue, White, Indigo
        });

        const sideConfettiTimer = setTimeout(() => {
          confetti({
            particleCount: 60,
            angle: 60,
            spread: 55,
            origin: { x: 0 },
            colors: ['#06b6d4', '#3b82f6', '#ffffff', '#6366f1'],
          });
          confetti({
            particleCount: 60,
            angle: 120,
            spread: 55,
            origin: { x: 1 },
            colors: ['#06b6d4', '#3b82f6', '#ffffff', '#6366f1'],
          });
        }, 250);
        timeouts.push(sideConfettiTimer);
      }, 100);
      timeouts.push(revealTimer);
    }, 2500);
    timeouts.push(mainTimer);

    return () => {
      clearInterval(interval);
      timeouts.forEach(clearTimeout);
    };
  }, [shuffling, partnerName]);

  // Auto-close after reveal (5 seconds)
  useEffect(() => {
    if (revealed) {
      const timer = setTimeout(() => {
        onCompleteRef.current?.();
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [revealed]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md">
      {/* Close button - always visible in top-right */}
      <motion.button
        initial={{ opacity: 0, scale: 0 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.5 }}
        onClick={onComplete}
        className="absolute top-6 right-6 z-10 w-12 h-12 rounded-full bg-cyan-500/10 hover:bg-cyan-500/20 border-2 border-cyan-500/30 flex items-center justify-center text-white text-2xl transition-all hover:scale-110 active:scale-95"
        title="Close"
      >
        ×
      </motion.button>

      <AnimatePresence mode="wait">
        {!revealed ? (
          <motion.div
            key="shuffling"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            className="text-center"
          >
            {/* Animated gift box floating */}
            <div className="relative h-64 w-64 mb-8">
              <motion.div
                animate={{
                  y: [0, -20, 0],
                  rotate: [0, 5, -5, 0]
                }}
                transition={{
                  duration: 2,
                  repeat: Infinity,
                  ease: "easeInOut"
                }}
                className="absolute inset-0 flex items-center justify-center text-8xl"
              >
                🎁
              </motion.div>

              {/* Sparkles */}
              {SPARKLE_POSITIONS.map((pos, i) => (
                <motion.div
                  key={i}
                  animate={{
                    scale: [0, 1, 0],
                    opacity: [0, 1, 0],
                    rotate: [0, 180, 360],
                  }}
                  transition={{
                    duration: 1.5,
                    repeat: Infinity,
                    delay: i * 0.2,
                    ease: "easeInOut"
                  }}
                  className="absolute text-3xl"
                  style={pos}
                >
                  ❄️
                </motion.div>
              ))}
            </div>

            {/* Shuffling text */}
            <motion.p
              animate={{ opacity: [1, 0.5, 1] }}
              transition={{ duration: 1, repeat: Infinity }}
              className="text-3xl font-bold text-white mb-6"
            >
              Checking the list twice... 📜
            </motion.p>

            {/* Slot machine style name cycling */}
            <div className="overflow-hidden h-16 bg-slate-800/50 rounded-2xl border-2 border-cyan-500/50 px-8 flex items-center justify-center">
              <motion.p
                key={currentName}
                initial={{ y: 50, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -50, opacity: 0 }}
                transition={{ duration: 0.1 }}
                className="text-2xl font-bold text-cyan-200"
              >
                {currentName || "..."}
              </motion.p>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="reveal"
            initial={{ opacity: 0, scale: 0.3, rotateY: -180 }}
            animate={{ opacity: 1, scale: 1, rotateY: 0 }}
            transition={{
              type: "spring",
              stiffness: 200,
              damping: 20,
              duration: 0.8
            }}
            className="glass-panel border-4 border-cyan-500/50 shadow-2xl shadow-cyan-500/20 p-12 text-center max-w-2xl bg-slate-900/95"
          >
            {/* Celebration emoji */}
            <motion.div
              initial={{ scale: 0, rotate: -180 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{
                type: "spring",
                stiffness: 260,
                damping: 20,
                delay: 0.1
              }}
              className="mb-6 text-8xl"
            >
              🎅
            </motion.div>

            {/* Title */}
            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="mb-6 text-4xl font-display text-white"
            >
              You are Secret Santa for...
            </motion.h2>

            {/* Partner name - BIG reveal */}
            <motion.div
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{
                delay: 0.5,
                type: "spring",
                stiffness: 200
              }}
              className="bg-gradient-to-r from-cyan-600 to-blue-600 rounded-2xl p-8 mb-6 border-2 border-cyan-400/50"
            >
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.7 }}
                className="text-6xl font-extrabold text-white drop-shadow-lg"
              >
                {partnerName}
              </motion.p>
            </motion.div>

            {/* Auto-closing message */}
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1 }}
              className="text-white/70 text-sm"
            >
              Auto-closing in 5 seconds...
            </motion.p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
