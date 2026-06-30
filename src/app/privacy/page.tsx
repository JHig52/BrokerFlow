import Link from "next/link";

export const metadata = {
  title: "Privacy Policy — BrokerFlow",
};

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
      <h2 className="font-semibold text-gray-900 mb-2 text-sm">{title}</h2>
      <p className="text-sm text-gray-600 leading-relaxed">{children}</p>
    </div>
  );
}

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b border-gray-100 bg-white px-5 py-3.5 flex items-center justify-between sticky top-0 z-10">
        <Link href="/" className="text-sm font-bold tracking-tight text-gray-900">BrokerFlow</Link>
        <Link href="/terms" className="text-xs text-gray-400 hover:text-gray-600 transition-colors">Terms of Service</Link>
      </header>

      <main className="max-w-xl mx-auto px-4 pt-8 pb-12 space-y-2.5">
        <div className="mb-5">
          <h1 className="text-xl font-bold tracking-tight text-gray-900 mb-0.5">Privacy Policy</h1>
          <p className="text-xs text-gray-400">Last updated: June 25, 2026</p>
        </div>

        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 border-l-4 border-l-indigo-500">
          <h2 className="font-semibold text-indigo-500 mb-2 text-xs uppercase tracking-wider">We never</h2>
          <p className="text-sm text-gray-600 leading-relaxed">
            Sell your data. Use your deals or client info for advertising. Store your card details —
            payments go through LemonSqueezy directly.
          </p>
        </div>

        <Card title="What we collect & why">
          BrokerFlow (the data controller) collects: sign-in credentials (email or mobile), deal data
          (private to your account), inventory listings (visible to agents you invite), anonymous
          analytics (no personal identifiers), and push tokens for your own reminders. Legal basis:
          contract performance. Data is stored on Supabase (AWS, Singapore), encrypted in transit via
          TLS, and protected by row-level security. Retained until account deletion, then purged within
          30 days. No advertising cookies — anonymous analytics only.
        </Card>

        <Card title="Your rights & third parties">
          You have the right to access, correct, export, restrict, or delete your data at any time
          from Settings. You may also object to processing by contacting us. We use Supabase
          (database/auth), LemonSqueezy (payments), and Vercel (hosting) — each processes data under
          their own privacy policies. We will notify you before material changes to this policy.
          Privacy requests: Settings → Message us.
        </Card>

        <p className="text-xs text-gray-400 text-center pt-1">
          Questions? Message us via Settings in the app.
        </p>
      </main>

      <footer className="border-t border-gray-100 bg-white px-5 py-4 text-center">
        <p className="text-xs text-gray-400 space-x-3">
          <Link href="/" className="hover:text-gray-600 transition-colors">BrokerFlow</Link>
          <span>·</span>
          <Link href="/terms" className="hover:text-gray-600 transition-colors">Terms of Service</Link>
        </p>
      </footer>
    </div>
  );
}
