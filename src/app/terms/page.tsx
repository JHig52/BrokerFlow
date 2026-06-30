import Link from "next/link";

export const metadata = {
  title: "Terms of Service — BrokerFlow",
};

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
      <h2 className="font-semibold text-gray-900 mb-2 text-sm">{title}</h2>
      <p className="text-sm text-gray-600 leading-relaxed">{children}</p>
    </div>
  );
}

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b border-gray-100 bg-white px-5 py-3.5 flex items-center justify-between sticky top-0 z-10">
        <Link href="/" className="text-sm font-bold tracking-tight text-gray-900">BrokerFlow</Link>
        <Link href="/privacy" className="text-xs text-gray-400 hover:text-gray-600 transition-colors">Privacy Policy</Link>
      </header>

      <main className="max-w-xl mx-auto px-4 pt-8 pb-12 space-y-2.5">
        <div className="mb-5">
          <h1 className="text-xl font-bold tracking-tight text-gray-900 mb-0.5">Terms of Service</h1>
          <p className="text-xs text-gray-400">Last updated: June 25, 2026</p>
        </div>

        <Card title="Agreement & license">
          Using BrokerFlow means you accept these terms. You must be 18+. We grant you a limited,
          non-transferable right to use the service for your own business. Don&apos;t reverse-engineer
          the platform, share your account, or access other users&apos; data.
        </Card>

        <Card title="Payments">
          Free tier is always free. Solo plan is billed via card or GCash — no refunds except where
          required by law, 30 days&apos; notice on price changes. We may suspend accounts with unpaid
          balances after notice.
        </Card>

        <Card title="Intellectual property, warranties & liability">
          BrokerFlow owns the platform; you own your data. The service is a productivity tool —
          not legal or financial advice; commission figures are estimates. Provided &quot;as is&quot; without
          warranties of any kind. Our liability is capped at fees you paid in the last 3 months.
          Either party may terminate at any time; you may export your data within 30 days of
          cancellation. These terms are governed by applicable law. We may update them with 14 days&apos;
          notice — continued use is acceptance.
        </Card>

        <p className="text-xs text-gray-400 text-center pt-1">
          Questions? Message us via Settings in the app.
        </p>
      </main>

      <footer className="border-t border-gray-100 bg-white px-5 py-4 text-center">
        <p className="text-xs text-gray-400 space-x-3">
          <Link href="/" className="hover:text-gray-600 transition-colors">BrokerFlow</Link>
          <span>·</span>
          <Link href="/privacy" className="hover:text-gray-600 transition-colors">Privacy Policy</Link>
        </p>
      </footer>
    </div>
  );
}
