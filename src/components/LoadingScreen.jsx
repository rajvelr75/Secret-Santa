export default function LoadingScreen() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950 text-white">
      <div className="animate-spin rounded-full border-b-2 border-accent h-16 w-16" />
    </div>
  );
}