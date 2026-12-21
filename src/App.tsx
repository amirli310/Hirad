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
import { Footer } from './components/Footer.tsx';
import { GalleryView } from './components/GalleryView.tsx';
import { Header } from './components/Header.tsx';
import { OrderView } from './components/OrderView.tsx';
import { ProductCard } from './components/ProductCard.tsx';
import { ProductModal } from './components/ProductModal.tsx';
import type { AppRoute, CategoryItem, Product, SiteSettings } from './types.ts';
import { formatPersianNumber } from './utils/format.ts';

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

  const showToast = useCallback((type: 'success' | 'error', text: string) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { id, type, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const loadStorefrontData = useCallback(async () => {
    try {
      const [sRes, cRes, pRes] = await Promise.all([
        fetch('/api/settings'),
        fetch('/api/categories'),
        fetch('/api/products'),
      ]);
      if (sRes.ok) {
        const sData = (await sRes.json()) as { settings: Partial<SiteSettings> };
        setSettings(sData.settings);
      }
      if (cRes.ok) {
        const cData = (await cRes.json()) as { categories: CategoryItem[] };
        setCategories(cData.categories);
      }
      if (pRes.ok) {
        const pData = (await pRes.json()) as { products: Product[] };
        setProducts(pData.products);
      }
    } finally {
      setLoadingInitial(false);
    }
  }, []);

  useEffect(() => {
    void loadStorefrontData();
  }, [loadStorefrontData]);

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
                <section className="relative overflow-hidden border-b border-[#E8DCC8] bg-[#FFFCF6]">
                  <div className="mx-auto grid max-w-[1280px] grid-cols-1 items-stretch gap-8 px-5 py-10 lg:grid-cols-12 lg:px-8 lg:py-16">
                    <div className="flex flex-col justify-center lg:col-span-6 lg:pl-8">
                      <p className="text-xs font-semibold text-[#B89B62]">
                        {settings.siteName || 'گالری کارت دعوت عروسی هیراد'}
                      </p>
                      <h1 className="mt-3 text-3xl font-bold leading-tight text-[#3B2E23] sm:text-4xl lg:text-[2.75rem]">
                        {settings.heroTitle || 'زیبایی آغاز یک زندگی مشترک'}
                      </h1>
                      <p className="mt-4 max-w-xl text-base leading-8 text-[#6D5844]">
                        {settings.heroSubtitle || 'انتخابی خاص برای خاص‌ترین روز زندگی شما'}
                      </p>

                      <div className="my-6 h-[1px] w-48 gold-shimmer-line" />

                      <div className="flex flex-wrap items-center gap-4">
                        <button
                          type="button"
                          onClick={() => openGalleryWithFilter({})}
                          className="inline-flex min-h-[48px] items-center gap-2.5 bg-[#B89B62] px-7 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#a38751]"
                        >
                          <span>{settings.heroCtaText || 'مشاهده گالری کارت‌ها'}</span>
                          <ArrowLeft className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => navigate('categories')}
                          className="inline-flex min-h-[48px] items-center border border-[#E8DCC8] bg-[#FFFFFF] px-6 py-3 text-sm font-medium text-[#3B2E23] transition-colors hover:border-[#B89B62]"
                        >
                          مشاهده دسته‌بندی‌ها
                        </button>
                      </div>
                    </div>

                    <div className="lg:col-span-6">
                      <div className="relative h-full min-h-[300px] overflow-hidden border border-[#E8DCC8] bg-[#F8F3E9]">
                        <img
                          src="/src/assets/images/hero_hirad_wedding_suite_1796808585828.jpg"
                          alt="کارت دعوت عروسی لوکس گالری هیراد"
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      </div>
                    </div>
                  </div>
                </section>

                {/* Newest Cards */}
                <section className="mx-auto max-w-[1280px] px-5 py-14 lg:px-8">
                  <div className="flex items-end justify-between gap-4 border-b border-[#E8DCC8] pb-4">
                    <div>
                      <p className="text-xs font-medium text-[#B89B62]">تازه‌ترین طراحی‌ها</p>
                      <h2 className="mt-1 text-2xl font-bold text-[#3B2E23]">کارت‌های جدید</h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => openGalleryWithFilter({})}
                      className="text-xs font-semibold text-[#6D5844] hover:text-[#3B2E23]"
                    >
                      مشاهده همه مدل‌ها
                    </button>
                  </div>

                  {loadingInitial ? (
                    <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
                      {[1, 2, 3].map((n) => (
                        <div key={n} className="h-80 animate-pulse border border-[#E8DCC8] bg-[#FFFFFF]" />
                      ))}
                    </div>
                  ) : (
                    <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                      {(newestProducts.length > 0 ? newestProducts : products.slice(0, 3)).map((p) => (
                        <ProductCard key={p.id} product={p} onSelect={setModalProduct} />
                      ))}
                    </div>
                  )}
                </section>

                {/* Shapes & Materials Category Showcase */}
                <section className="border-y border-[#E8DCC8] bg-[#FFFCF6]">
                  <div className="mx-auto max-w-[1280px] px-5 py-14 lg:px-8">
                    <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
                      <div>
                        <p className="text-xs font-medium text-[#B89B62]">برش و تناسب</p>
                        <h2 className="mt-1 text-xl font-bold text-[#3B2E23]">دسته‌بندی شکل کارت‌ها</h2>
                        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                          {shapeCategories.map((cat) => (
                            <button
                              key={cat.id}
                              type="button"
                              onClick={() => openGalleryWithFilter({ shape: cat.name })}
                              className="border border-[#E8DCC8] bg-[#FFFFFF] p-4 text-right transition-colors hover:border-[#B89B62]"
                            >
                              <p className="text-sm font-bold text-[#3B2E23]">{cat.name}</p>
                              <p className="mt-1.5 text-xs text-[#6D5844] tabular-nums">
                                {formatPersianNumber(products.filter((p) => p.shape === cat.name).length)} مدل
                              </p>
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <p className="text-xs font-medium text-[#B89B62]">بافت و متریال</p>
                        <h2 className="mt-1 text-xl font-bold text-[#3B2E23]">دسته‌بندی جنس کارت‌ها</h2>
                        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                          {materialCategories.map((cat) => (
                            <button
                              key={cat.id}
                              type="button"
                              onClick={() => openGalleryWithFilter({ material: cat.name })}
                              className="border border-[#E8DCC8] bg-[#FFFFFF] p-4 text-right transition-colors hover:border-[#B89B62]"
                            >
                              <p className="text-sm font-bold text-[#3B2E23]">{cat.name}</p>
                              <p className="mt-1.5 text-xs text-[#6D5844] tabular-nums">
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
                <section className="mx-auto max-w-[1280px] px-5 py-14 lg:px-8">
                  <div className="flex items-end justify-between gap-4 border-b border-[#E8DCC8] pb-4">
                    <div>
                      <p className="text-xs font-medium text-[#B89B62]">انتخاب زوج‌های خوش‌سلیقه</p>
                      <h2 className="mt-1 text-2xl font-bold text-[#3B2E23]">کارت‌های محبوب</h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => openGalleryWithFilter({})}
                      className="text-xs font-semibold text-[#6D5844] hover:text-[#3B2E23]"
                    >
                      مشاهده گالری کامل
                    </button>
                  </div>

                  <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {(featuredProducts.length > 0 ? featuredProducts : products.slice(0, 3)).map((p) => (
                      <ProductCard key={p.id} product={p} onSelect={setModalProduct} />
                    ))}
                  </div>
                </section>

                {/* Brief Intro & Call to Gallery */}
                <section className="border-t border-[#E8DCC8] bg-[#FFFCF6]">
                  <div className="mx-auto max-w-4xl px-5 py-16 text-center lg:px-8">
                    <p className="text-xs font-semibold text-[#B89B62]">اصالت در طراحی و چاپ</p>
                    <h2 className="mt-2 text-2xl font-bold text-[#3B2E23] md:text-3xl">
                      گالری کارت دعوت عروسی هیراد
                    </h2>
                    <p className="mt-4 text-sm leading-8 text-[#6D5844]">
                      {settings.aboutShort}
                    </p>
                    <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                      <button
                        type="button"
                        onClick={() => openGalleryWithFilter({})}
                        className="min-h-[46px] bg-[#B89B62] px-8 py-3 text-sm font-semibold text-white hover:bg-[#a38751]"
                      >
                        مشاهده و سفارش از گالری
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate('about')}
                        className="min-h-[46px] border border-[#E8DCC8] bg-[#FFFFFF] px-7 py-3 text-sm font-medium text-[#3B2E23] hover:border-[#B89B62]"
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
                categories={categories}
                settings={settings}
                initialShape={galleryShapeFilter}
                initialMaterial={galleryMaterialFilter}
                onSelectProduct={setModalProduct}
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
              <OrderView product={orderProduct} onNavigate={navigate} onToast={showToast} />
            )}

            {route === 'my-orders' && <MyOrdersView onNavigate={navigate} />}

            {route === 'tracking' && <TrackingView />}

            {route === 'about' && <AboutView settings={settings} onNavigate={navigate} />}

            {route === 'contact' && <ContactView settings={settings} onToast={showToast} />}

            {route === 'admin' && (
              <AdminPanel onDataUpdated={loadStorefrontData} onToast={showToast} />
            )}

            {route === 'not-found' && <NotFoundView onNavigate={navigate} />}
          </motion.div>
        </AnimatePresence>
      </main>

      <Footer settings={settings} onNavigate={navigate} />

      <ProductModal
        product={modalProduct}
        onClose={() => setModalProduct(null)}
        onOrder={handleStartOrder}
      />

      {/* Toast Notifications */}
      <div className="no-print fixed bottom-5 left-5 z-50 flex flex-col gap-2.5">
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              className={`flex items-center gap-2.5 border px-4 py-3 text-xs font-semibold shadow-lg ${
                t.type === 'success'
                  ? 'border-[#C6E1D1] bg-[#EAF4EE] text-[#345C45]'
                  : 'border-[#EAD0CF] bg-[#FAF0F0] text-[#8E3E3B]'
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
