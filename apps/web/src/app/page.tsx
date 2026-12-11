const API_URL =
  process.env.NEXT_PUBLIC_API_URL ??
  process.env.API_URL ??
  'http://localhost:4000';

export default function LandingPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-sm space-y-6 rounded-lg border border-gray-200 bg-white p-8 text-center">
        <div className="space-y-2">
          <h1 className="text-2xl font-semibold text-gray-900">Hangr</h1>
          <p className="text-sm text-gray-600">
            Upload your clothes once and organize your digital wardrobe.
          </p>
        </div>

        <a
          href={`${API_URL}/api/v1/auth/google`}
          className="inline-flex w-full items-center justify-center rounded-md bg-gray-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-gray-800"
        >
          Continue with Google
        </a>
      </div>
    </main>
  );
}
