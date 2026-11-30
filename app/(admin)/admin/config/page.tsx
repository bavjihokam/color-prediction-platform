import { AlertTriangle, Database, Server } from "lucide-react";
import { getDb, getSettings } from "@/lib/db";
import { ConfigForm } from "@/components/ConfigForm";
import { Card, SectionHeader, formatDate } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Game configuration" };

export default async function AdminConfigPage() {
  const [settings, db] = await Promise.all([getSettings(), getDb()]);

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-violet">Game configuration</p>
        <h1 className="mt-1 text-2xl font-black tracking-tight text-white sm:text-3xl">Engine settings</h1>
        <p className="mt-1 text-sm text-white/40">Changes apply to newly created rounds immediately.</p>
      </header>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="panel flex items-center gap-3 p-4">
          <Database size={17} className="text-brand-violet" />
          <div>
            <p className="text-[10px] uppercase tracking-wider text-white/35">Database backend</p>
            <p className="text-sm font-semibold text-white">{db.backend === "mongodb" ? "MongoDB Atlas" : "Local file store"}</p>
          </div>
        </div>
        <div className="panel flex items-center gap-3 p-4">
          <Server size={17} className="text-brand-green" />
          <div>
            <p className="text-[10px] uppercase tracking-wider text-white/35">Last updated</p>
            <p className="text-sm font-semibold text-white">{formatDate(settings.updatedAt)}</p>
          </div>
        </div>
        <div className="panel flex items-center gap-3 p-4">
          <AlertTriangle size={17} className="text-brand-gold" />
          <div>
            <p className="text-[10px] uppercase tracking-wider text-white/35">Demo notice</p>
            <p className="text-sm font-semibold text-white">Virtual coins only</p>
          </div>
        </div>
      </div>

      <Card>
        <SectionHeader title="Round & wallet settings" subtitle="Tune the game engine" />
        <ConfigForm settings={settings} />
      </Card>
    </div>
  );
}
