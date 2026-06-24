import Link from "next/link";

export const metadata = {
  title: "Privacy Policy — BrokerFlow",
};

export default function PrivacyPage() {
  const updated = "June 25, 2026";

  return (
    <div className="min-h-screen bg-white">
      <header className="border-b border-gray-100 px-5 py-4 flex items-center justify-between sticky top-0 bg-white z-10">
        <Link href="/" className="text-sm font-bold tracking-tight text-gray-900">BrokerFlow</Link>
        <Link href="/terms" className="text-xs text-gray-400 hover:text-gray-600 transition-colors">Terms</Link>
      </header>

      <main className="max-w-2xl mx-auto px-5 py-10 pb-16">
        <p className="text-[10px] font-bold tracking-[0.15em] uppercase text-gray-400 mb-2">Legal</p>
        <h1 className="text-3xl font-extrabold tracking-tight text-gray-900 mb-2">Privacy Policy</h1>
        <p className="text-sm text-gray-400 mb-10">Last updated: {updated}</p>

        <div className="prose prose-sm max-w-none text-gray-700 space-y-8">

          <section>
            <h2 className="text-base font-bold text-gray-900 mb-3">1. Who we are</h2>
            <p className="leading-relaxed">
              BrokerFlow (&quot;we&quot;, &quot;our&quot;, &quot;us&quot;) is a pipeline and operations tool built for independent
              Philippine real estate agents. This Privacy Policy explains what data we collect, how
              we use it, and your rights over it.
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-gray-900 mb-3">2. Data we collect</h2>
            <ul className="list-disc pl-5 space-y-2 leading-relaxed">
              <li><strong>Phone number</strong> — collected at sign-up for OTP verification. Used only to authenticate you.</li>
              <li><strong>Profile information</strong> — name and phone number you optionally provide in Settings.</li>
              <li><strong>Deal data</strong> — buyer names, contact details, property details, stage history, and notes you enter. This data is private to your account.</li>
              <li><strong>Inventory data</strong> — property listings you add. These are visible to all authenticated agents on the platform to enable collaboration.</li>
              <li><strong>Usage data</strong> — anonymous analytics (page views, feature usage) to improve the product. No personally identifiable information is attached.</li>
              <li><strong>Device push token</strong> — stored if you enable follow-up notifications. Used only to send you your own reminders.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-base font-bold text-gray-900 mb-3">3. How we use your data</h2>
            <ul className="list-disc pl-5 space-y-2 leading-relaxed">
              <li>To provide, maintain, and improve BrokerFlow.</li>
              <li>To authenticate you and keep your account secure.</li>
              <li>To send follow-up reminders and in-app notifications you opt into.</li>
              <li>To process payments via LemonSqueezy (cards) and our GCash manual unlock flow. We do not store card or GCash credentials — card payments are handled by LemonSqueezy directly.</li>
              <li>We do <strong>not</strong> sell your data to third parties.</li>
              <li>We do <strong>not</strong> use your deal or client data for advertising.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-base font-bold text-gray-900 mb-3">4. Data storage and security</h2>
            <p className="leading-relaxed">
              Your data is stored on Supabase, a PostgreSQL-based cloud database hosted in
              Singapore (AWS ap-southeast-1). Access is protected by Row-Level Security (RLS)
              policies — your deal data can only be read or written by your own account.
              All data in transit is encrypted via TLS.
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-gray-900 mb-3">5. Broker access</h2>
            <p className="leading-relaxed">
              If you choose to share an invite link with your broker (available on paid plans),
              your broker can view a read-only summary of your pipeline. You can revoke this
              access at any time from Settings. Brokers cannot edit or delete your deals.
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-gray-900 mb-3">6. Data retention</h2>
            <p className="leading-relaxed">
              Your data is retained for as long as your account is active. If you delete your
              account, all associated deal data, notes, and personal information will be
              permanently deleted within 30 days. Anonymized, aggregated usage statistics may
              be retained indefinitely.
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-gray-900 mb-3">7. Your rights</h2>
            <p className="leading-relaxed">
              Under the Philippine Data Privacy Act of 2012 (Republic Act 10173), you have
              the right to access, correct, and request deletion of your personal data.
              To exercise these rights, contact us at the address below.
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-gray-900 mb-3">8. Third-party services</h2>
            <ul className="list-disc pl-5 space-y-2 leading-relaxed">
              <li><strong>Supabase</strong> — database and authentication (<a href="https://supabase.com/privacy" className="text-blue-600 hover:underline" target="_blank" rel="noopener noreferrer">privacy policy</a>)</li>
              <li><strong>LemonSqueezy</strong> — payment processing (<a href="https://www.lemonsqueezy.com/privacy" className="text-blue-600 hover:underline" target="_blank" rel="noopener noreferrer">privacy policy</a>)</li>
              <li><strong>Vercel</strong> — hosting (<a href="https://vercel.com/legal/privacy-policy" className="text-blue-600 hover:underline" target="_blank" rel="noopener noreferrer">privacy policy</a>)</li>
            </ul>
          </section>

          <section>
            <h2 className="text-base font-bold text-gray-900 mb-3">9. Changes to this policy</h2>
            <p className="leading-relaxed">
              We may update this Privacy Policy from time to time. If we make material changes,
              we will notify you via the app or email before the change takes effect.
              Continued use of BrokerFlow after the effective date constitutes acceptance of
              the revised policy.
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-gray-900 mb-3">10. Contact</h2>
            <p className="leading-relaxed">
              Questions about this Privacy Policy? Send us a message through the BrokerFlow app
              via Settings, or reach out to us on our official social channels. We aim to
              respond within 3 business days.
            </p>
          </section>
        </div>
      </main>

      <footer className="border-t border-gray-100 px-5 py-6 text-center">
        <p className="text-xs text-gray-400">
          <Link href="/" className="hover:text-gray-600 transition-colors">BrokerFlow</Link>
          {" · "}
          <Link href="/terms" className="hover:text-gray-600 transition-colors">Terms of Service</Link>
        </p>
      </footer>
    </div>
  );
}
