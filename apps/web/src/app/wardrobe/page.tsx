import type { UserDto } from '@hangr/shared';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { WardrobeShell } from '@/components/wardrobe-shell';

const SERVER_API_URL =
  process.env.API_URL ??
  process.env.NEXT_PUBLIC_API_URL ??
  'http://127.0.0.1:4000';

export const dynamic = 'force-dynamic';

async function getAuthenticatedUser(): Promise<UserDto | null> {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();
  if (!cookieHeader) {
    return null;
  }

  try {
    const response = await fetch(`${SERVER_API_URL}/api/v1/auth/me`, {
      headers: {
        cookie: cookieHeader,
      },
      cache: 'no-store',
    });

    if (!response.ok) {
      return null;
    }

    return (await response.json()) as UserDto;
  } catch {
    return null;
  }
}

export default async function WardrobePage() {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect('/');
  }

  return <WardrobeShell initialUser={user} />;
}
