import { listAllRounds } from "@/lib/services/admin-service";
import { RoundTable } from "@/components/Tables";
import { CreateRoundButton, ForceSettleButton } from "@/components/RoundActions";
import { Card, SectionHeader } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Round management" };

export default async function AdminRoundsPage() {
  const rounds = await listAllRounds(150);
  const open = rounds.filter((round) => round.status !== "settled");

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-violet">Game engine</p>
          <h1 className="mt-1 text-2xl font-black tracking-tight text-white sm:text-3xl">Round management</h1>
          <p className="mt-1 text-sm text-white/40">{open.length} open round(s) · {rounds.length} total rounds</p>
        </div>
        <CreateRoundButton />
      </header>

      {open.length > 0 && (
        <Card className="border-brand-gold/20 bg-brand-gold/[0.05]">
          <SectionHeader title="Open rounds" subtitle="Manually settle if the scheduler is delayed" />
          <div className="space-y-2">
            {open.map((round) => (
              <div key={round._id} className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-ink-950/40 px-3 py-2.5">
                <div>
                  <p className="text-sm font-semibold text-white">Round #{round.roundNo}</p>
                  <p className="text-[11px] text-white/35">
                    {round.status} · {round.predictionCount} predictions · {round.totalPool} coins pooled
                  </p>
                </div>
                <ForceSettleButton roundId={round._id} />
              </div>
            ))}
          </div>
        </Card>
      )}

      <Card>
        <SectionHeader title="All rounds" subtitle="Newest first" />
        <RoundTable rounds={rounds} />
      </Card>
    </div>
  );
}
