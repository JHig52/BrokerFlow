import Link from "next/link";

export default function BrokerNotFound() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
      <div className="text-center max-w-sm">
        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <svg className="w-8 h-8 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
          </svg>
        </div>
        <h1 className="text-lg font-bold text-gray-900 mb-2">Link not found or expired</h1>
        <p className="text-sm text-gray-500 mb-6 leading-relaxed">
          This broker invite link is invalid, has expired, or has been revoked.
          Ask your agent to generate a new one from their BrokerFlow settings.
        </p>
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm text-blue-600 font-medium hover:underline"
        >
          ← Back to BrokerFlow
        </Link>
      </div>
    </div>
  );
}
