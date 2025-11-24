import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useRoom } from "../hooks/useRoom.jsx";
import AppHeader from "../components/AppHeader.jsx";

export default function Home() {
  const { myRooms, actions } = useRoom();
  const navigate = useNavigate();

  // Handle selecting a room
  const handleRoomSelect = async (roomId) => {
    await actions.setActiveRoomId(roomId);
    navigate(`/room/${roomId}`);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 flex flex-col items-center justify-center p-4 relative overflow-hidden font-sans selection:bg-cyan-500/30">

      {/* Snow Effect */}
      <div className="snow-container">
        {[...Array(20)].map((_, i) => (
          <div
            key={i}
            className="snowflake"
            style={{
              left: `${Math.random() * 100}%`,
              animationDuration: `${Math.random() * 3 + 5}s`,
              animationDelay: `${Math.random() * 5}s`,
              opacity: Math.random() * 0.5 + 0.3,
            }}
          >
            ❄
          </div>
        ))}
      </div>

      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center mb-12 relative z-10"
      >
        <div className="text-6xl mb-4 animate-bounce drop-shadow-2xl">❄️</div>
        <h1 className="text-5xl md:text-7xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white via-cyan-200 to-blue-200 drop-shadow-sm mb-4 tracking-tight">
          Secret Santa
        </h1>
        <p className="text-xl text-cyan-100/80 font-medium tracking-wide">
          The coolest way to exchange gifts 🎁
        </p>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full max-w-4xl relative z-10">
        <motion.div
          whileHover={{ scale: 1.02, translateY: -5 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => navigate("/host/new")}
          className="cursor-pointer group relative overflow-hidden rounded-3xl bg-slate-800/40 backdrop-blur-xl border border-white/10 p-8 transition-all hover:bg-slate-800/60 hover:border-cyan-500/30 hover:shadow-2xl hover:shadow-cyan-500/10"
        >
          <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity text-8xl rotate-12">
            👑
          </div>
          <div className="relative z-10">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-3xl mb-6 shadow-lg group-hover:scale-110 transition-transform">
              ✨
            </div>
            <h2 className="text-2xl font-bold text-white mb-2">Host a Room</h2>
            <p className="text-cyan-100/60">
              Create a new group, invite friends, and manage the exchange.
            </p>
          </div>
        </motion.div>

        <motion.div
          whileHover={{ scale: 1.02, translateY: -5 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => navigate("/join")}
          className="cursor-pointer group relative overflow-hidden rounded-3xl bg-slate-800/40 backdrop-blur-xl border border-white/10 p-8 transition-all hover:bg-slate-800/60 hover:border-blue-500/30 hover:shadow-2xl hover:shadow-blue-500/10"
        >
          <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity text-8xl -rotate-12">
            🎫
          </div>
          <div className="relative z-10">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-3xl mb-6 shadow-lg group-hover:scale-110 transition-transform">
              🚀
            </div>
            <h2 className="text-2xl font-bold text-white mb-2">Join a Room</h2>
            <p className="text-blue-100/60">
              Have a room code? Enter it here to join the fun!
            </p>
          </div>
        </motion.div>
      </div>

      {/* My Rooms Section */}
      {myRooms.length > 0 && (
        <div className="mt-12 w-full max-w-4xl relative z-10">
          <h3 className="text-2xl font-bold text-white mb-6 flex items-center gap-2">
            <span>📂</span> My Rooms
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {myRooms.map((room) => (
              <button
                key={room.id}
                onClick={() => handleRoomSelect(room.id)}
                className="rounded-2xl bg-white/5 border border-white/10 p-5 text-left hover:bg-white/10 hover:border-cyan-500/30 transition group relative overflow-hidden"
              >
                <div className="flex justify-between items-center mb-2">
                  <p className="text-xs uppercase text-white/40 font-bold tracking-wider">Room Code</p>
                  <span className="opacity-0 group-hover:opacity-100 transition-opacity text-xl">❄️</span>
                </div>

                <p className="text-3xl font-bold tracking-widest text-cyan-300 font-mono mb-2">
                  {room.roomCode}
                </p>

                <div className="flex items-center justify-between mt-4">
                  <p className="text-white/70 text-sm flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-white/10 flex items-center justify-center text-xs">👤</span>
                    {room.hostDisplayName ?? "Host"}
                  </p>
                  <p className="text-xs text-white/50 bg-white/5 px-2 py-1 rounded-lg">
                    {room.drawState?.started ? "✅ Drawn" : "⏳ Waiting"}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
