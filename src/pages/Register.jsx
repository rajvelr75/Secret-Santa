import AuthForm from "../components/AuthForm.jsx";

export default function Register() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 px-6 py-12 text-white flex items-center justify-center relative overflow-hidden font-sans selection:bg-cyan-500/30">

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
            ❄️ Join the Holiday Fun
          </p>
          <h1 className="font-display text-4xl md:text-5xl leading-tight font-black text-transparent bg-clip-text bg-gradient-to-r from-white via-cyan-200 to-blue-200 drop-shadow-sm">
            Create your account to start gifting, guessing, and celebrating!
          </h1>
          <p className="text-cyan-100/70 leading-relaxed">
            Your account is your key to the Secret Santa room. You'll need it to see your assignment and chat with your partner.
            <br /><br />
            <span className="text-cyan-300 font-semibold">Don't forget your password!</span> It's the only way to unlock your secret assignment.
          </p>
        </div>
        <div>
          <AuthForm mode="register" />
        </div>
      </div>
    </div>
  );
}