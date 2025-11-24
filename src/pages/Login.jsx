import AuthForm from "../components/AuthForm.jsx";

export default function Login() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 px-6 py-12 text-slate-100 flex items-center justify-center relative overflow-hidden font-sans selection:bg-cyan-500/30">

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

      <div className="mx-auto max-w-5xl grid gap-12 lg:grid-cols-2 items-center relative z-10">
        <div className="space-y-6">
          <p className="inline-flex items-center rounded-full bg-cyan-500/10 border border-cyan-500/20 px-3 py-1 text-xs uppercase tracking-wide text-cyan-300 font-bold">
            ❄️ The Best Way to Play Secret Santa
          </p>
          <h1 className="font-display text-4xl md:text-5xl leading-tight font-black text-transparent bg-clip-text bg-gradient-to-r from-white via-cyan-200 to-blue-200 drop-shadow-sm">
            Gather your friends, make a wishlist, and let the holiday magic begin!
          </h1>
          <ul className="space-y-4 text-sm text-cyan-100/70">
            <li className="flex items-center gap-2"><span className="text-cyan-400">🎁</span> Create wishlists so you get what you actually want</li>
            <li className="flex items-center gap-2"><span className="text-cyan-400">😈</span> Send anonymous dares to spice up the game</li>
            <li className="flex items-center gap-2"><span className="text-cyan-400">✨</span> Perfect for friends, families, and office parties</li>
          </ul>
        </div>
        <div>
          <AuthForm mode="login" />
        </div>
      </div>
    </div>
  );
}