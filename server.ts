import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import tls from 'node:tls';
import dns from 'node:dns/promises';
import express, { type NextFunction, type Request, type Response } from 'express';
import type {
  AdminDashboardStats,
  Article,
  CategoryItem,
  ContactMessage,
  Customer,
  NotificationLog,
  Order,
  OrderStatus,
  Product,
  SiteSettings,
} from './src/types.ts';

const PORT = Number(process.env.PORT) || 3000;
const ROOT_DIR = process.cwd();
const DATA_DIR = path.resolve(ROOT_DIR, 'data');
const DB_FILE = path.resolve(DATA_DIR, 'hirad-db.json');
const UPLOADS_DIR = path.resolve(ROOT_DIR, 'uploads');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

interface AdminCredential {
  salt: string;
  hash: string;
  claimedAt: string;
}

interface CustomerSessionRecord {
  tokenHash: string;
  customerId: number;
  phone: string;
  expiresAt: number;
}

interface DatabaseSchema {
  adminCredential: AdminCredential | null;
  categories: CategoryItem[];
  products: Product[];
  customers: Customer[];
  orders: Order[];
  notificationLogs: NotificationLog[];
  contactMessages: ContactMessage[];
  articles: Article[];
  customerSessions: CustomerSessionRecord[];
  settings: SiteSettings;
  counters: {
    category: number;
    product: number;
    customer: number;
    order: number;
    log: number;
    contact: number;
    article: number;
  };
}

const VALID_STATUSES: OrderStatus[] = [
  'pending',
  'confirmed',
  'preparing',
  'ready',
  'delivered',
  'cancelled',
];

function createInitialData(): DatabaseSchema {
  const now = new Date().toISOString();
  const yesterday = new Date(Date.now() - 86400000).toISOString();
  const twoDaysAgo = new Date(Date.now() - 2 * 86400000).toISOString();

  return {
    adminCredential: null,
    categories: [
      {
        id: 1,
        type: 'shape',
        slug: 'مربعی',
        name: 'مربعی',
        description: 'کارت‌های متقارن و کلاسیک با ابعاد مربعی و قاب‌بندی متوازن',
        sortOrder: 1,
      },
      {
        id: 2,
        type: 'shape',
        slug: 'افقی',
        name: 'افقی',
        description: 'طراحی کشیده و چشم‌نواز مناسب متن‌های دو زبانه و تایپوگرافی مدرن',
        sortOrder: 2,
      },
      {
        id: 3,
        type: 'shape',
        slug: 'عمودی',
        name: 'عمودی',
        description: 'فرم اصیل و تشریفاتی مناسب قاب‌های اسلیمی و مهر موم طلایی',
        sortOrder: 3,
      },
      {
        id: 4,
        type: 'material',
        slug: 'مخملی',
        name: 'مخملی',
        description: 'روکش مخمل لطیف با بافت لوکس، حاشیه طلاکوب و حس لمس بی‌نظیر',
        sortOrder: 1,
      },
      {
        id: 5,
        type: 'material',
        slug: 'کاغذی تک‌لایه',
        name: 'کاغذی تک‌لایه',
        description: 'مقوای کتان یا صدفی ضخیم دست‌ساز با چاپ برجسته و لبه طبیعی',
        sortOrder: 2,
      },
      {
        id: 6,
        type: 'material',
        slug: 'کاغذی چندلایه',
        name: 'کاغذی چندلایه',
        description: 'ساختار چندلایه همراه با کاغذ پوستی، پاکت جیبی و روبان ابریشمی',
        sortOrder: 3,
      },
    ],
    products: [
      {
        id: 1,
        name: 'مجموعه مخملی آوا و مهر',
        code: 'HRD-101',
        price: 85000,
        shape: 'عمودی',
        material: 'مخملی',
        shortDescription: 'کارت دعوت عمودی با روکش مخمل بژ، قاب هندسی طلاکوب و مهر موم مرواریدی',
        fullDescription:
          'مدل آوا و مهر از محبوب‌ترین طراحی‌های اختصاصی گالری هیراد است که با ترکیب مخمل لطیف اروپایی و کاغذ کتان کرم روشن تولید می‌شود. حاشیه هندسی آن با فویل طلایی مات داغ‌کوب شده و با روبان ابریشمی و مهر موم اختصاصی تکمیل می‌گردد.',
        features: [
          'مقوای داخلی کتان ۳۵۰ گرم کرم روشن',
          'روکش مخمل لطیف با رنگ‌بندی شامپاینی و بژ',
          'طلاکوب برجسته حرارتی با فویل مات ایتالیایی',
          'همراه با پاکت هم‌رنگ و مهر موم دست‌ساز',
        ],
        minOrder: 50,
        stockStatus: 'in_stock',
        stockCount: 450,
        isActive: true,
        isFeatured: true,
        isNew: true,
        images: [
          '/src/assets/images/card_velvet_gold_arch_1796808585589.jpg',
          '/src/assets/images/hero_hirad_wedding_suite_1796808585828.jpg',
        ],
        createdAt: now,
      },
      {
        id: 2,
        name: 'کارت کتان دست‌ساز زرین‌نقش',
        code: 'HRD-102',
        price: 68000,
        shape: 'مربعی',
        material: 'کاغذی تک‌لایه',
        shortDescription: 'کاغذ کتان دست‌ساز لبه دکلد با نقوش طلایی ظریف و پاکت مهرموم‌دار',
        fullDescription:
          'طراحی مربعی زرین‌نقش بر پایه کاغذ کتان ۱۰۰٪ پنبه با لبه‌های طبیعی دست‌ساز خلق شده است. چاپ برجسته لترپرس در کنار نقوش کلاسیک گوشه‌ها، اصالت و سادگی لوکس را برای مراسم‌های عقد و عروسی به ارمغان می‌آورد.',
        features: [
          'کاغذ کتان پنبه ۴۰۰ گرم با لبه دکلد طبیعی',
          'چاپ گود و برجسته لترپرس بدون رنگ',
          'حاشیه طلاکوب ظریف با جزئیات اسلیمی',
          'پاکت مربع دست‌ساز با مهر موم برنجی',
        ],
        minOrder: 50,
        stockStatus: 'in_stock',
        stockCount: 600,
        isActive: true,
        isFeatured: true,
        isNew: true,
        images: [
          '/src/assets/images/card_square_cotton_foil_1796808585828.jpg',
          '/src/assets/images/card_pocket_keepsake_beige_1796808587114.jpg',
        ],
        createdAt: now,
      },
      {
        id: 3,
        name: 'مدل چندلایه مهتاب و ابریشم',
        code: 'HRD-103',
        price: 92000,
        shape: 'افقی',
        material: 'کاغذی چندلایه',
        shortDescription: 'ترکیب کاغذ شنی چندلایه، کاغذ پوستی شفاف و روبان ابریشمی طلایی مات',
        fullDescription:
          'مدل مهتاب و ابریشم با ساختار سه لایه و فرم افقی مدرن طراحی شده است. لایه رویی از کاغذ پوستی نیمه‌شفاف روی کارت اصلی قرار گرفته و با روبان ابریشمی دست‌گره‌خورده در جای خود ثابت می‌شود.',
        features: [
          'ساختار سه‌لایه با ضخامت مجموع ۷۰۰ گرم',
          'جلد کاغذ پوستی مات با شفافیت لطیف',
          'روبان ابریشمی طلایی مات دست‌دوز',
          'مناسب چاپ نستعلیق و تایپوگرافی مدرن',
        ],
        minOrder: 40,
        stockStatus: 'in_stock',
        stockCount: 320,
        isActive: true,
        isFeatured: true,
        isNew: false,
        images: [
          '/src/assets/images/card_horizontal_layered_vellum_1796808586229.jpg',
          '/src/assets/images/hero_hirad_wedding_suite_1796808585828.jpg',
        ],
        createdAt: yesterday,
      },
      {
        id: 4,
        name: 'کارت سلطنتی عاج و برگ طلا',
        code: 'HRD-104',
        price: 78000,
        shape: 'عمودی',
        material: 'کاغذی تک‌لایه',
        shortDescription: 'کارت عمودی صدفی شیری با حاشیه برگ‌های طلاکوب و پاکت مهر برنجی',
        fullDescription:
          'کارت عاج و برگ طلا با الهام از باغ‌های ایرانی، دارای کادر ظریف برگ و شاخه‌های طلاکوب بر روی مقوای صدفی شیری رنگ است. درخشش ملایم کاغذ صدفی در نور، جلوه‌ای اشرافی به دعوت‌نامه می‌بخشد.',
        features: [
          'مقوای صدفی ممتاز ۳۲۰ گرم وارداتی',
          'حاشیه کامل برگ و گل طلاکوب مات',
          'پاکت عمودی آستردار با لیبل طلایی',
          'مهر موم برنجی با طرح مونوگرام اختصاصی',
        ],
        minOrder: 50,
        stockStatus: 'in_stock',
        stockCount: 500,
        isActive: true,
        isFeatured: false,
        isNew: true,
        images: [
          '/src/assets/images/card_vertical_royal_ivory_1796808587501.jpg',
          '/src/assets/images/card_velvet_gold_arch_1796808585589.jpg',
        ],
        createdAt: yesterday,
      },
      {
        id: 5,
        name: 'ست پاکت‌دار تشریفاتی ارغوان',
        code: 'HRD-105',
        price: 115000,
        shape: 'عمودی',
        material: 'کاغذی چندلایه',
        shortDescription: 'فولدر جیبی چندکارت با نشان مونوگرام طلاکوب، کارت اصلی و کارت یادبود',
        fullDescription:
          'مجموعه تشریفاتی ارغوان یک بسته کامل چندکارت درون پاکت جیبی بژ گرم است که شامل کارت اصلی دعوت، کارت اطلاعات تالار و کارت پاسخ‌گویی است. کمربند کاغذی با مونوگرام برجسته طلاکوب، بسته را با ظرافت می‌بندد.',
        features: [
          'شامل ۳ کارت مکمل درون فولدر جیبی بژ',
          'کمربند اختصاصی با نشان مونوگرام عروس و داماد',
          'کاغذ بافت‌دار اروپایی با ماندگاری بالا',
          'امکان سفارشی‌سازی رنگ روبان و فویل',
        ],
        minOrder: 30,
        stockStatus: 'made_to_order',
        stockCount: 150,
        isActive: true,
        isFeatured: true,
        isNew: false,
        images: [
          '/src/assets/images/card_pocket_keepsake_beige_1796808587114.jpg',
          '/src/assets/images/card_vertical_royal_ivory_1796808587501.jpg',
        ],
        createdAt: twoDaysAgo,
      },
      {
        id: 6,
        name: 'مجموعه کلاسیک یاسمین',
        code: 'HRD-106',
        price: 98000,
        shape: 'افقی',
        material: 'مخملی',
        shortDescription: 'کارت افقی کرم با نوار مخملی شامپاینی، مهر موم گیاهی و پاکت طلایی',
        fullDescription:
          'مجموعه کلاسیک یاسمین با ترکیب نوار مخملی شامپاینی، کاغذ کتان دست‌ساز و پاکت با آستر ورق طلای ملایم طراحی شده است. انتخابی بی‌نقص برای زوج‌هایی که به دنبال تلفیق اصالت کلاسیک و ظرافت مدرن هستند.',
        features: [
          'نوار مخمل پهن شامپاینی با مهر موم مرکزی',
          'پاکت با آستر داخلی متالیک طلایی مات',
          'کاغذ کتان ضخیم با چاپ برجسته طلایی',
          'کارت راهنمای مسیر و ساعت مراسم',
        ],
        minOrder: 50,
        stockStatus: 'in_stock',
        stockCount: 280,
        isActive: true,
        isFeatured: false,
        isNew: true,
        images: [
          '/src/assets/images/hero_hirad_wedding_suite_1796808585828.jpg',
          '/src/assets/images/card_horizontal_layered_vellum_1796808586229.jpg',
        ],
        createdAt: twoDaysAgo,
      },
    ],
    customers: [
      {
        id: 1,
        phone: '09123456789',
        primaryName: 'امیرحسین راد و سارا کاظمی',
        createdAt: twoDaysAgo,
      },
      {
        id: 2,
        phone: '09129876543',
        primaryName: 'پویا شریفی و نگار فرهادی',
        createdAt: yesterday,
      },
    ],
    orders: [
      {
        id: 1,
        trackingCode: 'HRD-482190',
        customerId: 1,
        productId: 1,
        productName: 'مجموعه مخملی آوا و مهر',
        productCode: 'HRD-101',
        unitPrice: 85000,
        quantity: 120,
        totalPrice: 10200000,
        customerPhone: '09123456789',
        groomName: 'امیرحسین راد',
        brideName: 'سارا کاظمی',
        venue: 'باغ تالار رویال فرشته، تهران',
        eventDate: '1405/07/18',
        eventTime: '19:30',
        status: 'confirmed',
        createdAt: twoDaysAgo,
        updatedAt: yesterday,
      },
      {
        id: 2,
        trackingCode: 'HRD-619304',
        customerId: 2,
        productId: 3,
        productName: 'مدل چندلایه مهتاب و ابریشم',
        productCode: 'HRD-103',
        unitPrice: 92000,
        quantity: 80,
        totalPrice: 7360000,
        customerPhone: '09129876543',
        groomName: 'پویا شریفی',
        brideName: 'نگار فرهادی',
        venue: 'عمارت باغ نیاوران، تهران',
        eventDate: '1405/08/02',
        eventTime: '20:00',
        status: 'pending',
        createdAt: yesterday,
        updatedAt: yesterday,
      },
    ],
    notificationLogs: [
      {
        id: 1,
        orderId: 2,
        trackingCode: 'HRD-619304',
        channel: 'email',
        recipient: 'info@hirad-gallery.ir',
        status: 'skipped',
        message: 'تنظیمات SMTP در پنل مدیریت تکمیل نشده است؛ سفارش با موفقیت در سیستم ذخیره شد.',
        createdAt: yesterday,
      },
      {
        id: 2,
        orderId: 2,
        trackingCode: 'HRD-619304',
        channel: 'sms',
        recipient: '09120000000',
        status: 'skipped',
        message: 'کلید وب‌سرویس پیامکی تنظیم نشده است؛ سفارش با موفقیت در سیستم ذخیره شد.',
        createdAt: yesterday,
      },
    ],
    contactMessages: [],
    articles: createSeedArticles(now),
    customerSessions: [],
    settings: {
      siteName: 'گالری کارت دعوت عروسی هیراد',
      logoText: 'هیراد',
      logoUrl: '',
      galleryPhone: '۰۲۱-۲۲۴۵۸۹۱۰',
      galleryAddress: 'تهران، خیابان فرشته، مجتمع تجاری سام سنتر، طبقه دوم، واحد ۲۰۴',
      workingHours: 'همه‌روزه از ساعت ۱۰:۰۰ تا ۲۰:۳۰ (پنج‌شنبه‌ها تا ۱۸:۰۰)',
      heroTitle: 'زیبایی آغاز یک زندگی مشترک',
      heroSubtitle: 'انتخابی خاص برای خاص‌ترین روز زندگی شما',
      heroCtaText: 'مشاهده گالری کارت‌ها',
      aboutShort:
        'گالری کارت دعوت عروسی هیراد با الهام از هنر اصیل ایرانی و استانداردهای چاپ مدرن، مجموعه‌ای کم‌نظیر از کارت‌های مخملی، کتان دست‌ساز و چندلایه را برای آغاز ماندگارترین خاطره زندگی شما طراحی و تولید می‌کند.',
      aboutFull:
        'در گالری هیراد باور داریم کارت دعوت عروسی، نخستین پیام عشق و شکوه جشن شما به مهمانان گرامی است. از انتخاب کاغذهای کتان دست‌ساز و مخمل‌های لطیف تا داغ‌کوب فویل طلایی مات و مهر موم‌های دست‌ساز، تمام جزئیات با وسواس هنری و دقت چاپ بالا اجرا می‌شوند تا هر دعوت‌نامه همچون یک یادگار ارزشمند باقی بماند.',
      gridColumnsDesktop: 3,
      gridColumnsMobile: 2,
      instagramUrl: 'https://instagram.com/hirad.cards',
      telegramUrl: 'https://t.me/hirad_cards',
      rubikaUrl: '',
      eitaaUrl: '',
      whatsappNumber: '09120000000',
      adminNotifyPhone: '',
      adminNotifyEmail: '',
      smtpHost: 'smtp.gmail.com',
      smtpPort: 587,
      smtpUser: '',
      smtpPass: '',
      smtpSecure: false,
      smsProvider: 'kavenegar',
      smsApiKey: '',
      smsSenderNumber: '',
      smsPatternCode: '',
      aiBaseUrl: 'https://api.openai.com/v1',
      aiModel: 'gpt-4o-mini',
      aiApiKey: '',
    },
    counters: {
      category: 6,
      product: 6,
      customer: 2,
      order: 2,
      log: 2,
      contact: 0,
      article: 2,
    },
  };
}

function createSeedArticles(now: string): Article[] {
  return [
    {
      id: 1,
      title: 'راهنمای کامل انتخاب کارت دعوت عروسی مخملی، طلقی و گراف',
      slug: 'guide-to-choosing-wedding-card-material',
      category: 'راهنمای خرید',
      metaDescription:
        'مقایسه کامل جنس کارت دعوت عروسی مخملی، طلقی، کالکی، گراف و فانتزی برای انتخاب بهترین مدل متناسب با بودجه و سبک مراسم شما.',
      keywords: 'کارت دعوت عروسی, کارت عروسی مخملی, کارت عروسی طلقی, راهنمای خرید کارت عروسی',
      excerpt:
        'آشنایی با تفاوت بافت، دوام و جلوه کارت‌های مخملی، طلقی، کالکی و گراف کمک می‌کند سریع‌تر بهترین مدل را متناسب با تم عروسی خود انتخاب کنید.',
      content: `انتخاب کارت دعوت عروسی نخستین تصویری است که مهمانان از حال‌وهوای جشن شما دریافت می‌کنند. در ادامه پرطرفدارترین جنس‌های موجود را با هم مقایسه می‌کنیم.

## کارت دعوت مخملی
کارت‌های مخملی با لمس لطیف و ظاهر لوکس، بهترین گزینه برای مراسم‌های رسمی، کلاسیک و پاییزی یا زمستانی هستند. ترکیب مخمل سبز، سورمه‌ای یا زرشکی با طلاکوب جلوه‌ای ماندگار می‌سازد.

## کارت دعوت طلقی و کالکی
اگر به دنبال سبکی مدرن، مینیمال و متفاوت هستید، کارت‌های طلقی و کاغذ کالکی (پوستی) انتخابی درخشان برای جشن‌های بهاری و تابستانی به شمار می‌روند.

## کارت دعوت گراف و فانتزی
- گزینه اقتصادی و شیک برای تیراژهای بالا
- بافت ظریف کاغذ و رنگ‌پذیری عالی در چاپ
- هماهنگی آسان با تم‌های کرم، آبرنگی و سبز ملایم

## نکته مهم پیش از سفارش
همیشه پیش از ثبت نهایی، ۱۰ تا ۱۵ کارت بیشتر از لیست دقیق دعوتی‌ها در نظر بگیرید تا برای مهمانان لحظه آخری یا یادگاری خودتان رزرو داشته باشید.`,
      coverImage: '',
      readingMinutes: 4,
      isPublished: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 2,
      title: 'چگونه تعداد دقیق کارت دعوت عروسی را محاسبه کنیم؟',
      slug: 'how-to-calculate-wedding-card-quantity',
      category: 'برنامه‌ریزی مراسم',
      metaDescription:
        'فرمول ساده و کاربردی محاسبه تعداد کارت دعوت عروسی بر اساس لیست مهمانان خانوادگی، مجردی و تعداد رزرو اضافه برای چاپ.',
      keywords: 'محاسبه تعداد کارت عروسی, تیراژ کارت دعوت, سفارش کارت عروسی',
      excerpt:
        'برخلاف تصور رایج، تعداد کارت دعوت برابر با تعداد مهمانان نیست! با این روش ساده بدون کم‌آمدن یا هزینه اضافه سفارش بدهید.',
      content: `یکی از رایج‌ترین اشتباهات زوج‌ها هنگام سفارش کارت عروسی، در نظر گرفتن یک کارت برای هر نفر است. در حالی که کارت دعوت بر اساس «خانواده یا واحد دعوت» حساب می‌شود.

## فرمول ساده محاسبه
- تعداد خانواده‌ها را یک کارت حساب کنید
- مهمانان مجرد مستقل را جداگانه بشمارید
- در پایان ۱۰ تا ۱۵ درصد رزرو اضافه در نظر بگیرید

## چک‌لیست نهایی قبل از چاپ
پیش از تأیید نهایی طرح چاپی، حتماً این موارد را دو بار بررسی کنید:
- املای دقیق نام و نام خانوادگی عروس و داماد
- روز هفته، تاریخ دقیق شمسی و ساعت پذیرایی
- نام تالار یا باغ و آدرس کامل
- در صورت نیاز، درج گزینه ورود کودکان ممنوع یا شماره اطلاع‌رسانی عدم حضور`,
      coverImage: '',
      readingMinutes: 3,
      isPublished: true,
      createdAt: now,
      updatedAt: now,
    },
  ];
}

function loadDb(): DatabaseSchema {
  if (!fs.existsSync(DB_FILE)) {
    const initial = createInitialData();
    fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2), 'utf-8');
    return initial;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
    const now = new Date().toISOString();
    const articles = Array.isArray(parsed.articles) ? parsed.articles : createSeedArticles(now);
    const counters = {
      category: parsed.counters?.category ?? 6,
      product: parsed.counters?.product ?? 6,
      customer: parsed.counters?.customer ?? 0,
      order: parsed.counters?.order ?? 0,
      log: parsed.counters?.log ?? 0,
      contact: parsed.counters?.contact ?? 0,
      article:
        parsed.counters?.article ??
        Math.max(0, ...articles.map((a) => a.id)),
    };
    const settings = {
      ...(createInitialData().settings),
      ...(parsed.settings ?? {}),
      rubikaUrl: parsed.settings?.rubikaUrl ?? '',
      eitaaUrl: parsed.settings?.eitaaUrl ?? '',
      aiBaseUrl: parsed.settings?.aiBaseUrl ?? 'https://api.openai.com/v1',
      aiModel: parsed.settings?.aiModel ?? 'gpt-4o-mini',
      aiApiKey: parsed.settings?.aiApiKey ?? '',
    };
    return {
      adminCredential: parsed.adminCredential ?? null,
      categories: parsed.categories ?? [],
      products: parsed.products ?? [],
      customers: parsed.customers ?? [],
      orders: parsed.orders ?? [],
      notificationLogs: parsed.notificationLogs ?? [],
      contactMessages: parsed.contactMessages ?? [],
      articles,
      customerSessions: Array.isArray(parsed.customerSessions) ? parsed.customerSessions : [],
      settings,
      counters,
    };
  } catch {
    const initial = createInitialData();
    fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2), 'utf-8');
    return initial;
  }
}

function saveDb(db: DatabaseSchema): void {
  const tempPath = `${DB_FILE}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(db, null, 2), 'utf-8');
  fs.renameSync(tempPath, DB_FILE);
}

let db = loadDb();

// In-memory admin session store
const adminTokens = new Map<string, { expiresAt: number }>();
const TOKEN_TTL_MS = 12 * 60 * 60 * 1000;
const CUSTOMER_COOKIE_NAME = 'hirad_cust';
const CUSTOMER_SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

function hashSessionToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

function parseCookies(req: Request): Record<string, string> {
  const header = req.headers.cookie ?? '';
  const out: Record<string, string> = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) out[k] = decodeURIComponent(v);
  }
  return out;
}

function isSameOriginMutation(req: Request): boolean {
  const origin = req.headers.origin;
  if (!origin) return true;
  try {
    const originHost = new URL(origin).host.toLowerCase();
    const host = String(req.get('x-forwarded-host') || req.get('host') || '').toLowerCase();
    return Boolean(host) && originHost === host;
  } catch {
    return false;
  }
}

function issueCustomerSession(req: Request, res: Response, customer: Customer): void {
  const rawToken = crypto.randomBytes(24).toString('hex');
  const tokenHash = hashSessionToken(rawToken);
  const now = Date.now();
  db.customerSessions = db.customerSessions.filter((s) => s.expiresAt > now);
  db.customerSessions.push({
    tokenHash,
    customerId: customer.id,
    phone: customer.phone,
    expiresAt: now + CUSTOMER_SESSION_TTL_MS,
  });
  saveDb(db);

  const isHttps = req.secure || req.get('x-forwarded-proto') === 'https';
  const attrs = [
    `${CUSTOMER_COOKIE_NAME}=${encodeURIComponent(rawToken)}`,
    'Path=/',
    `Max-Age=${Math.floor(CUSTOMER_SESSION_TTL_MS / 1000)}`,
    'HttpOnly',
  ];
  if (isHttps) {
    attrs.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    attrs.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', attrs.join('; '));
}

function clearCustomerCookie(req: Request, res: Response): void {
  const cookies = parseCookies(req);
  const rawToken = cookies[CUSTOMER_COOKIE_NAME];
  if (rawToken) {
    const tokenHash = hashSessionToken(rawToken);
    db.customerSessions = db.customerSessions.filter((s) => s.tokenHash !== tokenHash);
    saveDb(db);
  }
  const isHttps = req.secure || req.get('x-forwarded-proto') === 'https';
  const attrs = [`${CUSTOMER_COOKIE_NAME}=`, 'Path=/', 'Max-Age=0', 'HttpOnly'];
  if (isHttps) {
    attrs.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    attrs.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', attrs.join('; '));
}

function getAuthenticatedCustomer(req: Request): Customer | null {
  const cookies = parseCookies(req);
  const rawToken = cookies[CUSTOMER_COOKIE_NAME];
  if (!rawToken) return null;
  const tokenHash = hashSessionToken(rawToken);
  const now = Date.now();
  const sess = db.customerSessions.find((s) => s.tokenHash === tokenHash && s.expiresAt > now);
  if (!sess) return null;
  return db.customers.find((c) => c.id === sess.customerId) ?? null;
}

function mergeCustomerFavorites(customer: Customer, incoming: unknown): number[] {
  const validIds = new Set(db.products.map((p) => p.id));
  const current = Array.isArray(customer.favoriteProductIds) ? customer.favoriteProductIds : [];
  const merged = new Set<number>(current.filter((id) => validIds.has(id)));
  if (Array.isArray(incoming)) {
    for (const item of incoming) {
      const id = Number(item);
      if (Number.isInteger(id) && validIds.has(id)) {
        merged.add(id);
      }
    }
  }
  customer.favoriteProductIds = Array.from(merged).slice(0, 200);
  return customer.favoriteProductIds;
}

function normalizeDigits(input: string): string {
  const persian = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  const arabic = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  let out = String(input ?? '');
  for (let i = 0; i < 10; i++) {
    out = out.replaceAll(persian[i], String(i)).replaceAll(arabic[i], String(i));
  }
  return out.trim();
}

function isValidIranianMobile(phone: string): boolean {
  const normalized = normalizeDigits(phone);
  return /^09\d{9}$/.test(normalized);
}

function hashPassword(password: string, saltHex?: string): { salt: string; hash: string } {
  const salt = saltHex ?? crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash: derived };
}

function verifyPassword(password: string, cred: AdminCredential): boolean {
  const derived = crypto.scryptSync(password, cred.salt, 64);
  const expected = Buffer.from(cred.hash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function timingSafeCompareText(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf-8');
  const bufB = Buffer.from(b, 'utf-8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function getEnvPasscode(): string {
  return (process.env.ADMIN_PASSCODE ?? '').trim();
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization ?? '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) {
    res.status(401).json({ error: 'احراز هویت مدیر الزامی است.' });
    return;
  }
  const session = adminTokens.get(token);
  if (!session || session.expiresAt < Date.now()) {
    adminTokens.delete(token);
    res.status(401).json({ error: 'نشست مدیریت منقضی شده است. لطفاً دوباره وارد شوید.' });
    return;
  }
  session.expiresAt = Date.now() + TOKEN_TTL_MS;
  next();
}

function sanitizePublicSettings(s: SiteSettings): Partial<SiteSettings> {
  return {
    siteName: s.siteName,
    logoText: s.logoText,
    logoUrl: s.logoUrl,
    galleryPhone: s.galleryPhone,
    galleryAddress: s.galleryAddress,
    workingHours: s.workingHours,
    heroTitle: s.heroTitle,
    heroSubtitle: s.heroSubtitle,
    heroCtaText: s.heroCtaText,
    aboutShort: s.aboutShort,
    aboutFull: s.aboutFull,
    gridColumnsDesktop: s.gridColumnsDesktop,
    gridColumnsMobile: s.gridColumnsMobile,
    instagramUrl: s.instagramUrl,
    telegramUrl: s.telegramUrl,
    rubikaUrl: s.rubikaUrl,
    eitaaUrl: s.eitaaUrl,
    whatsappNumber: s.whatsappNumber,
  };
}

function formatTomanServer(value: number): string {
  return `${new Intl.NumberFormat('fa-IR').format(value)} تومان`;
}

async function sendSmtpEmailIfConfigured(order: Order, settings: SiteSettings): Promise<void> {
  const recipient = settings.adminNotifyEmail.trim();
  const host = settings.smtpHost.trim();
  const user = settings.smtpUser.trim();
  const pass = settings.smtpPass;

  const logEntry = (status: 'sent' | 'failed' | 'skipped', message: string) => {
    db.counters.log += 1;
    db.notificationLogs.unshift({
      id: db.counters.log,
      orderId: order.id,
      trackingCode: order.trackingCode,
      channel: 'email',
      recipient: recipient || 'تنظیم‌نشده',
      status,
      message,
      createdAt: new Date().toISOString(),
    });
    if (db.notificationLogs.length > 200) db.notificationLogs.length = 200;
    saveDb(db);
  };

  if (!recipient || !host || !user || !pass) {
    logEntry('skipped', 'تنظیمات SMTP یا ایمیل مدیر در پنل مدیریت تکمیل نشده است.');
    return;
  }

  // Lightweight direct SMTP/TLS check with AUTH LOGIN so real SMTP hosts work without external binaries
  try {
    await new Promise<void>((resolve, reject) => {
      const port = Number(settings.smtpPort) || 587;
      const useImplicitTls = settings.smtpSecure || port === 465;
      const socket: net.Socket | tls.TLSSocket = useImplicitTls
        ? tls.connect({ host, port, timeout: 6000 })
        : net.createConnection({ host, port, timeout: 6000 });

      let step = 0;
      let buffer = '';
      const cleanup = () => {
        socket.removeAllListeners();
        if (!socket.destroyed) socket.destroy();
      };

      socket.on('timeout', () => {
        cleanup();
        reject(new Error('زمان اتصال به سرور ایمیل به پایان رسید.'));
      });

      socket.on('error', (err) => {
        cleanup();
        reject(err);
      });

      const bodyLines = [
        `From: "Hirad Gallery" <${user}>`,
        `To: <${recipient}>`,
        `Subject: =?UTF-8?B?${Buffer.from(`سفارش جدید هیراد - ${order.trackingCode}`).toString('base64')}?=`,
        'MIME-Version: 1.0',
        'Content-Type: text/plain; charset=UTF-8',
        '',
        `سفارش جدید در گالری کارت دعوت عروسی هیراد ثبت شد:`,
        `کد پیگیری: ${order.trackingCode}`,
        `مدل کارت: ${order.productName} (${order.productCode})`,
        `تعداد: ${order.quantity} عدد`,
        `قیمت واحد: ${formatTomanServer(order.unitPrice)}`,
        `مبلغ کل تخمینی: ${formatTomanServer(order.totalPrice)}`,
        `شماره تماس مشتری: ${order.customerPhone}`,
        `داماد: ${order.groomName}`,
        `عروس: ${order.brideName}`,
        `مکان مراسم: ${order.venue}`,
        `تاریخ و ساعت: ${order.eventDate} - ${order.eventTime}`,
        ...(order.noChildren ? ['گزینه اضافی: ورود کودکان ممنوع'] : []),
        ...(order.rsvpNotice
          ? [
              `گزینه اضافی: میهمان در صورت امکان نداشتن حضور، تا ۳ روز قبل از مراسم اطلاع دهد${
                order.rsvpPhone ? ` (شماره چاپ روی کارت: ${order.rsvpPhone})` : ''
              }`,
            ]
          : []),
      ].join('\r\n');

      socket.on('data', (chunk) => {
        buffer += chunk.toString('utf-8');
        if (!buffer.includes('\n')) return;
        const lines = buffer.split(/\r?\n/).filter(Boolean);
        const last = lines[lines.length - 1] ?? '';
        if (/^\d{3}-/.test(last)) return; // multiline SMTP response continues

        const code = Number(last.slice(0, 3));
        buffer = '';
        if (code >= 400) {
          cleanup();
          reject(new Error(`خطای سرور ایمیل (${last})`));
          return;
        }

        if (step === 0) {
          step = 1;
          socket.write(`EHLO hirad-gallery.local\r\n`);
        } else if (step === 1) {
          step = 2;
          socket.write(`AUTH LOGIN\r\n`);
        } else if (step === 2) {
          step = 3;
          socket.write(`${Buffer.from(user).toString('base64')}\r\n`);
        } else if (step === 3) {
          step = 4;
          socket.write(`${Buffer.from(pass).toString('base64')}\r\n`);
        } else if (step === 4) {
          step = 5;
          socket.write(`MAIL FROM:<${user}>\r\n`);
        } else if (step === 5) {
          step = 6;
          socket.write(`RCPT TO:<${recipient}>\r\n`);
        } else if (step === 6) {
          step = 7;
          socket.write(`DATA\r\n`);
        } else if (step === 7) {
          step = 8;
          socket.write(`${bodyLines}\r\n.\r\n`);
        } else if (step === 8) {
          step = 9;
          socket.write(`QUIT\r\n`);
          cleanup();
          resolve();
        }
      });
    });

    logEntry('sent', `ایمیل اطلاع‌رسانی سفارش ${order.trackingCode} با موفقیت به ${recipient} ارسال شد.`);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'خطای نامشخص در ارسال ایمیل';
    logEntry('failed', `خطا در ارسال ایمیل: ${msg}`);
  }
}

async function sendIranianSmsIfConfigured(order: Order, settings: SiteSettings): Promise<void> {
  const adminPhone = normalizeDigits(settings.adminNotifyPhone);
  const apiKey = settings.smsApiKey.trim();
  const sender = settings.smsSenderNumber.trim();

  const logEntry = (status: 'sent' | 'failed' | 'skipped', message: string) => {
    db.counters.log += 1;
    db.notificationLogs.unshift({
      id: db.counters.log,
      orderId: order.id,
      trackingCode: order.trackingCode,
      channel: 'sms',
      recipient: adminPhone || 'تنظیم‌نشده',
      status,
      message,
      createdAt: new Date().toISOString(),
    });
    if (db.notificationLogs.length > 200) db.notificationLogs.length = 200;
    saveDb(db);
  };

  if (!adminPhone || !apiKey) {
    logEntry('skipped', 'شماره مدیر یا کلید وب‌سرویس پیامکی تنظیم نشده است.');
    return;
  }

  const extraSmsLines = [
    order.noChildren ? 'ورود کودکان ممنوع' : '',
    order.rsvpNotice
      ? `اطلاع عدم حضور تا ۳ روز قبل${order.rsvpPhone ? `: ${order.rsvpPhone}` : ''}`
      : '',
  ].filter(Boolean);
  const smsText =
    `سفارش جدید گالری هیراد\nکد پیگیری: ${order.trackingCode}\nکارت: ${order.productName}\nتعداد: ${order.quantity}\nمشتری: ${order.customerPhone}` +
    (extraSmsLines.length > 0 ? `\nگزینه‌ها: ${extraSmsLines.join(' | ')}` : '');

  try {
    let endpoint = '';
    let init: RequestInit = { method: 'POST' };

    if (settings.smsProvider === 'kavenegar') {
      endpoint = `https://api.kavenegar.com/v1/${encodeURIComponent(apiKey)}/sms/send.json`;
      const body = new URLSearchParams({
        receptor: adminPhone,
        message: smsText,
        ...(sender ? { sender } : {}),
      });
      init = {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: body.toString(),
      };
    } else if (settings.smsProvider === 'smsir') {
      endpoint = 'https://api.sms.ir/v1/send/bulk';
      init = {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-KEY': apiKey,
        },
        body: JSON.stringify({
          lineNumber: sender ? Number(sender) : undefined,
          messageText: smsText,
          mobiles: [adminPhone],
        }),
      };
    } else {
      endpoint = 'https://rest.payamak-panel.com/api/SendSMS/SendSMS';
      init = {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: apiKey,
          to: adminPhone,
          from: sender,
          text: smsText,
        }),
      };
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    const resp = await fetch(endpoint, { ...init, signal: controller.signal });
    clearTimeout(timer);

    if (!resp.ok) {
      throw new Error(`پاسخ نامعتبر از سرویس پیامک (کد ${resp.status})`);
    }
    logEntry('sent', `پیامک اطلاع‌رسانی سفارش ${order.trackingCode} به شماره ${adminPhone} ارسال شد.`);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'خطای ارتباط با وب‌سرویس پیامک';
    logEntry('failed', `خطا در ارسال پیامک: ${msg}`);
  }
}

function escapeCsvCell(val: string | number): string {
  let str = String(val ?? '');
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replaceAll('"', '""')}"`;
}

function escapeXml(val: string): string {
  return String(val ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function sanitizeSlug(raw: string, fallback: string): string {
  const cleaned = normalizeDigits(raw)
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\-_]+/gu, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 120);
  return cleaned || fallback;
}

function extractCardCodeFromFilename(filename: string): string {
  const base = path.basename(filename);
  const withoutExt = base.replace(/\.(jpe?g|png|webp)$/i, '');
  const normalized = normalizeDigits(withoutExt).trim();
  const match = /^([A-Za-z0-9]+(?:-[A-Za-z0-9]+)?)(?:[_\-\s]+(?:[0-9]{1,2}|front|back|main|side|open|cover))?$/i.exec(
    normalized
  );
  if (match) {
    // Prefer exact card code match if full stem matches a product first (handled by caller)
    return match[1].toUpperCase();
  }
  return normalized.toUpperCase();
}

function isPrivateOrReservedIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    if (parts[0] === 10 || parts[0] === 127 || parts[0] === 0) return true;
    if (parts[0] === 169 && parts[1] === 254) return true;
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
    if (parts[0] === 192 && parts[1] === 168) return true;
    if (parts[0] === 100 && parts[1] >= 64 && parts[1] <= 127) return true;
    if (parts[0] >= 224) return true;
    return false;
  }
  if (net.isIPv6(ip)) {
    const lower = ip.toLowerCase();
    if (lower === '::1' || lower === '::') return true;
    if (lower.startsWith('fc') || lower.startsWith('fd') || lower.startsWith('fe80')) return true;
    if (lower.startsWith('::ffff:')) {
      const mapped = lower.slice(7);
      if (net.isIPv4(mapped)) return isPrivateOrReservedIp(mapped);
    }
    return false;
  }
  return true;
}

async function validateSafeAiBaseUrl(rawUrl: string): Promise<string> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new Error('آدرس Base URL هوش مصنوعی معتبر نیست.');
  }
  if (parsed.protocol !== 'https:') {
    throw new Error('برای امنیت بیشتر، Base URL هوش مصنوعی باید با https:// شروع شود.');
  }
  if (parsed.username || parsed.password) {
    throw new Error('Base URL نباید شامل نام کاربری یا رمز عبور باشد.');
  }
  const hostname = parsed.hostname.toLowerCase();
  if (
    hostname === 'localhost' ||
    hostname.endsWith('.localhost') ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal')
  ) {
    throw new Error('آدرس Base URL مجاز نیست.');
  }
  if (net.isIP(hostname) && isPrivateOrReservedIp(hostname)) {
    throw new Error('اتصال به آدرس‌های داخلی یا خصوصی مجاز نیست.');
  }
  const lookups = await dns.lookup(hostname, { all: true });
  if (!lookups.length || lookups.some((entry) => isPrivateOrReservedIp(entry.address))) {
    throw new Error('آدرس سرور هوش مصنوعی به یک شبکه غیرمجاز اشاره می‌کند.');
  }
  return parsed.toString().replace(/\/+$/, '');
}

async function bootstrapServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));
  app.use('/uploads', express.static(UPLOADS_DIR));

  // Public site settings
  app.get('/api/settings', (_req, res) => {
    res.json({ settings: sanitizePublicSettings(db.settings) });
  });

  // Categories
  app.get('/api/categories', (_req, res) => {
    const sorted = [...db.categories].sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id);
    res.json({ categories: sorted });
  });

  // AJAX Products search & filter
  app.get('/api/products', (req, res) => {
    const q = normalizeDigits(String(req.query.q ?? '')).toLowerCase();
    const shape = String(req.query.shape ?? '').trim();
    const material = String(req.query.material ?? '').trim();
    const minPrice = Number(normalizeDigits(String(req.query.minPrice ?? ''))) || 0;
    const maxPrice = Number(normalizeDigits(String(req.query.maxPrice ?? ''))) || 0;
    const sort = String(req.query.sort ?? 'newest').trim();
    const featuredOnly = req.query.featured === '1';
    const newOnly = req.query.new === '1';

    let items = db.products.filter(
      (p) => p.isActive && p.stockStatus === 'in_stock' && p.stockCount > 0
    );

    if (q) {
      items = items.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.code.toLowerCase().includes(q) ||
          p.shortDescription.toLowerCase().includes(q) ||
          p.material.toLowerCase().includes(q) ||
          p.shape.toLowerCase().includes(q)
      );
    }
    if (shape && shape !== 'all') {
      items = items.filter((p) => p.shape === shape);
    }
    if (material && material !== 'all') {
      items = items.filter((p) => p.material === material);
    }
    if (minPrice > 0) {
      items = items.filter((p) => p.price >= minPrice);
    }
    if (maxPrice > 0) {
      items = items.filter((p) => p.price <= maxPrice);
    }
    if (featuredOnly) {
      items = items.filter((p) => p.isFeatured);
    }
    if (newOnly) {
      items = items.filter((p) => p.isNew);
    }

    if (sort === 'price_asc') {
      items.sort((a, b) => a.price - b.price);
    } else if (sort === 'price_desc') {
      items.sort((a, b) => b.price - a.price);
    } else if (sort === 'popular') {
      items.sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured) || b.id - a.id);
    } else {
      items.sort((a, b) => Number(b.isNew) - Number(a.isNew) || b.id - a.id);
    }

    res.json({ products: items, total: items.length });
  });

  app.get('/api/products/:idOrCode', (req, res) => {
    const key = String(req.params.idOrCode);
    const product = db.products.find(
      (p) =>
        p.isActive &&
        p.stockStatus === 'in_stock' &&
        p.stockCount > 0 &&
        (String(p.id) === key || p.code.toLowerCase() === key.toLowerCase())
    );
    if (!product) {
      res.status(404).json({ error: 'کارت دعوت مورد نظر یافت نشد.' });
      return;
    }
    res.json({ product });
  });

  // Submit new order (In-person payment only)
  app.post('/api/orders', async (req, res) => {
    const body = req.body ?? {};
    const productId = Number(body.productId);
    const quantity = Number(normalizeDigits(String(body.quantity ?? '')));
    const customerPhone = normalizeDigits(String(body.customerPhone ?? ''));
    const groomName = String(body.groomName ?? '').trim();
    const brideName = String(body.brideName ?? '').trim();
    const venue = String(body.venue ?? '').trim();
    const eventDate = normalizeDigits(String(body.eventDate ?? '')).trim();
    const eventTime = normalizeDigits(String(body.eventTime ?? '')).trim();
    const notes = String(body.notes ?? '').trim().slice(0, 500);
    const noChildren = Boolean(body.noChildren);
    const rsvpNotice = Boolean(body.rsvpNotice);
    const rsvpPhone = rsvpNotice ? normalizeDigits(String(body.rsvpPhone ?? '')).trim() : '';

    const product = db.products.find((p) => p.id === productId && p.isActive);
    if (!product) {
      res.status(404).json({ error: 'محصول انتخاب‌شده معتبر نیست یا در دسترس نمی‌باشد.' });
      return;
    }
    if (product.stockStatus !== 'in_stock' || product.stockCount <= 0) {
      res.status(400).json({ error: 'این مدل در حال حاضر ناموجود است.' });
      return;
    }
    if (!Number.isInteger(quantity) || quantity < product.minOrder || quantity > 50000) {
      res.status(400).json({
        error: `تعداد سفارش باید عددی صحیح و حداقل ${product.minOrder} عدد باشد.`,
      });
      return;
    }
    if (!isValidIranianMobile(customerPhone)) {
      res.status(400).json({ error: 'لطفاً شماره تلفن همراه معتبر (مثلاً ۰۹۱۲۳۴۵۶۷۸۹) وارد کنید.' });
      return;
    }
    if (groomName.length < 2 || brideName.length < 2) {
      res.status(400).json({ error: 'نام و نام خانوادگی داماد و عروس الزامی است.' });
      return;
    }
    if (venue.length < 3 || !eventDate || !eventTime) {
      res.status(400).json({ error: 'مکان، تاریخ و ساعت برگزاری مجلس را به صورت کامل وارد کنید.' });
      return;
    }
    if (rsvpNotice && !/^0\d{7,11}$/.test(rsvpPhone)) {
      res.status(400).json({
        error: 'لطفاً شماره تلفن معتبری برای اطلاع‌رسانی عدم حضور (چاپ روی کارت) وارد کنید.',
      });
      return;
    }

    // Find or auto-create customer profile by phone number
    let customer = db.customers.find((c) => c.phone === customerPhone);
    const now = new Date().toISOString();
    if (!customer) {
      db.counters.customer += 1;
      customer = {
        id: db.counters.customer,
        phone: customerPhone,
        primaryName: `${groomName} و ${brideName}`,
        createdAt: now,
        favoriteProductIds: [],
      };
      db.customers.push(customer);
    }
    const favoriteProductIds = mergeCustomerFavorites(customer, body.favoriteProductIds);

    // Generate unique tracking code HRD-XXXXXX
    let trackingCode = '';
    do {
      const num = crypto.randomInt(100000, 999999);
      trackingCode = `HRD-${num}`;
    } while (db.orders.some((o) => o.trackingCode === trackingCode));

    db.counters.order += 1;
    const newOrder: Order = {
      id: db.counters.order,
      trackingCode,
      customerId: customer.id,
      productId: product.id,
      productName: product.name,
      productCode: product.code,
      unitPrice: product.price,
      quantity,
      totalPrice: product.price * quantity,
      customerPhone,
      groomName,
      brideName,
      venue,
      eventDate,
      eventTime,
      notes,
      noChildren,
      rsvpNotice,
      rsvpPhone,
      status: 'pending',
      createdAt: now,
      updatedAt: now,
    };

    db.orders.unshift(newOrder);
    issueCustomerSession(req, res, customer);

    // Fire email & SMS asynchronously without blocking or failing order persistence
    void sendSmtpEmailIfConfigured(newOrder, db.settings);
    void sendIranianSmsIfConfigured(newOrder, db.settings);

    res.status(201).json({
      order: newOrder,
      customer: {
        phone: customer.phone,
        primaryName: customer.primaryName,
      },
      favoriteProductIds,
      message:
        'سفارش شما با موفقیت ثبت شد و شماره شما برای پیگیری آسان و ذخیره علاقه‌مندی‌ها در سیستم ثبت گردید. پرداخت هزینه به صورت حضوری انجام می‌شود.',
    });
  });

  // Customer auto-session status & favorites
  app.get('/api/customer/me', (req, res) => {
    const customer = getAuthenticatedCustomer(req);
    if (!customer) {
      res.json({ authenticated: false, orders: [], favoriteProductIds: [] });
      return;
    }
    const customerOrders = db.orders.filter((o) => o.customerPhone === customer.phone);
    res.json({
      authenticated: true,
      customer: {
        phone: customer.phone,
        primaryName: customer.primaryName,
        totalOrders: customerOrders.length,
      },
      orders: customerOrders,
      favoriteProductIds: Array.isArray(customer.favoriteProductIds)
        ? customer.favoriteProductIds
        : [],
    });
  });

  app.post('/api/customer/logout', (req, res) => {
    if (!isSameOriginMutation(req)) {
      res.status(403).json({ error: 'درخواست نامعتبر است.' });
      return;
    }
    clearCustomerCookie(req, res);
    res.json({ message: 'از حساب کاربری خود خارج شدید.' });
  });

  app.post('/api/customer/favorites/toggle', (req, res) => {
    if (!isSameOriginMutation(req)) {
      res.status(403).json({ error: 'درخواست نامعتبر است.' });
      return;
    }
    const customer = getAuthenticatedCustomer(req);
    if (!customer) {
      res.status(401).json({ error: 'برای ذخیره در حساب کاربری، وارد شوید.' });
      return;
    }
    const productId = Number(req.body?.productId);
    if (!Number.isInteger(productId) || !db.products.some((p) => p.id === productId)) {
      res.status(400).json({ error: 'محصول معتبر نیست.' });
      return;
    }
    const current = Array.isArray(customer.favoriteProductIds) ? [...customer.favoriteProductIds] : [];
    const idx = current.indexOf(productId);
    let liked = false;
    if (idx >= 0) {
      current.splice(idx, 1);
      liked = false;
    } else {
      current.unshift(productId);
      liked = true;
    }
    customer.favoriteProductIds = current.slice(0, 200);
    saveDb(db);
    res.json({ liked, favoriteProductIds: customer.favoriteProductIds });
  });

  app.post('/api/customer/favorites/sync', (req, res) => {
    if (!isSameOriginMutation(req)) {
      res.status(403).json({ error: 'درخواست نامعتبر است.' });
      return;
    }
    const customer = getAuthenticatedCustomer(req);
    if (!customer) {
      res.status(401).json({ error: 'احراز هویت نشده است.' });
      return;
    }
    const merged = mergeCustomerFavorites(customer, req.body?.productIds);
    saveDb(db);
    res.json({ favoriteProductIds: merged });
  });

  // Customer "My Orders" verified lookup (phone + any of their tracking codes)
  app.post('/api/my-orders', (req, res) => {
    const phone = normalizeDigits(String(req.body?.phone ?? ''));
    const verificationCode = normalizeDigits(String(req.body?.verificationCode ?? ''))
      .toUpperCase()
      .trim();

    if (!isValidIranianMobile(phone)) {
      res.status(400).json({ error: 'شماره تلفن همراه وارد شده معتبر نیست.' });
      return;
    }
    if (verificationCode.length < 4) {
      res.status(400).json({ error: 'لطفاً کد پیگیری یکی از سفارش‌های خود را جهت تأیید هویت وارد کنید.' });
      return;
    }

    const customerOrders = db.orders.filter((o) => o.customerPhone === phone);
    if (customerOrders.length === 0) {
      res.status(404).json({ error: 'سفارشی با این شماره تلفن همراه یافت نشد.' });
      return;
    }

    const verified = customerOrders.some(
      (o) =>
        o.trackingCode.toUpperCase() === verificationCode ||
        o.trackingCode.replace('HRD-', '') === verificationCode.replace('HRD-', '')
    );
    if (!verified) {
      res.status(403).json({ error: 'کد پیگیری با این شماره تلفن مطابقت ندارد.' });
      return;
    }

    let customer = db.customers.find((c) => c.phone === phone);
    if (!customer) {
      db.counters.customer += 1;
      customer = {
        id: db.counters.customer,
        phone,
        primaryName: `${customerOrders[0].groomName} و ${customerOrders[0].brideName}`,
        createdAt: new Date().toISOString(),
        favoriteProductIds: [],
      };
      db.customers.push(customer);
    }
    const favoriteProductIds = mergeCustomerFavorites(customer, req.body?.favoriteProductIds);
    issueCustomerSession(req, res, customer);

    res.json({
      customer: {
        phone,
        primaryName: customer.primaryName,
        totalOrders: customerOrders.length,
      },
      orders: customerOrders,
      favoriteProductIds,
    });
  });

  // Single order tracking lookup
  app.get('/api/tracking', (req, res) => {
    const code = normalizeDigits(String(req.query.code ?? '')).toUpperCase().trim();
    const phone = normalizeDigits(String(req.query.phone ?? ''));

    if (!code) {
      res.status(400).json({ error: 'کد پیگیری سفارش را وارد کنید.' });
      return;
    }
    if (!isValidIranianMobile(phone)) {
      res.status(400).json({ error: 'شماره تلفن همراه ثبت‌شده در سفارش را وارد کنید.' });
      return;
    }

    const order = db.orders.find(
      (o) =>
        (o.trackingCode.toUpperCase() === code || o.trackingCode.replace('HRD-', '') === code) &&
        o.customerPhone === phone
    );

    if (!order) {
      res.status(404).json({ error: 'سفارشی با این کد پیگیری و شماره تلفن یافت نشد.' });
      return;
    }

    res.json({ order });
  });

  // Contact form endpoint
  app.post('/api/contact', (req, res) => {
    const name = String(req.body?.name ?? '').trim();
    const phone = normalizeDigits(String(req.body?.phone ?? ''));
    const subject = String(req.body?.subject ?? '').trim();
    const message = String(req.body?.message ?? '').trim();

    if (name.length < 2 || !isValidIranianMobile(phone) || message.length < 5) {
      res.status(400).json({ error: 'لطفاً نام، شماره همراه معتبر و متن پیام را کامل وارد کنید.' });
      return;
    }

    db.counters.contact += 1;
    const item: ContactMessage = {
      id: db.counters.contact,
      name,
      phone,
      subject: subject || 'مشاوره و استعلام کارت دعوت',
      message,
      createdAt: new Date().toISOString(),
    };
    db.contactMessages.unshift(item);
    saveDb(db);

    res.status(201).json({
      message: 'پیام شما با موفقیت ثبت شد. همکاران ما در اسرع وقت با شما تماس می‌گیرند.',
    });
  });

  // ---------------- ADMIN AUTH ----------------
  app.get('/api/admin/auth-status', (_req, res) => {
    const envSet = getEnvPasscode().length > 0;
    const claimed = db.adminCredential !== null;
    res.json({
      configured: envSet || claimed,
      mode: envSet ? 'env' : claimed ? 'claimed' : 'setup',
    });
  });

  app.post('/api/admin/setup', (req, res) => {
    if (getEnvPasscode().length > 0 || db.adminCredential !== null) {
      res.status(403).json({ error: 'رمز عبور مدیریت قبلاً تنظیم شده است.' });
      return;
    }
    const password = String(req.body?.password ?? '');
    if (password.length < 6) {
      res.status(400).json({ error: 'رمز عبور باید حداقل ۶ کاراکتر باشد.' });
      return;
    }
    const { salt, hash } = hashPassword(password);
    db.adminCredential = {
      salt,
      hash,
      claimedAt: new Date().toISOString(),
    };
    saveDb(db);

    const token = crypto.randomBytes(32).toString('hex');
    adminTokens.set(token, { expiresAt: Date.now() + TOKEN_TTL_MS });
    res.status(201).json({ token, message: 'رمز عبور مدیریت با موفقیت ثبت شد.' });
  });

  app.post('/api/admin/login', (req, res) => {
    const password = String(req.body?.password ?? '');
    const envCode = getEnvPasscode();

    let valid = false;
    if (envCode.length > 0) {
      valid = timingSafeCompareText(password, envCode);
    } else if (db.adminCredential) {
      valid = verifyPassword(password, db.adminCredential);
    } else {
      res.status(400).json({ error: 'ابتدا رمز عبور مدیر را تعریف کنید.' });
      return;
    }

    if (!valid) {
      res.status(401).json({ error: 'رمز عبور مدیریت نادرست است.' });
      return;
    }

    const token = crypto.randomBytes(32).toString('hex');
    adminTokens.set(token, { expiresAt: Date.now() + TOKEN_TTL_MS });
    res.json({ token });
  });

  app.post('/api/admin/logout', requireAdmin, (req, res) => {
    const token = (req.headers.authorization ?? '').slice(7).trim();
    adminTokens.delete(token);
    res.json({ ok: true });
  });

  // ---------------- ADMIN DASHBOARD ----------------
  app.get('/api/admin/dashboard', requireAdmin, (_req, res) => {
    const statusCounts: Record<OrderStatus, number> = {
      pending: 0,
      confirmed: 0,
      preparing: 0,
      ready: 0,
      delivered: 0,
      cancelled: 0,
    };
    let totalEstimatedRevenue = 0;

    for (const o of db.orders) {
      statusCounts[o.status] = (statusCounts[o.status] ?? 0) + 1;
      if (o.status !== 'cancelled') {
        totalEstimatedRevenue += o.totalPrice;
      }
    }

    // Build last 7 days trend
    const dailyOrders: Array<{ label: string; count: number; total: number }> = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000);
      const dayKey = d.toISOString().slice(0, 10);
      const label = new Intl.DateTimeFormat('fa-IR', { month: 'short', day: 'numeric' }).format(d);
      const matched = db.orders.filter((o) => o.createdAt.slice(0, 10) === dayKey);
      dailyOrders.push({
        label,
        count: matched.length,
        total: matched.reduce((acc, cur) => acc + (cur.status !== 'cancelled' ? cur.totalPrice : 0), 0),
      });
    }

    const stats: AdminDashboardStats = {
      totalProducts: db.products.length,
      activeProducts: db.products.filter((p) => p.isActive).length,
      newOrders: statusCounts.pending,
      pendingOrders: statusCounts.pending + statusCounts.confirmed + statusCounts.preparing,
      totalCustomers: db.customers.length,
      completedOrders: statusCounts.delivered,
      totalEstimatedRevenue,
      statusCounts,
      dailyOrders,
      recentOrders: db.orders.slice(0, 6),
      recentLogs: db.notificationLogs.slice(0, 12),
    };

    res.json({ stats, contactMessages: db.contactMessages.slice(0, 15) });
  });

  // ---------------- ADMIN PRODUCTS & CATEGORIES ----------------
  app.get('/api/admin/products', requireAdmin, (_req, res) => {
    res.json({ products: db.products });
  });

  app.post('/api/admin/upload', requireAdmin, (req, res) => {
    const dataUrl = String(req.body?.dataUrl ?? '');
    const match = /^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
    if (!match) {
      res.status(400).json({ error: 'فرمت تصویر مجاز نیست. فقط JPG، PNG یا WEBP مجاز است.' });
      return;
    }

    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.length === 0 || buffer.length > 5 * 1024 * 1024) {
      res.status(400).json({ error: 'حجم تصویر باید حداکثر ۵ مگابایت باشد.' });
      return;
    }

    // Magic-byte validation
    const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    const isPng =
      buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
    const isWebp =
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP';

    if (!isJpeg && !isPng && !isWebp) {
      res.status(400).json({ error: 'محتوای فایل تصویر معتبر نیست.' });
      return;
    }

    const ext = isPng ? 'png' : isWebp ? 'webp' : 'jpg';
    const fileName = `card_${Date.now()}_${crypto.randomBytes(6).toString('hex')}.${ext}`;
    const targetPath = path.resolve(UPLOADS_DIR, fileName);
    if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({ error: 'مسیر فایل نامعتبر است.' });
      return;
    }

    fs.writeFileSync(targetPath, buffer);
    res.status(201).json({ url: `/uploads/${fileName}` });
  });

  app.post('/api/admin/products', requireAdmin, (req, res) => {
    const b = req.body ?? {};
    const name = String(b.name ?? '').trim();
    const code = String(b.code ?? '').trim().toUpperCase();
    const price = Number(normalizeDigits(String(b.price ?? '')));
    const shape = String(b.shape ?? '').trim();
    const material = String(b.material ?? '').trim();
    const shortDescription = String(b.shortDescription ?? '').trim();
    const fullDescription = String(b.fullDescription ?? '').trim();
    const minOrder = Number(normalizeDigits(String(b.minOrder ?? '50'))) || 50;
    const stockCount = Number(normalizeDigits(String(b.stockCount ?? '100'))) || 0;
    const stockStatus = ['in_stock', 'made_to_order', 'out_of_stock'].includes(b.stockStatus)
      ? b.stockStatus
      : 'in_stock';
    const images: string[] = Array.isArray(b.images)
      ? b.images.map((x: unknown) => String(x)).filter(Boolean)
      : [];
    const features: string[] = Array.isArray(b.features)
      ? b.features.map((x: unknown) => String(x).trim()).filter(Boolean)
      : [];

    if (!name || !code || !Number.isFinite(price) || price <= 0 || !shape || !material) {
      res.status(400).json({ error: 'نام کارت، کد محصول، قیمت معتبر، شکل و جنس الزامی است.' });
      return;
    }
    if (db.products.some((p) => p.code.toLowerCase() === code.toLowerCase())) {
      res.status(400).json({ error: 'کد محصول تکراری است.' });
      return;
    }

    db.counters.product += 1;
    const product: Product = {
      id: db.counters.product,
      name,
      code,
      price,
      shape,
      material,
      shortDescription: shortDescription || name,
      fullDescription: fullDescription || shortDescription || name,
      features,
      minOrder: Math.max(1, minOrder),
      stockStatus,
      stockCount: Math.max(0, stockCount),
      isActive: b.isActive !== false,
      isFeatured: Boolean(b.isFeatured),
      isNew: b.isNew !== false,
      images:
        images.length > 0
          ? images
          : [],
      createdAt: new Date().toISOString(),
    };

    db.products.unshift(product);
    saveDb(db);
    res.status(201).json({ product });
  });

  app.put('/api/admin/products/:id', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    const idx = db.products.findIndex((p) => p.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'محصول یافت نشد.' });
      return;
    }

    const existing = db.products[idx];
    const b = req.body ?? {};
    const code = String(b.code ?? existing.code).trim().toUpperCase();
    if (db.products.some((p) => p.id !== id && p.code.toLowerCase() === code.toLowerCase())) {
      res.status(400).json({ error: 'کد محصول برای مدل دیگری ثبت شده است.' });
      return;
    }

    const updated: Product = {
      ...existing,
      name: String(b.name ?? existing.name).trim(),
      code,
      price: Number(normalizeDigits(String(b.price ?? existing.price))) || existing.price,
      shape: String(b.shape ?? existing.shape).trim(),
      material: String(b.material ?? existing.material).trim(),
      shortDescription: String(b.shortDescription ?? existing.shortDescription).trim(),
      fullDescription: String(b.fullDescription ?? existing.fullDescription).trim(),
      minOrder: Math.max(1, Number(normalizeDigits(String(b.minOrder ?? existing.minOrder))) || 1),
      stockCount: Math.max(0, Number(normalizeDigits(String(b.stockCount ?? existing.stockCount))) || 0),
      stockStatus: ['in_stock', 'made_to_order', 'out_of_stock'].includes(b.stockStatus)
        ? b.stockStatus
        : existing.stockStatus,
      isActive: typeof b.isActive === 'boolean' ? b.isActive : existing.isActive,
      isFeatured: typeof b.isFeatured === 'boolean' ? b.isFeatured : existing.isFeatured,
      isNew: typeof b.isNew === 'boolean' ? b.isNew : existing.isNew,
      images: Array.isArray(b.images)
        ? b.images.map((x: unknown) => String(x)).filter(Boolean)
        : existing.images,
      features: Array.isArray(b.features)
        ? b.features.map((x: unknown) => String(x).trim()).filter(Boolean)
        : existing.features,
    };

    db.products[idx] = updated;
    saveDb(db);
    res.json({ product: updated });
  });

  app.delete('/api/admin/products/:id', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    const before = db.products.length;
    db.products = db.products.filter((p) => p.id !== id);
    if (db.products.length === before) {
      res.status(404).json({ error: 'محصول یافت نشد.' });
      return;
    }
    saveDb(db);
    res.json({ ok: true });
  });

  app.post('/api/admin/categories', requireAdmin, (req, res) => {
    const type = req.body?.type === 'shape' ? 'shape' : 'material';
    const name = String(req.body?.name ?? '').trim();
    const description = String(req.body?.description ?? '').trim();
    if (name.length < 2) {
      res.status(400).json({ error: 'نام دسته‌بندی باید حداقل ۲ حرف باشد.' });
      return;
    }
    if (db.categories.some((c) => c.type === type && c.name === name)) {
      res.status(400).json({ error: 'این دسته‌بندی قبلاً ثبت شده است.' });
      return;
    }
    db.counters.category += 1;
    const item: CategoryItem = {
      id: db.counters.category,
      type,
      slug: name,
      name,
      description: description || `مجموعه کارت‌های ${name} گالری هیراد`,
      sortOrder: db.categories.filter((c) => c.type === type).length + 1,
    };
    db.categories.push(item);
    saveDb(db);
    res.status(201).json({ category: item });
  });

  app.delete('/api/admin/categories/:id', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    db.categories = db.categories.filter((c) => c.id !== id);
    saveDb(db);
    res.json({ ok: true });
  });

  // ---------------- ADMIN ORDERS ----------------
  app.get('/api/admin/orders', requireAdmin, (req, res) => {
    const q = normalizeDigits(String(req.query.q ?? '')).toLowerCase();
    const status = String(req.query.status ?? '').trim();
    const dateFrom = String(req.query.dateFrom ?? '').trim();
    const dateTo = String(req.query.dateTo ?? '').trim();

    let items = [...db.orders];
    if (q) {
      items = items.filter(
        (o) =>
          o.trackingCode.toLowerCase().includes(q) ||
          o.customerPhone.includes(q) ||
          o.groomName.toLowerCase().includes(q) ||
          o.brideName.toLowerCase().includes(q) ||
          o.productName.toLowerCase().includes(q) ||
          o.productCode.toLowerCase().includes(q)
      );
    }
    if (status && status !== 'all') {
      items = items.filter((o) => o.status === status);
    }
    if (dateFrom) {
      items = items.filter((o) => o.createdAt.slice(0, 10) >= dateFrom);
    }
    if (dateTo) {
      items = items.filter((o) => o.createdAt.slice(0, 10) <= dateTo);
    }
    res.json({ orders: items });
  });

  app.patch('/api/admin/orders/:id/status', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    const status = String(req.body?.status ?? '') as OrderStatus;
    if (!VALID_STATUSES.includes(status)) {
      res.status(400).json({ error: 'وضعیت سفارش نامعتبر است.' });
      return;
    }
    const order = db.orders.find((o) => o.id === id);
    if (!order) {
      res.status(404).json({ error: 'سفارش یافت نشد.' });
      return;
    }
    order.status = status;
    order.updatedAt = new Date().toISOString();
    saveDb(db);
    res.json({ order });
  });

  app.delete('/api/admin/orders/:id', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    const before = db.orders.length;
    db.orders = db.orders.filter((o) => o.id !== id);
    if (db.orders.length === before) {
      res.status(404).json({ error: 'سفارش یافت نشد.' });
      return;
    }
    saveDb(db);
    res.json({ ok: true });
  });

  app.get('/api/admin/orders/export', requireAdmin, (_req, res) => {
    const statusLabels: Record<OrderStatus, string> = {
      pending: 'در انتظار تأیید',
      confirmed: 'تأیید شده',
      preparing: 'در حال آماده‌سازی',
      ready: 'آماده تحویل',
      delivered: 'تحویل داده شده',
      cancelled: 'لغو شده',
    };
    const headers = [
      'کد پیگیری',
      'نام کارت',
      'کد محصول',
      'تعداد',
      'قیمت واحد (تومان)',
      'مبلغ کل تخمینی (تومان)',
      'شماره تلفن مشتری',
      'داماد',
      'عروس',
      'مکان مجلس',
      'تاریخ مجلس',
      'ساعت مجلس',
      'گزینه‌های اضافی',
      'شماره اطلاع‌رسانی عدم حضور',
      'وضعیت',
      'تاریخ ثبت',
    ];
    const rows = db.orders.map((o) => {
      const extras = [
        o.noChildren ? 'ورود کودکان ممنوع' : '',
        o.rsvpNotice ? 'اطلاع‌رسانی عدم حضور تا ۳ روز قبل' : '',
      ]
        .filter(Boolean)
        .join(' | ');
      return [
        o.trackingCode,
        o.productName,
        o.productCode,
        o.quantity,
        o.unitPrice,
        o.totalPrice,
        o.customerPhone,
        o.groomName,
        o.brideName,
        o.venue,
        o.eventDate,
        o.eventTime,
        extras,
        o.rsvpNotice ? o.rsvpPhone ?? '' : '',
        statusLabels[o.status] ?? o.status,
        new Intl.DateTimeFormat('fa-IR').format(new Date(o.createdAt)),
      ];
    });

    const csv =
      '\uFEFF' +
      [headers, ...rows].map((row) => row.map((cell) => escapeCsvCell(cell)).join(',')).join('\r\n');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="hirad-orders.csv"');
    res.send(csv);
  });

  // ---------------- ADMIN CUSTOMERS ----------------
  app.get('/api/admin/customers', requireAdmin, (req, res) => {
    const q = normalizeDigits(String(req.query.q ?? '')).toLowerCase();
    let list = db.customers.map((c) => {
      const custOrders = db.orders.filter((o) => o.customerPhone === c.phone);
      return {
        ...c,
        orderCount: custOrders.length,
        totalEstimatedSpend: custOrders.reduce(
          (acc, cur) => acc + (cur.status !== 'cancelled' ? cur.totalPrice : 0),
          0
        ),
        orders: custOrders,
      };
    });

    if (q) {
      list = list.filter(
        (c) => c.phone.includes(q) || c.primaryName.toLowerCase().includes(q)
      );
    }

    res.json({ customers: list });
  });

  // ---------------- PUBLIC ARTICLES & SITEMAP ----------------
  app.get('/api/articles', (_req, res) => {
    const items = db.articles
      .filter((a) => a.isPublished)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    res.json({ articles: items });
  });

  app.get('/api/articles/:slug', (req, res) => {
    const slug = String(req.params.slug);
    const article = db.articles.find((a) => a.isPublished && a.slug === slug);
    if (!article) {
      res.status(404).json({ error: 'مقاله مورد نظر یافت نشد.' });
      return;
    }
    res.json({ article });
  });

  app.get('/sitemap.xml', (req, res) => {
    const host = req.get('x-forwarded-host') || req.get('host') || `localhost:${PORT}`;
    const proto = req.get('x-forwarded-proto') || req.protocol || 'https';
    const base = `${proto}://${host}`;
    const nowDate = new Date().toISOString().slice(0, 10);

    const urls: Array<{ loc: string; priority: string; lastmod: string }> = [
      { loc: `${base}/`, priority: '1.0', lastmod: nowDate },
      { loc: `${base}/#/gallery`, priority: '0.9', lastmod: nowDate },
      { loc: `${base}/#/categories`, priority: '0.8', lastmod: nowDate },
      { loc: `${base}/#/articles`, priority: '0.8', lastmod: nowDate },
      { loc: `${base}/#/terms`, priority: '0.5', lastmod: nowDate },
      { loc: `${base}/#/about`, priority: '0.5', lastmod: nowDate },
      { loc: `${base}/#/contact`, priority: '0.6', lastmod: nowDate },
    ];

    for (const a of db.articles.filter((x) => x.isPublished)) {
      urls.push({
        loc: `${base}/#/articles?slug=${encodeURIComponent(a.slug)}`,
        priority: '0.7',
        lastmod: (a.updatedAt || a.createdAt || nowDate).slice(0, 10),
      });
    }

    const xml =
      '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
      urls
        .map(
          (u) =>
            `  <url><loc>${escapeXml(u.loc)}</loc><lastmod>${escapeXml(u.lastmod)}</lastmod><priority>${u.priority}</priority></url>`
        )
        .join('\n') +
      '\n</urlset>';

    res.type('application/xml; charset=utf-8').send(xml);
  });

  // ---------------- ADMIN BATCH UPLOAD BY CARD CODE ----------------
  app.post('/api/admin/upload-by-code', requireAdmin, (req, res) => {
    const filename = String(req.body?.filename ?? '').trim();
    const dataUrl = String(req.body?.dataUrl ?? '');
    const replacePrimary = Boolean(req.body?.replacePrimary);

    if (!filename) {
      res.status(400).json({ error: 'نام فایل مشخص نیست.' });
      return;
    }

    const rawStem = normalizeDigits(
      path.basename(filename).replace(/\.(jpe?g|png|webp)$/i, '')
    )
      .trim()
      .toUpperCase();
    const extracted = extractCardCodeFromFilename(filename);

    const product =
      db.products.find((p) => p.code.toUpperCase() === rawStem) ||
      db.products.find((p) => p.code.toUpperCase() === extracted);

    if (!product) {
      res.status(404).json({
        matched: false,
        filename,
        extractedCode: extracted,
        error: `کارتی با کد «${extracted}» در سایت یافت نشد.`,
      });
      return;
    }

    const match = /^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
    if (!match) {
      res.status(400).json({ error: 'فرمت تصویر مجاز نیست. فقط JPG، PNG یا WEBP مجاز است.' });
      return;
    }

    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.length === 0 || buffer.length > 5 * 1024 * 1024) {
      res.status(400).json({ error: 'حجم تصویر باید حداکثر ۵ مگابایت باشد.' });
      return;
    }

    const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    const isPng =
      buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
    const isWebp =
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP';

    if (!isJpeg && !isPng && !isWebp) {
      res.status(400).json({ error: 'محتوای فایل تصویر معتبر نیست.' });
      return;
    }

    const ext = isPng ? 'png' : isWebp ? 'webp' : 'jpg';
    const safeCode = product.code.replace(/[^A-Za-z0-9_-]/g, '');
    const fileName = `card_${safeCode}_${Date.now()}_${crypto.randomBytes(3).toString('hex')}.${ext}`;
    const targetPath = path.resolve(UPLOADS_DIR, fileName);
    if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({ error: 'مسیر فایل نامعتبر است.' });
      return;
    }

    fs.writeFileSync(targetPath, buffer);
    const url = `/uploads/${fileName}`;

    if (replacePrimary) {
      product.images = [url, ...product.images.filter((img) => img !== url)];
    } else if (!product.images.includes(url)) {
      product.images = [...product.images, url];
    }
    saveDb(db);

    res.status(201).json({
      matched: true,
      filename,
      productId: product.id,
      productCode: product.code,
      productName: product.name,
      url,
    });
  });

  // ---------------- ADMIN ARTICLES & AI GENERATOR ----------------
  app.get('/api/admin/articles', requireAdmin, (_req, res) => {
    const items = [...db.articles].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    res.json({ articles: items });
  });

  app.post('/api/admin/articles', requireAdmin, (req, res) => {
    const b = req.body ?? {};
    const title = String(b.title ?? '').trim();
    const content = String(b.content ?? '').trim();
    if (title.length < 3 || content.length < 10) {
      res.status(400).json({ error: 'عنوان و متن مقاله الزامی است.' });
      return;
    }
    const now = new Date().toISOString();
    const id = ++db.counters.article;
    let slug = sanitizeSlug(String(b.slug || title), `article-${id}`);
    if (db.articles.some((a) => a.slug === slug)) {
      slug = `${slug}-${id}`;
    }
    const coverRaw = String(b.coverImage ?? '').trim();
    const coverImage =
      coverRaw.startsWith('/') || /^https?:\/\//i.test(coverRaw) ? coverRaw : '';

    const article: Article = {
      id,
      title: title.slice(0, 200),
      slug,
      category: String(b.category ?? 'راهنمای خرید').trim().slice(0, 80) || 'راهنمای خرید',
      metaDescription: String(b.metaDescription ?? '').trim().slice(0, 240),
      keywords: String(b.keywords ?? '').trim().slice(0, 240),
      excerpt: String(b.excerpt ?? '').trim().slice(0, 400),
      content: content.slice(0, 50000),
      coverImage,
      readingMinutes: Math.max(1, Math.min(60, Number(b.readingMinutes) || 4)),
      isPublished: b.isPublished !== false,
      createdAt: now,
      updatedAt: now,
    };
    db.articles.unshift(article);
    saveDb(db);
    res.status(201).json({ article });
  });

  app.put('/api/admin/articles/:id', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    const idx = db.articles.findIndex((a) => a.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'مقاله یافت نشد.' });
      return;
    }
    const existing = db.articles[idx];
    const b = req.body ?? {};
    const title = String(b.title ?? existing.title).trim();
    const content = String(b.content ?? existing.content).trim();
    if (title.length < 3 || content.length < 10) {
      res.status(400).json({ error: 'عنوان و متن مقاله الزامی است.' });
      return;
    }
    let slug = sanitizeSlug(String(b.slug || existing.slug), `article-${id}`);
    if (db.articles.some((a) => a.id !== id && a.slug === slug)) {
      slug = `${slug}-${id}`;
    }
    const coverRaw = String(b.coverImage ?? existing.coverImage).trim();
    const coverImage =
      coverRaw === '' || coverRaw.startsWith('/') || /^https?:\/\//i.test(coverRaw)
        ? coverRaw
        : existing.coverImage;

    const updated: Article = {
      ...existing,
      title: title.slice(0, 200),
      slug,
      category: String(b.category ?? existing.category).trim().slice(0, 80) || existing.category,
      metaDescription: String(b.metaDescription ?? existing.metaDescription).trim().slice(0, 240),
      keywords: String(b.keywords ?? existing.keywords).trim().slice(0, 240),
      excerpt: String(b.excerpt ?? existing.excerpt).trim().slice(0, 400),
      content: content.slice(0, 50000),
      coverImage,
      readingMinutes: Math.max(1, Math.min(60, Number(b.readingMinutes) || existing.readingMinutes)),
      isPublished: typeof b.isPublished === 'boolean' ? b.isPublished : existing.isPublished,
      updatedAt: new Date().toISOString(),
    };
    db.articles[idx] = updated;
    saveDb(db);
    res.json({ article: updated });
  });

  app.delete('/api/admin/articles/:id', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    const before = db.articles.length;
    db.articles = db.articles.filter((a) => a.id !== id);
    if (db.articles.length === before) {
      res.status(404).json({ error: 'مقاله یافت نشد.' });
      return;
    }
    saveDb(db);
    res.json({ message: 'مقاله با موفقیت حذف شد.' });
  });

  app.post('/api/admin/ai/generate-article', requireAdmin, async (req, res) => {
    const topic = String(req.body?.topic ?? '').trim().slice(0, 300);
    const tone = String(req.body?.tone ?? 'guide');
    const length = String(req.body?.length ?? 'medium');

    if (topic.length < 3) {
      res.status(400).json({ error: 'لطفاً موضوع یا کلیدواژه مقاله را وارد کنید.' });
      return;
    }
    if (!db.settings.aiApiKey.trim() || !db.settings.aiBaseUrl.trim()) {
      res.status(400).json({
        error: 'لطفاً ابتدا Base URL و API Key هوش مصنوعی را در بخش تنظیمات سایت وارد کنید.',
      });
      return;
    }

    let safeBaseUrl: string;
    try {
      safeBaseUrl = await validateSafeAiBaseUrl(db.settings.aiBaseUrl);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Base URL نامعتبر است.' });
      return;
    }

    const endpoint = safeBaseUrl.endsWith('/chat/completions')
      ? safeBaseUrl
      : `${safeBaseUrl}/chat/completions`;
    const model = db.settings.aiModel.trim() || 'gpt-4o-mini';

    const toneDesc =
      tone === 'formal' ? 'رسمی و تخصصی' : tone === 'friendly' ? 'صمیمی و روان' : 'راهنمای خرید کاربردی';
    const lenDesc =
      length === 'short' ? 'حدود ۴۰۰ کلمه' : length === 'long' ? 'حدود ۹۰۰ تا ۱۲۰۰ کلمه' : 'حدود ۶۵۰ کلمه';

    const systemPrompt =
      'تو یک نویسنده حرفه‌ای سئو برای فروشگاه ایرانی «گالری کارت دعوت عروسی هیراد» هستی. ' +
      'فقط یک آبجکت JSON معتبر بدون هیچ متن اضافه برگردان با کلیدهای: ' +
      'title, slug (فقط حروف انگلیسی کوچک و خط تیره), category, metaDescription (۱۲۰ تا ۱۶۰ کاراکتر فارسی), ' +
      'keywords (فارسی با ویرگول), excerpt (۲ جمله فارسی), readingMinutes (عدد صحیح), ' +
      'content (متن کامل مقاله به فارسی؛ از ## برای تیترها، ### برای زیرتیتر و - برای بولت استفاده کن و هیچ تگ HTML ننویس).';

    const userPrompt = `یک مقاله سئو شده با موضوع «${topic}» با لحن ${toneDesc} و طول ${lenDesc} بنویس.`;

    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 45000);
      const resp = await fetch(endpoint, {
        method: 'POST',
        redirect: 'error',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${db.settings.aiApiKey.trim()}`,
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
          temperature: 0.7,
        }),
      });
      clearTimeout(timer);

      if (!resp.ok) {
        res.status(502).json({
          error: `سرویس هوش مصنوعی پاسخ نامعتبر داد (کد ${resp.status}). کلید API، Base URL و نام مدل را بررسی کنید.`,
        });
        return;
      }

      const json = (await resp.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const rawContent = String(json.choices?.[0]?.message?.content ?? '').trim();
      if (!rawContent) {
        res.status(502).json({ error: 'پاسخ خالی از سرویس هوش مصنوعی دریافت شد.' });
        return;
      }

      const cleaned = rawContent
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/i, '')
        .trim();
      const parsed = JSON.parse(cleaned) as Record<string, unknown>;

      res.json({
        article: {
          title: String(parsed.title ?? topic).slice(0, 200),
          slug: sanitizeSlug(String(parsed.slug ?? ''), 'hirad-article'),
          category: String(parsed.category ?? 'راهنمای خرید').slice(0, 80),
          metaDescription: String(parsed.metaDescription ?? '').slice(0, 240),
          keywords: String(parsed.keywords ?? '').slice(0, 240),
          excerpt: String(parsed.excerpt ?? '').slice(0, 400),
          content: String(parsed.content ?? rawContent).slice(0, 50000),
          readingMinutes: Math.max(1, Math.min(30, Number(parsed.readingMinutes) || 4)),
        },
      });
    } catch {
      res.status(502).json({
        error: 'ارتباط با سرویس هوش مصنوعی برقرار نشد یا خروجی قابل تبدیل به مقاله نبود.',
      });
    }
  });

  // ---------------- ADMIN SETTINGS & LOGS ----------------
  app.get('/api/admin/settings', requireAdmin, (_req, res) => {
    res.json({
      settings: {
        ...db.settings,
        smtpPass: db.settings.smtpPass ? '********' : '',
        smsApiKey: db.settings.smsApiKey ? '********' : '',
        aiApiKey: db.settings.aiApiKey ? '********' : '',
        hasAiApiKey: Boolean(db.settings.aiApiKey.trim()),
      },
    });
  });

  app.put('/api/admin/settings', requireAdmin, (req, res) => {
    const b = req.body ?? {};
    const nextSettings: SiteSettings = {
      ...db.settings,
      siteName: String(b.siteName ?? db.settings.siteName).trim(),
      logoText: String(b.logoText ?? db.settings.logoText).trim(),
      logoUrl: String(b.logoUrl ?? db.settings.logoUrl).trim(),
      galleryPhone: String(b.galleryPhone ?? db.settings.galleryPhone).trim(),
      galleryAddress: String(b.galleryAddress ?? db.settings.galleryAddress).trim(),
      workingHours: String(b.workingHours ?? db.settings.workingHours).trim(),
      heroTitle: String(b.heroTitle ?? db.settings.heroTitle).trim(),
      heroSubtitle: String(b.heroSubtitle ?? db.settings.heroSubtitle).trim(),
      heroCtaText: String(b.heroCtaText ?? db.settings.heroCtaText).trim(),
      aboutShort: String(b.aboutShort ?? db.settings.aboutShort).trim(),
      aboutFull: String(b.aboutFull ?? db.settings.aboutFull).trim(),
      gridColumnsDesktop: b.gridColumnsDesktop === 4 ? 4 : 3,
      gridColumnsMobile: b.gridColumnsMobile === 1 ? 1 : 2,
      instagramUrl: String(b.instagramUrl ?? db.settings.instagramUrl).trim(),
      telegramUrl: String(b.telegramUrl ?? db.settings.telegramUrl).trim(),
      rubikaUrl: String(b.rubikaUrl ?? db.settings.rubikaUrl).trim(),
      eitaaUrl: String(b.eitaaUrl ?? db.settings.eitaaUrl).trim(),
      whatsappNumber: String(b.whatsappNumber ?? db.settings.whatsappNumber).trim(),
      adminNotifyPhone: normalizeDigits(String(b.adminNotifyPhone ?? db.settings.adminNotifyPhone)),
      adminNotifyEmail: String(b.adminNotifyEmail ?? db.settings.adminNotifyEmail).trim(),
      smtpHost: String(b.smtpHost ?? db.settings.smtpHost).trim(),
      smtpPort: Number(b.smtpPort) || db.settings.smtpPort,
      smtpUser: String(b.smtpUser ?? db.settings.smtpUser).trim(),
      smtpPass:
        typeof b.smtpPass === 'string' && b.smtpPass !== '********'
          ? b.smtpPass
          : db.settings.smtpPass,
      smtpSecure: Boolean(b.smtpSecure),
      smsProvider: ['kavenegar', 'melipayamak', 'smsir', 'custom'].includes(b.smsProvider)
        ? b.smsProvider
        : db.settings.smsProvider,
      smsApiKey:
        typeof b.smsApiKey === 'string' && b.smsApiKey !== '********'
          ? b.smsApiKey.trim()
          : db.settings.smsApiKey,
      smsSenderNumber: String(b.smsSenderNumber ?? db.settings.smsSenderNumber).trim(),
      smsPatternCode: String(b.smsPatternCode ?? db.settings.smsPatternCode).trim(),
      aiBaseUrl: String(b.aiBaseUrl ?? db.settings.aiBaseUrl).trim(),
      aiModel: String(b.aiModel ?? db.settings.aiModel).trim(),
      aiApiKey:
        typeof b.aiApiKey === 'string' && b.aiApiKey !== '********'
          ? b.aiApiKey.trim()
          : db.settings.aiApiKey,
    };

    db.settings = nextSettings;
    saveDb(db);
    res.json({
      settings: {
        ...db.settings,
        smtpPass: db.settings.smtpPass ? '********' : '',
        smsApiKey: db.settings.smsApiKey ? '********' : '',
        aiApiKey: db.settings.aiApiKey ? '********' : '',
        hasAiApiKey: Boolean(db.settings.aiApiKey.trim()),
      },
      message: 'تنظیمات سایت با موفقیت ذخیره شد.',
    });
  });

  // Vite / Static serving
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(ROOT_DIR, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Hirad Gallery server running on port ${PORT}`);
  });
}

bootstrapServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
