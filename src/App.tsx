import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, CheckCircle2, AlertCircle } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { AdminPanel } from './components/AdminPanel.tsx';
import {
  AboutView,
  CategoriesView,
  ContactView,
  MyOrdersView,
  NotFoundView,
  TrackingView,
} from './components/CustomerViews.tsx';
import { ArticlesView } from './components/ArticlesView.tsx';
import { FloatingChatButton } from './components/FloatingChatButton.tsx';
import { Footer } from './components/Footer.tsx';
import { GalleryView } from './components/GalleryView.tsx';
import { Header } from './components/Header.tsx';
import { OrderView } from './components/OrderView.tsx';
import { ProductCard } from './components/ProductCard.tsx';
import { ProductModal } from './components/ProductModal.tsx';
import { TermsView } from './components/TermsView.tsx';
import type {
  AppRoute,
  CategoryItem,
  CustomerAuthState,
  Order,
  Product,
  SiteSettings,
} from './types.ts';
import { formatPersianNumber } from './utils/format.ts';
import demoData from './demo-data.json';

const LIKED_STORAGE_KEY = 'hirad_liked_ids';

function readGuestLikedIds(): number[] {
  try {
    const raw = window.localStorage.getItem(LIKED_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return Array.from(
      new Set(parsed.map((v) => Number(v)).filter((n) => Number.isInteger(n) && n > 0))
    ).slice(0, 200);
  } catch {
    return [];
  }
}

function writeGuestLikedIds(ids: number[]) {
  try {
    window.localStorage.setItem(LIKED_STORAGE_KEY, JSON.stringify(ids.slice(0, 200)));
  } catch {
    // ignore storage quota errors
  }
}

interface ToastMessage {
  id: number;
  type: 'success' | 'error';
  text: string;
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>('home');
  const [settings, setSettings] = useState<Partial<SiteSettings>>({});
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingInitial, setLoadingInitial] = useState(true);

  const [galleryShapeFilter, setGalleryShapeFilter] = useState('all');
  const [galleryMaterialFilter, setGalleryMaterialFilter] = useState('all');

  const [modalProduct, setModalProduct] = useState<Product | null>(null);
  const [orderProduct, setOrderProduct] = useState<Product | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [likedIds, setLikedIds] = useState<number[]>(() => readGuestLikedIds());
  const [customerAuth, setCustomerAuth] = useState<CustomerAuthState>({
    authenticated: false,
    customer: null,
    orders: [],
    favoriteProductIds: [],
  });

  const showToast = useCallback((type: 'success' | 'error', text: string) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { id, type, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const loadStorefrontData = useCallback(async () => {
    // GitHub Pages is static hosting, so the public preview uses bundled sample data.
    // The PHP/MySQL production version continues to use the real API on a PHP host.
    setSettings(demoData.settings as Partial<SiteSettings>);
    setCategories(demoData.categories as CategoryItem[]);
    setProducts(demoData.products as Product[]);
    setLoadingInitial(false);
  }, []);

  useEffect(() => {
    void loadStorefrontData();
  }, [loadStorefrontData]);

  // Restore customer auto-login session & sync any guest likes
  useEffect(() => {
    let active = true;
    const guestIds = readGuestLikedIds();
    (async () => {
      try {
        const res = await fetch('/api/customer/me', { credentials: 'include' });
        if (!res.ok || !active) return;
        const data = (await res.json()) as {
          authenticated?: boolean;
          customer?: { phone: string; primaryName: string; totalOrders?: number };
          orders?: Order[];
          favoriteProductIds?: number[];
        };
        if (!data.authenticated || !data.customer) return;
        let serverFavs = Array.isArray(data.favoriteProductIds) ? data.favoriteProductIds : [];
        const hasUnsyncedGuest = guestIds.some((id) => !serverFavs.includes(id));
        if (hasUnsyncedGuest) {
          const syncRes = await fetch('/api/customer/favorites/sync', {
            method: 'POST',
            credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ productIds: guestIds }),
          });
          if (syncRes.ok) {
            const syncData = (await syncRes.json()) as { favoriteProductIds?: number[] };
            if (Array.isArray(syncData.favoriteProductIds)) {
              serverFavs = syncData.favoriteProductIds;
            }
          }
        }
        if (!active) return;
        setLikedIds(serverFavs);
        writeGuestLikedIds(serverFavs);
        setCustomerAuth({
          authenticated: true,
          customer: data.customer,
          orders: Array.isArray(data.orders) ? data.orders : [],
          favoriteProductIds: serverFavs,
        });
      } catch {
        // leave as guest
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleToggleLike = useCallback(
    async (productId: number) => {
      let added = false;
      setLikedIds((prev) => {
        const exists = prev.includes(productId);
        added = !exists;
        const next = exists ? prev.filter((id) => id !== productId) : [productId, ...prev];
        writeGuestLikedIds(next);
        return next;
      });
      if (customerAuth.authenticated) {
        try {
          const res = await fetch('/api/customer/favorites/toggle', {
            method: 'POST',
            credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ productId }),
          });
          if (res.ok) {
            const data = (await res.json()) as { favoriteProductIds?: number[] };
            if (Array.isArray(data.favoriteProductIds)) {
              setLikedIds(data.favoriteProductIds);
              writeGuestLikedIds(data.favoriteProductIds);
              setCustomerAuth((prev) => ({
                ...prev,
                favoriteProductIds: data.favoriteProductIds ?? prev.favoriteProductIds,
              }));
            }
          }
        } catch {
          // keep local state
        }
      }
      showToast('success', added ? 'کارت به فهرست پسندیده‌های شما اضافه شد.' : 'کارت از پسندیده‌ها حذف شد.');
    },
    [customerAuth.authenticated, showToast]
  );

  const handleCustomerAuthChange = useCallback((next: CustomerAuthState) => {
    setCustomerAuth(next);
    if (next.authenticated && Array.isArray(next.favoriteProductIds)) {
      setLikedIds(next.favoriteProductIds);
      writeGuestLikedIds(next.favoriteProductIds);
    }
  }, []);

  const handleOrderSuccess = useCallback(
    (payload: {
      order: Order;
      customer?: { phone: string; primaryName: string };
      favoriteProductIds?: number[];
    }) => {
      const nextFavs = Array.isArray(payload.favoriteProductIds)
        ? payload.favoriteProductIds
        : likedIds;
      setLikedIds(nextFavs);
      writeGuestLikedIds(nextFavs);
      setCustomerAuth((prev) => ({
        authenticated: true,
        customer: payload.customer ?? {
          phone: payload.order.customerPhone,
          primaryName: `${payload.order.groomName} و ${payload.order.brideName}`,
        },
        orders:
          prev.authenticated && prev.customer?.phone === payload.order.customerPhone
            ? [payload.order, ...prev.orders.filter((o) => o.id !== payload.order.id)]
            : [payload.order],
        favoriteProductIds: nextFavs,
      }));
      // Refresh full order list silently for returning customer who already had earlier orders
      void (async () => {
        try {
          const res = await fetch('/api/customer/me', { credentials: 'include' });
          if (!res.ok) return;
          const data = (await res.json()) as {
            authenticated?: boolean;
            customer?: { phone: string; primaryName: string; totalOrders?: number };
            orders?: Order[];
            favoriteProductIds?: number[];
          };
          if (data.authenticated && data.customer) {
            setCustomerAuth({
              authenticated: true,
              customer: data.customer,
              orders: Array.isArray(data.orders) ? data.orders : [payload.order],
              favoriteProductIds: Array.isArray(data.favoriteProductIds)
                ? data.favoriteProductIds
                : nextFavs,
            });
          }
        } catch {
          // ignore
        }
      })();
    },
    [likedIds]
  );

  // Simple hash-based route sync
  useEffect(() => {
    const syncFromHash = () => {
      const raw = window.location.hash.replace(/^#\/?/, '').trim();
      if (!raw) {
        setRoute('home');
        return;
      }
      const validRoutes: AppRoute[] = [
        'home',
        'gallery',
        'categories',
        'order',
        'my-orders',
        'tracking',
        'about',
        'contact',
        'articles',
        'terms',
        'admin',
      ];
      if (validRoutes.includes(raw as AppRoute)) {
        setRoute(raw as AppRoute);
      } else {
        setRoute('not-found');
      }
    };
    syncFromHash();
    window.addEventListener('hashchange', syncFromHash);
    return () => window.removeEventListener('hashchange', syncFromHash);
  }, []);

  const navigate = useCallback((nextRoute: AppRoute) => {
    setRoute(nextRoute);
    window.location.hash = nextRoute === 'home' ? '' : `#/${nextRoute}`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const openGalleryWithFilter = (opts: { shape?: string; material?: string }) => {
    setGalleryShapeFilter(opts.shape ?? 'all');
    setGalleryMaterialFilter(opts.material ?? 'all');
    navigate('gallery');
  };

  const handleStartOrder = (product: Product) => {
    setModalProduct(null);
    setOrderProduct(product);
    navigate('order');
  };

  const newestProducts = products.filter((p) => p.isNew).slice(0, 3);
  const featuredProducts = products.filter((p) => p.isFeatured).slice(0, 3);
  const shapeCategories = categories.filter((c) => c.type === 'shape');
  const materialCategories = categories.filter((c) => c.type === 'material');

  return (
    <div className="flex min-h-screen flex-col bg-[#F8F3E9] text-[#3B2E23]">
      <Header currentRoute={route} onNavigate={navigate} settings={settings} />

      <main className="flex-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={route}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          >
            {route === 'home' && (
              <>
                {/* Hero Section */}
                <section className="relative overflow-hidden border-b border-[#E8DCC8]/75 bg-[#FFFCF6]">
                  <div className="mx-auto max-w-[1280px] px-5 pb-12 pt-10 lg:px-8 lg:pb-16 lg:pt-14">
                    <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
                      <div className="flex flex-col justify-center lg:col-span-6">
                        <p className="text-xs font-semibold text-[#B89B62]">
                          {settings.siteName || 'گالری کارت دعوت عروسی هیراد'}
                        </p>
                        <h1 className="mt-4 text-[clamp(2rem,4vw,3.15rem)] font-extrabold leading-[1.22] text-[#3B2E23]">
                          {settings.heroTitle || 'زیبایی آغاز یک زندگی مشترک'}
                        </h1>
                        <p className="mt-5 max-w-xl text-base leading-8 text-[#6D5844] lg:text-[1.06rem]">
                          {settings.heroSubtitle || 'انتخابی خاص برای خاص‌ترین روز زندگی شما'}
                        </p>

                        <div className="my-7 h-[1px] w-52 gold-shimmer-line" />

                        <div className="flex flex-wrap items-center gap-3.5">
                          <button
                            type="button"
                            onClick={() => openGalleryWithFilter({})}
                            className="inline-flex min-h-[50px] items-center gap-2.5 rounded-xl bg-[#B89B62] px-7 py-3 text-sm font-semibold text-white shadow-[0_14px_30px_-12px_rgba(184,155,98,0.7)] transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#a38751]"
                          >
                            <span>{settings.heroCtaText || 'مشاهده گالری کارت‌ها'}</span>
                            <ArrowLeft className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => navigate('categories')}
                            className="inline-flex min-h-[50px] items-center rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-6 py-3 text-sm font-medium text-[#3B2E23] transition-all duration-150 hover:-translate-y-0.5 hover:border-[#B89B62]"
                          >
                            مشاهده دسته‌بندی‌ها
                          </button>
                        </div>
                      </div>

                      <div className="lg:col-span-6">
                        <div className="relative h-full min-h-[320px] lg:min-h-[430px]">
                          <div className="pointer-events-none absolute -inset-2 hidden rounded-[2rem] border border-[#E8DCC8]/75 lg:block" />
                          <div className="relative h-full w-full overflow-hidden rounded-3xl border border-[#E8DCC8] bg-[#F8F3E9] hirad-card-shadow">
                            <img
                              src="/src/assets/images/hero_hirad_wedding_suite_1796808585828.jpg"
                              alt="کارت دعوت عروسی لوکس گالری هیراد"
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover transition-transform duration-1000 ease-out hover:scale-[1.03]"
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Refined horizontal editorial highlights row below hero split */}
                    <div className="mt-12 grid grid-cols-1 gap-6 border-t border-[#E8DCC8]/75 pt-8 sm:grid-cols-3 lg:mt-14">
                      <div>
                        <p className="text-sm font-bold text-[#3B2E23]">کاغذ کتان و مخمل ممتاز</p>
                        <p className="mt-1 text-xs leading-6 text-[#6D5844]">
                          انتخاب‌شده از برترین متریال دست‌ساز با لطافت لمس ماندگار
                        </p>
                      </div>
                      <div className="sm:border-r sm:border-[#E8DCC8]/75 sm:pr-6">
                        <p className="text-sm font-bold text-[#3B2E23]">طلاکوب مات و مهر موم</p>
                        <p className="mt-1 text-xs leading-6 text-[#6D5844]">
                          اجرای دقیق چاپ برجسته لترپرس و مونوگرام اختصاصی عروس و داماد
                        </p>
                      </div>
                      <div className="sm:border-r sm:border-[#E8DCC8]/75 sm:pr-6">
                        <p className="text-sm font-bold text-[#3B2E23]">سفارش ساده، پرداخت حضوری</p>
                        <p className="mt-1 text-xs leading-6 text-[#6D5844]">
                          مشاوره و هماهنگی تلفنی پس از ثبت سفارش بدون نیاز به پرداخت آنلاین
                        </p>
                      </div>
                    </div>
                  </div>
                </section>

                {/* Newest Cards */}
                <section className="mx-auto max-w-[1280px] px-5 py-16 lg:px-8 lg:py-20">
                  <div className="flex items-end justify-between gap-4 border-b border-[#E8DCC8]/80 pb-5">
                    <div>
                      <p className="text-xs font-semibold text-[#B89B62]">تازه‌ترین طراحی‌ها</p>
                      <h2 className="mt-1.5 text-2xl font-extrabold text-[#3B2E23] md:text-3xl">کارت‌های جدید</h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => openGalleryWithFilter({})}
                      className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-[#6D5844] transition-colors hover:bg-[#FFFCF6] hover:text-[#3B2E23]"
                    >
                      <span>مشاهده همه مدل‌ها</span>
                      <ArrowLeft className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {loadingInitial ? (
                    <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
                      {[1, 2, 3].map((n) => (
                        <div key={n} className="h-88 animate-pulse rounded-2xl border border-[#E8DCC8] bg-[#FFFFFF]" />
                      ))}
                    </div>
                  ) : (
                    <div className="mt-9 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-7">
                      {(newestProducts.length > 0 ? newestProducts : products.slice(0, 3)).map((p) => (
                        <ProductCard
                          key={p.id}
                          product={p}
                          onSelect={setModalProduct}
                          isLiked={likedIds.includes(p.id)}
                          onToggleLike={handleToggleLike}
                        />
                      ))}
                    </div>
                  )}
                </section>

                {/* Shapes & Materials Category Showcase */}
                <section className="border-y border-[#E8DCC8]/75 bg-[#FFFCF6]">
                  <div className="mx-auto max-w-[1280px] px-5 py-16 lg:px-8 lg:py-20">
                    <div className="grid grid-cols-1 gap-12 lg:grid-cols-2">
                      <div>
                        <p className="text-xs font-semibold text-[#B89B62]">برش و تناسب</p>
                        <h2 className="mt-1.5 text-2xl font-extrabold text-[#3B2E23]">دسته‌بندی شکل کارت‌ها</h2>
                        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
                          {shapeCategories.map((cat) => (
                            <button
                              key={cat.id}
                              type="button"
                              onClick={() => openGalleryWithFilter({ shape: cat.name })}
                              className="group flex flex-col items-start rounded-2xl border border-[#E8DCC8]/90 bg-[#FFFFFF] p-5 text-right hirad-card-shadow transition-all duration-200 hover:-translate-y-0.5 hover:border-[#B89B62]"
                            >
                              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-[#F8F3E9] text-[#B89B62]">
                                {cat.name.includes('مربع') ? (
                                  <span className="block h-5 w-5 rounded-[3px] border-[1.5px] border-current" />
                                ) : cat.name.includes('افق') ? (
                                  <span className="block h-4 w-6 rounded-[3px] border-[1.5px] border-current" />
                                ) : (
                                  <span className="block h-6 w-4 rounded-[3px] border-[1.5px] border-current" />
                                )}
                              </div>
                              <p className="text-sm font-bold text-[#3B2E23] transition-colors group-hover:text-[#B89B62]">
                                {cat.name}
                              </p>
                              <p className="mt-1 text-xs text-[#6D5844] tabular-nums">
                                {formatPersianNumber(products.filter((p) => p.shape === cat.name).length)} مدل
                              </p>
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <p className="text-xs font-semibold text-[#B89B62]">بافت و متریال</p>
                        <h2 className="mt-1.5 text-2xl font-extrabold text-[#3B2E23]">دسته‌بندی جنس کارت‌ها</h2>
                        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
                          {materialCategories.map((cat, idx) => (
                            <button
                              key={cat.id}
                              type="button"
                              onClick={() => openGalleryWithFilter({ material: cat.name })}
                              className="group flex flex-col items-start rounded-2xl border border-[#E8DCC8]/90 bg-[#FFFFFF] p-5 text-right hirad-card-shadow transition-all duration-200 hover:-translate-y-0.5 hover:border-[#B89B62]"
                            >
                              <span className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#F8F3E9] text-xs font-bold text-[#B89B62] tabular-nums">
                                {formatPersianNumber(idx + 1).padStart(2, '۰')}
                              </span>
                              <p className="text-sm font-bold text-[#3B2E23] transition-colors group-hover:text-[#B89B62]">
                                {cat.name}
                              </p>
                              <p className="mt-1 text-xs text-[#6D5844] tabular-nums">
                                {formatPersianNumber(products.filter((p) => p.material === cat.name).length)} مدل
                              </p>
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </section>

                {/* Popular Cards */}
                <section className="mx-auto max-w-[1280px] px-5 py-16 lg:px-8 lg:py-20">
                  <div className="flex items-end justify-between gap-4 border-b border-[#E8DCC8]/80 pb-5">
                    <div>
                      <p className="text-xs font-semibold text-[#B89B62]">انتخاب زوج‌های خوش‌سلیقه</p>
                      <h2 className="mt-1.5 text-2xl font-extrabold text-[#3B2E23] md:text-3xl">کارت‌های محبوب</h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => openGalleryWithFilter({})}
                      className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-[#6D5844] transition-colors hover:bg-[#FFFCF6] hover:text-[#3B2E23]"
                    >
                      <span>مشاهده گالری کامل</span>
                      <ArrowLeft className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="mt-9 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-7">
                    {(featuredProducts.length > 0 ? featuredProducts : products.slice(0, 3)).map((p) => (
                      <ProductCard
                        key={p.id}
                        product={p}
                        onSelect={setModalProduct}
                        isLiked={likedIds.includes(p.id)}
                        onToggleLike={handleToggleLike}
                      />
                    ))}
                  </div>
                </section>

                {/* Brief Intro & Call to Gallery */}
                <section className="px-5 pb-16 lg:px-8 lg:pb-20">
                  <div className="mx-auto max-w-[1280px] overflow-hidden rounded-3xl border border-[#E8DCC8] bg-[#FFFCF6] px-6 py-16 text-center hirad-card-shadow md:px-14 lg:py-20">
                    <p className="text-xs font-semibold text-[#B89B62]">اصالت در طراحی و چاپ</p>
                    <h2 className="mt-3 text-2xl font-extrabold text-[#3B2E23] md:text-3xl">
                      گالری کارت دعوت عروسی هیراد
                    </h2>
                    <p className="mx-auto mt-4 max-w-2xl text-sm leading-8 text-[#6D5844]">
                      {settings.aboutShort}
                    </p>
                    <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
                      <button
                        type="button"
                        onClick={() => openGalleryWithFilter({})}
                        className="min-h-[48px] rounded-xl bg-[#B89B62] px-8 py-3 text-sm font-semibold text-white shadow-[0_12px_28px_-10px_rgba(184,155,98,0.65)] transition-all hover:-translate-y-0.5 hover:bg-[#a38751]"
                      >
                        مشاهده و سفارش از گالری
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate('about')}
                        className="min-h-[48px] rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-7 py-3 text-sm font-medium text-[#3B2E23] transition-all hover:-translate-y-0.5 hover:border-[#B89B62]"
                      >
                        درباره گالری هیراد
                      </button>
                    </div>
                  </div>
                </section>
              </>
            )}

            {route === 'gallery' && (
              <GalleryView
                productsSource={products}
                categories={categories}
                settings={settings}
                initialShape={galleryShapeFilter}
                initialMaterial={galleryMaterialFilter}
                onSelectProduct={setModalProduct}
                likedIds={likedIds}
                onToggleLike={handleToggleLike}
              />
            )}

            {route === 'categories' && (
              <CategoriesView
                categories={categories}
                products={products}
                onPickShape={(s) => openGalleryWithFilter({ shape: s })}
                onPickMaterial={(m) => openGalleryWithFilter({ material: m })}
              />
            )}

            {route === 'order' && (
              <OrderView
                product={orderProduct}
                onNavigate={navigate}
                onToast={showToast}
                likedIds={likedIds}
                onOrderSuccess={handleOrderSuccess}
              />
            )}

            {route === 'my-orders' && (
              <MyOrdersView
                onNavigate={navigate}
                products={products}
                likedIds={likedIds}
                onToggleLike={handleToggleLike}
                onSelectProduct={setModalProduct}
                customerAuth={customerAuth}
                onCustomerAuthChange={handleCustomerAuthChange}
                onToast={showToast}
              />
            )}

            {route === 'tracking' && <TrackingView />}

            {route === 'about' && <AboutView settings={settings} onNavigate={navigate} />}

            {route === 'contact' && <ContactView settings={settings} onToast={showToast} />}

            {route === 'articles' && <ArticlesView onNavigate={navigate} />}

            {route === 'terms' && <TermsView onNavigate={navigate} />}

            {route === 'admin' && (
              <AdminPanel onDataUpdated={loadStorefrontData} onToast={showToast} />
            )}

            {route === 'not-found' && <NotFoundView onNavigate={navigate} />}
          </motion.div>
        </AnimatePresence>
      </main>

      <Footer settings={settings} onNavigate={navigate} />

      <FloatingChatButton settings={settings} />

      <ProductModal
        product={modalProduct}
        onClose={() => setModalProduct(null)}
        onOrder={handleStartOrder}
        isLiked={modalProduct ? likedIds.includes(modalProduct.id) : false}
        onToggleLike={handleToggleLike}
      />

      {/* Toast Notifications */}
      <div className="no-print fixed bottom-24 left-5 z-50 flex flex-col gap-2.5">
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              className={`flex items-center gap-2.5 rounded-2xl border px-4 py-3.5 text-xs font-semibold shadow-xl backdrop-blur-md ${
                t.type === 'success'
                  ? 'border-[#C6E1D1] bg-[#EAF4EE]/95 text-[#345C45]'
                  : 'border-[#EAD0CF] bg-[#FAF0F0]/95 text-[#8E3E3B]'
              }`}
            >
              {t.type === 'success' ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0" />
              )}
              <span>{t.text}</span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
