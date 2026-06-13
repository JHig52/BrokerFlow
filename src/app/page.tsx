import Link from "next/link";

export default function Home() {
  return (
    <div className="min-h-screen bg-white dark:bg-gray-950 flex flex-col">
      <div className="flex-1 flex flex-col items-center justify-center px-4 text-center">
        <div className="w-14 h-14 rounded-2xl bg-blue-600 flex items-center justify-center mb-6">
          <span className="text-white font-bold text-xl">BF</span>
        </div>
        <h1 className="text-4xl font-extrabold text-gray-900 dark:text-white tracking-tight">BrokerFlow</h1>
        <p className="mt-3 text-lg text-gray-500 dark:text-gray-400 max-w-sm">
          Pipeline and commission tool built for Philippine real estate agents.
        </p>
        <div className="mt-8 flex flex-col sm:flex-row gap-3">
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
      </div>

      <footer className="px-4 py-6 text-center">
        <p className="text-xs text-gray-400 dark:text-gray-600">
          <Link href="/privacy" className="hover:text-gray-600 dark:hover:text-gray-400 transition-colors">Privacy Policy</Link>
          {" · "}
          <Link href="/terms" className="hover:text-gray-600 dark:hover:text-gray-400 transition-colors">Terms of Service</Link>
        </p>
      </footer>
    </div>
  );
}
