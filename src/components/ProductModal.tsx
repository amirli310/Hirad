import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, ChevronRight, Heart, X, ZoomIn, ZoomOut } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { Product } from '../types.ts';
import { formatPersianNumber, formatToman, getStockLabel } from '../utils/format.ts';

interface ProductModalProps {
  product: Product | null;
  onClose: () => void;
  onOrder: (product: Product) => void;
  isLiked?: boolean;
  onToggleLike?: (productId: number) => void;
}

export function ProductModal({ product, onClose, onOrder, isLiked = false, onToggleLike }: ProductModalProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => {
    setActiveIndex(0);
    setZoomed(false);
  }, [product?.id]);

  useEffect(() => {
    if (!product) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (zoomed) setZoomed(false);
        else onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [product, zoomed, onClose]);

  if (!product) return null;

  const images = product.images.length > 0 ? product.images : [];
  const currentImg = images[activeIndex] ?? images[0];

  const handleNext = () => {
    if (images.length <= 1) return;
    setActiveIndex((prev) => (prev + 1) % images.length);
  };

  const handlePrev = () => {
    if (images.length <= 1) return;
    setActiveIndex((prev) => (prev - 1 + images.length) % images.length);
  };

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-50 flex items-end justify-center bg-[#3B2E23]/45 backdrop-blur-sm md:items-center md:p-6"
        role="dialog"
        aria-modal="true"
        aria-label={product.name}
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, y: 28, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 24, scale: 0.98 }}
          transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
          onClick={(e) => e.stopPropagation()}
          className="relative flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-t-3xl border border-[#E8DCC8] bg-[#FFFCF6] shadow-[0_32px_80px_-24px_rgba(59,46,35,0.4)] md:grid md:grid-cols-12 md:rounded-3xl"
        >
          {/* Close button */}
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن جزئیات محصول"
            className="absolute left-4 top-4 z-20 inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#E8DCC8] bg-[#FFFCF6]/92 text-[#3B2E23] backdrop-blur-md transition-all hover:border-[#B89B62] hover:bg-[#FFFFFF]"
          >
            <X className="h-5 w-5" />
          </button>

          {/* Image gallery column */}
          <div className="relative flex flex-col justify-center bg-[#F8F3E9] md:col-span-6">
            <div className="relative flex aspect-square w-full items-center justify-center overflow-hidden bg-[#F8F3E9]">
              {currentImg ? (
                <>
                  <img
                    src={currentImg}
                    alt={product.name}
                    referrerPolicy="no-referrer"
                    onClick={() => setZoomed((z) => !z)}
                    className={`h-full w-full cursor-zoom-in object-contain transition-transform duration-300 ${
                      zoomed ? 'scale-150 cursor-zoom-out' : 'scale-100'
                    }`}
                  />

                  <button
                    type="button"
                    onClick={() => setZoomed((z) => !z)}
                    aria-label={zoomed ? 'خروج از بزرگ‌نمایی' : 'بزرگ‌نمایی تصویر'}
                    className="absolute bottom-4 right-4 inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#E8DCC8] bg-[#FFFCF6]/92 px-3.5 text-xs font-semibold text-[#3B2E23] backdrop-blur-md transition-colors hover:border-[#B89B62]"
                  >
                    {zoomed ? <ZoomOut className="h-4 w-4" /> : <ZoomIn className="h-4 w-4" />}
                    <span>{zoomed ? 'حالت عادی' : 'بزرگ‌نمایی'}</span>
                  </button>
                </>
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#F8F3E9] to-[#E8DCC8] p-8 text-center">
                  <span className="text-base font-bold text-[#3B2E23]">{product.name}</span>
                  <span className="mt-2 text-sm font-semibold text-[#6D5844] tabular-nums">
                    کد {product.code}
                  </span>
                  <span className="mt-3 text-xs text-[#6D5844]/85">
                    تصویر اسکن‌شده این کارت هنوز بارگذاری نشده است
                  </span>
                </div>
              )}

              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={handlePrev}
                    aria-label="تصویر قبلی"
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#E8DCC8] bg-[#FFFCF6]/92 text-[#3B2E23] backdrop-blur-md transition-all hover:border-[#B89B62]"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    aria-label="تصویر بعدی"
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#E8DCC8] bg-[#FFFCF6]/92 text-[#3B2E23] backdrop-blur-md transition-all hover:border-[#B89B62]"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                </>
              )}
            </div>

            {images.length > 1 && (
              <div className="flex gap-2.5 border-t border-[#E8DCC8]/80 bg-[#FFFCF6] p-3.5">
                {images.map((img, idx) => (
                  <button
                    key={`${img}-${idx}`}
                    type="button"
                    onClick={() => {
                      setActiveIndex(idx);
                      setZoomed(false);
                    }}
                    className={`h-14 w-14 overflow-hidden rounded-xl border bg-[#F8F3E9] transition-all ${
                      idx === activeIndex ? 'border-[#B89B62] ring-2 ring-[#B89B62]/30' : 'border-[#E8DCC8] opacity-65 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={img}
                      alt={`${product.name} - تصویر ${idx + 1}`}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Details column */}
          <div className="flex flex-1 flex-col justify-between overflow-y-auto p-6 md:col-span-6 md:p-8">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#6D5844]">
                <span>{product.material}</span>
                <span aria-hidden="true" className="text-[#B89B62]">·</span>
                <span>{product.shape}</span>
                <span aria-hidden="true" className="text-[#B89B62]">·</span>
                <span className="tabular-nums">کد {product.code}</span>
              </div>

              <h2 className="mt-3 text-2xl font-extrabold text-[#3B2E23]">{product.name}</h2>

              <div className="mt-4 flex flex-wrap items-baseline justify-between gap-2 rounded-2xl border border-[#E8DCC8]/80 bg-[#F8F3E9]/65 px-4 py-3.5">
                <span className="text-xl font-extrabold text-[#3B2E23] tabular-nums">
                  {formatToman(product.price)}
                </span>
                <span className="text-xs font-medium text-[#6D5844] tabular-nums">
                  حداقل سفارش: {formatPersianNumber(product.minOrder)} عدد · {getStockLabel(product.stockStatus)}
                </span>
              </div>

              <p className="mt-5 text-sm leading-7 text-[#6D5844]">{product.fullDescription}</p>

              {product.features.length > 0 && (
                <div className="mt-5">
                  <h3 className="text-xs font-bold text-[#3B2E23]">ویژگی‌های این کارت</h3>
                  <ul className="mt-3 space-y-2 text-xs leading-6 text-[#6D5844]">
                    {product.features.map((feat, i) => (
                      <li key={i} className="flex items-start gap-2.5">
                        <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#B89B62]" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="mt-6 border-t border-[#E8DCC8]/80 pt-5">
              <p className="mb-3.5 text-[11px] leading-5 text-[#6D5844]">
                ثبت سفارش بدون پرداخت آنلاین انجام می‌شود و تسویه حساب به صورت حضوری پس از هماهنگی خواهد بود.
              </p>
              <div className="flex items-stretch gap-3">
                <button
                  type="button"
                  disabled={product.stockStatus === 'out_of_stock'}
                  onClick={() => onOrder(product)}
                  className="flex min-h-[48px] flex-1 items-center justify-center rounded-xl bg-[#B89B62] px-6 py-3 text-sm font-semibold text-white shadow-[0_12px_28px_-10px_rgba(184,155,98,0.65)] transition-all duration-150 hover:-translate-y-[1px] hover:bg-[#a38751] disabled:cursor-not-allowed disabled:bg-[#E8DCC8] disabled:text-[#6D5844] disabled:shadow-none"
                >
                  {product.stockStatus === 'out_of_stock' ? 'در حال حاضر ناموجود است' : 'ثبت سفارش این کارت'}
                </button>
                {onToggleLike && (
                  <button
                    type="button"
                    onClick={() => onToggleLike(product.id)}
                    aria-label={isLiked ? 'حذف از پسندیده‌ها' : 'پسندیدن کارت'}
                    aria-pressed={isLiked}
                    className={`inline-flex min-h-[48px] shrink-0 items-center justify-center gap-1.5 rounded-xl border px-4 text-xs font-semibold transition-all duration-150 ${
                      isLiked
                        ? 'border-[#8E3E3B]/35 bg-[#FAF0F0] text-[#8E3E3B]'
                        : 'border-[#E8DCC8] bg-[#FFFFFF] text-[#3B2E23] hover:border-[#B89B62] hover:text-[#8E3E3B]'
                    }`}
                  >
                    <Heart className={`h-4 w-4 ${isLiked ? 'fill-current' : ''}`} />
                    <span className="hidden sm:inline">{isLiked ? 'پسندیده‌شده' : 'پسندیدن'}</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
