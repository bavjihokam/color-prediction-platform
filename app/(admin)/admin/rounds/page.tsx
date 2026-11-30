import { getRoundBets, listAllRounds } from "@/lib/services/admin-service";
import { getSettings } from "@/lib/db";
import { RoundTable } from "@/components/Tables";
import { CreateRoundButton, ForceSettleButton } from "@/components/RoundActions";
import { AdminResultControl } from "@/components/AdminResultControl";
import { Card, SectionHeader } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Round management" };

export default async function AdminRoundsPage() {
  const [rounds, settings] = await Promise.all([listAllRounds(150), getSettings()]);
  const open = rounds.filter((round) => round.status !== "settled");
  const liveBets = await Promise.all(
    open.map(async (round) => ({ round, ...(await getRoundBets(round._id)) })),
  );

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

      {liveBets.length > 0 && (
        <div className="space-y-4">
          {liveBets.map(({ round, predictions, summary }) => (
            <Card key={round._id} className="border-brand-gold/20 bg-brand-gold/[0.04]">
              <div className="mb-3 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-white">
                    {round.status === "betting" ? "Betting open" : "Settling"} · Round #{round.roundNo}
                  </p>
                  <p className="text-[11px] text-white/35">
                    Ends {new Date(round.endTime).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}
                  </p>
                </div>
                <ForceSettleButton roundId={round._id} />
              </div>
              {round.status === "betting" && round.endTime > Date.now() ? (
                <AdminResultControl
                  round={round}
                  predictions={predictions}
                  summary={summary}
                  multipliers={settings.multipliers}
                />
              ) : (
                <p className="rounded-xl border border-white/[0.06] bg-ink-950/40 p-4 text-xs text-white/45">
                  This round is past its end time and is awaiting settlement. Force-settle above to publish the result.
                </p>
              )}
            </Card>
          ))}
        </div>
      )}

      <Card>
        <SectionHeader title="All rounds" subtitle="Newest first" />
        <RoundTable rounds={rounds} />
      </Card>
    </div>
  );
}
