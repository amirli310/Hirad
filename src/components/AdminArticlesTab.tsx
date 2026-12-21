import { Edit3, Plus, Sparkles, Trash2, Upload } from 'lucide-react';
import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import type { Article } from '../types.ts';
import { formatPersianDate, formatPersianNumber } from '../utils/format.ts';

interface AdminArticlesTabProps {
  token: string;
  onToast: (type: 'success' | 'error', text: string) => void;
  hasAiApiKey: boolean;
  onGoToSettings: () => void;
}

export function AdminArticlesTab({
  token,
  onToast,
  hasAiApiKey,
  onGoToSettings,
}: AdminArticlesTabProps) {
  const [articles, setArticles] = useState<Article[]>([]);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [category, setCategory] = useState('راهنمای خرید');
  const [metaDescription, setMetaDescription] = useState('');
  const [keywords, setKeywords] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [content, setContent] = useState('');
  const [coverImage, setCoverImage] = useState('');
  const [readingMinutes, setReadingMinutes] = useState('4');
  const [isPublished, setIsPublished] = useState(true);
  const [uploadingCover, setUploadingCover] = useState(false);

  // AI generation state
  const [aiTopic, setAiTopic] = useState('');
  const [aiTone, setAiTone] = useState<'formal' | 'friendly' | 'guide'>('guide');
  const [aiLength, setAiLength] = useState<'short' | 'medium' | 'long'>('medium');
  const [generating, setGenerating] = useState(false);

  const loadArticles = useCallback(async () => {
    const res = await fetch('/api/admin/articles', {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      const data = (await res.json()) as { articles: Article[] };
      setArticles(data.articles);
    }
  }, [token]);

  useEffect(() => {
    void loadArticles();
  }, [loadArticles]);

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setSlug('');
    setCategory('راهنمای خرید');
    setMetaDescription('');
    setKeywords('');
    setExcerpt('');
    setContent('');
    setCoverImage('');
    setReadingMinutes('4');
    setIsPublished(true);
    setAiTopic('');
  };

  const openEdit = (a: Article) => {
    setEditingId(a.id);
    setTitle(a.title);
    setSlug(a.slug);
    setCategory(a.category);
    setMetaDescription(a.metaDescription);
    setKeywords(a.keywords);
    setExcerpt(a.excerpt);
    setContent(a.content);
    setCoverImage(a.coverImage);
    setReadingMinutes(String(a.readingMinutes));
    setIsPublished(a.isPublished);
    setFormOpen(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCoverUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCover(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('خواندن فایل ناموفق بود.'));
        reader.readAsDataURL(file);
      });
      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ dataUrl }),
      });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        onToast('error', data.error || 'آپلود تصویر کاور ناموفق بود.');
        return;
      }
      setCoverImage(data.url);
      onToast('success', 'تصویر کاور با موفقیت آپلود شد.');
    } catch {
      onToast('error', 'خطا در آپلود تصویر کاور.');
    } finally {
      setUploadingCover(false);
      e.target.value = '';
    }
  };

  const handleGenerateAi = async () => {
    if (!aiTopic.trim()) {
      onToast('error', 'لطفاً موضوع یا کلیدواژه مقاله را وارد کنید.');
      return;
    }
    setGenerating(true);
    try {
      const res = await fetch('/api/admin/ai/generate-article', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          topic: aiTopic.trim(),
          tone: aiTone,
          length: aiLength,
        }),
      });
      const data = (await res.json()) as {
        article?: {
          title?: string;
          slug?: string;
          category?: string;
          metaDescription?: string;
          keywords?: string;
          excerpt?: string;
          content?: string;
          readingMinutes?: number;
        };
        error?: string;
      };
      if (!res.ok || !data.article) {
        onToast('error', data.error || 'تولید متن با هوش مصنوعی انجام نشد.');
        return;
      }
      const g = data.article;
      if (g.title) setTitle(g.title);
      if (g.slug) setSlug(g.slug);
      if (g.category) setCategory(g.category);
      if (g.metaDescription) setMetaDescription(g.metaDescription);
      if (g.keywords) setKeywords(g.keywords);
      if (g.excerpt) setExcerpt(g.excerpt);
      if (g.content) setContent(g.content);
      if (g.readingMinutes) setReadingMinutes(String(g.readingMinutes));
      onToast('success', 'پیش‌نویس مقاله توسط هوش مصنوعی تولید شد. قبل از انتشار بازبینی کنید.');
    } catch {
      onToast('error', 'خطا در ارتباط با سرور هوش مصنوعی.');
    } finally {
      setGenerating(false);
    }
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    const payload = {
      title,
      slug,
      category,
      metaDescription,
      keywords,
      excerpt,
      content,
      coverImage,
      readingMinutes: Number(readingMinutes) || 4,
      isPublished,
    };
    const url = editingId ? `/api/admin/articles/${editingId}` : '/api/admin/articles';
    const method = editingId ? 'PUT' : 'POST';

    const res = await fetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      onToast('error', data.error || 'ذخیره مقاله ناموفق بود.');
      return;
    }
    onToast('success', editingId ? 'مقاله ویرایش شد.' : 'مقاله جدید ثبت شد.');
    resetForm();
    setFormOpen(false);
    void loadArticles();
  };

  const handleDelete = async (id: number) => {
    const res = await fetch(`/api/admin/articles/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      onToast('success', 'مقاله حذف شد.');
      void loadArticles();
    } else {
      onToast('error', 'حذف مقاله انجام نشد.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold text-[#3B2E23]">مدیریت مقالات و سئو</h2>
          <p className="mt-0.5 text-xs text-[#6D5844]">
            تولید و انتشار مقالات راهنمای خرید با پشتیبانی از هوش مصنوعی (API و Base URL دلخواه)
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            resetForm();
            setFormOpen((prev) => !prev);
          }}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#B89B62] px-5 text-xs font-semibold text-white transition-all hover:bg-[#a38751]"
        >
          <Plus className="h-4 w-4" />
          <span>{formOpen ? 'بستن فرم' : 'مقاله جدید'}</span>
        </button>
      </div>

      {formOpen && (
        <div className="space-y-5 rounded-3xl border border-[#E8DCC8] bg-[#FFFCF6] p-6 hirad-card-shadow">
          {/* AI Writer Box */}
          <div className="rounded-2xl border border-[#B89B62]/45 bg-[#F8F3E9] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold text-[#3B2E23]">
                <Sparkles className="h-4 w-4 text-[#B89B62]" />
                <span>تولید پیش‌نویس مقاله با هوش مصنوعی</span>
              </div>
              {!hasAiApiKey && (
                <button
                  type="button"
                  onClick={onGoToSettings}
                  className="text-xs font-semibold text-[#8E3E3B] underline"
                >
                  تنظیم API Key و Base URL در تنظیمات
                </button>
              )}
            </div>
            <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-12">
              <input
                type="text"
                value={aiTopic}
                onChange={(e) => setAiTopic(e.target.value)}
                placeholder="موضوع یا کلیدواژه: مثلاً راهنمای انتخاب کارت عروسی مخملی و طلقی"
                className="hirad-soft-input min-h-[42px] rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-3 text-xs md:col-span-5"
              />
              <select
                value={aiTone}
                onChange={(e) => setAiTone(e.target.value as 'formal' | 'friendly' | 'guide')}
                className="hirad-soft-input min-h-[42px] rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-3 text-xs md:col-span-2"
              >
                <option value="guide">راهنمای خرید</option>
                <option value="friendly">صمیمی</option>
                <option value="formal">رسمی و تخصصی</option>
              </select>
              <select
                value={aiLength}
                onChange={(e) => setAiLength(e.target.value as 'short' | 'medium' | 'long')}
                className="hirad-soft-input min-h-[42px] rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-3 text-xs md:col-span-2"
              >
                <option value="short">کوتاه</option>
                <option value="medium">متوسط</option>
                <option value="long">جامع</option>
              </select>
              <button
                type="button"
                disabled={generating || !hasAiApiKey}
                onClick={() => void handleGenerateAi()}
                className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-[#3B2E23] px-4 text-xs font-semibold text-white transition-all hover:bg-[#2a2018] disabled:opacity-50 md:col-span-3"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>{generating ? 'در حال نگارش...' : 'تولید متن'}</span>
              </button>
            </div>
          </div>

          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#3B2E23]">عنوان مقاله (H1)</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="hirad-soft-input mt-1.5 min-h-[42px] w-full rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-3 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#3B2E23]">نامک سئو (Slug انگلیسی یا فارسی)</label>
                <input
                  type="text"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="مثلاً: velvet-wedding-card-guide"
                  className="hirad-soft-input mt-1.5 min-h-[42px] w-full rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-3 text-xs"
                  dir="ltr"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#3B2E23]">دسته‌بندی</label>
                <input
                  type="text"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="hirad-soft-input mt-1.5 min-h-[42px] w-full rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-3 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#3B2E23]">مدت مطالعه (دقیقه)</label>
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={readingMinutes}
                  onChange={(e) => setReadingMinutes(e.target.value)}
                  className="hirad-soft-input mt-1.5 min-h-[42px] w-full rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-3 text-xs tabular-nums"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-[#3B2E23]">توضیحات متا سئو (۱۲۰ تا ۱۶۰ کاراکتر)</label>
                <input
                  type="text"
                  value={metaDescription}
                  onChange={(e) => setMetaDescription(e.target.value)}
                  className="hirad-soft-input mt-1.5 min-h-[42px] w-full rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-3 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#3B2E23]">کلیدواژه‌ها (با ویرگول جدا کنید)</label>
                <input
                  type="text"
                  value={keywords}
                  onChange={(e) => setKeywords(e.target.value)}
                  className="hirad-soft-input mt-1.5 min-h-[42px] w-full rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-3 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#3B2E23]">تصویر کاور مقاله</label>
                <div className="mt-1.5 flex items-center gap-2">
                  <label className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-4 text-xs font-semibold text-[#3B2E23] hover:border-[#B89B62]">
                    <Upload className="h-3.5 w-3.5 text-[#B89B62]" />
                    <span>{uploadingCover ? 'در حال آپلود...' : 'آپلود تصویر'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => void handleCoverUpload(e)}
                      className="hidden"
                    />
                  </label>
                  {coverImage && (
                    <button
                      type="button"
                      onClick={() => setCoverImage('')}
                      className="text-xs text-[#8E3E3B] underline"
                    >
                      حذف کاور
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#3B2E23]">خلاصه کوتاه مقاله</label>
              <textarea
                rows={2}
                value={excerpt}
                onChange={(e) => setExcerpt(e.target.value)}
                className="hirad-soft-input mt-1.5 w-full rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] p-3 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#3B2E23]">
                متن مقاله (از <code>## </code> برای تیتر، <code>### </code> برای زیرتیتر و <code>- </code> برای بولت استفاده کنید)
              </label>
              <textarea
                required
                rows={10}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                className="hirad-soft-input mt-1.5 w-full rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] p-3 text-xs leading-7"
              />
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#3B2E23]">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
              />
              <span>منتشر شود (در سایت و نقشه sitemap.xml نمایش داده شود)</span>
            </label>

            <div className="flex gap-3">
              <button
                type="submit"
                className="min-h-[44px] rounded-xl bg-[#B89B62] px-7 text-xs font-semibold text-white hover:bg-[#a38751]"
              >
                {editingId ? 'ذخیره تغییرات مقاله' : 'ثبت مقاله'}
              </button>
              <button
                type="button"
                onClick={() => {
                  resetForm();
                  setFormOpen(false);
                }}
                className="min-h-[44px] rounded-xl border border-[#E8DCC8] bg-[#FFFFFF] px-5 text-xs font-medium text-[#6D5844]"
              >
                انصراف
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="overflow-x-auto rounded-3xl border border-[#E8DCC8] bg-[#FFFCF6] hirad-card-shadow">
        <table className="w-full min-w-[680px] text-right text-xs">
          <thead className="border-b border-[#E8DCC8] bg-[#F8F3E9]/70 text-[#6D5844]">
            <tr>
              <th className="p-4 font-bold">عنوان مقاله</th>
              <th className="p-4 font-bold">دسته‌بندی</th>
              <th className="p-4 font-bold">مطالعه</th>
              <th className="p-4 font-bold">وضعیت</th>
              <th className="p-4 font-bold">تاریخ</th>
              <th className="p-4 font-bold">عملیات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E8DCC8]/60">
            {articles.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-8 text-center text-[#6D5844]">
                  هنوز مقاله‌ای ثبت نشده است.
                </td>
              </tr>
            ) : (
              articles.map((a) => (
                <tr key={a.id} className="hover:bg-[#F8F3E9]/40">
                  <td className="p-4 font-semibold text-[#3B2E23]">{a.title}</td>
                  <td className="p-4 text-[#6D5844]">{a.category}</td>
                  <td className="p-4 tabular-nums text-[#6D5844]">
                    {formatPersianNumber(a.readingMinutes)} دقیقه
                  </td>
                  <td className="p-4">
                    <span className={a.isPublished ? 'font-semibold text-[#345C45]' : 'text-[#8E3E3B]'}>
                      {a.isPublished ? 'منتشر شده' : 'پیش‌نویس'}
                    </span>
                  </td>
                  <td className="p-4 text-[#6D5844]">{formatPersianDate(a.createdAt)}</td>
                  <td className="p-4">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEdit(a)}
                        aria-label="ویرایش مقاله"
                        className="rounded-lg border border-[#E8DCC8] p-2 text-[#3B2E23] hover:border-[#B89B62]"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(a.id)}
                        aria-label="حذف مقاله"
                        className="rounded-lg border border-[#EAD0CF] p-2 text-[#8E3E3B] hover:bg-[#FAF0F0]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
