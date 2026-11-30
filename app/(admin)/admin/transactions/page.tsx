import Link from "next/link";
import { Search } from "lucide-react";
import { getAllTransactions } from "@/lib/services/wallet-service";
import { TransactionTable } from "@/components/Tables";
import { Card, SectionHeader, formatCoins } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Transactions" };

export default async function AdminTransactionsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const params = await searchParams;
  const query = params.q ?? "";
  const transactions = await getAllTransactions({ limit: 200, search: query });
  const credits = transactions.filter((tx) => tx.amount > 0).reduce((sum, tx) => sum + tx.amount, 0);
  const debits = transactions.filter((tx) => tx.amount < 0).reduce((sum, tx) => sum - tx.amount, 0);

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-violet">Ledger</p>
        <h1 className="mt-1 text-2xl font-black tracking-tight text-white sm:text-3xl">Transaction history</h1>
        <p className="mt-1 text-sm text-white/40">Every virtual coin movement across the platform.</p>
      </header>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {[
          { label: "Transactions in view", value: transactions.length },
          { label: "Credits", value: formatCoins(credits) },
          { label: "Debits", value: formatCoins(debits) },
        ].map(({ label, value }) => (
          <div key={label} className="panel p-4">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-white/40">{label}</p>
            <p className="mt-1.5 font-mono text-xl font-bold text-white">{value}</p>
          </div>
        ))}
      </div>

      <Card>
        <SectionHeader title="All transactions" subtitle="Newest first" />
        <form action="/admin/transactions" method="get" className="mb-4 flex gap-2">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/30" />
            <input name="q" defaultValue={query} className="input pl-10" placeholder="Search by email, description or type…" />
          </div>
          <button type="submit" className="btn-primary">Search</button>
          {query && <Link href="/admin/transactions" className="btn-ghost">Clear</Link>}
        </form>
        <TransactionTable transactions={transactions} showUser />
      </Card>
    </div>
  );
}
