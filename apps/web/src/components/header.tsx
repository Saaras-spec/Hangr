'use client';

import type { UserDto } from '@hangr/shared';

interface HeaderProps {
  user: UserDto;
  onLogout: () => void;
  isLoggingOut: boolean;
}

export function Header({ user, onLogout, isLoggingOut }: HeaderProps) {
  return (
    <header className="border-b border-gray-200 bg-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
        <span className="text-lg font-semibold text-gray-900">Hangr</span>
        <div className="flex items-center gap-4">
          <span className="text-sm text-gray-600">
            {user.name ?? user.email}
          </span>
          <button
            type="button"
            onClick={onLogout}
            disabled={isLoggingOut}
            className="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            {isLoggingOut ? 'Logging out...' : 'Log out'}
          </button>
        </div>
      </div>
    </header>
  );
}
