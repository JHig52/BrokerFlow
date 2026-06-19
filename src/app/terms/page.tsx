import Link from "next/link";

export const metadata = {
  title: "Terms of Service — BrokerFlow",
};

export default function TermsPage() {
  const updated = "June 11, 2026";

  return (
    <div className="min-h-screen bg-white">
      <header className="border-b border-gray-100 px-5 py-4 flex items-center justify-between sticky top-0 bg-white z-10">
        <Link href="/" className="text-sm font-bold tracking-tight text-gray-900">BrokerFlow</Link>
        <Link href="/privacy" className="text-xs text-gray-400 hover:text-gray-600 transition-colors">Privacy</Link>
      </header>

      <main className="max-w-2xl mx-auto px-5 py-10 pb-16">
        <p className="text-[10px] font-bold tracking-[0.15em] uppercase text-gray-400 mb-2">Legal</p>
        <h1 className="text-3xl font-extrabold tracking-tight text-gray-900 mb-2">Terms of Service</h1>
        <p className="text-sm text-gray-400 mb-10">Last updated: {updated}</p>

        <div className="prose prose-sm max-w-none text-gray-700 space-y-8">

          <section>
            <h2 className="text-base font-bold text-gray-900 mb-3">1. Agreement to Terms</h2>
            <p className="leading-relaxed">
              By creating an account or using BrokerFlow (&quot;Service&quot;), you agree to be bound
              by these Terms of Service. If you do not agree, do not use the Service.
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-gray-900 mb-3">2. Who can use BrokerFlow</h2>
            <p className="leading-relaxed">
              BrokerFlow is intended for real estate agents and brokers operating in the
              Philippines. You must be at least 18 years old and have a valid Philippine
              Real Estate Salesperson or Broker license (PRC) to use the Service in a
              professional capacity. You are responsible for ensuring your use complies with
              all applicable Philippine laws and regulations.
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-gray-900 mb-3">3. Your account</h2>
            <ul className="list-disc pl-5 space-y-2 leading-relaxed">
              <li>You are responsible for maintaining the security of your account and any activity under it.</li>
              <li>You must provide a valid Philippine mobile number to sign up.</li>
              <li>One account per person. You may not share accounts or create accounts on behalf of others without their consent.</li>
              <li>Notify us immediately at <a href="mailto:support@brokerflow.ph" className="text-blue-600 hover:underline">support@brokerflow.ph</a> if you believe your account has been compromised.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-base font-bold text-gray-900 mb-3">4. Subscriptions and payments</h2>
            <ul className="list-disc pl-5 space-y-2 leading-relaxed">
              <li><strong>Free tier</strong> — limited to 5 active deals. No credit card required.</li>
              <li><strong>Solo plan</strong> — paid monthly or annually via GCash or card through PayMongo. Unlocks unlimited deals, follow-up reminders, broker invite links, and commission export.</li>
              <li>Payments are non-refundable except where required by Philippine consumer protection laws.</li>
              <li>We reserve the right to change pricing with 30 days&apos; notice. Existing subscribers retain their price until the next renewal period.</li>
              <li>Failed payments will result in a grace period of 7 days before access is downgraded to the free tier.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-base font-bold text-gray-900 mb-3">5. Acceptable use</h2>
            <p className="leading-relaxed mb-3">You agree not to:</p>
            <ul className="list-disc pl-5 space-y-2 leading-relaxed">
              <li>Use the Service for any unlawful purpose or in violation of any Philippine law.</li>
              <li>Enter false, misleading, or fraudulent client data.</li>
              <li>Attempt to access other users&apos; data or accounts.</li>
              <li>Reverse-engineer, scrape, or use automated tools against the Service.</li>
              <li>Resell, sublicense, or white-label the Service without written permission.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-base font-bold text-gray-900 mb-3">6. Your data</h2>
            <p className="leading-relaxed">
              You own your deal data, client information, and notes. We do not claim any
              intellectual property rights over content you enter. You grant us a limited
              licence to store and process this data solely to provide the Service to you.
              See our <Link href="/privacy" className="text-blue-600 hover:underline">Privacy Policy</Link> for
              full details on data handling.
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-gray-900 mb-3">7. Inventory data</h2>
            <p className="leading-relaxed">
              Property listings you add to the Inventory are visible to all authenticated
              BrokerFlow users. Do not enter confidential or proprietary developer information
              without appropriate authorisation. You represent that you have the right to
              share any inventory data you submit.
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-gray-900 mb-3">8. Service availability</h2>
            <p className="leading-relaxed">
              We aim for high availability but do not guarantee uninterrupted service.
              Scheduled maintenance will be announced in advance where possible. We are not
              liable for losses arising from downtime, data loss due to third-party
              infrastructure failures, or force majeure events.
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-gray-900 mb-3">9. Disclaimer of warranties</h2>
            <p className="leading-relaxed">
              The Service is provided &quot;as is&quot; and &quot;as available&quot; without warranties of any kind,
              express or implied. BrokerFlow is a productivity tool — it does not constitute
              legal, financial, or real estate advice. Commission calculations are estimates
              only; verify figures with your developer and broker.
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-gray-900 mb-3">10. Limitation of liability</h2>
            <p className="leading-relaxed">
              To the maximum extent permitted by Philippine law, BrokerFlow shall not be
              liable for any indirect, incidental, or consequential damages arising from
              your use of the Service. Our total liability is limited to the amount you
              paid us in the 3 months preceding the claim.
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-gray-900 mb-3">11. Termination</h2>
            <p className="leading-relaxed">
              You may cancel your account at any time from Settings. We may suspend or
              terminate accounts that violate these Terms, with or without notice. Upon
              termination, you may request an export of your deal data within 30 days.
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-gray-900 mb-3">12. Governing law</h2>
            <p className="leading-relaxed">
              These Terms are governed by the laws of the Republic of the Philippines.
              Disputes shall be resolved in the appropriate courts of Metro Manila.
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-gray-900 mb-3">13. Changes to these Terms</h2>
            <p className="leading-relaxed">
              We may update these Terms. Material changes will be communicated via the app
              at least 14 days before taking effect. Continued use after the effective date
              constitutes acceptance.
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-gray-900 mb-3">14. Contact</h2>
            <p className="leading-relaxed">
              Questions? Reach us at{" "}
              <a href="mailto:support@brokerflow.ph" className="text-blue-600 hover:underline">
                support@brokerflow.ph
              </a>
              .
            </p>
          </section>
        </div>
      </main>

      <footer className="border-t border-gray-100 px-5 py-6 text-center">
        <p className="text-xs text-gray-400">
          <Link href="/" className="hover:text-gray-600 transition-colors">BrokerFlow</Link>
          {" · "}
          <Link href="/privacy" className="hover:text-gray-600 transition-colors">Privacy Policy</Link>
        </p>
      </footer>
    </div>
  );
}
