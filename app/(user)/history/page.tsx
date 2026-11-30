import Link from "next/link";
import clsx from "clsx";
import { requireUser } from "@/lib/auth";
import { getUserPredictions } from "@/lib/services/game-service";
import { PredictionTable } from "@/components/Tables";
import { Card, SectionHeader } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Prediction history" };

const filters = [
  { key: "all", label: "All" },
  { key: "won", label: "Won" },
  { key: "lost", label: "Lost" },
  { key: "pending", label: "Pending" },
];

export default async function HistoryPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const status = filters.some((filter) => filter.key === params.status) ? params.status! : "all";
  const predictions = await getUserPredictions(user._id, {
    status: status === "all" ? undefined : status,
    limit: 100,
  });

  const wins = predictions.filter((prediction) => prediction.status === "won").length;
  const staked = predictions.reduce((sum, prediction) => sum + prediction.amount, 0);
  const returned = predictions.reduce((sum, prediction) => sum + prediction.payout, 0);

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-violet">Your record</p>
        <h1 className="mt-1 text-2xl font-black tracking-tight text-white sm:text-3xl">Prediction history</h1>
        <p className="mt-1 text-sm text-white/40">Every prediction you have ever placed.</p>
      </header>

      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {[
          { label: "Predictions", value: predictions.length, tone: "text-white" },
          { label: "Wins in view", value: wins, tone: "text-brand-green" },
          { label: "Net (view)", value: returned - staked, tone: returned - staked >= 0 ? "text-brand-green" : "text-brand-red" },
        ].map(({ label, value, tone }) => (
          <div key={label} className="panel p-4">
            <p className="truncate text-[9px] font-semibold uppercase tracking-wider text-white/40 sm:text-[10px]">{label}</p>
            <p className={clsx("mt-1.5 truncate font-mono text-base font-bold sm:text-xl", tone)}>{value}</p>
          </div>
        ))}
      </div>

      <Card>
        <SectionHeader title="All predictions" subtitle="Newest first" />
        <div className="mb-4 flex flex-wrap gap-2">
          {filters.map((filter) => (
            <Link
              key={filter.key}
              href={filter.key === "all" ? "/history" : `/history?status=${filter.key}`}
              className={clsx(
                "rounded-lg border px-3 py-1.5 text-xs font-semibold transition",
                status === filter.key
                  ? "border-brand-violet/50 bg-brand-violet/15 text-brand-violet"
                  : "border-white/[0.07] bg-white/[0.03] text-white/45 hover:text-white",
              )}
            >
              {filter.label}
            </Link>
          ))}
        </div>
        <PredictionTable predictions={predictions} />
      </Card>
    </div>
  );
}
