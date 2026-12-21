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
    <article className="group flex flex-col border border-[#E8DCC8] bg-[#FFFFFF] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#B89B62]/70 hover:shadow-[0_12px_30px_-14px_rgba(109,88,68,0.22)]">
      <button
        type="button"
        onClick={() => onSelect(product)}
        className="relative aspect-[4/3] w-full overflow-hidden bg-[#F8F3E9] text-right focus-visible:outline-2 focus-visible:outline-[#B89B62]"
      >
        {primaryImage && !imgFailed ? (
          <img
            src={primaryImage}
            alt={product.name}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#F8F3E9] to-[#E8DCC8] p-6 text-center">
            <span className="text-sm font-semibold text-[#6D5844]">{product.name}</span>
            <span className="mt-1 text-xs text-[#6D5844]/80 tabular-nums">{product.code}</span>
          </div>
        )}
      </button>

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="flex items-center gap-2 text-xs text-[#6D5844]">
            <span>{product.material}</span>
            <span aria-hidden="true">·</span>
            <span>{product.shape}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{product.code}</span>
          </div>

          <h3 className="mt-2 text-base font-semibold text-[#3B2E23]">
            <button
              type="button"
              onClick={() => onSelect(product)}
              className="text-right transition-colors hover:text-[#B89B62]"
            >
              {product.name}
            </button>
          </h3>

          <p className="mt-2 line-clamp-2 text-xs leading-6 text-[#6D5844]">
            {product.shortDescription}
          </p>
        </div>

        <div className="mt-5 flex items-end justify-between gap-3 border-t border-[#E8DCC8]/70 pt-4">
          <div>
            <p className="text-sm font-bold text-[#3B2E23] tabular-nums">
              {formatToman(product.price)}
            </p>
            <p className="mt-0.5 text-[11px] text-[#6D5844] tabular-nums">
              حداقل {formatPersianNumber(product.minOrder)} عدد · {getStockLabel(product.stockStatus)}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onSelect(product)}
            className="shrink-0 border border-[#E8DCC8] bg-[#FFFCF6] px-3.5 py-2 text-xs font-medium text-[#3B2E23] whitespace-nowrap transition-colors duration-150 hover:border-[#B89B62] hover:bg-[#B89B62] hover:text-white"
          >
            مشاهده جزئیات
          </button>
        </div>
      </div>
    </article>
  );
}
