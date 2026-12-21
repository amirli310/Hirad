import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import type { AppRoute, SiteSettings } from '../types.ts';

interface HeaderProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  settings: Partial<SiteSettings>;
}

export function Header({ currentRoute, onNavigate, settings }: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: Array<{ route: AppRoute; label: string }> = [
    { route: 'home', label: 'خانه' },
    { route: 'gallery', label: 'گالری کارت‌ها' },
    { route: 'categories', label: 'دسته‌بندی‌ها' },
    { route: 'my-orders', label: 'سفارش‌های من' },
    { route: 'contact', label: 'تماس با ما' },
  ];

  const handleGo = (route: AppRoute) => {
    setMobileOpen(false);
    onNavigate(route);
  };

  return (
    <header className="no-print sticky top-0 z-40 border-b border-[#E8DCC8] bg-[#FFFCF6]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-8 px-5 py-4 lg:px-8">
        {/* Zone 1: Single-line typographic wordmark */}
        <button
          type="button"
          onClick={() => handleGo('home')}
          className="flex shrink-0 items-center gap-2.5 text-2xl font-bold tracking-tight text-[#3B2E23] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B89B62]"
        >
          {settings.logoUrl ? (
            <img
              src={settings.logoUrl}
              alt={settings.logoText || 'هیراد'}
              referrerPolicy="no-referrer"
              className="h-8 w-auto object-contain"
            />
          ) : null}
          <span>{settings.logoText || 'هیراد'}</span>
        </button>

        {/* Zone 2: Concise single-line text nav links */}
        <nav className="hidden items-center gap-7 lg:flex" aria-label="منوی اصلی">
          {navItems.map((item) => {
            const active = currentRoute === item.route;
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => handleGo(item.route)}
                className={`relative py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B89B62] ${
                  active ? 'text-[#3B2E23]' : 'text-[#6D5844] hover:text-[#3B2E23]'
                }`}
              >
                {item.label}
                <span
                  className={`absolute inset-x-0 -bottom-0.5 h-[1.5px] bg-[#B89B62] transition-transform duration-200 origin-center ${
                    active ? 'scale-x-100' : 'scale-x-0'
                  }`}
                />
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary header action + mobile menu trigger */}
        <div className="flex shrink-0 items-center gap-3">
          <button
            type="button"
            onClick={() => handleGo('tracking')}
            className="hidden sm:inline-flex items-center justify-center border border-[#B89B62] bg-[#B89B62] px-5 py-2.5 text-xs font-semibold text-white whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[#a38751] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B89B62]"
          >
            پیگیری سفارش
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'بستن منو' : 'باز کردن منو'}
            aria-expanded={mobileOpen}
            className="inline-flex h-11 w-11 items-center justify-center border border-[#E8DCC8] bg-[#FFFFFF] text-[#3B2E23] lg:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-[#E8DCC8] bg-[#FFFCF6] px-5 py-5 lg:hidden">
          <nav className="flex flex-col gap-1" aria-label="منوی موبایل">
            {navItems.map((item) => {
              const active = currentRoute === item.route;
              return (
                <button
                  key={item.route}
                  type="button"
                  onClick={() => handleGo(item.route)}
                  className={`flex min-h-[44px] items-center justify-between px-3 py-2.5 text-right text-sm font-medium transition-colors ${
                    active
                      ? 'bg-[#F8F3E9] text-[#3B2E23] font-semibold'
                      : 'text-[#6D5844] hover:bg-[#F8F3E9]'
                  }`}
                >
                  <span>{item.label}</span>
                  {active && <span className="h-1.5 w-1.5 bg-[#B89B62]" />}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => handleGo('tracking')}
              className="mt-3 flex min-h-[44px] items-center justify-center bg-[#B89B62] px-4 py-3 text-sm font-semibold text-white"
            >
              پیگیری سفارش
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
