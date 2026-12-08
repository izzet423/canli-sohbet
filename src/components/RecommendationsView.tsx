import React, { useMemo, useState } from 'react';
import { ExternalLink, Package, Search, ShoppingBag } from 'lucide-react';
import { isApkWebView, isSafeHttpUrl } from '../lib/environment';
import { containsMaliciousPayload, sanitizeSearchQuery } from '../lib/securityShield';
import type { AdSenseConfig, AffiliatePlatform, AffiliateProduct } from '../types/pultok';
import { AdSenseBanner } from './AdSenseBanner';

interface RecommendationsViewProps {
  products: AffiliateProduct[];
  adSenseConfig: AdSenseConfig;
}

type FilterOption = 'Hamısı' | AffiliatePlatform;

export const RecommendationsView: React.FC<RecommendationsViewProps> = ({
  products,
  adSenseConfig,
}) => {
  const [filter, setFilter] = useState<FilterOption>('Hamısı');
  const [searchQuery, setSearchQuery] = useState('');
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});
  const inApk = isApkWebView();

  const filteredProducts = useMemo(() => {
    const q = sanitizeSearchQuery(searchQuery).trim().toLowerCase();
    return products.filter((item) => {
      if (filter !== 'Hamısı' && item.platform !== filter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.platform.toLowerCase().includes(q) ||
        item.price.toLowerCase().includes(q)
      );
    });
  }, [products, filter, searchQuery]);

  const filterOptions: FilterOption[] = ['Hamısı', 'Temu', 'AliExpress', 'Texnologiya'];

  return (
    <div className="space-y-8 pb-16">
      {/* Header & Controls */}
      <section className="rounded-2xl border border-white/10 bg-[#131A2A] p-6 sm:p-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-medium text-amber-400">
              <ShoppingBag className="w-4 h-4" />
              <span>Seçilmiş Məhsullar · Temu, AliExpress və Texnologiya</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight text-balance">
              Tövsiyə Olunan Məhsullar
            </h1>
            <p className="text-sm text-slate-400 leading-relaxed">
              Yaradıcılar, oyunçular və texnologiya həvəskarları üçün seçilmiş faydalı avadanlıqlar
              və sərfəli təkliflər.
            </p>
          </div>

          <div className="relative w-full lg:w-72 shrink-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                const raw = e.target.value;
                setSearchQuery(containsMaliciousPayload(raw) ? sanitizeSearchQuery(raw) : raw);
              }}
              placeholder="Məhsul və ya mağaza axtar..."
              className="w-full rounded-xl border border-white/10 bg-[#0B0F19] pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-white/10">
          <div className="flex items-center gap-1 bg-[#0B0F19] p-1 rounded-xl border border-white/10 overflow-x-auto no-scrollbar max-w-full">
            {filterOptions.map((option) => {
              const active = filter === option;
              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => setFilter(option)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-amber-400 text-slate-950 font-semibold'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {option}
                </button>
              );
            })}
          </div>

          <span className="font-mono-num text-xs text-slate-400">
            Cəmi {filteredProducts.length} məhsul göstərilir
          </span>
        </div>
      </section>

      {/* Product Grid */}
      {filteredProducts.length === 0 ? (
        <section className="rounded-2xl border border-white/10 bg-[#131A2A] p-10 text-center space-y-3">
          <Package className="w-10 h-10 text-slate-500 mx-auto" />
          <h2 className="font-display text-lg font-semibold text-white">Məhsul tapılmadı</h2>
          <p className="text-sm text-slate-400 max-w-md mx-auto">
            Seçdiyiniz filtr və ya axtarış sorğusuna uyğun tövsiyə olunan məhsul yoxdur.
          </p>
          {(filter !== 'Hamısı' || searchQuery) && (
            <button
              type="button"
              onClick={() => {
                setFilter('Hamısı');
                setSearchQuery('');
              }}
              className="px-4 py-2 rounded-xl bg-amber-400 text-slate-950 text-xs font-semibold hover:bg-amber-300 transition-colors cursor-pointer"
            >
              Hamısını Göstər
            </button>
          )}
        </section>
      ) : (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProducts.map((product) => {
            const hasValidImage = isSafeHttpUrl(product.imageUrl) && !imgErrors[product.id];
            const hasValidLink = isSafeHttpUrl(product.affiliateUrl);

            return (
              <article
                key={product.id}
                className="group rounded-2xl border border-white/10 bg-[#131A2A] overflow-hidden flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5 hover:border-white/20"
              >
                <div>
                  <div className="aspect-[4/3] w-full bg-[#0B0F19] overflow-hidden relative">
                    {hasValidImage ? (
                      <img
                        src={product.imageUrl}
                        alt={product.title}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setImgErrors((prev) => ({ ...prev, [product.id]: true }))
                        }
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex flex-col items-center justify-center p-5 text-center">
                        <Package className="w-9 h-9 text-amber-400 mb-2" />
                        <span className="text-xs font-medium text-slate-300 line-clamp-2">
                          {product.title}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="p-5 space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                      <span className="font-medium text-sky-400">{product.platform}</span>
                      <span>{product.createdAt}</span>
                    </div>

                    <h2 className="font-display text-base font-semibold text-white leading-snug line-clamp-2">
                      {product.title}
                    </h2>
                  </div>
                </div>

                <div className="px-5 pb-5 pt-3 border-t border-white/10 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[11px] text-slate-400">Qiymət</p>
                    <p className="font-mono-num text-base font-bold text-amber-400">
                      {product.price}
                    </p>
                  </div>

                  {hasValidLink ? (
                    <a
                      href={product.affiliateUrl}
                      target="_blank"
                      rel="noopener noreferrer sponsored nofollow"
                      className="px-4 py-2.5 rounded-xl bg-amber-400 text-slate-950 text-xs font-semibold hover:bg-amber-300 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                    >
                      <span>Məhsula Bax</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  ) : (
                    <span className="px-4 py-2.5 rounded-xl border border-white/10 bg-[#0B0F19] text-slate-500 text-xs font-medium whitespace-nowrap shrink-0">
                      Link yoxdur
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* Quiet Affiliate Transparency Note */}
      <p className="text-xs text-slate-500 text-center">
        Tövsiyə edilən məhsullar xarici mağaza linkləridir (Temu / AliExpress / tərəfdaşlar).
        Qiymətlər və mövcudluq mağaza tərəfindən yenilənə bilər.
      </p>

      {/* Non-intrusive Google AdSense block (hidden inside APK WebView) */}
      {!inApk && (
        <div className="grid grid-cols-1 md:grid-cols-2">
          <AdSenseBanner config={adSenseConfig} variant="feed" />
        </div>
      )}
    </div>
  );
};
