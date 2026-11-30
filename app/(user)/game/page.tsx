import { CircleHelp, Clock3, ShieldCheck } from "lucide-react";
import { requireUser } from "@/lib/auth";
import {
  getActiveRound,
  getRecentRounds,
  getUserPredictions,
} from "@/lib/services/game-service";
import { getSettings } from "@/lib/db";
import { GameBoard } from "@/components/GameBoard";
import { ResultsStrip } from "@/components/ResultsStrip";
import { RoundTable } from "@/components/Tables";
import { Card, SectionHeader } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Game arena" };

export default async function GamePage() {
  const user = await requireUser();
  const [activeRound, recentRounds, predictions, settings] = await Promise.all([
    getActiveRound(),
    getRecentRounds(40),
    getUserPredictions(user._id, { limit: 5 }),
    getSettings(),
  ]);
  const myPrediction = activeRound
    ? predictions.find((prediction) => prediction.roundId === activeRound._id) ?? null
    : null;

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-violet">Game arena</p>
        <h1 className="mt-1 text-2xl font-black tracking-tight text-white sm:text-3xl">Colour prediction</h1>
      </header>

      <div className="mobile-stack grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <GameBoard
          round={activeRound}
          coins={user.coins}
          minBet={settings.minBet}
          maxBet={settings.maxBet}
          multipliers={settings.multipliers}
          myPrediction={myPrediction}
          maintenance={settings.maintenanceMode}
        />
        <div className="space-y-5">
          <Card>
            <SectionHeader title="How it works" subtitle="Simple, fast, transparent" />
            <ol className="space-y-3">
              {[
                { icon: Clock3, text: `A new round opens every ${settings.roundDurationSec} seconds.` },
                { icon: ShieldCheck, text: "The server draws a cryptographic result when the timer ends." },
                { icon: CircleHelp, text: `Correct colour wins ${settings.multipliers.red}× on red/green and ${settings.multipliers.violet}× on violet.` },
              ].map(({ icon: Icon, text }, index) => (
                <li key={text} className="flex gap-3 text-xs leading-relaxed text-white/55">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-brand-violet/15 text-brand-violet"><Icon size={14} /></span>
                  <span><b className="text-white/80">{index + 1}.</b> {text}</span>
                </li>
              ))}
            </ol>
            <p className="mt-4 rounded-lg border border-white/[0.06] bg-ink-950/40 p-3 text-[11px] leading-relaxed text-white/35">
              One prediction per player per round. Coins are virtual — there is no real-money betting or payout.
            </p>
          </Card>
          <Card>
            <SectionHeader title="Result timeline" subtitle="Most recent rounds" />
            <ResultsStrip rounds={recentRounds} limit={24} />
          </Card>
        </div>
      </div>

      <Card>
        <SectionHeader title="Round archive" subtitle="All recently settled rounds" />
        <RoundTable rounds={recentRounds.slice(0, 20)} />
      </Card>
    </div>
  );
}
