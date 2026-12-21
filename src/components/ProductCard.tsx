import { ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import type { Product } from '../types.ts';
import { formatPersianNumber, formatToman, getStockLabel } from '../utils/format.ts';

interface ProductCardProps {
  product: Product;
  onSelect: (product: Product) => void;
}

export function ProductCard({ product, onSelect }: ProductCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const primaryImage = product.images[0];

  return (
    <article className="hirad-card-container group flex flex-col overflow-hidden rounded-2xl border border-[#E8DCC8]/80 bg-[#FFFFFF] p-2 sm:p-3 hirad-card-shadow transition-all duration-300 ease-out hover:-translate-y-1 hover:border-[#B89B62]/60 hover:shadow-[0_24px_48px_-22px_rgba(109,88,68,0.28)]">
      <button
        type="button"
        onClick={() => onSelect(product)}
        className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-[#F8F3E9] text-right focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B89B62]"
      >
        {primaryImage && !imgFailed ? (
          <img
            src={primaryImage}
            alt={product.name}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.05]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#F8F3E9] to-[#E8DCC8] p-4 text-center sm:p-6">
            <span className="text-xs font-semibold text-[#6D5844] sm:text-sm">{product.name}</span>
            <span className="mt-1 text-[10px] text-[#6D5844]/80 tabular-nums sm:text-xs">{product.code}</span>
          </div>
        )}
      </button>

      <div className="flex flex-1 flex-col justify-between px-1 pb-1 pt-2.5 sm:px-2.5 sm:pb-2 sm:pt-4">
        <div>
          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[10px] font-medium text-[#6D5844] sm:gap-x-2 sm:text-[11px]">
            <span className="whitespace-nowrap">{product.material}</span>
            <span aria-hidden="true" className="text-[#B89B62]">·</span>
            <span className="whitespace-nowrap">{product.shape}</span>
            <span aria-hidden="true" className="hirad-card-meta-code-sep text-[#B89B62]">·</span>
            <span className="hirad-card-meta-code whitespace-nowrap tabular-nums">{product.code}</span>
          </div>

          <h3 className="mt-1.5 line-clamp-2 text-[13px] font-bold leading-5 text-[#3B2E23] sm:mt-2 sm:text-base sm:leading-7">
            <button
              type="button"
              onClick={() => onSelect(product)}
              className="text-right transition-colors duration-150 hover:text-[#B89B62]"
            >
              {product.name}
            </button>
          </h3>

          <p className="hirad-card-detail mt-1.5 line-clamp-2 text-xs leading-6 text-[#6D5844]">
            {product.shortDescription}
          </p>
        </div>

        <div className="hirad-card-footer mt-5 flex items-end justify-between gap-3 border-t border-[#E8DCC8]/70 pt-3.5">
          <div className="min-w-0">
            <p className="whitespace-nowrap text-[13px] font-extrabold text-[#3B2E23] tabular-nums sm:text-sm">
              {formatToman(product.price)}
            </p>
            <p className="hirad-card-detail mt-0.5 text-[11px] text-[#6D5844] tabular-nums">
              حداقل {formatPersianNumber(product.minOrder)} عدد · {getStockLabel(product.stockStatus)}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onSelect(product)}
            className="hirad-card-cta inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[#E8DCC8] bg-[#FFFCF6] px-3 py-2 text-[11px] font-semibold text-[#3B2E23] whitespace-nowrap transition-all duration-200 group-hover:border-[#B89B62] group-hover:bg-[#B89B62] group-hover:text-white sm:px-3.5 sm:text-xs"
          >
            <span>جزئیات</span>
            <ArrowLeft className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-x-0.5" />
          </button>
        </div>
      </div>
    </article>
  );
}
