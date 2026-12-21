import { Instagram, MapPin, Phone, Send } from 'lucide-react';
import type { AppRoute, SiteSettings } from '../types.ts';

interface FooterProps {
  settings: Partial<SiteSettings>;
  onNavigate: (route: AppRoute) => void;
}

export function Footer({ settings, onNavigate }: FooterProps) {
  return (
    <footer className="no-print border-t border-[#E8DCC8]/80 bg-[#FFFCF6] text-[#3B2E23]">
      <div className="mx-auto max-w-[1280px] px-5 py-16 lg:px-8">
        <div className="grid grid-cols-1 gap-12 md:grid-cols-12">
          <div className="md:col-span-5">
            <p className="text-2xl font-extrabold tracking-tight text-[#3B2E23]">
              {settings.siteName || 'گالری کارت دعوت عروسی هیراد'}
            </p>
            <p className="mt-4 max-w-md text-sm leading-7 text-[#6D5844]">
              {settings.aboutShort ||
                'طراحی و تولید اختصاصی کارت‌های دعوت عروسی مخملی، کتان دست‌ساز و چندلایه با الهام از هنر اصیل ایرانی.'}
            </p>
            <p className="mt-5 max-w-md rounded-xl border border-[#E8DCC8]/80 bg-[#F8F3E9]/70 px-4 py-3 text-xs leading-6 text-[#6D5844]">
              ثبت سفارش به منزله پرداخت نیست؛ پرداخت هزینه به صورت حضوری و پس از هماهنگی با کارشناسان گالری انجام می‌شود.
            </p>
          </div>

          <div className="md:col-span-3">
            <h3 className="text-sm font-bold text-[#3B2E23]">دسترسی سریع</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#6D5844]">
              <li>
                <button type="button" onClick={() => onNavigate('gallery')} className="transition-colors hover:text-[#3B2E23]">
                  گالری کارت‌ها
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('categories')} className="transition-colors hover:text-[#3B2E23]">
                  دسته‌بندی شکل و جنس
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('tracking')} className="transition-colors hover:text-[#3B2E23]">
                  پیگیری وضعیت سفارش
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('my-orders')} className="transition-colors hover:text-[#3B2E23]">
                  سفارش‌های من
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('articles')} className="transition-colors hover:text-[#3B2E23]">
                  مقالات و راهنمای انتخاب
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('terms')} className="transition-colors hover:text-[#3B2E23]">
                  قوانین و شرایط سفارش
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('about')} className="transition-colors hover:text-[#3B2E23]">
                  درباره گالری هیراد
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('contact')} className="transition-colors hover:text-[#3B2E23]">
                  تماس با ما
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4">
            <h3 className="text-sm font-bold text-[#3B2E23]">اطلاعات تماس و شبکه‌های اجتماعی</h3>
            <div className="mt-4 space-y-3 text-sm text-[#6D5844]">
              <div className="flex items-start gap-2.5">
                <Phone className="mt-1 h-4 w-4 shrink-0 text-[#B89B62]" />
                <span className="tabular-nums">{settings.galleryPhone || '۰۲۱-۲۲۴۵۸۹۱۰'}</span>
              </div>
              <div className="flex items-start gap-2.5">
                <MapPin className="mt-1 h-4 w-4 shrink-0 text-[#B89B62]" />
                <span className="leading-6">
                  {settings.galleryAddress || 'تهران، خیابان فرشته، مجتمع سام سنتر، طبقه دوم'}
                </span>
              </div>
              <p className="text-xs leading-6 text-[#6D5844]">
                {settings.workingHours || 'همه‌روزه از ساعت ۱۰:۰۰ تا ۲۰:۳۰'}
              </p>
            </div>

            <div className="mt-6 flex items-center gap-3">
              {settings.instagramUrl && (
                <a
                  href={settings.instagramUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-4 py-2 text-xs font-medium text-[#3B2E23] transition-all duration-150 hover:-translate-y-0.5 hover:border-[#B89B62]"
                >
                  <Instagram className="h-4 w-4 text-[#B89B62]" />
                  <span>اینستاگرام</span>
                </a>
              )}
              {settings.telegramUrl && (
                <a
                  href={settings.telegramUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-4 py-2 text-xs font-medium text-[#3B2E23] transition-all duration-150 hover:-translate-y-0.5 hover:border-[#B89B62]"
                >
                  <Send className="h-4 w-4 text-[#B89B62]" />
                  <span>تلگرام</span>
                </a>
              )}
            </div>
          </div>
        </div>

        <div className="mt-14 flex flex-col items-start justify-between gap-4 border-t border-[#E8DCC8]/80 pt-6 text-xs text-[#6D5844] sm:flex-row sm:items-center">
          <p>تمامی حقوق مادی و معنوی متعلق به گالری کارت دعوت عروسی هیراد است.</p>
          <button
            type="button"
            onClick={() => onNavigate('admin')}
            className="rounded-lg px-2 py-1 text-xs text-[#6D5844] underline-offset-4 transition-colors hover:bg-[#F8F3E9] hover:text-[#3B2E23] hover:underline"
          >
            ورود به پنل مدیریت
          </button>
        </div>
      </div>
    </footer>
  );
}
