import { Check, Clock, Heart, LogOut, Mail, MapPin, Phone, Search, Send } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type {
  AppRoute,
  CategoryItem,
  CustomerAuthState,
  Order,
  OrderStatus,
  Product,
  SiteSettings,
} from '../types.ts';
import { ProductCard } from './ProductCard.tsx';
import {
  ORDER_STATUS_LABELS,
  ORDER_STATUS_STYLES,
  formatPersianDate,
  formatPersianNumber,
  formatToman,
  normalizeDigits,
  toPersianDigits,
} from '../utils/format.ts';

interface CategoriesViewProps {
  categories: CategoryItem[];
  products: Product[];
  onPickShape: (shape: string) => void;
  onPickMaterial: (material: string) => void;
}

export function CategoriesView({
  categories,
  products,
  onPickShape,
  onPickMaterial,
}: CategoriesViewProps) {
  const [tab, setTab] = useState<'shape' | 'material'>('shape');
  const shapes = categories.filter((c) => c.type === 'shape');
  const materials = categories.filter((c) => c.type === 'material');
  const list = tab === 'shape' ? shapes : materials;

  return (
    <section className="mx-auto max-w-[1280px] px-5 py-12 lg:px-8 lg:py-16">
      <div className="flex flex-col justify-between gap-4 border-b border-[#E8DCC8]/80 pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold text-[#B89B62]">طبقه‌بندی تخصصی گالری</p>
          <h1 className="mt-1.5 text-2xl font-extrabold text-[#3B2E23] md:text-3xl">
            دسته‌بندی کارت‌های دعوت عروسی
          </h1>
        </div>

        <div className="inline-flex rounded-2xl border border-[#E8DCC8] bg-[#FFFCF6] p-1.5">
          <button
            type="button"
            onClick={() => setTab('shape')}
            className={`min-h-[38px] rounded-xl px-4 py-1.5 text-xs font-semibold transition-all ${
              tab === 'shape'
                ? 'bg-[#B89B62] text-white shadow-[0_6px_16px_-6px_rgba(184,155,98,0.65)]'
                : 'text-[#6D5844] hover:text-[#3B2E23]'
            }`}
          >
            بر اساس شکل کارت
          </button>
          <button
            type="button"
            onClick={() => setTab('material')}
            className={`min-h-[38px] rounded-xl px-4 py-1.5 text-xs font-semibold transition-all ${
              tab === 'material'
                ? 'bg-[#B89B62] text-white shadow-[0_6px_16px_-6px_rgba(184,155,98,0.65)]'
                : 'text-[#6D5844] hover:text-[#3B2E23]'
            }`}
          >
            بر اساس جنس کارت
          </button>
        </div>
      </div>

      <div className="mt-9 grid grid-cols-1 gap-6 md:grid-cols-3">
        {list.map((cat) => {
          const matched = products.filter((p) =>
            tab === 'shape' ? p.shape === cat.name : p.material === cat.name
          );
          const previewImg = matched[0]?.images[0];
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => (tab === 'shape' ? onPickShape(cat.name) : onPickMaterial(cat.name))}
              className="group flex flex-col overflow-hidden rounded-2xl border border-[#E8DCC8]/85 bg-[#FFFFFF] p-3 text-right hirad-card-shadow transition-all duration-300 hover:-translate-y-1 hover:border-[#B89B62]"
            >
              <div className="aspect-[16/10] w-full overflow-hidden rounded-xl bg-[#F8F3E9]">
                {previewImg ? (
                  <img
                    src={previewImg}
                    alt={cat.name}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.05]"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center bg-[#F8F3E9] text-sm font-semibold text-[#6D5844]">
                    {cat.name}
                  </div>
                )}
              </div>
              <div className="flex flex-1 flex-col justify-between px-2.5 pb-2 pt-4">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-lg font-extrabold text-[#3B2E23]">{cat.name}</h2>
                    <span className="text-xs text-[#6D5844] tabular-nums">
                      {formatPersianNumber(matched.length)} مدل
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-6 text-[#6D5844]">{cat.description}</p>
                </div>
                <span className="mt-4 inline-block text-xs font-semibold text-[#B89B62] group-hover:underline">
                  مشاهده مدل‌های این دسته
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}

interface MyOrdersViewProps {
  onNavigate: (r: AppRoute) => void;
  products: Product[];
  likedIds: number[];
  onToggleLike: (productId: number) => void;
  onSelectProduct: (product: Product) => void;
  customerAuth: CustomerAuthState;
  onCustomerAuthChange: (next: CustomerAuthState) => void;
  onToast: (type: 'success' | 'error', text: string) => void;
}

export function MyOrdersView({
  onNavigate,
  products,
  likedIds,
  onToggleLike,
  onSelectProduct,
  customerAuth,
  onCustomerAuthChange,
  onToast,
}: MyOrdersViewProps) {
  const [phone, setPhone] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState('');

  const handleLookup = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/my-orders', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: normalizeDigits(phone),
          verificationCode: normalizeDigits(verificationCode),
          favoriteProductIds: likedIds,
        }),
      });
      const data = (await res.json()) as {
        customer?: { phone: string; primaryName: string; totalOrders?: number };
        orders?: Order[];
        favoriteProductIds?: number[];
        error?: string;
      };
      if (!res.ok || !data.orders) {
        throw new Error(data.error || 'اطلاعات وارد شده یافت نشد.');
      }
      onCustomerAuthChange({
        authenticated: true,
        customer: data.customer ?? { phone: normalizeDigits(phone), primaryName: '' },
        orders: data.orders,
        favoriteProductIds: Array.isArray(data.favoriteProductIds) ? data.favoriteProductIds : likedIds,
      });
      onToast('success', 'حساب کاربری شما با موفقیت بازیابی شد.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در بازیابی سفارش‌ها');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch('/api/customer/logout', { method: 'POST', credentials: 'include' });
      onCustomerAuthChange({
        authenticated: false,
        customer: null,
        orders: [],
        favoriteProductIds: likedIds,
      });
      onToast('success', 'از حساب کاربری خود خارج شدید.');
    } finally {
      setLoggingOut(false);
    }
  };

  const likedProducts = products.filter((p) => likedIds.includes(p.id));
  const orders = customerAuth.authenticated ? customerAuth.orders : null;

  return (
    <section className="mx-auto max-w-[1100px] px-5 py-12 lg:px-8">
      <div className="rounded-3xl border border-[#E8DCC8]/90 bg-[#FFFCF6] p-6 hirad-card-shadow md:p-9">
        {customerAuth.authenticated && customerAuth.customer ? (
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-xs font-semibold text-[#B89B62]">ورود خودکار فعال است</p>
              <h1 className="mt-1 text-2xl font-extrabold text-[#3B2E23]">سفارش‌های من</h1>
              <p className="mt-2 text-xs leading-6 text-[#6D5844] tabular-nums">
                شماره ثبت‌شده: <strong className="text-[#3B2E23]">{toPersianDigits(customerAuth.customer.phone)}</strong>
                {customerAuth.customer.primaryName ? ` · ${customerAuth.customer.primaryName}` : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-4 text-xs font-semibold text-[#3B2E23] transition-colors hover:border-[#8E3E3B]/40 hover:text-[#8E3E3B] disabled:opacity-60"
            >
              <LogOut className="h-4 w-4" />
              <span>{loggingOut ? 'در حال خروج...' : 'خروج از حساب'}</span>
            </button>
          </div>
        ) : (
          <>
            <h1 className="text-2xl font-extrabold text-[#3B2E23]">سفارش‌های من</h1>
            <p className="mt-2 text-xs leading-6 text-[#6D5844]">
              پس از ثبت اولین سفارش، این دستگاه به‌صورت خودکار وارد حساب شما می‌شود. برای مشاهده سفارش‌ها روی دستگاه جدید، جهت حفظ حریم خصوصی مراسم شما، شماره تلفن همراه و یکی از کدهای پیگیری دریافتی را وارد کنید.
            </p>

            <form onSubmit={handleLookup} className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-12">
              <div className="md:col-span-5">
                <label htmlFor="my-phone" className="block text-xs font-semibold text-[#3B2E23]">
                  شماره تلفن همراه
                </label>
                <input
                  id="my-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="۰۹۱۲۳۴۵۶۷۸۹"
                  className="hirad-soft-input mt-1.5 min-h-[46px] w-full rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-3.5 text-sm tabular-nums"
                />
              </div>

              <div className="md:col-span-5">
                <label htmlFor="my-code" className="block text-xs font-semibold text-[#3B2E23]">
                  کد پیگیری (جهت تأیید هویت)
                </label>
                <input
                  id="my-code"
                  type="text"
                  required
                  value={verificationCode}
                  onChange={(e) => setVerificationCode(e.target.value)}
                  placeholder="مثلاً HRD-482190"
                  className="hirad-soft-input mt-1.5 min-h-[46px] w-full rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-3.5 text-sm tabular-nums"
                />
              </div>

              <div className="flex items-end md:col-span-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="flex min-h-[46px] w-full items-center justify-center rounded-xl bg-[#B89B62] px-4 text-xs font-semibold text-white shadow-[0_10px_24px_-10px_rgba(184,155,98,0.65)] hover:bg-[#a38751] disabled:opacity-60"
                >
                  {loading ? 'در حال بررسی...' : 'مشاهده سوابق'}
                </button>
              </div>
            </form>

            {error && (
              <div className="mt-4 rounded-xl border border-[#EAD0CF] bg-[#FAF0F0] p-3.5 text-xs text-[#8E3E3B]">
                {error}
              </div>
            )}
          </>
        )}
      </div>

      {orders && (
        <div className="mt-8 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#3B2E23]">
              فهرست سفارش‌های ثبت‌شده ({formatPersianNumber(orders.length)} سفارش)
            </h2>
            <p className="text-xs text-[#6D5844]">پرداخت به صورت حضوری انجام می‌شود</p>
          </div>

          <div className="grid grid-cols-1 gap-4">
            {orders.map((ord) => (
              <div key={ord.id} className="rounded-2xl border border-[#E8DCC8] bg-[#FFFFFF] p-6 hirad-card-shadow">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E8DCC8]/80 pb-3.5">
                  <div className="flex items-center gap-3 text-xs">
                    <span className="font-bold text-[#3B2E23] tabular-nums">{ord.trackingCode}</span>
                    <span aria-hidden="true" className="text-[#B89B62]">·</span>
                    <span className="text-[#6D5844]">ثبت در {formatPersianDate(ord.createdAt)}</span>
                  </div>
                  <span
                    className={`rounded-lg border px-3 py-1 text-xs font-semibold ${ORDER_STATUS_STYLES[ord.status]}`}
                  >
                    {ORDER_STATUS_LABELS[ord.status]}
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-4 text-xs md:grid-cols-5">
                  <div>
                    <span className="block text-[#6D5844]">نام کارت</span>
                    <span className="mt-1 block font-semibold text-[#3B2E23]">{ord.productName}</span>
                  </div>
                  <div>
                    <span className="block text-[#6D5844]">کد محصول</span>
                    <span className="mt-1 block font-semibold text-[#3B2E23] tabular-nums">
                      {ord.productCode}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[#6D5844]">تعداد</span>
                    <span className="mt-1 block font-semibold text-[#3B2E23] tabular-nums">
                      {formatPersianNumber(ord.quantity)} عدد
                    </span>
                  </div>
                  <div>
                    <span className="block text-[#6D5844]">تاریخ مجلس</span>
                    <span className="mt-1 block font-semibold text-[#3B2E23] tabular-nums">
                      {toPersianDigits(ord.eventDate)}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[#6D5844]">مبلغ تخمینی</span>
                    <span className="mt-1 block font-extrabold text-[#B89B62] tabular-nums">
                      {formatToman(ord.totalPrice)}
                    </span>
                  </div>
                </div>
                {(ord.noChildren || ord.rsvpNotice) && (
                  <div className="mt-4 flex flex-wrap gap-2 border-t border-[#E8DCC8]/70 pt-3">
                    {ord.noChildren && (
                      <span className="rounded-lg border border-[#E8DCC8] bg-[#F8F3E9] px-2.5 py-1 text-[11px] font-semibold text-[#3B2E23]">
                        ورود کودکان ممنوع
                      </span>
                    )}
                    {ord.rsvpNotice && (
                      <span className="rounded-lg border border-[#E8DCC8] bg-[#F8F3E9] px-2.5 py-1 text-[11px] font-semibold text-[#3B2E23] tabular-nums">
                        اطلاع‌رسانی عدم حضور تا ۳ روز قبل
                        {ord.rsvpPhone ? ` (${toPersianDigits(ord.rsvpPhone)})` : ''}
                      </span>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="pt-2 text-left">
            <button
              type="button"
              onClick={() => onNavigate('gallery')}
              className="text-xs font-semibold text-[#B89B62] hover:underline"
            >
              ثبت سفارش جدید از گالری کارت‌ها
            </button>
          </div>
        </div>
      )}

      {/* Liked Cards Section */}
      <div className="mt-10 rounded-3xl border border-[#E8DCC8]/90 bg-[#FFFCF6] p-6 hirad-card-shadow md:p-9">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E8DCC8]/75 pb-4">
          <div className="flex items-center gap-2.5">
            <Heart className="h-5 w-5 fill-[#8E3E3B] text-[#8E3E3B]" />
            <h2 className="text-lg font-extrabold text-[#3B2E23]">
              کارت‌های پسندیده‌شده من ({formatPersianNumber(likedProducts.length)})
            </h2>
          </div>
          {!customerAuth.authenticated && (
            <p className="text-[11px] text-[#6D5844]">
              با ثبت اولین سفارش، کارت‌های پسندیده‌شده به‌صورت خودکار روی شماره شما ذخیره می‌شوند.
            </p>
          )}
        </div>

        {likedProducts.length === 0 ? (
          <div className="py-10 text-center">
            <p className="text-sm font-semibold text-[#3B2E23]">هنوز کارتی نپسندیده‌اید</p>
            <p className="mt-2 text-xs text-[#6D5844]">
              در گالری کارت‌ها روی آیکون قلب بزنید تا مدل‌های محبوب خود را اینجا نگه دارید.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('gallery')}
              className="mt-5 inline-flex min-h-[42px] items-center rounded-xl bg-[#B89B62] px-5 text-xs font-semibold text-white hover:bg-[#a38751]"
            >
              رفتن به گالری کارت‌ها
            </button>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3">
            {likedProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onSelect={onSelectProduct}
                isLiked={true}
                onToggleLike={onToggleLike}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

const TRACKING_STEPS: Array<{ key: OrderStatus; label: string }> = [
  { key: 'pending', label: 'در انتظار تأیید' },
  { key: 'confirmed', label: 'تأیید شده' },
  { key: 'preparing', label: 'در حال آماده‌سازی' },
  { key: 'ready', label: 'آماده تحویل' },
  { key: 'delivered', label: 'تحویل داده شده' },
];

export function TrackingView() {
  const [code, setCode] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [order, setOrder] = useState<Order | null>(null);

  const handleTrack = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const params = new URLSearchParams({
        code: normalizeDigits(code.trim()),
        phone: normalizeDigits(phone.trim()),
      });
      const res = await fetch(`/api/tracking?${params.toString()}`);
      const data = (await res.json()) as { order?: Order; error?: string };
      if (!res.ok || !data.order) {
        throw new Error(data.error || 'سفارشی با این مشخصات یافت نشد.');
      }
      setOrder(data.order);
    } catch (err) {
      setOrder(null);
      setError(err instanceof Error ? err.message : 'خطا در پیگیری سفارش');
    } finally {
      setLoading(false);
    }
  };

  const activeStepIdx = order ? TRACKING_STEPS.findIndex((s) => s.key === order.status) : -1;

  return (
    <section className="mx-auto max-w-3xl px-5 py-12 lg:px-8">
      <div className="rounded-3xl border border-[#E8DCC8]/90 bg-[#FFFCF6] p-6 hirad-card-shadow md:p-9">
        <h1 className="text-2xl font-extrabold text-[#3B2E23]">پیگیری وضعیت سفارش</h1>
        <p className="mt-2 text-xs leading-6 text-[#6D5844]">
          کد پیگیری اختصاصی و شماره تلفن همراه ثبت‌شده در سفارش را وارد کنید.
        </p>

        <form onSubmit={handleTrack} className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-12">
          <div className="sm:col-span-5">
            <label htmlFor="trk-code" className="block text-xs font-semibold text-[#3B2E23]">
              کد پیگیری
            </label>
            <input
              id="trk-code"
              type="text"
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="HRD-482190"
              className="hirad-soft-input mt-1.5 min-h-[46px] w-full rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-3.5 text-sm tabular-nums"
            />
          </div>
          <div className="sm:col-span-5">
            <label htmlFor="trk-phone" className="block text-xs font-semibold text-[#3B2E23]">
              شماره تلفن همراه
            </label>
            <input
              id="trk-phone"
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="۰۹۱۲۳۴۵۶۷۸۹"
              className="hirad-soft-input mt-1.5 min-h-[46px] w-full rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-3.5 text-sm tabular-nums"
            />
          </div>
          <div className="flex items-end sm:col-span-2">
            <button
              type="submit"
              disabled={loading}
              className="flex min-h-[46px] w-full items-center justify-center gap-1.5 rounded-xl bg-[#B89B62] px-4 text-xs font-semibold text-white shadow-[0_10px_24px_-10px_rgba(184,155,98,0.65)] hover:bg-[#a38751]"
            >
              <Search className="h-4 w-4" />
              <span>{loading ? '...' : 'بررسی'}</span>
            </button>
          </div>
        </form>

        {error && (
          <div className="mt-4 rounded-xl border border-[#EAD0CF] bg-[#FAF0F0] p-3.5 text-xs text-[#8E3E3B]">
            {error}
          </div>
        )}
      </div>

      {order && (
        <div className="mt-8 rounded-3xl border border-[#E8DCC8] bg-[#FFFFFF] p-6 hirad-card-shadow md:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E8DCC8]/80 pb-4">
            <div>
              <span className="text-xs text-[#6D5844]">کد پیگیری</span>
              <h2 className="text-lg font-extrabold text-[#3B2E23] tabular-nums">{order.trackingCode}</h2>
            </div>
            <span className={`rounded-lg border px-3.5 py-1.5 text-xs font-semibold ${ORDER_STATUS_STYLES[order.status]}`}>
              {ORDER_STATUS_LABELS[order.status]}
            </span>
          </div>

          {order.status === 'cancelled' ? (
            <div className="mt-6 rounded-xl border border-[#EAD0CF] bg-[#FAF0F0] p-4 text-xs text-[#8E3E3B]">
              این سفارش لغو شده است. برای هماهنگی مجدد می‌توانید با گالری تماس بگیرید.
            </div>
          ) : (
            <div className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-5">
              {TRACKING_STEPS.map((step, index) => {
                const completed = index <= activeStepIdx;
                return (
                  <div
                    key={step.key}
                    className={`flex items-center gap-2.5 rounded-2xl border p-3.5 sm:flex-col sm:text-center ${
                      completed
                        ? 'border-[#B89B62] bg-[#F8F3E9]'
                        : 'border-[#E8DCC8] bg-[#FFFCF6] opacity-60'
                    }`}
                  >
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                        completed ? 'bg-[#B89B62] text-white' : 'border border-[#E8DCC8] text-[#6D5844]'
                      }`}
                    >
                      {completed ? <Check className="h-4 w-4" /> : formatPersianNumber(index + 1)}
                    </span>
                    <span className="text-xs font-semibold text-[#3B2E23]">{step.label}</span>
                  </div>
                );
              })}
            </div>
          )}

          <dl className="mt-7 grid grid-cols-1 gap-4 border-t border-[#E8DCC8]/80 pt-5 text-xs sm:grid-cols-2">
            <div>
              <dt className="text-[#6D5844]">مدل کارت انتخابی</dt>
              <dd className="mt-1 font-semibold text-[#3B2E23]">
                {order.productName} ({order.productCode})
              </dd>
            </div>
            <div>
              <dt className="text-[#6D5844]">تعداد و مبلغ کل تخمینی</dt>
              <dd className="mt-1 font-semibold text-[#3B2E23] tabular-nums">
                {formatPersianNumber(order.quantity)} عدد · {formatToman(order.totalPrice)}
              </dd>
            </div>
            <div>
              <dt className="text-[#6D5844]">عروس و داماد</dt>
              <dd className="mt-1 font-semibold text-[#3B2E23]">
                {order.groomName} و {order.brideName}
              </dd>
            </div>
            <div>
              <dt className="text-[#6D5844]">زمان و مکان مراسم</dt>
              <dd className="mt-1 font-semibold text-[#3B2E23] tabular-nums">
                {toPersianDigits(order.eventDate)} ساعت {toPersianDigits(order.eventTime)} · {order.venue}
              </dd>
            </div>
            {(order.noChildren || order.rsvpNotice) && (
              <div className="sm:col-span-2 border-t border-[#E8DCC8]/70 pt-3">
                <dt className="text-[#6D5844]">گزینه‌های اضافی چاپ روی کارت</dt>
                <dd className="mt-1.5 flex flex-wrap gap-2">
                  {order.noChildren && (
                    <span className="rounded-lg border border-[#E8DCC8] bg-[#F8F3E9] px-2.5 py-1 text-[11px] font-semibold text-[#3B2E23]">
                      ورود کودکان ممنوع
                    </span>
                  )}
                  {order.rsvpNotice && (
                    <span className="rounded-lg border border-[#E8DCC8] bg-[#F8F3E9] px-2.5 py-1 text-[11px] font-semibold text-[#3B2E23] tabular-nums">
                      اطلاع‌رسانی عدم حضور تا ۳ روز قبل
                      {order.rsvpPhone ? ` (${toPersianDigits(order.rsvpPhone)})` : ''}
                    </span>
                  )}
                </dd>
              </div>
            )}
          </dl>
        </div>
      )}
    </section>
  );
}

export function AboutView({
  settings,
  onNavigate,
}: {
  settings: Partial<SiteSettings>;
  onNavigate: (r: AppRoute) => void;
}) {
  return (
    <section className="mx-auto max-w-[1160px] px-5 py-12 lg:px-8 lg:py-16">
      <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <p className="text-xs font-semibold text-[#B89B62]">داستان گالری کارت دعوت عروسی هیراد</p>
          <h1 className="mt-2.5 text-3xl font-extrabold leading-snug text-[#3B2E23]">
            هنر، اصالت و ظرافت در نخستین یادگار جشن شما
          </h1>
          <p className="mt-5 text-sm leading-8 text-[#6D5844]">{settings.aboutFull}</p>

          <div className="mt-8 grid grid-cols-3 gap-4 rounded-2xl border border-[#E8DCC8] bg-[#FFFCF6] py-5 text-center hirad-card-shadow">
            <div>
              <p className="text-xl font-extrabold text-[#3B2E23] tabular-nums">۱۲+</p>
              <p className="mt-1 text-xs text-[#6D5844]">سال تجربه طراحی</p>
            </div>
            <div className="border-x border-[#E8DCC8]">
              <p className="text-xl font-extrabold text-[#3B2E23] tabular-nums">۱۰۰٪</p>
              <p className="mt-1 text-xs text-[#6D5844]">کاغذ و مخمل ممتاز</p>
            </div>
            <div>
              <p className="text-xl font-extrabold text-[#3B2E23] tabular-nums">حضوری</p>
              <p className="mt-1 text-xs text-[#6D5844]">مشاوره و تسویه</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('gallery')}
            className="mt-8 inline-flex min-h-[48px] items-center rounded-xl bg-[#B89B62] px-7 py-2.5 text-sm font-semibold text-white shadow-[0_12px_28px_-10px_rgba(184,155,98,0.65)] hover:bg-[#a38751]"
          >
            مشاهده کلکسیون کارت‌ها
          </button>
        </div>

        <div className="lg:col-span-6">
          <div className="overflow-hidden rounded-3xl border border-[#E8DCC8] bg-[#FFFFFF] p-2.5 hirad-card-shadow">
            <img
              src="/src/assets/images/hero_hirad_wedding_suite_1796808585828.jpg"
              alt="گالری کارت دعوت عروسی هیراد"
              referrerPolicy="no-referrer"
              className="aspect-[4/3] w-full rounded-2xl object-cover"
            />
          </div>
        </div>
      </div>
    </section>
  );
}

export function ContactView({
  settings,
  onToast,
}: {
  settings: Partial<SiteSettings>;
  onToast: (type: 'success' | 'error', text: string) => void;
}) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, phone, subject, message }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) throw new Error(data.error || 'خطا در ارسال پیام');
      setSent(true);
      setName('');
      setPhone('');
      setSubject('');
      setMessage('');
      onToast('success', data.message || 'پیام شما ثبت شد.');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'خطا در ارسال پیام');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="mx-auto max-w-[1160px] px-5 py-12 lg:px-8">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-5">
          <p className="text-xs font-semibold text-[#B89B62]">ارتباط مستقیم با گالری</p>
          <h1 className="text-2xl font-extrabold text-[#3B2E23] md:text-3xl">تماس با گالری هیراد</h1>
          <p className="text-sm leading-7 text-[#6D5844]">
            برای دریافت مشاوره انتخاب کارت، مشاهده نمونه‌های فیزیکی و هماهنگی حضوری با ما در ارتباط باشید.
          </p>

          <div className="space-y-4 rounded-3xl border border-[#E8DCC8] bg-[#FFFCF6] p-6 text-sm text-[#3B2E23] hirad-card-shadow">
            <div className="flex items-start gap-3">
              <Phone className="mt-1 h-4 w-4 shrink-0 text-[#B89B62]" />
              <div>
                <p className="text-xs text-[#6D5844]">تلفن تماس</p>
                <p className="mt-0.5 font-semibold tabular-nums">{settings.galleryPhone}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <MapPin className="mt-1 h-4 w-4 shrink-0 text-[#B89B62]" />
              <div>
                <p className="text-xs text-[#6D5844]">نشانی گالری</p>
                <p className="mt-0.5 leading-6">{settings.galleryAddress}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Clock className="mt-1 h-4 w-4 shrink-0 text-[#B89B62]" />
              <div>
                <p className="text-xs text-[#6D5844]">ساعات کاری</p>
                <p className="mt-0.5 leading-6">{settings.workingHours}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Mail className="mt-1 h-4 w-4 shrink-0 text-[#B89B62]" />
              <div>
                <p className="text-xs text-[#6D5844]">هماهنگی و پرداخت</p>
                <p className="mt-0.5 text-xs leading-6 text-[#6D5844]">
                  پس از ثبت سفارش آنلاین، هماهنگی نهایی و تسویه به صورت حضوری انجام می‌شود.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-3xl border border-[#E8DCC8] bg-[#FFFCF6] p-6 hirad-card-shadow md:p-9 lg:col-span-7">
          <h2 className="text-lg font-bold text-[#3B2E23]">ارسال پیام و درخواست مشاوره</h2>
          {sent ? (
            <div className="mt-6 rounded-2xl border border-[#C6E1D1] bg-[#EAF4EE] p-5 text-sm text-[#345C45]">
              پیام شما با موفقیت ثبت شد. کارشناسان گالری هیراد در اولین فرصت با شما تماس می‌گیرند.
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="cnt-name" className="block text-xs font-semibold text-[#3B2E23]">
                    نام و نام خانوادگی *
                  </label>
                  <input
                    id="cnt-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="hirad-soft-input mt-1.5 min-h-[46px] w-full rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-3.5 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="cnt-phone" className="block text-xs font-semibold text-[#3B2E23]">
                    شماره تلفن همراه *
                  </label>
                  <input
                    id="cnt-phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="۰۹۱۲۳۴۵۶۷۸۹"
                    className="hirad-soft-input mt-1.5 min-h-[46px] w-full rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-3.5 text-sm tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="cnt-subject" className="block text-xs font-semibold text-[#3B2E23]">
                  موضوع پیام
                </label>
                <input
                  id="cnt-subject"
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="مشاوره سفارش کارت دعوت عروسی"
                  className="hirad-soft-input mt-1.5 min-h-[46px] w-full rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-3.5 text-sm"
                />
              </div>

              <div>
                <label htmlFor="cnt-msg" className="block text-xs font-semibold text-[#3B2E23]">
                  متن پیام *
                </label>
                <textarea
                  id="cnt-msg"
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="hirad-soft-input mt-1.5 w-full rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] p-3.5 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#B89B62] px-7 py-2.5 text-sm font-semibold text-white shadow-[0_12px_28px_-10px_rgba(184,155,98,0.65)] hover:bg-[#a38751] disabled:opacity-60"
              >
                <Send className="h-4 w-4" />
                <span>{submitting ? 'در حال ارسال...' : 'ارسال پیام'}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}

export function NotFoundView({ onNavigate }: { onNavigate: (r: AppRoute) => void }) {
  return (
    <section className="mx-auto max-w-xl px-5 py-20 text-center">
      <div className="rounded-3xl border border-[#E8DCC8] bg-[#FFFCF6] p-10 hirad-card-shadow">
        <p className="text-5xl font-extrabold text-[#B89B62] tabular-nums">۴۰۴</p>
        <h1 className="mt-4 text-2xl font-extrabold text-[#3B2E23]">صفحه مورد نظر یافت نشد</h1>
        <p className="mt-3 text-sm leading-7 text-[#6D5844]">
          ممکن است نشانی صفحه تغییر کرده باشد یا کارت مورد نظر در دسترس نباشد.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="min-h-[46px] rounded-xl bg-[#B89B62] px-6 py-2.5 text-xs font-semibold text-white shadow-[0_10px_24px_-10px_rgba(184,155,98,0.65)]"
          >
            بازگشت به صفحه اصلی
          </button>
          <button
            type="button"
            onClick={() => onNavigate('gallery')}
            className="min-h-[46px] rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-6 py-2.5 text-xs font-semibold text-[#3B2E23]"
          >
            مشاهده گالری کارت‌ها
          </button>
        </div>
      </div>
    </section>
  );
}
