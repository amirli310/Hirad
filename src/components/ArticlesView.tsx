import { ArrowLeft, ArrowRight, BookOpen, Clock, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { AppRoute, Article } from '../types.ts';
import { formatPersianDate, formatPersianNumber } from '../utils/format.ts';
import { ArticleBody } from './ArticleBody.tsx';

interface ArticlesViewProps {
  onNavigate: (route: AppRoute) => void;
}

export function ArticlesView({ onNavigate }: ArticlesViewProps) {
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeArticle, setActiveArticle] = useState<Article | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/articles')
      .then((res) => res.json())
      .then((data: { articles?: Article[] }) => {
        if (!cancelled) {
          setArticles(data.articles ?? []);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Update dynamic SEO title, meta description & BlogPosting JSON-LD safely
  useEffect(() => {
    const prevTitle = document.title;
    const descMeta = document.querySelector('meta[name="description"]');
    const prevDesc = descMeta?.getAttribute('content') ?? '';
    const scriptId = 'hirad-article-jsonld';
    const existingScript = document.getElementById(scriptId);
    if (existingScript) existingScript.remove();

    if (activeArticle) {
      document.title = `${activeArticle.title} | مجله گالری هیراد`;
      if (descMeta && activeArticle.metaDescription) {
        descMeta.setAttribute('content', activeArticle.metaDescription);
      }
      const script = document.createElement('script');
      script.id = scriptId;
      script.type = 'application/ld+json';
      script.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'BlogPosting',
        headline: activeArticle.title,
        description: activeArticle.metaDescription || activeArticle.excerpt,
        articleSection: activeArticle.category,
        keywords: activeArticle.keywords,
        datePublished: activeArticle.createdAt,
        dateModified: activeArticle.updatedAt,
        inLanguage: 'fa-IR',
        author: {
          '@type': 'Organization',
          name: 'گالری کارت دعوت عروسی هیراد',
        },
      });
      document.head.appendChild(script);
    } else {
      document.title = 'مقالات و راهنمای انتخاب کارت عروسی | گالری هیراد';
    }

    return () => {
      document.title = prevTitle;
      if (descMeta) descMeta.setAttribute('content', prevDesc);
      const s = document.getElementById(scriptId);
      if (s) s.remove();
    };
  }, [activeArticle]);

  if (activeArticle) {
    return (
      <article className="mx-auto max-w-[860px] px-5 py-10 lg:px-8 lg:py-14">
        <button
          type="button"
          onClick={() => {
            setActiveArticle(null);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="mb-6 inline-flex items-center gap-2 rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-4 py-2 text-xs font-semibold text-[#3B2E23] transition-colors hover:border-[#B89B62]"
        >
          <ArrowRight className="h-4 w-4" />
          <span>بازگشت به فهرست مقالات</span>
        </button>

        <div className="overflow-hidden rounded-3xl border border-[#E8DCC8] bg-[#FFFCF6] hirad-card-shadow">
          {activeArticle.coverImage && (
            <div className="aspect-[16/9] w-full overflow-hidden border-b border-[#E8DCC8] bg-[#F8F3E9]">
              <img
                src={activeArticle.coverImage}
                alt={activeArticle.title}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
          )}

          <div className="p-6 md:p-10">
            <div className="flex flex-wrap items-center gap-3 text-xs text-[#6D5844]">
              <span className="font-bold text-[#B89B62]">{activeArticle.category}</span>
              <span>·</span>
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Clock className="h-3.5 w-3.5" />
                {formatPersianNumber(activeArticle.readingMinutes)} دقیقه مطالعه
              </span>
              <span>·</span>
              <span>{formatPersianDate(activeArticle.createdAt)}</span>
            </div>

            <h1 className="mt-4 text-2xl font-extrabold leading-[1.45] text-[#3B2E23] md:text-3xl">
              {activeArticle.title}
            </h1>

            {activeArticle.excerpt && (
              <p className="mt-4 rounded-2xl border border-[#E8DCC8]/80 bg-[#F8F3E9]/70 p-4 text-sm leading-7 text-[#6D5844]">
                {activeArticle.excerpt}
              </p>
            )}

            <div className="mt-8">
              <ArticleBody content={activeArticle.content} />
            </div>

            {activeArticle.keywords && (
              <div className="mt-8 border-t border-[#E8DCC8]/80 pt-5 text-xs text-[#6D5844]">
                <strong className="text-[#3B2E23]">کلیدواژه‌ها:</strong> {activeArticle.keywords}
              </div>
            )}

            <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E8DCC8] bg-[#F8F3E9] p-5">
              <div>
                <p className="text-sm font-bold text-[#3B2E23]">آماده انتخاب کارت دعوت مراسم خود هستید؟</p>
                <p className="mt-1 text-xs text-[#6D5844]">
                  بیش از ۱۳۰ مدل کارت مخملی، طلقی، گراف و فانتزی در گالری هیراد آماده سفارش هستند.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('gallery')}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#B89B62] px-6 text-xs font-semibold text-white transition-all hover:bg-[#a38751]"
              >
                <span>مشاهده گالری کارت‌ها</span>
                <ArrowLeft className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </article>
    );
  }

  return (
    <section className="mx-auto max-w-[1280px] px-5 py-12 lg:px-8 lg:py-16">
      <div className="border-b border-[#E8DCC8]/80 pb-6">
        <div className="flex items-center gap-2 text-xs font-bold text-[#B89B62]">
          <BookOpen className="h-4 w-4" />
          <span>مجله و راهنمای هیراد</span>
        </div>
        <h1 className="mt-2 text-2xl font-extrabold text-[#3B2E23] md:text-3xl">
          مقالات و راهنمای انتخاب کارت دعوت عروسی
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-7 text-[#6D5844]">
          نکات تخصصی درباره انتخاب جنس کارت، نوشتن متن دعوت‌نامه، محاسبه تیراژ و ترندهای طراحی مراسم.
        </p>
      </div>

      {loading ? (
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-80 animate-pulse rounded-2xl border border-[#E8DCC8] bg-[#FFFFFF]" />
          ))}
        </div>
      ) : articles.length === 0 ? (
        <div className="mt-10 rounded-3xl border border-[#E8DCC8] bg-[#FFFCF6] p-12 text-center">
          <Sparkles className="mx-auto h-8 w-8 text-[#B89B62]" />
          <p className="mt-3 text-sm font-bold text-[#3B2E23]">هنوز مقاله‌ای منتشر نشده است</p>
          <p className="mt-1 text-xs text-[#6D5844]">به‌زودی مطالب آموزشی و راهنماهای جدید در این بخش قرار می‌گیرند.</p>
        </div>
      ) : (
        <div className="mt-9 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {articles.map((a) => (
            <button
              key={a.id}
              type="button"
              onClick={() => {
                setActiveArticle(a);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="group flex flex-col overflow-hidden rounded-2xl border border-[#E8DCC8] bg-[#FFFCF6] text-right hirad-card-shadow transition-all duration-200 hover:-translate-y-0.5 hover:border-[#B89B62]"
            >
              <div className="aspect-[16/10] w-full overflow-hidden border-b border-[#E8DCC8]/75 bg-[#F8F3E9]">
                {a.coverImage ? (
                  <img
                    src={a.coverImage}
                    alt={a.title}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#F8F3E9] to-[#E8DCC8]/60 p-6 text-center">
                    <BookOpen className="h-7 w-7 text-[#B89B62]" />
                    <span className="mt-2 text-xs font-semibold text-[#6D5844]">{a.category}</span>
                  </div>
                )}
              </div>
              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-center justify-between gap-2 text-[11px] text-[#6D5844]">
                  <span className="font-bold text-[#B89B62]">{a.category}</span>
                  <span className="tabular-nums">{formatPersianNumber(a.readingMinutes)} دقیقه</span>
                </div>
                <h2 className="mt-2.5 text-base font-bold leading-7 text-[#3B2E23] transition-colors group-hover:text-[#B89B62]">
                  {a.title}
                </h2>
                <p className="mt-2 line-clamp-3 flex-1 text-xs leading-6 text-[#6D5844]">
                  {a.excerpt || a.metaDescription}
                </p>
                <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-[#3B2E23]">
                  <span>مطالعه مقاله</span>
                  <ArrowLeft className="h-3.5 w-3.5 text-[#B89B62]" />
                </span>
              </div>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
