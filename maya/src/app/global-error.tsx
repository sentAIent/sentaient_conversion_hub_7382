'use client';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center p-6 text-center space-y-4">
        <h2 className="text-xl font-bold text-cyan-300">Something went wrong</h2>
        <p className="text-sm text-slate-300 max-w-md">{error?.message || 'Unexpected error'}</p>
        <button
          type="button"
          onClick={() => reset()}
          className="px-4 py-2 rounded-lg bg-cyan-500 text-slate-950 font-semibold text-sm"
        >
          Try Again
        </button>
      </body>
    </html>
  );
}
