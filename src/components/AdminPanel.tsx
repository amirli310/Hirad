import {
  Download,
  Edit3,
  Eye,
  LogOut,
  Plus,
  Printer,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import type {
  AdminDashboardStats,
  CategoryItem,
  Customer,
  Order,
  OrderStatus,
  Product,
  SiteSettings,
} from '../types.ts';
import { AdminArticlesTab } from './AdminArticlesTab.tsx';
import {
  ORDER_STATUS_LABELS,
  ORDER_STATUS_STYLES,
  formatPersianDate,
  formatPersianNumber,
  formatToman,
  toPersianDigits,
} from '../utils/format.ts';

interface AdminPanelProps {
  onDataUpdated: () => void;
  onToast: (type: 'success' | 'error', text: string) => void;
}

type AdminTab = 'dashboard' | 'products' | 'articles' | 'orders' | 'customers' | 'settings';

export function AdminPanel({ onDataUpdated, onToast }: AdminPanelProps) {
  // Keep admin token strictly in React memory (never localStorage/sessionStorage)
  const [token, setToken] = useState<string>('');
  const [authMode, setAuthMode] = useState<'loading' | 'setup' | 'login'>('loading');
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [tab, setTab] = useState<AdminTab>('dashboard');
  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [settings, setSettings] = useState<SiteSettings | null>(null);

  // Order filters & print
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('all');
  const [orderDateFrom, setOrderDateFrom] = useState('');
  const [orderDateTo, setOrderDateTo] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  // Customer search & detail
  const [customerSearch, setCustomerSearch] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);

  // Product editor state
  const [editingProductId, setEditingProductId] = useState<number | null>(null);
  const [prodFormOpen, setProdFormOpen] = useState(false);
  const [prodName, setProdName] = useState('');
  const [prodCode, setProdCode] = useState('');
  const [prodPrice, setProdPrice] = useState('');
  const [prodShape, setProdShape] = useState('عمودی');
  const [prodMaterial, setProdMaterial] = useState('مخملی');
  const [prodShortDesc, setProdShortDesc] = useState('');
  const [prodFullDesc, setProdFullDesc] = useState('');
  const [prodFeaturesText, setProdFeaturesText] = useState('');
  const [prodMinOrder, setProdMinOrder] = useState('50');
  const [prodStockCount, setProdStockCount] = useState('200');
  const [prodStockStatus, setProdStockStatus] = useState<'in_stock' | 'made_to_order' | 'out_of_stock'>('in_stock');
  const [prodIsActive, setProdIsActive] = useState(true);
  const [prodIsFeatured, setProdIsFeatured] = useState(false);
  const [prodIsNew, setProdIsNew] = useState(true);
  const [prodImages, setProdImages] = useState<string[]>([]);
  const [uploadingImage, setUploadingImage] = useState(false);

  // New category quick form
  const [newCatType, setNewCatType] = useState<'shape' | 'material'>('material');
  const [newCatName, setNewCatName] = useState('');

  // Batch upload by card code
  const [batchUploading, setBatchUploading] = useState(false);
  const [batchReplacePrimary, setBatchReplacePrimary] = useState(true);
  const [batchReport, setBatchReport] = useState<{
    matched: string[];
    unmatched: string[];
  } | null>(null);

  useEffect(() => {
    fetch('/api/admin/auth-status')
      .then((r) => r.json())
      .then((d: { mode?: string }) => {
        setAuthMode(d.mode === 'setup' ? 'setup' : 'login');
      })
      .catch(() => setAuthMode('login'));
  }, []);

  const authHeaders = useCallback(
    (extra?: Record<string, string>) => ({
      Authorization: `Bearer ${token}`,
      ...extra,
    }),
    [token]
  );

  const loadDashboard = useCallback(async () => {
    if (!token) return;
    const res = await fetch('/api/admin/dashboard', { headers: authHeaders() });
    if (res.status === 401) {
      setToken('');
      return;
    }
    if (res.ok) {
      const data = (await res.json()) as { stats: AdminDashboardStats };
      setStats(data.stats);
    }
  }, [token, authHeaders]);

  const loadProductsAndCategories = useCallback(async () => {
    if (!token) return;
    const [pRes, cRes] = await Promise.all([
      fetch('/api/admin/products', { headers: authHeaders() }),
      fetch('/api/categories'),
    ]);
    if (pRes.ok) {
      const d = (await pRes.json()) as { products: Product[] };
      setProducts(d.products);
    }
    if (cRes.ok) {
      const d = (await cRes.json()) as { categories: CategoryItem[] };
      setCategories(d.categories);
    }
  }, [token, authHeaders]);

  const loadOrders = useCallback(async () => {
    if (!token) return;
    const params = new URLSearchParams();
    if (orderSearch.trim()) params.set('q', orderSearch.trim());
    if (orderStatusFilter !== 'all') params.set('status', orderStatusFilter);
    if (orderDateFrom) params.set('dateFrom', orderDateFrom);
    if (orderDateTo) params.set('dateTo', orderDateTo);

    const res = await fetch(`/api/admin/orders?${params.toString()}`, { headers: authHeaders() });
    if (res.ok) {
      const d = (await res.json()) as { orders: Order[] };
      setOrders(d.orders);
    }
  }, [token, authHeaders, orderSearch, orderStatusFilter, orderDateFrom, orderDateTo]);

  const loadCustomers = useCallback(async () => {
    if (!token) return;
    const params = new URLSearchParams();
    if (customerSearch.trim()) params.set('q', customerSearch.trim());
    const res = await fetch(`/api/admin/customers?${params.toString()}`, { headers: authHeaders() });
    if (res.ok) {
      const d = (await res.json()) as { customers: Customer[] };
      setCustomers(d.customers);
    }
  }, [token, authHeaders, customerSearch]);

  const loadSettings = useCallback(async () => {
    if (!token) return;
    const res = await fetch('/api/admin/settings', { headers: authHeaders() });
    if (res.ok) {
      const d = (await res.json()) as { settings: SiteSettings };
      setSettings(d.settings);
    }
  }, [token, authHeaders]);

  useEffect(() => {
    if (!token) return;
    void loadDashboard();
    void loadProductsAndCategories();
    void loadOrders();
    void loadCustomers();
    void loadSettings();
  }, [token, loadDashboard, loadProductsAndCategories, loadOrders, loadCustomers, loadSettings]);

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (authMode === 'setup' && passwordInput !== confirmPasswordInput) {
      setAuthError('رمز عبور و تکرار آن یکسان نیستند.');
      return;
    }
    setAuthSubmitting(true);
    try {
      const endpoint = authMode === 'setup' ? '/api/admin/setup' : '/api/admin/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: passwordInput }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        throw new Error(data.error || 'ورود ناموفق بود.');
      }
      setToken(data.token);
      setPasswordInput('');
      setConfirmPasswordInput('');
      onToast('success', 'به پنل مدیریت گالری هیراد خوش آمدید.');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'خطای احراز هویت');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/admin/logout', { method: 'POST', headers: authHeaders() });
    } catch {
      // ignore
    }
    setToken('');
  };

  const openNewProductForm = () => {
    setEditingProductId(null);
    setProdName('');
    setProdCode('');
    setProdPrice('');
    setProdShape(categories.find((c) => c.type === 'shape')?.name || 'عمودی');
    setProdMaterial(categories.find((c) => c.type === 'material')?.name || 'مخملی');
    setProdShortDesc('');
    setProdFullDesc('');
    setProdFeaturesText('');
    setProdMinOrder('50');
    setProdStockCount('200');
    setProdStockStatus('in_stock');
    setProdIsActive(true);
    setProdIsFeatured(false);
    setProdIsNew(true);
    setProdImages([]);
    setProdFormOpen(true);
  };

  const openEditProductForm = (p: Product) => {
    setEditingProductId(p.id);
    setProdName(p.name);
    setProdCode(p.code);
    setProdPrice(String(p.price));
    setProdShape(p.shape);
    setProdMaterial(p.material);
    setProdShortDesc(p.shortDescription);
    setProdFullDesc(p.fullDescription);
    setProdFeaturesText(p.features.join('\n'));
    setProdMinOrder(String(p.minOrder));
    setProdStockCount(String(p.stockCount));
    setProdStockStatus(p.stockStatus);
    setProdIsActive(p.isActive);
    setProdIsFeatured(p.isFeatured);
    setProdIsNew(p.isNew);
    setProdImages(p.images);
    setProdFormOpen(true);
  };

  const handleImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploadingImage(true);
    try {
      for (const file of Array.from(files)) {
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = () => reject(new Error('خطا در خواندن فایل'));
          reader.readAsDataURL(file);
        });
        const res = await fetch('/api/admin/upload', {
          method: 'POST',
          headers: authHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({ dataUrl }),
        });
        const d = (await res.json()) as { url?: string; error?: string };
        if (!res.ok || !d.url) throw new Error(d.error || 'خطا در بارگذاری تصویر');
        setProdImages((prev) => [...prev, d.url!]);
      }
      onToast('success', 'تصاویر با موفقیت بارگذاری شدند.');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'خطا در آپلود تصویر');
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleSaveProduct = async (e: FormEvent) => {
    e.preventDefault();
    const payload = {
      name: prodName.trim(),
      code: prodCode.trim(),
      price: Number(prodPrice),
      shape: prodShape,
      material: prodMaterial,
      shortDescription: prodShortDesc.trim(),
      fullDescription: prodFullDesc.trim(),
      features: prodFeaturesText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      minOrder: Number(prodMinOrder) || 50,
      stockCount: Number(prodStockCount) || 0,
      stockStatus: prodStockStatus,
      isActive: prodIsActive,
      isFeatured: prodIsFeatured,
      isNew: prodIsNew,
      images: prodImages,
    };

    const url = editingProductId ? `/api/admin/products/${editingProductId}` : '/api/admin/products';
    const method = editingProductId ? 'PUT' : 'POST';

    const res = await fetch(url, {
      method,
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload),
    });
    const d = (await res.json()) as { error?: string };
    if (!res.ok) {
      onToast('error', d.error || 'خطا در ذخیره محصول');
      return;
    }

    setProdFormOpen(false);
    await loadProductsAndCategories();
    await loadDashboard();
    onDataUpdated();
    onToast('success', editingProductId ? 'محصول با موفقیت ویرایش شد.' : 'محصول جدید اضافه شد.');
  };

  const handleDeleteProduct = async (id: number) => {
    const res = await fetch(`/api/admin/products/${id}`, {
      method: 'DELETE',
      headers: authHeaders(),
    });
    if (res.ok) {
      await loadProductsAndCategories();
      await loadDashboard();
      onDataUpdated();
      onToast('success', 'محصول حذف شد.');
    }
  };

  const handleAddCategory = async (e: FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    const res = await fetch('/api/admin/categories', {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ type: newCatType, name: newCatName.trim() }),
    });
    const d = (await res.json()) as { error?: string };
    if (!res.ok) {
      onToast('error', d.error || 'خطا در افزودن دسته‌بندی');
      return;
    }
    setNewCatName('');
    await loadProductsAndCategories();
    onDataUpdated();
    onToast('success', 'دسته‌بندی جدید اضافه شد.');
  };

  const handleDeleteCategory = async (id: number) => {
    const res = await fetch(`/api/admin/categories/${id}`, {
      method: 'DELETE',
      headers: authHeaders(),
    });
    if (res.ok) {
      await loadProductsAndCategories();
      onDataUpdated();
      onToast('success', 'دسته‌بندی حذف شد.');
    }
  };

  const handleUpdateOrderStatus = async (orderId: number, status: OrderStatus) => {
    const res = await fetch(`/api/admin/orders/${orderId}/status`, {
      method: 'PATCH',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      await loadOrders();
      await loadDashboard();
      if (selectedOrder?.id === orderId) {
        const updated = (await res.json()) as { order: Order };
        setSelectedOrder(updated.order);
      }
      onToast('success', 'وضعیت سفارش به‌روزرسانی شد.');
    }
  };

  const handleDeleteOrder = async (orderId: number) => {
    const res = await fetch(`/api/admin/orders/${orderId}`, {
      method: 'DELETE',
      headers: authHeaders(),
    });
    if (res.ok) {
      if (selectedOrder?.id === orderId) setSelectedOrder(null);
      await loadOrders();
      await loadDashboard();
      onToast('success', 'سفارش حذف شد.');
    }
  };

  const handleExportCsv = async () => {
    const res = await fetch('/api/admin/orders/export', { headers: authHeaders() });
    if (!res.ok) {
      onToast('error', 'خطا در تهیه خروجی اکسل');
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'hirad-orders.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    const res = await fetch('/api/admin/settings', {
      method: 'PUT',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(settings),
    });
    const d = (await res.json()) as { settings?: SiteSettings; message?: string; error?: string };
    if (!res.ok) {
      onToast('error', d.error || 'خطا در ذخیره تنظیمات');
      return;
    }
    if (d.settings) setSettings(d.settings);
    onDataUpdated();
    onToast('success', d.message || 'تنظیمات ذخیره شد.');
  };

  // Unauthenticated gate (Setup claim or Login)
  if (!token) {
    return (
      <section className="mx-auto max-w-md px-5 py-16">
        <div className="rounded-3xl border border-[#E8DCC8] bg-[#FFFCF6] p-8 hirad-card-shadow">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[#E8DCC8] bg-[#FFFFFF] text-[#B89B62] shadow-[0_6px_18px_-10px_rgba(109,88,68,0.28)]">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h1 className="mt-5 text-center text-xl font-extrabold text-[#3B2E23]">
            {authMode === 'setup' ? 'راه‌اندازی اولیه رمز عبور مدیر' : 'ورود به پنل مدیریت هیراد'}
          </h1>
          <p className="mt-2 text-center text-xs leading-6 text-[#6D5844]">
            {authMode === 'setup'
              ? 'برای محافظت از پنل مدیریت، یک رمز عبور اختصاصی (حداقل ۶ کاراکتر) تعیین کنید.'
              : 'برای مدیریت محصولات، سفارش‌ها و تنظیمات گالری، رمز عبور مدیریت را وارد کنید.'}
          </p>

          {authError && (
            <div className="mt-4 rounded-xl border border-[#EAD0CF] bg-[#FAF0F0] p-3 text-xs text-[#8E3E3B]">
              {authError}
            </div>
          )}

          <form onSubmit={handleAuthSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="adm-pass" className="block text-xs font-semibold text-[#3B2E23]">
                رمز عبور مدیریت
              </label>
              <input
                id="adm-pass"
                type="password"
                required
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                className="hirad-soft-input mt-1.5 min-h-[46px] w-full rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-3.5 text-sm"
              />
            </div>

            {authMode === 'setup' && (
              <div>
                <label htmlFor="adm-pass-confirm" className="block text-xs font-semibold text-[#3B2E23]">
                  تکرار رمز عبور
                </label>
                <input
                  id="adm-pass-confirm"
                  type="password"
                  required
                  value={confirmPasswordInput}
                  onChange={(e) => setConfirmPasswordInput(e.target.value)}
                  className="hirad-soft-input mt-1.5 min-h-[46px] w-full rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-3.5 text-sm"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={authSubmitting || authMode === 'loading'}
              className="flex min-h-[46px] w-full items-center justify-center rounded-xl bg-[#B89B62] text-sm font-semibold text-white shadow-[0_10px_24px_-12px_rgba(109,88,68,0.55)] transition-all hover:bg-[#a38751] active:scale-[0.99] disabled:opacity-60"
            >
              {authSubmitting
                ? 'در حال بررسی...'
                : authMode === 'setup'
                ? 'ثبت رمز عبور و ورود'
                : 'ورود به پنل مدیریت'}
            </button>
          </form>
        </div>
      </section>
    );
  }

  const shapeCats = categories.filter((c) => c.type === 'shape');
  const materialCats = categories.filter((c) => c.type === 'material');
  const maxDailyCount = Math.max(1, ...(stats?.dailyOrders.map((d) => d.count) ?? [1]));

  return (
    <section className="mx-auto max-w-[1280px] px-5 py-8 lg:px-8">
      {/* Admin Top Bar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-4 border-b border-[#E8DCC8] pb-5">
        <div>
          <p className="text-xs font-semibold text-[#B89B62]">مدیریت یکپارچه گالری</p>
          <h1 className="mt-1 text-2xl font-extrabold text-[#3B2E23]">پنل مدیریت گالری هیراد</h1>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-4 text-xs font-semibold text-[#6D5844] transition-all hover:border-[#B89B62] hover:text-[#3B2E23]"
        >
          <LogOut className="h-4 w-4" />
          <span>خروج از پنل</span>
        </button>
      </div>

      {/* Admin Tabs */}
      <div className="no-print mt-5 flex flex-wrap gap-2 border-b border-[#E8DCC8] pb-4">
        {(
          [
            { id: 'dashboard', label: 'داشبورد' },
            { id: 'products', label: 'مدیریت محصولات' },
            { id: 'articles', label: 'مقالات و سئو' },
            { id: 'orders', label: 'مدیریت سفارش‌ها' },
            { id: 'customers', label: 'مدیریت مشتریان' },
            { id: 'settings', label: 'تنظیمات سایت و اطلاع‌رسانی' },
          ] as Array<{ id: AdminTab; label: string }>
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`min-h-[42px] rounded-xl border px-4 py-2 text-xs font-semibold whitespace-nowrap transition-all ${
              tab === item.id
                ? 'border-[#B89B62] bg-[#B89B62] text-white shadow-[0_8px_20px_-10px_rgba(109,88,68,0.5)]'
                : 'border-[#E8DCC8] bg-[#FFFCF6] text-[#6D5844] hover:border-[#B89B62] hover:bg-[#FFFFFF] hover:text-[#3B2E23]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* TAB 1: DASHBOARD */}
      {tab === 'dashboard' && stats && (
        <div className="mt-6 space-y-8">
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4 lg:grid-cols-7">
            {[
              { label: 'کل محصولات', val: formatPersianNumber(stats.totalProducts) },
              { label: 'محصولات فعال', val: formatPersianNumber(stats.activeProducts) },
              { label: 'سفارش‌های جدید', val: formatPersianNumber(stats.newOrders) },
              { label: 'در انتظار و آماده‌سازی', val: formatPersianNumber(stats.pendingOrders) },
              { label: 'تعداد مشتریان', val: formatPersianNumber(stats.totalCustomers) },
              { label: 'سفارش تکمیل‌شده', val: formatPersianNumber(stats.completedOrders) },
              { label: 'مجموع مبلغ تخمینی', val: formatToman(stats.totalEstimatedRevenue) },
            ].map((kpi, idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-[#E8DCC8] bg-[#FFFCF6] p-4 hirad-card-shadow transition-transform hover:-translate-y-0.5"
              >
                <p className="text-[11px] text-[#6D5844]">{kpi.label}</p>
                <p className="mt-2 text-base font-extrabold text-[#3B2E23] tabular-nums">{kpi.val}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Orders Chart */}
            <div className="rounded-3xl border border-[#E8DCC8] bg-[#FFFFFF] p-6 hirad-card-shadow lg:col-span-7">
              <h2 className="text-sm font-bold text-[#3B2E23]">نمودار سفارش‌های ۷ روز اخیر</h2>
              <div className="mt-6 flex h-44 items-end gap-3 border-b border-[#E8DCC8] pb-2">
                {stats.dailyOrders.map((day, idx) => {
                  const pct = Math.max(8, Math.round((day.count / maxDailyCount) * 100));
                  return (
                    <div key={idx} className="flex flex-1 flex-col items-center justify-end gap-2 h-full">
                      <span className="text-[11px] font-semibold text-[#3B2E23] tabular-nums">
                        {formatPersianNumber(day.count)}
                      </span>
                      <div
                        style={{ height: `${pct}%` }}
                        className="w-full max-w-[40px] rounded-t-lg bg-[#B89B62]/85 transition-all hover:bg-[#B89B62]"
                      />
                      <span className="text-[10px] text-[#6D5844] whitespace-nowrap">{day.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Notification Logs */}
            <div className="rounded-3xl border border-[#E8DCC8] bg-[#FFFFFF] p-6 hirad-card-shadow lg:col-span-5">
              <h2 className="text-sm font-bold text-[#3B2E23]">گزارش ارسال ایمیل و پیامک</h2>
              <div className="mt-4 max-h-56 space-y-2.5 overflow-y-auto pl-1">
                {stats.recentLogs.length === 0 ? (
                  <p className="text-xs text-[#6D5844]">هنوز گزارشی ثبت نشده است.</p>
                ) : (
                  stats.recentLogs.map((log) => (
                    <div
                      key={log.id}
                      className="rounded-2xl border border-[#E8DCC8] bg-[#FFFCF6] p-3.5 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#3B2E23]">
                          {log.channel === 'email' ? 'ایمیل' : 'پیامک'} · {log.trackingCode}
                        </span>
                        <span
                          className={
                            log.status === 'sent'
                              ? 'text-[#345C45]'
                              : log.status === 'failed'
                              ? 'text-[#8E3E3B]'
                              : 'text-[#8C6A2E]'
                          }
                        >
                          {log.status === 'sent'
                            ? 'ارسال موفق'
                            : log.status === 'failed'
                            ? 'خطا در ارسال'
                            : 'در انتظار تنظیمات'}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] leading-5 text-[#6D5844]">{log.message}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Recent Orders */}
          <div className="rounded-3xl border border-[#E8DCC8] bg-[#FFFFFF] p-6 hirad-card-shadow">
            <h2 className="text-sm font-bold text-[#3B2E23]">آخرین سفارش‌های ثبت‌شده</h2>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead>
                  <tr className="border-b border-[#E8DCC8] text-[#6D5844]">
                    <th className="py-3 pl-3">کد پیگیری</th>
                    <th className="py-3 pl-3">عروس و داماد</th>
                    <th className="py-3 pl-3">کارت دعوت</th>
                    <th className="py-3 pl-3">تعداد</th>
                    <th className="py-3 pl-3">مبلغ تخمینی</th>
                    <th className="py-3">وضعیت</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8DCC8]/70">
                  {stats.recentOrders.map((o) => (
                    <tr key={o.id} className="transition-colors hover:bg-[#FFFCF6]">
                      <td className="py-3 pl-3 font-semibold tabular-nums">{o.trackingCode}</td>
                      <td className="py-3 pl-3">
                        {o.groomName} و {o.brideName}
                      </td>
                      <td className="py-3 pl-3">{o.productName}</td>
                      <td className="py-3 pl-3 tabular-nums">{formatPersianNumber(o.quantity)}</td>
                      <td className="py-3 pl-3 tabular-nums">{formatToman(o.totalPrice)}</td>
                      <td className="py-3">
                        <span className={`inline-block rounded-lg border px-2.5 py-1 text-[11px] ${ORDER_STATUS_STYLES[o.status]}`}>
                          {ORDER_STATUS_LABELS[o.status]}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PRODUCTS & CATEGORIES */}
      {tab === 'products' && (
        <div className="mt-6 space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-base font-bold text-[#3B2E23]">
              فهرست کارت‌های دعوت ({formatPersianNumber(products.length)} مدل)
            </h2>
            <button
              type="button"
              onClick={openNewProductForm}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#B89B62] px-5 text-xs font-semibold text-white shadow-[0_8px_22px_-12px_rgba(109,88,68,0.55)] transition-all hover:bg-[#a38751] active:scale-[0.98]"
            >
              <Plus className="h-4 w-4" />
              <span>افزودن کارت جدید</span>
            </button>
          </div>

          {/* Batch Upload Images by Card Code */}
          <div className="rounded-3xl border border-[#E8DCC8] bg-[#FFFCF6] p-5 hirad-card-shadow">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-bold text-[#3B2E23]">
                  آپلود دسته‌ای عکس بر اساس کد کارت
                </h3>
                <p className="mt-1 text-xs leading-6 text-[#6D5844]">
                  اسم هر عکس را برابر کد کارت بگذارید (مثلاً <code>1101.jpg</code> یا برای عکس دوم <code>1101-2.webp</code>)؛ همزمان چند عکس را انتخاب کنید تا خودکار به کارت مربوطه وصل شوند.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex items-center gap-2 text-xs text-[#6D5844]">
                  <input
                    type="checkbox"
                    checked={batchReplacePrimary}
                    onChange={(e) => setBatchReplacePrimary(e.target.checked)}
                  />
                  <span>به‌عنوان عکس اصلی ثبت شود</span>
                </label>
                <label className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl bg-[#3B2E23] px-5 text-xs font-semibold text-white transition-all hover:bg-[#2a2018]">
                  <Upload className="h-4 w-4" />
                  <span>{batchUploading ? 'در حال آپلود...' : 'انتخاب دسته‌ای عکس‌ها'}</span>
                  <input
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp"
                    disabled={batchUploading}
                    onChange={async (e) => {
                      const files = Array.from(e.target.files ?? []);
                      if (files.length === 0) return;
                      setBatchUploading(true);
                      const matched: string[] = [];
                      const unmatched: string[] = [];
                      for (const file of files) {
                        try {
                          const dataUrl = await new Promise<string>((resolve, reject) => {
                            const reader = new FileReader();
                            reader.onload = () => resolve(String(reader.result));
                            reader.onerror = () => reject(new Error('read error'));
                            reader.readAsDataURL(file);
                          });
                          const res = await fetch('/api/admin/upload-by-code', {
                            method: 'POST',
                            headers: {
                              'Content-Type': 'application/json',
                              Authorization: `Bearer ${token}`,
                            },
                            body: JSON.stringify({
                              filename: file.name,
                              dataUrl,
                              replacePrimary: batchReplacePrimary,
                            }),
                          });
                          if (res.ok) {
                            matched.push(file.name);
                          } else {
                            unmatched.push(file.name);
                          }
                        } catch {
                          unmatched.push(file.name);
                        }
                      }
                      setBatchReport({ matched, unmatched });
                      setBatchUploading(false);
                      e.target.value = '';
                      if (matched.length > 0) {
                        onToast('success', `${matched.length} عکس با موفقیت به کارت‌های مربوطه متصل شد.`);
                        void loadProductsAndCategories();
                        onDataUpdated();
                      } else {
                        onToast('error', 'هیچ‌کدام از فایل‌ها با کد کارت‌های سایت تطابق نداشتند.');
                      }
                    }}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
            {batchReport && (
              <div className="mt-4 grid grid-cols-1 gap-3 border-t border-[#E8DCC8]/75 pt-4 text-xs md:grid-cols-2">
                <div className="rounded-xl bg-[#EAF4EE] p-3 text-[#345C45]">
                  <strong>تطابق‌یافته ({formatPersianNumber(batchReport.matched.length)}):</strong>{' '}
                  {batchReport.matched.length > 0 ? batchReport.matched.join('، ') : '—'}
                </div>
                <div className="rounded-xl bg-[#FAF0F0] p-3 text-[#8E3E3B]">
                  <strong>بدون تطابق ({formatPersianNumber(batchReport.unmatched.length)}):</strong>{' '}
                  {batchReport.unmatched.length > 0 ? batchReport.unmatched.join('، ') : '—'}
                </div>
              </div>
            )}
          </div>

          {prodFormOpen && (
            <form
              onSubmit={handleSaveProduct}
              className="space-y-5 rounded-3xl border border-[#B89B62]/60 bg-[#FFFCF6] p-6 hirad-card-shadow"
            >
              <div className="flex items-center justify-between border-b border-[#E8DCC8] pb-3">
                <h3 className="text-sm font-bold text-[#3B2E23]">
                  {editingProductId ? 'ویرایش مشخصات کارت' : 'ثبت کارت دعوت جدید'}
                </h3>
                <button
                  type="button"
                  onClick={() => setProdFormOpen(false)}
                  className="rounded-lg px-2.5 py-1 text-xs text-[#6D5844] hover:bg-[#FFFFFF] hover:text-[#3B2E23]"
                >
                  انصراف
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
                <div>
                  <label className="block text-xs font-semibold text-[#3B2E23]">نام کارت *</label>
                  <input
                    type="text"
                    required
                    value={prodName}
                    onChange={(e) => setProdName(e.target.value)}
                    className="hirad-soft-input mt-1.5 min-h-[42px] w-full rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-3 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#3B2E23]">کد محصول *</label>
                  <input
                    type="text"
                    required
                    value={prodCode}
                    onChange={(e) => setProdCode(e.target.value)}
                    placeholder="HRD-107"
                    className="hirad-soft-input mt-1.5 min-h-[42px] w-full rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-3 text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#3B2E23]">قیمت (تومان) *</label>
                  <input
                    type="number"
                    required
                    min={1000}
                    value={prodPrice}
                    onChange={(e) => setProdPrice(e.target.value)}
                    className="hirad-soft-input mt-1.5 min-h-[42px] w-full rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-3 text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#3B2E23]">حداقل سفارش</label>
                  <input
                    type="number"
                    min={1}
                    value={prodMinOrder}
                    onChange={(e) => setProdMinOrder(e.target.value)}
                    className="hirad-soft-input mt-1.5 min-h-[42px] w-full rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-3 text-xs tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
                <div>
                  <label className="block text-xs font-semibold text-[#3B2E23]">شکل کارت</label>
                  <select
                    value={prodShape}
                    onChange={(e) => setProdShape(e.target.value)}
                    className="hirad-soft-input mt-1.5 min-h-[42px] w-full rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-3 text-xs"
                  >
                    {shapeCats.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#3B2E23]">جنس کارت</label>
                  <select
                    value={prodMaterial}
                    onChange={(e) => setProdMaterial(e.target.value)}
                    className="hirad-soft-input mt-1.5 min-h-[42px] w-full rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-3 text-xs"
                  >
                    {materialCats.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#3B2E23]">وضعیت موجودی</label>
                  <select
                    value={prodStockStatus}
                    onChange={(e) =>
                      setProdStockStatus(e.target.value as 'in_stock' | 'made_to_order' | 'out_of_stock')
                    }
                    className="hirad-soft-input mt-1.5 min-h-[42px] w-full rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-3 text-xs"
                  >
                    <option value="in_stock">موجود</option>
                    <option value="made_to_order">تولید سفارشی</option>
                    <option value="out_of_stock">ناموجود</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#3B2E23]">تعداد موجودی انبار</label>
                  <input
                    type="number"
                    min={0}
                    value={prodStockCount}
                    onChange={(e) => setProdStockCount(e.target.value)}
                    className="hirad-soft-input mt-1.5 min-h-[42px] w-full rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-3 text-xs tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#3B2E23]">توضیحات کوتاه</label>
                  <textarea
                    rows={2}
                    value={prodShortDesc}
                    onChange={(e) => setProdShortDesc(e.target.value)}
                    className="hirad-soft-input mt-1.5 w-full rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] p-3 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#3B2E23]">
                    ویژگی‌های کارت (هر ویژگی در یک خط)
                  </label>
                  <textarea
                    rows={2}
                    value={prodFeaturesText}
                    onChange={(e) => setProdFeaturesText(e.target.value)}
                    className="hirad-soft-input mt-1.5 w-full rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] p-3 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#3B2E23]">توضیحات کامل</label>
                <textarea
                  rows={3}
                  value={prodFullDesc}
                  onChange={(e) => setProdFullDesc(e.target.value)}
                  className="hirad-soft-input mt-1.5 w-full rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] p-3 text-xs"
                />
              </div>

              {/* Multi-image upload */}
              <div>
                <label className="block text-xs font-semibold text-[#3B2E23]">تصاویر محصول</label>
                <div className="mt-2 flex flex-wrap items-center gap-3">
                  <label className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl border border-[#B89B62] bg-[#FFFFFF] px-4 text-xs font-semibold text-[#3B2E23] transition-colors hover:bg-[#F8F3E9]">
                    <Upload className="h-4 w-4 text-[#B89B62]" />
                    <span>{uploadingImage ? 'در حال آپلود...' : 'آپلود چند تصویر'}</span>
                    <input
                      type="file"
                      multiple
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                {prodImages.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-3">
                    {prodImages.map((img, i) => (
                      <div
                        key={i}
                        className="relative h-20 w-24 overflow-hidden rounded-xl border border-[#E8DCC8] bg-[#FFFFFF]"
                      >
                        <img
                          src={img}
                          alt={`تصویر ${i + 1}`}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => setProdImages((prev) => prev.filter((_, idx) => idx !== i))}
                          className="absolute left-1 top-1 rounded-md bg-[#3B2E23]/80 px-1.5 py-0.5 text-[10px] text-white"
                        >
                          حذف
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-6 text-xs text-[#3B2E23]">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={prodIsActive}
                    onChange={(e) => setProdIsActive(e.target.checked)}
                    className="accent-[#B89B62]"
                  />
                  <span>نمایش فعال در گالری</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={prodIsFeatured}
                    onChange={(e) => setProdIsFeatured(e.target.checked)}
                    className="accent-[#B89B62]"
                  />
                  <span>کارت ویژه و محبوب</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={prodIsNew}
                    onChange={(e) => setProdIsNew(e.target.checked)}
                    className="accent-[#B89B62]"
                  />
                  <span>جزو مدل‌های جدید</span>
                </label>
              </div>

              <button
                type="submit"
                className="min-h-[44px] rounded-xl bg-[#B89B62] px-7 text-xs font-semibold text-white shadow-[0_8px_22px_-12px_rgba(109,88,68,0.55)] transition-all hover:bg-[#a38751]"
              >
                {editingProductId ? 'ذخیره تغییرات کارت' : 'ثبت کارت جدید'}
              </button>
            </form>
          )}

          {/* Products Table */}
          <div className="overflow-x-auto rounded-3xl border border-[#E8DCC8] bg-[#FFFFFF] hirad-card-shadow">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-[#E8DCC8] bg-[#FFFCF6] text-[#6D5844]">
                  <th className="p-4">تصویر</th>
                  <th className="p-4">نام کارت و کد</th>
                  <th className="p-4">شکل / جنس</th>
                  <th className="p-4">قیمت (تومان)</th>
                  <th className="p-4">وضعیت</th>
                  <th className="p-4">عملیات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8DCC8]/70">
                {products.map((p) => (
                  <tr key={p.id} className="transition-colors hover:bg-[#FFFCF6]">
                    <td className="p-4">
                      {p.images[0] ? (
                        <img
                          src={p.images[0]}
                          alt={p.name}
                          referrerPolicy="no-referrer"
                          className="h-12 w-12 rounded-xl border border-[#E8DCC8] bg-[#F8F3E9] object-cover"
                        />
                      ) : (
                        <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#E8DCC8] bg-[#F8F3E9] text-[10px] font-semibold text-[#6D5844] tabular-nums">
                          {p.code}
                        </div>
                      )}
                    </td>
                    <td className="p-4">
                      <p className="font-semibold text-[#3B2E23]">{p.name}</p>
                      <p className="mt-0.5 text-[11px] text-[#6D5844] tabular-nums">{p.code}</p>
                    </td>
                    <td className="p-4 text-[#6D5844]">
                      {p.shape} · {p.material}
                    </td>
                    <td className="p-4 font-semibold tabular-nums">{formatToman(p.price)}</td>
                    <td className="p-4">
                      <span className={p.isActive ? 'text-[#345C45]' : 'text-[#8E3E3B]'}>
                        {p.isActive ? 'فعال' : 'غیرفعال'}
                      </span>
                      {' · '}
                      <span
                        className={
                          p.stockStatus === 'in_stock' && p.stockCount > 0
                            ? 'text-[#345C45]'
                            : 'text-[#8E3E3B]'
                        }
                      >
                        {p.stockStatus === 'in_stock' && p.stockCount > 0
                          ? 'موجود'
                          : p.stockStatus === 'made_to_order'
                            ? 'تولید سفارشی (مخفی)'
                            : 'ناموجود (مخفی)'}
                      </span>
                      {p.isFeatured ? ' · محبوب' : ''}
                    </td>
                    <td className="p-4">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditProductForm(p)}
                          aria-label="ویرایش"
                          className="rounded-lg border border-[#E8DCC8] p-2 text-[#3B2E23] transition-colors hover:border-[#B89B62] hover:bg-[#FFFCF6]"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(p.id)}
                          aria-label="حذف"
                          className="rounded-lg border border-[#EAD0CF] p-2 text-[#8E3E3B] transition-colors hover:bg-[#FAF0F0]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Categories Management */}
          <div className="rounded-3xl border border-[#E8DCC8] bg-[#FFFCF6] p-6 hirad-card-shadow">
            <h3 className="text-sm font-bold text-[#3B2E23]">مدیریت دسته‌بندی‌های شکل و جنس کارت</h3>
            <form onSubmit={handleAddCategory} className="mt-4 flex flex-wrap gap-3">
              <select
                value={newCatType}
                onChange={(e) => setNewCatType(e.target.value as 'shape' | 'material')}
                className="hirad-soft-input min-h-[42px] rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-3 text-xs"
              >
                <option value="material">جنس کارت</option>
                <option value="shape">شکل کارت</option>
              </select>
              <input
                type="text"
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="عنوان دسته‌بندی جدید (مثلاً چرم جیر)"
                className="hirad-soft-input min-h-[42px] flex-1 min-w-[200px] rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-3 text-xs"
              />
              <button
                type="submit"
                className="min-h-[42px] rounded-xl bg-[#B89B62] px-5 text-xs font-semibold text-white transition-colors hover:bg-[#a38751]"
              >
                افزودن دسته
              </button>
            </form>

            <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2">
              {categories.map((cat) => (
                <div
                  key={cat.id}
                  className="flex items-center justify-between rounded-2xl border border-[#E8DCC8] bg-[#FFFFFF] px-4 py-3 text-xs"
                >
                  <div>
                    <span className="font-semibold text-[#3B2E23]">{cat.name}</span>
                    <span className="mr-2 text-[#6D5844]">
                      ({cat.type === 'shape' ? 'شکل' : 'جنس'})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteCategory(cat.id)}
                    className="rounded-lg px-2 py-1 text-[#8E3E3B] hover:bg-[#FAF0F0]"
                  >
                    حذف
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: ORDERS */}
      {tab === 'orders' && (
        <div className="mt-6 space-y-6">
          <div className="no-print flex flex-wrap items-end justify-between gap-3 rounded-2xl border border-[#E8DCC8] bg-[#FFFCF6] p-4 hirad-card-shadow">
            <div className="flex flex-wrap items-end gap-3">
              <div>
                <label className="block text-[11px] text-[#6D5844]">جستجو</label>
                <div className="relative mt-1">
                  <Search className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6D5844]" />
                  <input
                    type="text"
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    placeholder="کد پیگیری، تلفن یا نام"
                    className="hirad-soft-input min-h-[40px] rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] pr-8 pl-3 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] text-[#6D5844]">وضعیت سفارش</label>
                <select
                  value={orderStatusFilter}
                  onChange={(e) => setOrderStatusFilter(e.target.value)}
                  className="hirad-soft-input mt-1 min-h-[40px] rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-3 text-xs"
                >
                  <option value="all">همه وضعیت‌ها</option>
                  {Object.entries(ORDER_STATUS_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] text-[#6D5844]">از تاریخ</label>
                <input
                  type="date"
                  value={orderDateFrom}
                  onChange={(e) => setOrderDateFrom(e.target.value)}
                  className="hirad-soft-input mt-1 min-h-[40px] rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-2.5 text-xs"
                />
              </div>

              <div>
                <label className="block text-[11px] text-[#6D5844]">تا تاریخ</label>
                <input
                  type="date"
                  value={orderDateTo}
                  onChange={(e) => setOrderDateTo(e.target.value)}
                  className="hirad-soft-input mt-1 min-h-[40px] rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-2.5 text-xs"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#B89B62] bg-[#FFFFFF] px-4 text-xs font-semibold text-[#3B2E23] transition-all hover:bg-[#B89B62] hover:text-white"
            >
              <Download className="h-4 w-4" />
              <span>خروجی اکسل (CSV)</span>
            </button>
          </div>

          <div className="no-print overflow-x-auto rounded-3xl border border-[#E8DCC8] bg-[#FFFFFF] hirad-card-shadow">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-[#E8DCC8] bg-[#FFFCF6] text-[#6D5844]">
                  <th className="p-4">کد پیگیری</th>
                  <th className="p-4">عروس و داماد / تلفن</th>
                  <th className="p-4">کارت و تعداد</th>
                  <th className="p-4">مبلغ تخمینی</th>
                  <th className="p-4">تغییر وضعیت</th>
                  <th className="p-4">عملیات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8DCC8]/70">
                {orders.map((o) => (
                  <tr key={o.id} className="transition-colors hover:bg-[#FFFCF6]">
                    <td className="p-4 font-bold tabular-nums">{o.trackingCode}</td>
                    <td className="p-4">
                      <p className="font-semibold text-[#3B2E23]">
                        {o.groomName} و {o.brideName}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#6D5844] tabular-nums">
                        {toPersianDigits(o.customerPhone)}
                      </p>
                    </td>
                    <td className="p-4">
                      <p>{o.productName}</p>
                      <p className="mt-0.5 text-[11px] text-[#6D5844] tabular-nums">
                        {formatPersianNumber(o.quantity)} عدد
                      </p>
                    </td>
                    <td className="p-4 font-semibold tabular-nums">{formatToman(o.totalPrice)}</td>
                    <td className="p-4">
                      <select
                        value={o.status}
                        onChange={(e) => handleUpdateOrderStatus(o.id, e.target.value as OrderStatus)}
                        className="hirad-soft-input min-h-[36px] rounded-xl border border-[#E8DCC8] bg-[#FFFCF6] px-2.5 text-xs"
                      >
                        {Object.entries(ORDER_STATUS_LABELS).map(([k, v]) => (
                          <option key={k} value={k}>
                            {v}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedOrder(o)}
                          aria-label="جزئیات و چاپ"
                          className="rounded-lg border border-[#E8DCC8] p-2 text-[#3B2E23] transition-colors hover:border-[#B89B62] hover:bg-[#FFFCF6]"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteOrder(o.id)}
                          aria-label="حذف سفارش"
                          className="rounded-lg border border-[#EAD0CF] p-2 text-[#8E3E3B] transition-colors hover:bg-[#FAF0F0]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {selectedOrder && (
            <div className="rounded-3xl border border-[#B89B62]/60 bg-[#FFFFFF] p-6 hirad-card-shadow">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E8DCC8] pb-4">
                <div>
                  <h3 className="text-base font-bold text-[#3B2E23]">
                    برگه سفارش شماره {selectedOrder.trackingCode}
                  </h3>
                  <p className="mt-1 text-xs text-[#6D5844]">
                    تاریخ ثبت: {formatPersianDate(selectedOrder.createdAt)}
                  </p>
                </div>
                <div className="no-print flex gap-2">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#B89B62] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#a38751]"
                  >
                    <Printer className="h-4 w-4" />
                    <span>چاپ برگه سفارش</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedOrder(null)}
                    className="min-h-[40px] rounded-xl border border-[#E8DCC8] px-4 text-xs text-[#6D5844] transition-colors hover:border-[#B89B62] hover:text-[#3B2E23]"
                  >
                    بستن
                  </button>
                </div>
              </div>

              <dl className="mt-5 grid grid-cols-1 gap-4 text-xs sm:grid-cols-3">
                <div>
                  <dt className="text-[#6D5844]">مدل کارت و کد</dt>
                  <dd className="mt-1 font-semibold text-[#3B2E23]">
                    {selectedOrder.productName} ({selectedOrder.productCode})
                  </dd>
                </div>
                <div>
                  <dt className="text-[#6D5844]">تعداد و قیمت واحد</dt>
                  <dd className="mt-1 font-semibold text-[#3B2E23] tabular-nums">
                    {formatPersianNumber(selectedOrder.quantity)} عدد × {formatToman(selectedOrder.unitPrice)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#6D5844]">مبلغ کل تخمینی</dt>
                  <dd className="mt-1 font-bold text-[#B89B62] tabular-nums">
                    {formatToman(selectedOrder.totalPrice)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#6D5844]">نام داماد و عروس</dt>
                  <dd className="mt-1 font-semibold text-[#3B2E23]">
                    {selectedOrder.groomName} و {selectedOrder.brideName}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#6D5844]">شماره تماس مشتری</dt>
                  <dd className="mt-1 font-semibold text-[#3B2E23] tabular-nums">
                    {toPersianDigits(selectedOrder.customerPhone)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#6D5844]">تاریخ و ساعت مجلس</dt>
                  <dd className="mt-1 font-semibold text-[#3B2E23] tabular-nums">
                    {toPersianDigits(selectedOrder.eventDate)} · {toPersianDigits(selectedOrder.eventTime)}
                  </dd>
                </div>
                <div className="sm:col-span-3">
                  <dt className="text-[#6D5844]">مکان برگزاری مجلس</dt>
                  <dd className="mt-1 font-semibold text-[#3B2E23]">{selectedOrder.venue}</dd>
                </div>
                {(selectedOrder.noChildren || selectedOrder.rsvpNotice) && (
                  <div className="sm:col-span-3">
                    <dt className="text-[#6D5844]">گزینه‌های اضافی چاپ روی کارت</dt>
                    <dd className="mt-1.5 flex flex-wrap gap-2">
                      {selectedOrder.noChildren && (
                        <span className="rounded-lg border border-[#E8DCC8] bg-[#F8F3E9] px-2.5 py-1 text-[11px] font-semibold text-[#3B2E23]">
                          ورود کودکان ممنوع
                        </span>
                      )}
                      {selectedOrder.rsvpNotice && (
                        <span className="rounded-lg border border-[#E8DCC8] bg-[#F8F3E9] px-2.5 py-1 text-[11px] font-semibold text-[#3B2E23] tabular-nums">
                          اطلاع‌رسانی عدم حضور تا ۳ روز قبل
                          {selectedOrder.rsvpPhone ? ` · شماره چاپ: ${toPersianDigits(selectedOrder.rsvpPhone)}` : ''}
                        </span>
                      )}
                    </dd>
                  </div>
                )}
                {selectedOrder.notes && (
                  <div className="sm:col-span-3">
                    <dt className="text-[#6D5844]">توضیحات مشتری</dt>
                    <dd className="mt-1 text-[#3B2E23]">{selectedOrder.notes}</dd>
                  </div>
                )}
              </dl>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: CUSTOMERS */}
      {tab === 'customers' && (
        <div className="mt-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-base font-bold text-[#3B2E23]">فهرست مشتریان گالری</h2>
            <div className="relative">
              <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6D5844]" />
              <input
                type="text"
                value={customerSearch}
                onChange={(e) => setCustomerSearch(e.target.value)}
                placeholder="جستجو با شماره تلفن یا نام..."
                className="hirad-soft-input min-h-[42px] w-64 rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] pr-9 pl-3 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="overflow-x-auto rounded-3xl border border-[#E8DCC8] bg-[#FFFFFF] hirad-card-shadow lg:col-span-7">
              <table className="w-full text-right text-xs">
                <thead>
                  <tr className="border-b border-[#E8DCC8] bg-[#FFFCF6] text-[#6D5844]">
                    <th className="p-4">شماره همراه</th>
                    <th className="p-4">نام ثبت‌شده</th>
                    <th className="p-4">تعداد سفارش</th>
                    <th className="p-4">تاریخچه</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8DCC8]/70">
                  {customers.map((c) => (
                    <tr key={c.id} className="transition-colors hover:bg-[#FFFCF6]">
                      <td className="p-4 font-semibold tabular-nums">{toPersianDigits(c.phone)}</td>
                      <td className="p-4">{c.primaryName}</td>
                      <td className="p-4 tabular-nums">{formatPersianNumber(c.orderCount ?? 0)} سفارش</td>
                      <td className="p-4">
                        <button
                          type="button"
                          onClick={() => setSelectedCustomer(c)}
                          className="font-semibold text-[#B89B62] hover:underline"
                        >
                          مشاهده پرونده
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="rounded-3xl border border-[#E8DCC8] bg-[#FFFCF6] p-6 hirad-card-shadow lg:col-span-5">
              {selectedCustomer ? (
                <div>
                  <h3 className="text-sm font-bold text-[#3B2E23]">{selectedCustomer.primaryName}</h3>
                  <p className="mt-1 text-xs text-[#6D5844] tabular-nums">
                    شماره تماس: {toPersianDigits(selectedCustomer.phone)} · مجموع برآورد خرید:{' '}
                    {formatToman(selectedCustomer.totalEstimatedSpend ?? 0)}
                  </p>
                  <div className="mt-4 space-y-2.5">
                    {(selectedCustomer.orders ?? []).map((ord) => (
                      <div key={ord.id} className="rounded-2xl border border-[#E8DCC8] bg-[#FFFFFF] p-3.5 text-xs">
                        <div className="flex justify-between font-semibold">
                          <span className="tabular-nums">{ord.trackingCode}</span>
                          <span>{ORDER_STATUS_LABELS[ord.status]}</span>
                        </div>
                        <p className="mt-1 text-[#6D5844]">
                          {ord.productName} · {formatPersianNumber(ord.quantity)} عدد ·{' '}
                          {formatToman(ord.totalPrice)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="text-xs leading-6 text-[#6D5844]">
                  یک مشتری را از جدول انتخاب کنید تا تاریخچه کامل سفارش‌های او نمایش داده شود.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: SETTINGS */}
      {tab === 'settings' && settings && (
        <form onSubmit={handleSaveSettings} className="mt-6 space-y-6">
          <div className="rounded-3xl border border-[#E8DCC8] bg-[#FFFCF6] p-6 hirad-card-shadow">
            <h2 className="border-b border-[#E8DCC8] pb-3 text-sm font-bold text-[#3B2E23]">
              اطلاعات عمومی و نمایش گالری
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-[#3B2E23]">نام سایت</label>
                <input
                  type="text"
                  value={settings.siteName}
                  onChange={(e) => setSettings({ ...settings, siteName: e.target.value })}
                  className="hirad-soft-input mt-1.5 min-h-[42px] w-full rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-3 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#3B2E23]">متن لوگو</label>
                <input
                  type="text"
                  value={settings.logoText}
                  onChange={(e) => setSettings({ ...settings, logoText: e.target.value })}
                  className="hirad-soft-input mt-1.5 min-h-[42px] w-full rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-3 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#3B2E23]">تلفن گالری</label>
                <input
                  type="text"
                  value={settings.galleryPhone}
                  onChange={(e) => setSettings({ ...settings, galleryPhone: e.target.value })}
                  className="hirad-soft-input mt-1.5 min-h-[42px] w-full rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-3 text-xs tabular-nums"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-[#3B2E23]">آدرس گالری</label>
                <input
                  type="text"
                  value={settings.galleryAddress}
                  onChange={(e) => setSettings({ ...settings, galleryAddress: e.target.value })}
                  className="hirad-soft-input mt-1.5 min-h-[42px] w-full rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-3 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#3B2E23]">ساعات کاری</label>
                <input
                  type="text"
                  value={settings.workingHours}
                  onChange={(e) => setSettings({ ...settings, workingHours: e.target.value })}
                  className="hirad-soft-input mt-1.5 min-h-[42px] w-full rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-3 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#3B2E23]">تعداد ستون در دسکتاپ</label>
                <select
                  value={settings.gridColumnsDesktop}
                  onChange={(e) =>
                    setSettings({ ...settings, gridColumnsDesktop: Number(e.target.value) === 4 ? 4 : 3 })
                  }
                  className="hirad-soft-input mt-1.5 min-h-[42px] w-full rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-3 text-xs"
                >
                  <option value={3}>۳ ستون</option>
                  <option value={4}>۴ ستون</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#3B2E23]">تعداد ستون در موبایل</label>
                <select
                  value={settings.gridColumnsMobile}
                  onChange={(e) =>
                    setSettings({ ...settings, gridColumnsMobile: Number(e.target.value) === 1 ? 1 : 2 })
                  }
                  className="hirad-soft-input mt-1.5 min-h-[42px] w-full rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-3 text-xs"
                >
                  <option value={2}>۲ ستون</option>
                  <option value={1}>۱ ستون</option>
                </select>
              </div>
            </div>
          </div>

          <div className="rounded-3xl border border-[#E8DCC8] bg-[#FFFCF6] p-6 hirad-card-shadow">
            <h2 className="border-b border-[#E8DCC8] pb-3 text-sm font-bold text-[#3B2E23]">
              متن‌های صفحه اصلی و شبکه‌های اجتماعی
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#3B2E23]">عنوان اصلی (Hero)</label>
                <input
                  type="text"
                  value={settings.heroTitle}
                  onChange={(e) => setSettings({ ...settings, heroTitle: e.target.value })}
                  className="hirad-soft-input mt-1.5 min-h-[42px] w-full rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-3 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#3B2E23]">زیرعنوان صفحه اصلی</label>
                <input
                  type="text"
                  value={settings.heroSubtitle}
                  onChange={(e) => setSettings({ ...settings, heroSubtitle: e.target.value })}
                  className="hirad-soft-input mt-1.5 min-h-[42px] w-full rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-3 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#3B2E23]">نشانی اینستاگرام</label>
                <input
                  type="url"
                  value={settings.instagramUrl}
                  onChange={(e) => setSettings({ ...settings, instagramUrl: e.target.value })}
                  className="hirad-soft-input mt-1.5 min-h-[42px] w-full rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-3 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#3B2E23]">نشانی تلگرام</label>
                <input
                  type="url"
                  value={settings.telegramUrl}
                  onChange={(e) => setSettings({ ...settings, telegramUrl: e.target.value })}
                  className="hirad-soft-input mt-1.5 min-h-[42px] w-full rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-3 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#3B2E23]">لینک پیوی شخصی روبیکا (دکمه شناور چت)</label>
                <input
                  type="url"
                  value={settings.rubikaUrl}
                  onChange={(e) => setSettings({ ...settings, rubikaUrl: e.target.value })}
                  placeholder="https://rubika.ir/your_id"
                  dir="ltr"
                  className="hirad-soft-input mt-1.5 min-h-[42px] w-full rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-3 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#3B2E23]">لینک پیوی شخصی ایتا (دکمه شناور چت)</label>
                <input
                  type="url"
                  value={settings.eitaaUrl}
                  onChange={(e) => setSettings({ ...settings, eitaaUrl: e.target.value })}
                  placeholder="https://eitaa.com/your_id"
                  dir="ltr"
                  className="hirad-soft-input mt-1.5 min-h-[42px] w-full rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-3 text-xs"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-[#3B2E23]">متن معرفی کوتاه</label>
                <textarea
                  rows={2}
                  value={settings.aboutShort}
                  onChange={(e) => setSettings({ ...settings, aboutShort: e.target.value })}
                  className="hirad-soft-input mt-1.5 w-full rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] p-3 text-xs"
                />
              </div>
            </div>
          </div>

          <div className="rounded-3xl border border-[#E8DCC8] bg-[#FFFCF6] p-6 hirad-card-shadow">
            <h2 className="border-b border-[#E8DCC8] pb-3 text-sm font-bold text-[#3B2E23]">
              تنظیمات ایمیل (SMTP) و سرویس پیامک مدیر
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-[#3B2E23]">ایمیل جیمیل مقصد مدیر</label>
                <input
                  type="email"
                  value={settings.adminNotifyEmail}
                  onChange={(e) => setSettings({ ...settings, adminNotifyEmail: e.target.value })}
                  placeholder="hirad.gallery@gmail.com"
                  className="hirad-soft-input mt-1.5 min-h-[42px] w-full rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-3 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#3B2E23]">سرور SMTP</label>
                <input
                  type="text"
                  value={settings.smtpHost}
                  onChange={(e) => setSettings({ ...settings, smtpHost: e.target.value })}
                  className="hirad-soft-input mt-1.5 min-h-[42px] w-full rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-3 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#3B2E23]">پورت SMTP</label>
                <input
                  type="number"
                  value={settings.smtpPort}
                  onChange={(e) => setSettings({ ...settings, smtpPort: Number(e.target.value) })}
                  className="hirad-soft-input mt-1.5 min-h-[42px] w-full rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-3 text-xs tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#3B2E23]">نام کاربری SMTP</label>
                <input
                  type="text"
                  value={settings.smtpUser}
                  onChange={(e) => setSettings({ ...settings, smtpUser: e.target.value })}
                  className="hirad-soft-input mt-1.5 min-h-[42px] w-full rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-3 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#3B2E23]">رمز عبور برنامه (App Password)</label>
                <input
                  type="password"
                  value={settings.smtpPass}
                  onChange={(e) => setSettings({ ...settings, smtpPass: e.target.value })}
                  className="hirad-soft-input mt-1.5 min-h-[42px] w-full rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-3 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#3B2E23]">شماره مدیر برای دریافت پیامک</label>
                <input
                  type="tel"
                  value={settings.adminNotifyPhone}
                  onChange={(e) => setSettings({ ...settings, adminNotifyPhone: e.target.value })}
                  placeholder="۰۹۱۲۳۴۵۶۷۸۹"
                  className="hirad-soft-input mt-1.5 min-h-[42px] w-full rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-3 text-xs tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#3B2E23]">سرویس‌دهنده پیامک</label>
                <select
                  value={settings.smsProvider}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      smsProvider: e.target.value as SiteSettings['smsProvider'],
                    })
                  }
                  className="hirad-soft-input mt-1.5 min-h-[42px] w-full rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-3 text-xs"
                >
                  <option value="kavenegar">کاوه‌نگار</option>
                  <option value="smsir">اس‌ام‌اس آی‌آر</option>
                  <option value="melipayamak">ملی‌پیامک</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#3B2E23]">کلید وب‌سرویس پیامک</label>
                <input
                  type="password"
                  value={settings.smsApiKey}
                  onChange={(e) => setSettings({ ...settings, smsApiKey: e.target.value })}
                  className="hirad-soft-input mt-1.5 min-h-[42px] w-full rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-3 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#3B2E23]">شماره خط ارسال‌کننده</label>
                <input
                  type="text"
                  value={settings.smsSenderNumber}
                  onChange={(e) => setSettings({ ...settings, smsSenderNumber: e.target.value })}
                  className="hirad-soft-input mt-1.5 min-h-[42px] w-full rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-3 text-xs tabular-nums"
                />
              </div>
            </div>
          </div>

          <div className="rounded-3xl border border-[#E8DCC8] bg-[#FFFCF6] p-6 hirad-card-shadow">
            <h2 className="border-b border-[#E8DCC8] pb-3 text-sm font-bold text-[#3B2E23]">
              اتصال هوش مصنوعی برای تولید مقالات سئو (OpenAI-Compatible API)
            </h2>
            <p className="mt-2 text-xs leading-6 text-[#6D5844]">
              کلید API فقط در سمت سرور ذخیره می‌شود و هر سرویس سازگار با استاندارد OpenAI (مانند OpenAI، OpenRouter، AvalAI یا GapGPT) پشتیبانی می‌شود.
            </p>
            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-[#3B2E23]">Base URL (حتماً با https://)</label>
                <input
                  type="url"
                  dir="ltr"
                  value={settings.aiBaseUrl}
                  onChange={(e) => setSettings({ ...settings, aiBaseUrl: e.target.value })}
                  placeholder="https://api.openai.com/v1"
                  className="hirad-soft-input mt-1.5 min-h-[42px] w-full rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-3 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#3B2E23]">نام مدل</label>
                <input
                  type="text"
                  dir="ltr"
                  value={settings.aiModel}
                  onChange={(e) => setSettings({ ...settings, aiModel: e.target.value })}
                  placeholder="gpt-4o-mini"
                  className="hirad-soft-input mt-1.5 min-h-[42px] w-full rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-3 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#3B2E23]">API Key هوش مصنوعی</label>
                <input
                  type="password"
                  dir="ltr"
                  value={settings.aiApiKey}
                  onChange={(e) => setSettings({ ...settings, aiApiKey: e.target.value })}
                  placeholder="sk-..."
                  className="hirad-soft-input mt-1.5 min-h-[42px] w-full rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-3 text-xs"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            className="min-h-[46px] rounded-xl bg-[#B89B62] px-8 text-sm font-semibold text-white shadow-[0_10px_24px_-12px_rgba(109,88,68,0.55)] transition-all hover:bg-[#a38751] active:scale-[0.99]"
          >
            ذخیره تمام تنظیمات
          </button>
        </form>
      )}

      {tab === 'articles' && (
        <div className="mt-6">
          <AdminArticlesTab
            token={token}
            onToast={onToast}
            hasAiApiKey={Boolean(settings?.hasAiApiKey)}
            onGoToSettings={() => setTab('settings')}
          />
        </div>
      )}
    </section>
  );
}
