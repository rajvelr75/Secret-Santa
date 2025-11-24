import { motion } from "framer-motion";

export default function DaresReceived({ dares }) {
    if (!dares || dares.length === 0) {
        return (
            <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-3xl bg-gradient-to-br from-indigo-900/40 via-purple-900/40 to-pink-900/40 backdrop-blur-xl border-2 border-purple-500/30 p-8 shadow-2xl"
            >
                <div className="flex items-center gap-3 mb-4">
                    <div className="text-3xl">🎯</div>
                    <h3 className="text-2xl font-bold text-white">Dares Received</h3>
                </div>
                <div className="text-center py-12">
                    <div className="text-6xl mb-4">📭</div>
                    <p className="text-white/60 text-lg">No dares yet!</p>
                    <p className="text-white/40 text-sm mt-2">
                        Your Secret Santa hasn't sent you any dares yet.
                    </p>
                </div>
            </motion.div>
        );
    }

    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-3xl bg-gradient-to-br from-indigo-900/40 via-purple-900/40 to-pink-900/40 backdrop-blur-xl border-2 border-purple-500/30 p-8 shadow-2xl"
        >
            <div className="flex items-center gap-3 mb-6">
                <div className="text-3xl">🎯</div>
                <h3 className="text-2xl font-bold text-white">Dares Received</h3>
                <span className="ml-auto bg-accent/20 text-accent px-3 py-1 rounded-full text-sm font-semibold">
                    {dares.length}
                </span>
            </div>

            <div className="space-y-4 max-h-96 overflow-y-auto pr-2">
                {dares.map((dare, index) => (
                    <motion.div
                        key={dare.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.1 }}
                        className="bg-white/5 hover:bg-white/10 border border-white/10 rounded-2xl p-5 transition-all duration-300"
                    >
                        <div className="flex items-start gap-3">
                            <div className="flex-shrink-0 w-10 h-10 rounded-full bg-gradient-to-br from-purple-400 to-pink-400 flex items-center justify-center text-lg">
                                🎅
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className="flex items-baseline justify-between gap-2 mb-2">
                                    <p className="text-accent font-semibold text-sm">Your Secret Santa</p>
                                    <p className="text-white/40 text-xs flex-shrink-0">
                                        {dare.sentAt?.toDate ? new Date(dare.sentAt.toDate()).toLocaleString() : "Just now"}
                                    </p>
                                </div>
                                <p className="text-white text-base leading-relaxed break-words">
                                    {dare.message}
                                </p>
                            </div>
                        </div>
                    </motion.div>
                ))}
            </div>
        </motion.div>
    );
}
