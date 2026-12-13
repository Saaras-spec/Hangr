function getValidatedApiUrl(): string | null {
  const raw =
    process.env.NEXT_PUBLIC_API_URL?.trim() ||
    process.env.API_URL?.trim() ||
    '';
  if (!raw) {
    return null;
  }
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    return parsed.origin;
  } catch {
    return null;
  }
}

export default function LandingPage() {
  const apiUrl = getValidatedApiUrl();

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-sm space-y-6 rounded-lg border border-gray-200 bg-white p-8 text-center">
        <div className="space-y-2">
          <h1 className="text-2xl font-semibold text-gray-900">Hangr</h1>
          <p className="text-sm text-gray-600">
            Upload your clothes once and organize your digital wardrobe.
          </p>
        </div>

        {apiUrl ? (
          <a
            href={`${apiUrl}/api/v1/auth/google`}
            className="inline-flex w-full items-center justify-center rounded-md bg-gray-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-gray-800"
          >
            Continue with Google
          </a>
        ) : (
          <div
            role="alert"
            className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700"
          >
            Configuration error: NEXT_PUBLIC_API_URL is missing or invalid.
          </div>
        )}
      </div>
    </main>
  );
}
