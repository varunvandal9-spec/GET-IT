import React, { useState, useEffect } from 'react';
import HeroBanner from '../components/customer/HeroBanner';
import CategoryList from '../components/customer/CategoryList';
import ProductCard from '../components/customer/ProductCard';
import ProductGridSkeleton from '../components/customer/ProductSkeleton';
import { apiFetch } from '../config/api';
import { ArrowRight, Sparkles, Flame, ChevronRight } from 'lucide-react';

export default function HomePage({
  categories,
  onOpenProductDetail,
  onExploreProducts,
  onSelectCategory,
  onBuyNow
}) {
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [topDeals, setTopDeals] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadHomeProducts() {
      try {
        setLoading(true);
        // Fetch top rated
        const res1 = await apiFetch('/products?sort=rating_desc&limit=8');
        if (res1.success) setFeaturedProducts(res1.products || []);

        // Fetch top deals
        const res2 = await apiFetch('/products?sort=discount_desc&limit=8');
        if (res2.success) setTopDeals(res2.products || []);
      } catch (err) {
        console.error('Failed to load homepage products:', err);
      } finally {
        setLoading(false);
      }
    }

    loadHomeProducts();
  }, []);

  return (
    <div className="space-y-12 pb-16">
      {/* Hero Banner */}
      <HeroBanner
        onShopNow={onExploreProducts}
        onExploreCategory={(slug) => onSelectCategory(slug)}
      />

      {/* Categories Grid */}
      <CategoryList
        categories={categories}
        selectedCategory="all"
        onSelectCategory={(slug) => onSelectCategory(slug)}
      />

      {/* Lightning Deals Row */}
      <section className="bg-gradient-to-r from-amber-500/10 via-rose-500/10 to-orange-500/10 p-6 sm:p-8 rounded-3xl border border-amber-200/60 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-600 text-white flex items-center justify-center shadow-md shadow-rose-600/30">
              <Flame className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl sm:text-2xl font-black text-slate-900">Lightning Mega Deals</h2>
                <span className="px-2 py-0.5 text-[10px] font-black uppercase bg-rose-600 text-white rounded-md">
                  Up to 40% OFF
                </span>
              </div>
              <p className="text-xs text-slate-500">Hand-picked bargains with express doorstep delivery</p>
            </div>
          </div>

          <button
            onClick={onExploreProducts}
            className="text-xs font-bold text-rose-700 hover:text-rose-800 flex items-center gap-1 self-start sm:self-auto bg-white/80 px-3 py-1.5 rounded-xl border border-rose-200"
          >
            <span>View All Deals</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {loading ? (
          <ProductGridSkeleton count={4} />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {topDeals.map((prod) => (
              <ProductCard
                key={prod.id}
                product={prod}
                onOpenDetail={onOpenProductDetail}
                onBuyNow={onBuyNow}
              />
            ))}
          </div>
        )}
      </section>

      {/* Featured Flagship Products Grid */}
      <section className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-emerald-600" />
              <h2 className="text-xl sm:text-2xl font-black text-slate-900">Customer Favorites & Best Sellers</h2>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">Top-rated items loved by thousands of shoppers</p>
          </div>

          <button
            onClick={onExploreProducts}
            className="text-xs sm:text-sm font-extrabold text-emerald-700 hover:text-emerald-800 flex items-center gap-1"
          >
            <span>Explore 1,300+ Catalog</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {loading ? (
          <ProductGridSkeleton count={8} />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {featuredProducts.map((prod) => (
              <ProductCard
                key={prod.id}
                product={prod}
                onOpenDetail={onOpenProductDetail}
                onBuyNow={onBuyNow}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
