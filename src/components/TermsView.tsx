import { FileText, ShieldCheck, ArrowRight } from 'lucide-react';
import type { AppRoute } from '../types.ts';

interface TermsViewProps {
  onNavigate: (route: AppRoute) => void;
}

const SECTIONS = [
  {
    title: '۱. ثبت سفارش و نحوه پرداخت',
    body: 'ثبت سفارش در سایت به منزله پرداخت اینترنتی نیست. پس از ثبت اطلاعات، کارشناسان گالری هیراد برای تأیید نهایی متن، موجودی و زمان تحویل با شما تماس می‌گیرند. تسویه حساب به صورت حضوری و طبق هماهنگی انجام می‌شود.',
  },
  {
    title: '۲. حداقل تیراژ و قیمت‌ها',
    body: 'حداقل تعداد سفارش برای هر مدل کارت در صفحه محصول درج شده است (معمولاً ۵۰ عدد). قیمت نمایش‌داده‌شده در سایت برآورد اولیه کارت خام است و در صورت درخواست چاپ خاص یا خدمات تکمیلی، هزینه نهایی هنگام هماهنگی اعلام می‌گردد.',
  },
  {
    title: '۳. مسئولیت بررسی اطلاعات چاپ',
    body: 'مسئولیت صحت املای اسامی عروس و داماد، تاریخ، ساعت، نام و نشانی تالار، متن انتخابی و شماره تلفن درج‌شده روی کارت (مانند شماره اطلاع‌رسانی عدم حضور) بر عهده سفارش‌دهنده است. لطفاً پیش از تأیید نهایی چاپ، تمام اطلاعات را با دقت بازبینی کنید.',
  },
  {
    title: '۴. تغییر جزئی در تجدید چاپ',
    body: 'به علت تجدید چاپ دوره‌ای کارت‌ها توسط تولیدکننده، احتمال ۱۰ تا ۱۵ درصد تفاوت جزئی در طیف رنگ، بافت مقوا، جنس کاغذ و مدل پاپیون نسبت به تصویر یا نمونه قبلی کاملاً طبیعی است.',
  },
  {
    title: '۵. شمارش و تحویل سفارش',
    body: 'خواهشمند است هنگام تحویل گرفتن بسته، تعداد کارت‌ها را با دقت شمارش و سلامت ظاهری آن‌ها را بررسی نمایید. پس از تحویل و تأیید دریافت، امکان پذیرش ادعای کسری وجود نخواهد داشت.',
  },
  {
    title: '۶. زمان آماده‌سازی و تغییر یا لغو سفارش',
    body: 'زمان آماده‌سازی پس از تأیید نهایی طرح و متن محاسبه و اعلام می‌شود. تغییر یا لغو سفارش تنها پیش از شروع مراحل چاپ و آماده‌سازی امکان‌پذیر است؛ پس از آغاز چاپ اختصاصی، امکان لغو یا بازگشت وجه وجود ندارد.',
  },
  {
    title: '۷. حریم خصوصی مشتریان',
    body: 'شماره تماس، نام و اطلاعات مراسم شما صرفاً برای هماهنگی، چاپ کارت دعوت و اطلاع‌رسانی وضعیت سفارش استفاده می‌شود و به هیچ شخص یا مجموعه دیگری واگذار نمی‌گردد.',
  },
];

export function TermsView({ onNavigate }: TermsViewProps) {
  return (
    <section className="mx-auto max-w-[920px] px-5 py-12 lg:px-8 lg:py-16">
      <div className="rounded-3xl border border-[#E8DCC8] bg-[#FFFCF6] p-7 hirad-card-shadow md:p-11">
        <div className="flex items-center gap-3 text-[#B89B62]">
          <FileText className="h-5 w-5" />
          <span className="text-xs font-bold">شفافیت و اعتماد</span>
        </div>
        <h1 className="mt-3 text-2xl font-extrabold text-[#3B2E23] md:text-3xl">
          قوانین و شرایط سفارش و چاپ
        </h1>
        <p className="mt-3 text-sm leading-7 text-[#6D5844]">
          پیش از ثبت سفارش کارت دعوت عروسی در گالری هیراد، لطفاً موارد زیر را مطالعه فرمایید تا روند طراحی، چاپ و تحویل سفارش شما با آرامش و دقت کامل انجام شود.
        </p>

        <div className="mt-8 space-y-4">
          {SECTIONS.map((sec) => (
            <div
              key={sec.title}
              className="rounded-2xl border border-[#E8DCC8]/85 bg-[#FFFFFF] p-5"
            >
              <h2 className="text-sm font-bold text-[#3B2E23]">{sec.title}</h2>
              <p className="mt-2 text-xs leading-7 text-[#6D5844] md:text-sm md:leading-7">
                {sec.body}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[#E8DCC8]/80 pt-6">
          <div className="flex items-center gap-2 text-xs font-medium text-[#345C45]">
            <ShieldCheck className="h-4 w-4 shrink-0" />
            <span>ثبت سفارش در سایت به معنای مطالعه و پذیرش شرایط بالا است.</span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('gallery')}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#B89B62] px-6 text-xs font-semibold text-white transition-all hover:bg-[#a38751]"
          >
            <ArrowRight className="h-4 w-4" />
            <span>بازگشت به گالری کارت‌ها</span>
          </button>
        </div>
      </div>
    </section>
  );
}
