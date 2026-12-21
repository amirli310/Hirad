import { Heart, RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { CategoryItem, Product, SiteSettings } from '../types.ts';
import { formatPersianNumber } from '../utils/format.ts';
import { ProductCard } from './ProductCard.tsx';

interface GalleryViewProps {
  productsSource: Product[];
  categories: CategoryItem[];
  settings: Partial<SiteSettings>;
  initialShape?: string;
  initialMaterial?: string;
  onSelectProduct: (product: Product) => void;
  likedIds: number[];
  onToggleLike: (productId: number) => void;
}

export function GalleryView({
  productsSource,
  categories,
  settings,
  initialShape = 'all',
  initialMaterial = 'all',
  onSelectProduct,
  likedIds,
  onToggleLike,
}: GalleryViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [shape, setShape] = useState(initialShape);
  const [material, setMaterial] = useState(initialMaterial);
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sort, setSort] = useState('newest');
  const [onlyFavorites, setOnlyFavorites] = useState(false);

  const [loading, setLoading] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useEffect(() => {
    setShape(initialShape);
  }, [initialShape]);

  useEffect(() => {
    setMaterial(initialMaterial);
  }, [initialMaterial]);

  const products = productsSource
    .filter((p) => p.isActive)
    .filter((p) => {
      const q = searchQuery.trim().toLocaleLowerCase();
      return !q || p.name.toLocaleLowerCase().includes(q) || p.code.toLocaleLowerCase().includes(q);
    })
    .filter((p) => shape === 'all' || p.shape === shape)
    .filter((p) => material === 'all' || p.material === material)
    .filter((p) => !minPrice.trim() || p.price >= (Number(minPrice.replace(/[^0-9]/g, '')) || 0))
    .filter((p) => !maxPrice.trim() || p.price <= (Number(maxPrice.replace(/[^0-9]/g, '')) || Number.MAX_SAFE_INTEGER))
    .sort((a, b) => sort === 'price_asc' ? a.price - b.price : sort === 'price_desc' ? b.price - a.price : sort === 'popular' ? Number(b.isFeatured) - Number(a.isFeatured) : b.id - a.id);

  const shapeCategories = categories.filter((c) => c.type === 'shape');
  const materialCategories = categories.filter((c) => c.type === 'material');

  const resetFilters = () => {
    setSearchQuery('');
    setShape('all');
    setMaterial('all');
    setMinPrice('');
    setMaxPrice('');
    setSort('newest');
    setOnlyFavorites(false);
  };

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    shape !== 'all' ||
    material !== 'all' ||
    minPrice.trim() !== '' ||
    maxPrice.trim() !== '' ||
    sort !== 'newest' ||
    onlyFavorites;

  const displayedProducts = onlyFavorites
    ? products.filter((p) => likedIds.includes(p.id))
    : products;

  const desktopCols = settings.gridColumnsDesktop === 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3';
  const mobileCols = settings.gridColumnsMobile === 1 ? 'grid-cols-1' : 'grid-cols-2';

  const filterForm = (
    <div className="space-y-6">
      <div>
        <label htmlFor="gallery-search" className="block text-xs font-semibold text-[#3B2E23]">
          جستجو بر اساس نام یا کد کارت
        </label>
        <div className="relative mt-2">
          <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6D5844]" />
          <input
            id="gallery-search"
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="مثلاً آوا یا HRD-101"
            className="hirad-soft-input min-h-[44px] w-full rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] pr-9 pl-3 text-sm text-[#3B2E23] placeholder:text-[#6D5844]/60"
          />
        </div>
      </div>

      <div>
        <span className="block text-xs font-semibold text-[#3B2E23]">شکل کارت</span>
        <div className="mt-2.5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setShape('all')}
            className={`min-h-[38px] rounded-xl border px-3.5 py-1.5 text-xs font-medium whitespace-nowrap transition-all ${
              shape === 'all'
                ? 'border-[#B89B62] bg-[#B89B62] text-white shadow-[0_8px_18px_-8px_rgba(184,155,98,0.65)]'
                : 'border-[#E8DCC8] bg-[#FFFFFF] text-[#6D5844] hover:border-[#B89B62]'
            }`}
          >
            همه شکل‌ها
          </button>
          {shapeCategories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setShape(cat.name)}
              className={`min-h-[38px] rounded-xl border px-3.5 py-1.5 text-xs font-medium whitespace-nowrap transition-all ${
                shape === cat.name
                  ? 'border-[#B89B62] bg-[#B89B62] text-white shadow-[0_8px_18px_-8px_rgba(184,155,98,0.65)]'
                  : 'border-[#E8DCC8] bg-[#FFFFFF] text-[#6D5844] hover:border-[#B89B62]'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      <div>
        <span className="block text-xs font-semibold text-[#3B2E23]">جنس کارت</span>
        <div className="mt-2.5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setMaterial('all')}
            className={`min-h-[38px] rounded-xl border px-3.5 py-1.5 text-xs font-medium whitespace-nowrap transition-all ${
              material === 'all'
                ? 'border-[#B89B62] bg-[#B89B62] text-white shadow-[0_8px_18px_-8px_rgba(184,155,98,0.65)]'
                : 'border-[#E8DCC8] bg-[#FFFFFF] text-[#6D5844] hover:border-[#B89B62]'
            }`}
          >
            همه جنس‌ها
          </button>
          {materialCategories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setMaterial(cat.name)}
              className={`min-h-[38px] rounded-xl border px-3.5 py-1.5 text-xs font-medium whitespace-nowrap transition-all ${
                material === cat.name
                  ? 'border-[#B89B62] bg-[#B89B62] text-white shadow-[0_8px_18px_-8px_rgba(184,155,98,0.65)]'
                  : 'border-[#E8DCC8] bg-[#FFFFFF] text-[#6D5844] hover:border-[#B89B62]'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      <div>
        <span className="block text-xs font-semibold text-[#3B2E23]">محدوده قیمت (تومان)</span>
        <div className="mt-2.5 grid grid-cols-2 gap-2.5">
          <input
            type="text"
            inputMode="numeric"
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
            placeholder="حداقل قیمت"
            className="hirad-soft-input min-h-[42px] w-full rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-3 text-xs text-[#3B2E23] tabular-nums"
          />
          <input
            type="text"
            inputMode="numeric"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            placeholder="حداکثر قیمت"
            className="hirad-soft-input min-h-[42px] w-full rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-3 text-xs text-[#3B2E23] tabular-nums"
          />
        </div>
      </div>

      {hasActiveFilters && (
        <button
          type="button"
          onClick={resetFilters}
          className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-[#E8DCC8] bg-[#F8F3E9] px-4 py-2 text-xs font-semibold text-[#3B2E23] transition-colors hover:border-[#B89B62]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>پاک کردن تمام فیلترها</span>
        </button>
      )}
    </div>
  );

  return (
    <section className="mx-auto max-w-[1280px] px-5 py-12 lg:px-8 lg:py-16">
      <div className="flex flex-col justify-between gap-4 border-b border-[#E8DCC8]/80 pb-6 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-semibold text-[#B89B62]">کلکسیون کارت‌های دعوت عروسی</p>
          <h1 className="mt-1.5 text-2xl font-extrabold text-[#3B2E23] md:text-3xl">
            گالری کارت‌های هیراد
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setOnlyFavorites((prev) => !prev)}
            aria-pressed={onlyFavorites}
            className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl border px-3.5 text-xs font-semibold whitespace-nowrap transition-all ${
              onlyFavorites
                ? 'border-[#8E3E3B]/40 bg-[#FAF0F0] text-[#8E3E3B] shadow-sm'
                : 'border-[#E8DCC8] bg-[#FFFFFF] text-[#3B2E23] hover:border-[#B89B62]'
            }`}
          >
            <Heart className={`h-4 w-4 ${onlyFavorites ? 'fill-current text-[#8E3E3B]' : 'text-[#8E3E3B]'}`} />
            <span>پسندیده‌های من</span>
            {likedIds.length > 0 && (
              <span className="rounded-md bg-[#F8F3E9] px-1.5 py-0.5 text-[11px] font-bold text-[#3B2E23] tabular-nums">
                {formatPersianNumber(likedIds.length)}
              </span>
            )}
          </button>

          <span className="text-xs text-[#6D5844] tabular-nums">
            {loading ? 'در حال جستجو...' : `${formatPersianNumber(displayedProducts.length)} مدل یافت شد`}
          </span>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            aria-label="مرتب‌سازی محصولات"
            className="hirad-soft-input min-h-[42px] rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-3.5 text-xs font-medium text-[#3B2E23]"
          >
            <option value="newest">جدیدترین مدل‌ها</option>
            <option value="popular">محبوب‌ترین‌ها</option>
            <option value="price_asc">ارزان‌ترین به گران‌ترین</option>
            <option value="price_desc">گران‌ترین به ارزان‌ترین</option>
          </select>

          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-4 text-xs font-semibold text-[#3B2E23] lg:hidden"
          >
            <SlidersHorizontal className="h-4 w-4 text-[#B89B62]" />
            <span>فیلترها</span>
          </button>
        </div>
      </div>

      <div className="mt-9 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Desktop Sidebar Filters */}
        <aside className="hidden lg:col-span-3 lg:block">
          <div className="sticky top-24 rounded-2xl border border-[#E8DCC8]/85 bg-[#FFFCF6] p-6 hirad-card-shadow">
            <h2 className="mb-5 border-b border-[#E8DCC8]/75 pb-3 text-sm font-bold text-[#3B2E23]">
              جستجو و فیلتر پیشرفته
            </h2>
            {filterForm}
          </div>
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-9">
          {loading ? (
            <div className={`grid ${mobileCols} gap-3 sm:grid-cols-2 sm:gap-4 ${desktopCols} md:gap-6`}>
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="animate-pulse rounded-2xl border border-[#E8DCC8] bg-[#FFFFFF] p-3">
                  <div className="aspect-square rounded-xl bg-[#E8DCC8]/50" />
                  <div className="space-y-3 p-3">
                    <div className="h-3 w-1/2 rounded bg-[#E8DCC8]/60" />
                    <div className="h-4 w-3/4 rounded bg-[#E8DCC8]/80" />
                    <div className="h-3 w-full rounded bg-[#E8DCC8]/50" />
                    <div className="h-8 w-full rounded-xl bg-[#E8DCC8]/60" />
                  </div>
                </div>
              ))}
            </div>
          ) : displayedProducts.length === 0 ? (
            <div className="rounded-3xl border border-[#E8DCC8] bg-[#FFFCF6] px-6 py-16 text-center hirad-card-shadow">
              <p className="text-base font-bold text-[#3B2E23]">
                {onlyFavorites
                  ? 'هنوز کارتی در لیست پسندیده‌های شما نیست.'
                  : 'هیچ کارتی با این مشخصات یافت نشد.'}
              </p>
              <p className="mt-2 text-xs text-[#6D5844]">
                {onlyFavorites
                  ? 'روی آیکون قلب گوشه هر کارت در گالری بزنید تا اینجا ذخیره شود.'
                  : 'می‌توانید فیلترها را تغییر دهید یا تمام فیلترها را پاک کنید.'}
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#B89B62] px-6 py-2.5 text-xs font-semibold text-white"
              >
                نمایش همه کارت‌ها
              </button>
            </div>
          ) : (
            <div className={`grid ${mobileCols} gap-3 sm:grid-cols-2 sm:gap-4 ${desktopCols} md:gap-6`}>
              {displayedProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onSelect={onSelectProduct}
                  isLiked={likedIds.includes(product.id)}
                  onToggleLike={onToggleLike}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Slide-Over Filters */}
      {mobileFiltersOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-[#3B2E23]/45 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileFiltersOpen(false)}
        >
          <div
            className="h-full w-full max-w-sm overflow-y-auto rounded-r-3xl bg-[#FFFCF6] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-6 flex items-center justify-between border-b border-[#E8DCC8] pb-4">
              <h2 className="text-base font-bold text-[#3B2E23]">فیلترهای گالری</h2>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="بستن فیلترها"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#E8DCC8] bg-[#FFFFFF]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {filterForm}
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(false)}
              className="mt-6 flex min-h-[46px] w-full items-center justify-center rounded-xl bg-[#B89B62] text-sm font-semibold text-white shadow-[0_10px_24px_-10px_rgba(184,155,98,0.65)]"
            >
              مشاهده نتایج ({formatPersianNumber(displayedProducts.length)})
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
