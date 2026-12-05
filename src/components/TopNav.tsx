import { useState } from 'react';
import { LogIn, LogOut, Menu, User as UserIcon, X } from 'lucide-react';
import type { AppPage } from '../types.ts';
import { useAuth } from '../contexts/AuthContext.tsx';

interface TopNavProps {
  currentPage: AppPage;
  onNavigate: (page: AppPage) => void;
  onOpenPanicBreak: () => void;
}

const NAV_ITEMS: { id: AppPage; label: string }[] = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'analyze', label: 'Analyze' },
  { id: 'simulator', label: 'Simulator' },
  { id: 'history', label: 'History' },
  { id: 'safety', label: 'Safety Center' },
];

export function TopNav({ currentPage, onNavigate, onOpenPanicBreak }: TopNavProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, authReady, isSigningIn, signInWithGoogle, logout } = useAuth();

  function handleNav(page: AppPage) {
    setMobileOpen(false);
    onNavigate(page);
  }

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0A0B0D]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-6 px-4 py-3.5 sm:px-6">
        {/* Zone 1: Single clean wordmark */}
        <button
          type="button"
          onClick={() => handleNav('landing')}
          className="font-display text-lg font-bold tracking-tight text-[#F4F3EE] transition-colors hover:text-[#C8F135] whitespace-nowrap shrink-0"
        >
          INTERVENE
        </button>

        {/* Zone 2: 5 concise single-line text nav links */}
        <nav
          aria-label="Primary Navigation"
          className="hidden md:flex items-center gap-6 text-sm font-medium"
        >
          {NAV_ITEMS.map((item) => {
            const active = currentPage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                  active
                    ? 'border-[#C8F135] text-[#F4F3EE]'
                    : 'border-transparent text-[#A4A6AC] hover:text-[#F4F3EE]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Compact Auth + 1 primary action */}
        <div className="flex items-center gap-2.5 shrink-0">
          {authReady &&
            (user ? (
              <div className="hidden sm:flex items-center gap-2">
                <span
                  title={user.email || 'Signed in'}
                  className="inline-flex items-center gap-1.5 text-xs text-[#A4A6AC] max-w-[130px] truncate"
                >
                  <UserIcon className="h-3.5 w-3.5 shrink-0 text-[#C8F135]" aria-hidden="true" />
                  <span className="truncate">{user.displayName?.split(' ')[0] || 'Account'}</span>
                </span>
                <button
                  type="button"
                  onClick={() => void logout()}
                  aria-label="Sign out"
                  className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-[#D0D2D6] hover:bg-white/10 whitespace-nowrap shrink-0"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Sign Out</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={isSigningIn}
                onClick={() => void signInWithGoogle()}
                className="hidden sm:inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-medium text-[#F4F3EE] hover:bg-white/10 disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                <LogIn className="h-3.5 w-3.5 text-[#C8F135]" aria-hidden="true" />
                <span>{isSigningIn ? 'Signing in...' : 'Sign In'}</span>
              </button>
            ))}

          <button
            type="button"
            onClick={onOpenPanicBreak}
            className="inline-flex min-h-[40px] items-center justify-center rounded-lg bg-[#C8F135] px-4 py-2 text-xs font-semibold text-[#0A0B0D] transition-colors hover:bg-[#d6f65b] whitespace-nowrap shrink-0"
          >
            Panic Break
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-white/10 text-[#F4F3EE] md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          aria-label="Mobile Navigation"
          className="border-t border-white/10 bg-[#0A0B0D] px-4 py-3 md:hidden"
        >
          <div className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const active = currentPage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className={`min-h-[44px] rounded-lg px-3 text-left text-sm font-medium transition-colors ${
                    active
                      ? 'bg-white/10 text-[#C8F135]'
                      : 'text-[#C8C9CE] hover:bg-white/5 hover:text-[#F4F3EE]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}

            {authReady && (
              <div className="mt-2 border-t border-white/10 pt-2">
                {user ? (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      void logout();
                    }}
                    className="flex min-h-[44px] w-full items-center justify-between rounded-lg px-3 text-sm font-medium text-[#D0D2D6] hover:bg-white/5"
                  >
                    <span>Signed in as {user.displayName || user.email}</span>
                    <span className="text-xs text-[#C8F135]">Sign Out</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={isSigningIn}
                    onClick={() => {
                      setMobileOpen(false);
                      void signInWithGoogle();
                    }}
                    className="flex min-h-[44px] w-full items-center gap-2 rounded-lg px-3 text-sm font-medium text-[#C8F135] hover:bg-white/5"
                  >
                    <LogIn className="h-4 w-4" aria-hidden="true" />
                    <span>Sign In with Google</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
