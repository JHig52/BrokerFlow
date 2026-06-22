import Link from "next/link";

export default function Home() {
  return (
    <div className="min-h-screen bg-white dark:bg-gray-950 flex flex-col">

      {/* Hero */}
      <section className="flex flex-col items-center justify-center px-6 pt-28 pb-20 text-center">
        <div className="w-12 h-12 rounded-2xl bg-blue-600 flex items-center justify-center mb-8 lp-fade-in">
          <span className="text-white font-bold text-lg">BF</span>
        </div>
        <h1 className="text-5xl sm:text-6xl font-extrabold text-gray-900 dark:text-white tracking-tight leading-tight lp-fade-in">
          Close deals.<br />
          <span className="text-blue-600">Not spreadsheets.</span>
        </h1>
        <p className="mt-5 text-lg text-gray-500 dark:text-gray-400 max-w-md lp-fade-in-delay">
          Pipeline and commission tool built for real estate agents.
        </p>
        <div className="mt-8 flex flex-col sm:flex-row gap-3 lp-fade-in-delay">
          <Link
            href="/auth/otp"
            className="bg-blue-600 text-white px-7 py-3 rounded-xl font-semibold hover:bg-blue-700 transition-colors"
          >
            Get started free
          </Link>
          <Link
            href="/checkout"
            className="border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 px-7 py-3 rounded-xl font-semibold hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
          >
            View plans
          </Link>
        </div>
      </section>

      {/* Features */}
      <section className="px-6 py-16 max-w-5xl mx-auto w-full">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          {(
            [
              { title: "Pipeline",    body: "See every deal at a glance. Know exactly what's stale." },
              { title: "Commissions", body: "Calculate your take instantly. Export it for tax time." },
              { title: "Inventory",   body: "Track available units. Share listings in seconds." },
            ] as const
          ).map(({ title, body }) => (
            <div key={title} className="bg-gray-50 dark:bg-gray-900 rounded-2xl p-6 lp-slide-up">
              <p className="text-[11px] font-bold tracking-[0.12em] uppercase text-blue-600 mb-2">{title}</p>
              <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">{body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="px-6 py-16 border-t border-gray-100 dark:border-gray-800">
        <div className="max-w-sm mx-auto">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-8 text-center">How it works</h2>
          <div className="space-y-5">
            {(
              [
                { n: "1", label: "Add a deal" },
                { n: "2", label: "Track documents" },
                { n: "3", label: "Get paid" },
              ] as const
            ).map(({ n, label }) => (
              <div key={n} className="flex items-center gap-4">
                <span className="w-9 h-9 rounded-full bg-blue-600 text-white font-bold text-sm flex items-center justify-center shrink-0">
                  {n}
                </span>
                <span className="text-gray-700 dark:text-gray-300 font-medium text-sm">{label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer CTA */}
      <section className="px-6 py-16 bg-gray-50 dark:bg-gray-900 text-center mt-auto">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-5">Ready to get started?</h2>
        <Link
          href="/auth/otp"
          className="inline-block bg-blue-600 text-white px-8 py-3.5 rounded-xl font-semibold hover:bg-blue-700 transition-colors"
        >
          Create free account
        </Link>
        <p className="mt-8 text-xs text-gray-400 dark:text-gray-600">
          <Link href="/privacy" className="hover:text-gray-600 dark:hover:text-gray-400 transition-colors">
            Privacy Policy
          </Link>
          {" · "}
          <Link href="/terms" className="hover:text-gray-600 dark:hover:text-gray-400 transition-colors">
            Terms of Service
          </Link>
        </p>
      </section>
    </div>
  );
}
