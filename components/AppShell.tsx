'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ShoppingBag, Home, Store, HeartHandshake, User } from 'lucide-react';
import { useCartStore } from '@/store/cart';
import { useIsClient } from '@/lib/use-is-client';
import { CartDrawer } from './CartDrawer';
import { CartSync } from './CartSync';
import { ToastHost } from './ToastHost';

const NAV_ITEMS = [
  { href: '/', label: 'Home', icon: Home },
  { href: '/shop', label: 'Shop', icon: Store },
  { href: '/moods', label: 'Mood Board', icon: HeartHandshake },
  { href: '/account', label: 'Account', icon: User },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const openCart = useCartStore((s) => s.openCart);
  const items = useCartStore((s) => s.items);
  const mounted = useIsClient();

  const totalCount = mounted
    ? items.reduce((sum, entry) => sum + entry.quantity, 0)
    : 0;

  const isActive = (href: string) => {
    if (href === '/') return pathname === '/';
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header matching design/reference.png */}
      <header className="w-full bg-[#F1E9CC] h-[80px] md:h-[160px] flex items-center px-3 md:px-6 lg:px-8 shrink-0">
        <div className="w-full max-w-[1440px] mx-auto flex items-center justify-between gap-3 md:gap-6">
          {/* Logo rounded white square */}
          <Link
            href="/"
            aria-label="MoodMart Home"
            className="shrink-0 bg-white rounded-[18px] md:rounded-[30px] w-[58px] h-[56px] md:w-[122px] md:h-[115px] flex items-center justify-center overflow-hidden shadow-sm hover:scale-[1.03] transition-transform p-1"
          >
            <Image
              src="/logo.png"
              alt="MoodMart"
              width={112}
              height={112}
              priority
              className="w-full h-full object-contain"
            />
          </Link>

          {/* Mobile title beside logo */}
          <Link
            href="/"
            className="md:hidden flex flex-col leading-tight mr-auto ml-1"
          >
            <span className="font-extrabold text-[#4C1D4F] text-lg tracking-tight">
              MoodMart
            </span>
            <span className="text-[11px] text-[#4C1D4F]/75 font-medium">
              A little happiness from someone unknown
            </span>
          </Link>

          {/* Desktop 4 white nav pills evenly spaced */}
          <nav
            aria-label="Primary"
            className="hidden md:flex flex-1 items-center justify-evenly gap-3 lg:gap-6"
          >
            {NAV_ITEMS.map(({ href, label }) => {
              const active = isActive(href);
              return (
                <Link
                  key={href}
                  href={href}
                  className={`flex-1 max-w-[242px] h-[72px] lg:h-[106px] rounded-full flex items-center justify-center text-center font-semibold text-base lg:text-xl px-4 transition-all shadow-sm ${
                    active
                      ? 'bg-[#4C1D4F] text-white shadow-md scale-[1.02]'
                      : 'bg-white text-[#4C1D4F] hover:bg-[#4C1D4F]/10 hover:shadow-md'
                  }`}
                >
                  {label}
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main white 75% opacity rounded content panel */}
      <main className="flex-1 w-full pb-[96px] md:pb-16">
        <div className="mx-[12px] md:mx-[40px] lg:mx-[80px] mt-[20px] md:mt-[50px] bg-white/75 backdrop-blur-[2px] rounded-[24px] md:rounded-[70px] px-4 py-6 sm:px-6 sm:py-8 md:px-10 md:py-10 lg:px-14 lg:py-12 shadow-sm min-h-[calc(100vh-220px)]">
          {children}
        </div>
      </main>

      {/* Mobile bottom navigation bar (<768px) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#F1E9CC]/95 backdrop-blur border-t border-[#4C1D4F]/15 px-2 py-2"
      >
        <div className="grid grid-cols-4 gap-1.5 max-w-md mx-auto">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = isActive(href);
            return (
              <Link
                key={href}
                href={href}
                className={`flex flex-col items-center justify-center rounded-full py-2 px-1 text-[11px] font-semibold transition-colors ${
                  active
                    ? 'bg-[#4C1D4F] text-white shadow-sm'
                    : 'bg-white text-[#4C1D4F]'
                }`}
              >
                <Icon className="w-4 h-4 mb-0.5 shrink-0" />
                <span className="truncate max-w-full">
                  {label === 'Mood Board' ? 'Moods' : label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Floating round Cart button (bottom right, above bar on mobile) */}
      <button
        type="button"
        onClick={openCart}
        aria-label={`Open cart (${totalCount} items)`}
        className="fixed z-40 right-4 bottom-[86px] md:right-8 md:bottom-8 w-14 h-14 md:w-16 md:h-16 rounded-full bg-[#4C1D4F] text-white shadow-lg hover:bg-[#38133A] active:scale-95 transition-all flex items-center justify-center cursor-pointer"
      >
        <ShoppingBag className="w-6 h-6 md:w-7 md:h-7" />
        <span
          className={`absolute -top-1 -right-1 min-w-[24px] h-[24px] px-1.5 rounded-full text-xs font-bold flex items-center justify-center shadow ${
            totalCount > 0
              ? 'bg-[#F1E9CC] text-[#4C1D4F] border-2 border-[#4C1D4F]'
              : 'bg-white/90 text-[#4C1D4F]'
          }`}
        >
          {totalCount}
        </span>
      </button>

      <CartDrawer />
      <CartSync />
      <ToastHost />
    </div>
  );
}
