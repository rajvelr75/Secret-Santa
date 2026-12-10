import { useEffect, useState } from "react";

const TOAST_EVENT = "secret-santa:toast";

export const pushToast = ({ title, message, tone = "info" }) => {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent(TOAST_EVENT, {
      detail: { title, message, tone },
    })
  );
};

const toneStyles = {
  info: "from-purple-500/30 to-violet-500/30 border-purple-400/40 shadow-purple-400/20",
  success: "from-emerald-500/30 to-green-500/30 border-emerald-400/40 shadow-emerald-400/20",
  danger: "from-rose-500/30 to-red-500/30 border-rose-400/40 shadow-rose-400/20",
};

export default function Notifications() {
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    const handler = (event) => {
      const id = crypto.randomUUID();
      setToasts((prev) => [
        ...prev,
        { id, ...event.detail },
      ]);

      setTimeout(() => {
        setToasts((current) => current.filter((toast) => toast.id !== id));
      }, 4200);
    };

    window.addEventListener(TOAST_EVENT, handler);
    return () => window.removeEventListener(TOAST_EVENT, handler);
  }, []);

  return (
    <div className="fixed inset-x-0 top-6 z-[9999] mx-auto w-full max-w-lg px-4 flex flex-col gap-3 pointer-events-none">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`
            pointer-events-auto rounded-2xl px-5 py-4 text-white 
            bg-gradient-to-br backdrop-blur-xl border shadow-xl
            animate-slideDownFade
            ${toneStyles[toast.tone] ?? toneStyles.info}
          `}
        >
          <p className="text-sm font-semibold tracking-wide drop-shadow-md">
            {toast.title}
          </p>
          {toast.message && (
            <p className="text-xs mt-1 text-white/80 leading-relaxed">
              {toast.message}
            </p>
          )}
        </div>
      ))}
    </div>
  );
}
