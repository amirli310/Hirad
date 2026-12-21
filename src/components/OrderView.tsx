import { motion } from 'motion/react';
import { ArrowRight, CheckCircle2, Info } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { AppRoute, Order, Product } from '../types.ts';
import {
  formatPersianNumber,
  formatToman,
  normalizeDigits,
  toPersianDigits,
} from '../utils/format.ts';

interface OrderViewProps {
  product: Product | null;
  onNavigate: (route: AppRoute) => void;
  onToast: (type: 'success' | 'error', text: string) => void;
  likedIds?: number[];
  onOrderSuccess?: (payload: {
    order: Order;
    customer?: { phone: string; primaryName: string };
    favoriteProductIds?: number[];
  }) => void;
}

export function OrderView({ product, onNavigate, onToast, likedIds = [], onOrderSuccess }: OrderViewProps) {
  const [quantity, setQuantity] = useState(String(product?.minOrder ?? 50));
  const [customerPhone, setCustomerPhone] = useState('');
  const [groomName, setGroomName] = useState('');
  const [brideName, setBrideName] = useState('');
  const [venue, setVenue] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [eventTime, setEventTime] = useState('19:30');
  const [notes, setNotes] = useState('');
  const [noChildren, setNoChildren] = useState(false);
  const [rsvpNotice, setRsvpNotice] = useState(false);
  const [rsvpPhone, setRsvpPhone] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [createdOrder, setCreatedOrder] = useState<Order | null>(null);
  const [successMsg, setSuccessMsg] = useState('');

  if (!product) {
    return (
      <section className="mx-auto max-w-2xl px-5 py-16 text-center">
        <div className="rounded-3xl border border-[#E8DCC8] bg-[#FFFCF6] p-10 hirad-card-shadow">
          <h1 className="text-xl font-bold text-[#3B2E23]">هنوز کارتی برای سفارش انتخاب نشده است</h1>
          <p className="mt-3 text-sm text-[#6D5844]">
            ابتدا مدل کارت مورد نظر خود را از گالری انتخاب کرده و روی دکمه ثبت سفارش کلیک کنید.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('gallery')}
            className="mt-6 inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#B89B62] px-6 py-2.5 text-sm font-semibold text-white shadow-[0_12px_28px_-10px_rgba(184,155,98,0.65)]"
          >
            رفتن به گالری کارت‌ها
          </button>
        </div>
      </section>
    );
  }

  const parsedQty = Math.max(0, Number(normalizeDigits(quantity)) || 0);
  const estimatedTotal = parsedQty * product.price;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const normalizedPhone = normalizeDigits(customerPhone);
    if (!/^09\d{9}$/.test(normalizedPhone)) {
      setErrorMsg('لطفاً شماره تلفن همراه معتبر ۱۱ رقمی (شروع با ۰۹) وارد کنید.');
      return;
    }
    if (!Number.isInteger(parsedQty) || parsedQty < product.minOrder) {
      setErrorMsg(`حداقل تعداد سفارش برای این کارت ${formatPersianNumber(product.minOrder)} عدد است.`);
      return;
    }
    if (groomName.trim().length < 2 || brideName.trim().length < 2) {
      setErrorMsg('نام و نام خانوادگی داماد و عروس را به صورت کامل وارد کنید.');
      return;
    }
    if (venue.trim().length < 3 || !eventDate.trim() || !eventTime.trim()) {
      setErrorMsg('لطفاً مکان، تاریخ و ساعت برگزاری مجلس را وارد کنید.');
      return;
    }
    const normalizedRsvpPhone = normalizeDigits(rsvpPhone.trim());
    if (rsvpNotice && !/^0\d{7,11}$/.test(normalizedRsvpPhone)) {
      setErrorMsg('لطفاً شماره تلفن معتبری (موبایل یا ثابت با پیش‌شماره) برای چاپ روی کارت وارد کنید.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId: product.id,
          quantity: parsedQty,
          customerPhone: normalizedPhone,
          groomName: groomName.trim(),
          brideName: brideName.trim(),
          venue: venue.trim(),
          eventDate: normalizeDigits(eventDate.trim()),
          eventTime: normalizeDigits(eventTime.trim()),
          notes: notes.trim(),
          noChildren,
          rsvpNotice,
          rsvpPhone: rsvpNotice ? normalizedRsvpPhone : '',
          favoriteProductIds: likedIds,
        }),
      });
      const data = (await res.json()) as {
        order?: Order;
        customer?: { phone: string; primaryName: string };
        favoriteProductIds?: number[];
        message?: string;
        error?: string;
      };
      if (!res.ok || !data.order) {
        throw new Error(data.error || 'خطا در ثبت سفارش');
      }
      setCreatedOrder(data.order);
      onOrderSuccess?.({
        order: data.order,
        customer: data.customer,
        favoriteProductIds: data.favoriteProductIds,
      });
      setSuccessMsg(
        data.message ||
          'سفارش شما با موفقیت ثبت شد. کارشناسان گالری هیراد برای هماهنگی با شما تماس خواهند گرفت. پرداخت هزینه به صورت حضوری انجام می‌شود.'
      );
      onToast('success', 'سفارش شما ثبت شد و شماره شما برای پیگیری آسان ذخیره گردید.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'خطا در برقراری ارتباط با سرور';
      setErrorMsg(msg);
      onToast('error', msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (createdOrder) {
    return (
      <section className="mx-auto max-w-2xl px-5 py-12 lg:py-16">
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="rounded-3xl border border-[#B89B62]/60 bg-[#FFFCF6] p-8 text-center hirad-card-shadow md:p-10"
        >
          <motion.div
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.1, duration: 0.35 }}
            className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-[#B89B62]/60 bg-[#F8F3E9] text-[#B89B62]"
          >
            <CheckCircle2 className="h-9 w-9" />
          </motion.div>

          <h1 className="mt-5 text-2xl font-extrabold text-[#3B2E23]">ثبت سفارش با موفقیت انجام شد</h1>
          <p className="mt-3 text-sm leading-7 text-[#6D5844]">{successMsg}</p>

          <div className="mt-7 rounded-2xl border border-[#E8DCC8] bg-[#FFFFFF] p-5 text-right">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E8DCC8]/80 pb-3">
              <span className="text-xs text-[#6D5844]">کد پیگیری اختصاصی شما</span>
              <span className="text-lg font-extrabold tracking-wider text-[#B89B62] tabular-nums">
                {createdOrder.trackingCode}
              </span>
            </div>

            <dl className="mt-4 grid grid-cols-1 gap-3.5 text-xs sm:grid-cols-2">
              <div className="flex justify-between gap-2 sm:block">
                <dt className="text-[#6D5844]">مدل کارت</dt>
                <dd className="mt-0.5 font-semibold text-[#3B2E23]">
                  {createdOrder.productName} ({createdOrder.productCode})
                </dd>
              </div>
              <div className="flex justify-between gap-2 sm:block">
                <dt className="text-[#6D5844]">تعداد و مبلغ کل تخمینی</dt>
                <dd className="mt-0.5 font-semibold text-[#3B2E23] tabular-nums">
                  {formatPersianNumber(createdOrder.quantity)} عدد · {formatToman(createdOrder.totalPrice)}
                </dd>
              </div>
              <div className="flex justify-between gap-2 sm:block">
                <dt className="text-[#6D5844]">نام داماد و عروس</dt>
                <dd className="mt-0.5 font-semibold text-[#3B2E23]">
                  {createdOrder.groomName} و {createdOrder.brideName}
                </dd>
              </div>
              <div className="flex justify-between gap-2 sm:block">
                <dt className="text-[#6D5844]">زمان و مکان مجلس</dt>
                <dd className="mt-0.5 font-semibold text-[#3B2E23] tabular-nums">
                  {toPersianDigits(createdOrder.eventDate)} ساعت {toPersianDigits(createdOrder.eventTime)} · {createdOrder.venue}
                </dd>
              </div>
              {(createdOrder.noChildren || createdOrder.rsvpNotice) && (
                <div className="sm:col-span-2 border-t border-[#E8DCC8]/70 pt-3">
                  <dt className="text-[#6D5844]">گزینه‌های اضافی چاپ روی کارت</dt>
                  <dd className="mt-1.5 flex flex-wrap gap-2">
                    {createdOrder.noChildren && (
                      <span className="inline-flex rounded-lg border border-[#E8DCC8] bg-[#F8F3E9] px-2.5 py-1 text-[11px] font-semibold text-[#3B2E23]">
                        ورود کودکان ممنوع
                      </span>
                    )}
                    {createdOrder.rsvpNotice && (
                      <span className="inline-flex rounded-lg border border-[#E8DCC8] bg-[#F8F3E9] px-2.5 py-1 text-[11px] font-semibold text-[#3B2E23] tabular-nums">
                        اطلاع‌رسانی عدم حضور تا ۳ روز قبل
                        {createdOrder.rsvpPhone ? ` (${toPersianDigits(createdOrder.rsvpPhone)})` : ''}
                      </span>
                    )}
                  </dd>
                </div>
              )}
            </dl>
          </div>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('my-orders')}
              className="min-h-[46px] rounded-xl bg-[#B89B62] px-6 py-2.5 text-xs font-semibold text-white shadow-[0_10px_24px_-10px_rgba(184,155,98,0.65)] hover:bg-[#a38751]"
            >
              مشاهده سفارش‌های من
            </button>
            <button
              type="button"
              onClick={() => onNavigate('gallery')}
              className="min-h-[46px] rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-6 py-2.5 text-xs font-semibold text-[#3B2E23] hover:border-[#B89B62]"
            >
              بازگشت به گالری
            </button>
          </div>
        </motion.div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-[1160px] px-5 py-10 lg:px-8 lg:py-14">
      <button
        type="button"
        onClick={() => onNavigate('gallery')}
        className="mb-6 inline-flex items-center gap-2 rounded-xl px-2 py-1 text-xs font-medium text-[#6D5844] transition-colors hover:bg-[#FFFCF6] hover:text-[#3B2E23]"
      >
        <ArrowRight className="h-4 w-4" />
        <span>بازگشت به گالری کارت‌ها</span>
      </button>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Order Form */}
        <div className="rounded-3xl border border-[#E8DCC8]/90 bg-[#FFFCF6] p-6 hirad-card-shadow md:p-9 lg:col-span-7">
          <h1 className="text-2xl font-extrabold text-[#3B2E23]">ثبت سفارش کارت دعوت عروسی</h1>
          <p className="mt-2 text-xs leading-6 text-[#6D5844]">
            لطفاً مشخصات مراسم و تعداد کارت مورد نیاز خود را وارد کنید تا کارشناسان گالری هیراد با شما تماس بگیرند.
          </p>

          <div className="mt-5 flex items-start gap-3 rounded-2xl border border-[#E8DCC8] bg-[#F8F3E9]/85 p-4 text-xs leading-6 text-[#6D5844]">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#B89B62]" />
            <p>
              ثبت سفارش به منزله پرداخت نیست. پرداخت هزینه سفارش به صورت حضوری و پس از هماهنگی با گالری هیراد انجام خواهد شد.
            </p>
          </div>

          {errorMsg && (
            <div className="mt-5 rounded-xl border border-[#EAD0CF] bg-[#FAF0F0] p-3.5 text-xs font-medium text-[#8E3E3B]">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="ord-qty" className="block text-xs font-semibold text-[#3B2E23]">
                  تعداد کارت مورد نیاز *
                </label>
                <input
                  id="ord-qty"
                  type="text"
                  inputMode="numeric"
                  required
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="hirad-soft-input mt-1.5 min-h-[46px] w-full rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-3.5 text-sm text-[#3B2E23] tabular-nums"
                />
                <span className="mt-1 block text-[11px] text-[#6D5844] tabular-nums">
                  حداقل سفارش: {formatPersianNumber(product.minOrder)} عدد
                </span>
              </div>

              <div>
                <label htmlFor="ord-phone" className="block text-xs font-semibold text-[#3B2E23]">
                  شماره تلفن همراه *
                </label>
                <input
                  id="ord-phone"
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="۰۹۱۲۳۴۵۶۷۸۹"
                  className="hirad-soft-input mt-1.5 min-h-[46px] w-full rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-3.5 text-sm text-[#3B2E23] tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="ord-groom" className="block text-xs font-semibold text-[#3B2E23]">
                  نام و نام خانوادگی داماد *
                </label>
                <input
                  id="ord-groom"
                  type="text"
                  required
                  value={groomName}
                  onChange={(e) => setGroomName(e.target.value)}
                  placeholder="مثلاً آرش محمدی"
                  className="hirad-soft-input mt-1.5 min-h-[46px] w-full rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-3.5 text-sm text-[#3B2E23]"
                />
              </div>

              <div>
                <label htmlFor="ord-bride" className="block text-xs font-semibold text-[#3B2E23]">
                  نام و نام خانوادگی عروس *
                </label>
                <input
                  id="ord-bride"
                  type="text"
                  required
                  value={brideName}
                  onChange={(e) => setBrideName(e.target.value)}
                  placeholder="مثلاً نیلوفر کریمی"
                  className="hirad-soft-input mt-1.5 min-h-[46px] w-full rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-3.5 text-sm text-[#3B2E23]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="ord-venue" className="block text-xs font-semibold text-[#3B2E23]">
                مکان برگزاری مجلس *
              </label>
              <input
                id="ord-venue"
                type="text"
                required
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                placeholder="نام تالار، باغ یا عمارت و آدرس"
                className="hirad-soft-input mt-1.5 min-h-[46px] w-full rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-3.5 text-sm text-[#3B2E23]"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="ord-date" className="block text-xs font-semibold text-[#3B2E23]">
                  تاریخ برگزاری مجلس *
                </label>
                <input
                  id="ord-date"
                  type="text"
                  required
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  placeholder="مثلاً ۱۴۰۵/۰۶/۲۵"
                  className="hirad-soft-input mt-1.5 min-h-[46px] w-full rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-3.5 text-sm text-[#3B2E23] tabular-nums"
                />
              </div>

              <div>
                <label htmlFor="ord-time" className="block text-xs font-semibold text-[#3B2E23]">
                  ساعت برگزاری مجلس *
                </label>
                <input
                  id="ord-time"
                  type="time"
                  required
                  value={eventTime}
                  onChange={(e) => setEventTime(e.target.value)}
                  className="hirad-soft-input mt-1.5 min-h-[46px] w-full rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-3.5 text-sm text-[#3B2E23] tabular-nums"
                />
              </div>
            </div>

            <fieldset className="space-y-3 rounded-2xl border border-[#E8DCC8] bg-[#F8F3E9]/55 p-4">
              <legend className="px-1 text-xs font-semibold text-[#3B2E23]">
                گزینه‌های اضافی برای چاپ روی کارت (اختیاری)
              </legend>

              <label
                htmlFor="ord-no-children"
                className="flex cursor-pointer items-start gap-3 rounded-xl border border-[#E8DCC8]/90 bg-[#FFFFFF] p-3.5 transition-colors hover:border-[#B89B62]"
              >
                <input
                  id="ord-no-children"
                  type="checkbox"
                  checked={noChildren}
                  onChange={(e) => setNoChildren(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-[#B89B62]"
                />
                <span className="text-xs font-semibold leading-5 text-[#3B2E23]">
                  ورود کودکان ممنوع
                </span>
              </label>

              <div className="rounded-xl border border-[#E8DCC8]/90 bg-[#FFFFFF] p-3.5 transition-colors hover:border-[#B89B62]">
                <label htmlFor="ord-rsvp-notice" className="flex cursor-pointer items-start gap-3">
                  <input
                    id="ord-rsvp-notice"
                    type="checkbox"
                    checked={rsvpNotice}
                    onChange={(e) => setRsvpNotice(e.target.checked)}
                    className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-[#B89B62]"
                  />
                  <span className="text-xs font-semibold leading-5 text-[#3B2E23]">
                    میهمان در صورت امکان نداشتن حضور، تا ۳ روز قبل از مراسم اطلاع دهد
                  </span>
                </label>

                {rsvpNotice && (
                  <div className="mt-3 border-t border-[#E8DCC8]/70 pt-3 pr-7">
                    <label htmlFor="ord-rsvp-phone" className="block text-[11px] font-semibold text-[#6D5844]">
                      شماره تلفنی که روی کارت چاپ شود *
                    </label>
                    <input
                      id="ord-rsvp-phone"
                      type="tel"
                      required
                      value={rsvpPhone}
                      onChange={(e) => setRsvpPhone(e.target.value)}
                      placeholder="مثلاً ۰۹۱۲۳۴۵۶۷۸۹ یا ۰۲۱۲۲۴۵۸۹۱۰"
                      className="hirad-soft-input mt-1.5 min-h-[44px] w-full rounded-xl border border-[#E8DCC8] bg-[#FFFCF6] px-3.5 text-sm text-[#3B2E23] tabular-nums"
                    />
                  </div>
                )}
              </div>
            </fieldset>

            <div>
              <label htmlFor="ord-notes" className="block text-xs font-semibold text-[#3B2E23]">
                توضیحات تکمیلی (اختیاری)
              </label>
              <textarea
                id="ord-notes"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="رنگ روبان یا جزئیات دلخواه چاپ متن دعوت‌نامه..."
                className="hirad-soft-input mt-1.5 w-full rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] p-3.5 text-sm text-[#3B2E23]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex min-h-[50px] w-full items-center justify-center rounded-xl bg-[#B89B62] px-6 py-3 text-sm font-semibold text-white shadow-[0_12px_28px_-10px_rgba(184,155,98,0.65)] transition-all hover:-translate-y-[1px] hover:bg-[#a38751] disabled:opacity-60"
            >
              {submitting ? 'در حال ثبت سفارش...' : 'ثبت نهایی سفارش'}
            </button>
          </form>
        </div>

        {/* Selected Product Summary */}
        <aside className="lg:col-span-5">
          <div className="sticky top-24 rounded-3xl border border-[#E8DCC8]/90 bg-[#FFFFFF] p-6 hirad-card-shadow">
            <h2 className="border-b border-[#E8DCC8]/80 pb-3.5 text-sm font-bold text-[#3B2E23]">
              خلاصه کارت انتخاب‌شده
            </h2>

            <div className="mt-5 flex gap-4">
              {product.images[0] && (
                <img
                  src={product.images[0]}
                  alt={product.name}
                  referrerPolicy="no-referrer"
                  className="h-24 w-24 shrink-0 rounded-xl border border-[#E8DCC8] bg-[#F8F3E9] object-contain"
                />
              )}
              <div>
                <p className="text-xs text-[#6D5844]">
                  {product.material} · {product.shape}
                </p>
                <h3 className="mt-1 text-base font-bold text-[#3B2E23]">{product.name}</h3>
                <p className="mt-1 text-xs text-[#6D5844] tabular-nums">کد محصول: {product.code}</p>
              </div>
            </div>

            <dl className="mt-6 space-y-3 border-t border-[#E8DCC8]/80 pt-5 text-sm">
              <div className="flex items-center justify-between">
                <dt className="text-[#6D5844]">قیمت واحد</dt>
                <dd className="font-semibold text-[#3B2E23] tabular-nums">
                  {formatToman(product.price)}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-[#6D5844]">تعداد انتخاب‌شده</dt>
                <dd className="font-semibold text-[#3B2E23] tabular-nums">
                  {formatPersianNumber(parsedQty)} عدد
                </dd>
              </div>
              <div className="flex items-center justify-between border-t border-[#E8DCC8]/80 pt-4 text-base">
                <dt className="font-bold text-[#3B2E23]">مبلغ کل تخمینی</dt>
                <dd className="font-extrabold text-[#B89B62] tabular-nums">
                  {formatToman(estimatedTotal)}
                </dd>
              </div>
            </dl>
          </div>
        </aside>
      </div>
    </section>
  );
}
