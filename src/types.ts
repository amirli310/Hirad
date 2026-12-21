export type CardShape = string;
export type CardMaterial = string;

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'preparing'
  | 'ready'
  | 'delivered'
  | 'cancelled';

export interface CategoryItem {
  id: number;
  type: 'shape' | 'material';
  slug: string;
  name: string;
  description: string;
  sortOrder: number;
}

export interface Product {
  id: number;
  name: string;
  code: string;
  price: number;
  shape: CardShape;
  material: CardMaterial;
  shortDescription: string;
  fullDescription: string;
  features: string[];
  minOrder: number;
  stockStatus: 'in_stock' | 'made_to_order' | 'out_of_stock';
  stockCount: number;
  isActive: boolean;
  isFeatured: boolean;
  isNew: boolean;
  images: string[];
  createdAt: string;
}

export interface Order {
  id: number;
  trackingCode: string;
  customerId: number;
  productId: number;
  productName: string;
  productCode: string;
  unitPrice: number;
  quantity: number;
  totalPrice: number;
  customerPhone: string;
  groomName: string;
  brideName: string;
  venue: string;
  eventDate: string;
  eventTime: string;
  notes?: string;
  noChildren?: boolean;
  rsvpNotice?: boolean;
  rsvpPhone?: string;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Customer {
  id: number;
  phone: string;
  primaryName: string;
  createdAt: string;
  orderCount?: number;
  totalEstimatedSpend?: number;
  orders?: Order[];
  favoriteProductIds?: number[];
}

export interface CustomerAuthState {
  authenticated: boolean;
  customer: {
    phone: string;
    primaryName: string;
    totalOrders?: number;
  } | null;
  orders: Order[];
  favoriteProductIds: number[];
}

export interface NotificationLog {
  id: number;
  orderId: number;
  trackingCode: string;
  channel: 'email' | 'sms';
  recipient: string;
  status: 'sent' | 'failed' | 'skipped';
  message: string;
  createdAt: string;
}

export interface ContactMessage {
  id: number;
  name: string;
  phone: string;
  subject: string;
  message: string;
  createdAt: string;
}

export interface Article {
  id: number;
  title: string;
  slug: string;
  category: string;
  metaDescription: string;
  keywords: string;
  excerpt: string;
  content: string;
  coverImage: string;
  readingMinutes: number;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SiteSettings {
  siteName: string;
  logoText: string;
  logoUrl: string;
  galleryPhone: string;
  galleryAddress: string;
  workingHours: string;
  heroTitle: string;
  heroSubtitle: string;
  heroCtaText: string;
  aboutShort: string;
  aboutFull: string;
  gridColumnsDesktop: 3 | 4;
  gridColumnsMobile: 1 | 2;
  instagramUrl: string;
  telegramUrl: string;
  rubikaUrl: string;
  eitaaUrl: string;
  whatsappNumber: string;
  adminNotifyPhone: string;
  adminNotifyEmail: string;
  smtpHost: string;
  smtpPort: number;
  smtpUser: string;
  smtpPass: string;
  smtpSecure: boolean;
  smsProvider: 'kavenegar' | 'melipayamak' | 'smsir' | 'custom';
  smsApiKey: string;
  smsSenderNumber: string;
  smsPatternCode: string;
  aiBaseUrl: string;
  aiModel: string;
  aiApiKey: string;
  hasAiApiKey?: boolean;
}

export interface AdminDashboardStats {
  totalProducts: number;
  activeProducts: number;
  newOrders: number;
  pendingOrders: number;
  totalCustomers: number;
  completedOrders: number;
  totalEstimatedRevenue: number;
  statusCounts: Record<OrderStatus, number>;
  dailyOrders: Array<{ label: string; count: number; total: number }>;
  recentOrders: Order[];
  recentLogs: NotificationLog[];
}

export type AppRoute =
  | 'home'
  | 'gallery'
  | 'categories'
  | 'product'
  | 'order'
  | 'my-orders'
  | 'tracking'
  | 'about'
  | 'contact'
  | 'articles'
  | 'terms'
  | 'admin'
  | 'not-found';
