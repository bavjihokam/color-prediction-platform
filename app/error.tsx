"use client";

import { useEffect } from "react";
import { RotateCcw, Home } from "lucide-react";
import Link from "next/link";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Page error:", error);
  }, [error]);

  return (
    <main className="grid min-h-screen place-items-center px-5">
      <div className="panel w-full max-w-md p-7 text-center">
        <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-brand-red/15 text-brand-red">
          <RotateCcw size={22} />
        </div>
        <h1 className="text-xl font-bold text-white">Something went wrong</h1>
        <p className="mt-2 text-sm text-white/45">
          The page hit an error. Your coins and predictions are safe — try again.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <button onClick={reset} className="btn-primary">
            <RotateCcw size={15} /> Try again
          </button>
          <Link href="/" className="btn-ghost">
            <Home size={15} /> Home
          </Link>
        </div>
      </div>
    </main>
  );
}
