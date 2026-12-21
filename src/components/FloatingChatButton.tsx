import { AnimatePresence, motion } from 'motion/react';
import { MessageCircle, Send, X } from 'lucide-react';
import { useState } from 'react';
import type { SiteSettings } from '../types.ts';

interface FloatingChatButtonProps {
  settings: Partial<SiteSettings>;
}

function safeExternalUrl(raw?: string): string | null {
  const val = (raw ?? '').trim();
  if (!val) return null;
  try {
    const parsed = new URL(val);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function FloatingChatButton({ settings }: FloatingChatButtonProps) {
  const [open, setOpen] = useState(false);

  const rubikaUrl = safeExternalUrl(settings.rubikaUrl);
  const eitaaUrl = safeExternalUrl(settings.eitaaUrl);

  return (
    <div className="no-print fixed bottom-5 left-5 z-40 flex flex-col items-start gap-3">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="w-64 rounded-2xl border border-[#E8DCC8] bg-[#FFFCF6] p-4 shadow-[0_18px_40px_-14px_rgba(59,46,35,0.28)]"
          >
            <div className="flex items-start justify-between gap-2 border-b border-[#E8DCC8]/80 pb-3">
              <div>
                <p className="text-sm font-bold text-[#3B2E23]">گفت‌وگو با گالری هیراد</p>
                <p className="mt-0.5 text-[11px] leading-5 text-[#6D5844]">
                  پاسخ‌گویی مستقیم در پیام‌رسان‌های داخلی
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="بستن پنجره چت"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[#6D5844] transition-colors hover:bg-[#F8F3E9] hover:text-[#3B2E23]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3 flex flex-col gap-2.5">
              {rubikaUrl ? (
                <a
                  href={rubikaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-[44px] items-center justify-between rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-3.5 py-2.5 text-xs font-bold text-[#3B2E23] transition-all hover:-translate-y-0.5 hover:border-[#B89B62] hover:bg-[#F8F3E9]"
                >
                  <span className="flex items-center gap-2.5">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#5A3F8C]/10 text-[#5A3F8C]">
                      <Send className="h-3.5 w-3.5" />
                    </span>
                    <span>پیام در روبیکا</span>
                  </span>
                  <span className="text-[11px] font-medium text-[#6D5844]">پیوی شخصی</span>
                </a>
              ) : (
                <div className="flex min-h-[44px] items-center justify-between rounded-xl border border-dashed border-[#E8DCC8] bg-[#F8F3E9]/60 px-3.5 py-2.5 text-xs text-[#6D5844]">
                  <span>روبیکا</span>
                  <span className="text-[10px]">لینک در تنظیمات ثبت نشده</span>
                </div>
              )}

              {eitaaUrl ? (
                <a
                  href={eitaaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-[44px] items-center justify-between rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-3.5 py-2.5 text-xs font-bold text-[#3B2E23] transition-all hover:-translate-y-0.5 hover:border-[#B89B62] hover:bg-[#F8F3E9]"
                >
                  <span className="flex items-center gap-2.5">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#E36F1E]/10 text-[#E36F1E]">
                      <MessageCircle className="h-3.5 w-3.5" />
                    </span>
                    <span>پیام در ایتا</span>
                  </span>
                  <span className="text-[11px] font-medium text-[#6D5844]">پیوی شخصی</span>
                </a>
              ) : (
                <div className="flex min-h-[44px] items-center justify-between rounded-xl border border-dashed border-[#E8DCC8] bg-[#F8F3E9]/60 px-3.5 py-2.5 text-xs text-[#6D5844]">
                  <span>ایتا</span>
                  <span className="text-[10px]">لینک در تنظیمات ثبت نشده</span>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={open ? 'بستن گفت‌وگو' : 'گفت‌وگو در روبیکا و ایتا'}
        aria-expanded={open}
        className="flex h-14 w-14 items-center justify-center rounded-full bg-[#B89B62] text-white shadow-[0_14px_30px_-8px_rgba(184,155,98,0.75)] transition-all duration-150 hover:scale-105 hover:bg-[#a38751] active:scale-95"
      >
        {open ? <X className="h-6 w-6" /> : <MessageCircle className="h-6 w-6" />}
      </button>
    </div>
  );
}
