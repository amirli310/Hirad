import type { OrderStatus, Product } from '../types.ts';

export function toPersianDigits(input: string | number): string {
  const digits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  return String(input).replace(/\d/g, (d) => digits[Number(d)]);
}

export function normalizeDigits(input: string): string {
  const persian = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  const arabic = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  let out = String(input ?? '');
  for (let i = 0; i < 10; i++) {
    out = out.replaceAll(persian[i], String(i)).replaceAll(arabic[i], String(i));
  }
  return out;
}

export function formatToman(amount: number): string {
  return `${new Intl.NumberFormat('fa-IR').format(amount)} تومان`;
}

export function formatPersianNumber(value: number): string {
  return new Intl.NumberFormat('fa-IR').format(value);
}

export function formatPersianDate(isoString: string): string {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return new Intl.DateTimeFormat('fa-IR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(date);
}

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: 'در انتظار تأیید',
  confirmed: 'تأیید شده',
  preparing: 'در حال آماده‌سازی',
  ready: 'آماده تحویل',
  delivered: 'تحویل داده شده',
  cancelled: 'لغو شده',
};

export const ORDER_STATUS_STYLES: Record<OrderStatus, string> = {
  pending: 'text-[#8C6A2E] bg-[#F8F3E9] border-[#E8DCC8]',
  confirmed: 'text-[#4F6248] bg-[#F1F5EE] border-[#D7E2D0]',
  preparing: 'text-[#6D5844] bg-[#F4ECE0] border-[#DFD0B8]',
  ready: 'text-[#3F596E] bg-[#EEF4F8] border-[#CFE0EC]',
  delivered: 'text-[#345C45] bg-[#EAF4EE] border-[#C6E1D1]',
  cancelled: 'text-[#8E3E3B] bg-[#FAF0F0] border-[#EAD0CF]',
};

export function getStockLabel(status: Product['stockStatus']): string {
  if (status === 'in_stock') return 'موجود و آماده سفارش';
  if (status === 'made_to_order') return 'تولید سفارشی';
  return 'ناموجود موقت';
}
