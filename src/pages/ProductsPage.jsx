import React, { useState, useEffect } from 'react';
import ProductCard from '../components/customer/ProductCard';
import ProductFilters from '../components/customer/ProductFilters';
import ProductGridSkeleton from '../components/customer/ProductSkeleton';
import { apiFetch } from '../config/api';
import { Layers, ChevronLeft, ChevronRight, Search, Loader2 } from 'lucide-react';

export default function ProductsPage({
  categories,
  selectedCategory,
  setSelectedCategory,
  searchQuery,
  setSearchQuery,
  onOpenProductDetail,
  onBuyNow
}) {
  const [products, setProducts] = useState([]);
  const [brands, setBrands] = useState([]);
  const [selectedBrands, setSelectedBrands] = useState([]);
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [minRating, setMinRating] = useState(0);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState('newest');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);

  // Fetch Brands list based on category
  useEffect(() => {
    async function loadBrands() {
      try {
        const res = await apiFetch(`/products/brands?category=${selectedCategory}`);
        if (res.success) setBrands(res.brands || []);
      } catch (err) {
        console.error('Failed to load brands:', err);
      }
    }
    loadBrands();
  }, [selectedCategory]);

  // Fetch Products based on all filters
  useEffect(() => {
    async function loadFilteredProducts() {
      try {
        setLoading(true);
        const params = new URLSearchParams();
        if (searchQuery) params.append('q', searchQuery);
        if (selectedCategory && selectedCategory !== 'all') params.append('category', selectedCategory);
        if (selectedBrands.length > 0) params.append('brand', selectedBrands.join(','));
        if (minPrice) params.append('minPrice', minPrice);
        if (maxPrice) params.append('maxPrice', maxPrice);
        if (minRating > 0) params.append('minRating', minRating);
        if (inStockOnly) params.append('inStock', 'true');
        if (sortBy) params.append('sort', sortBy);
        params.append('page', currentPage);
        params.append('limit', 20);

        const res = await apiFetch(`/products?${params.toString()}`);
        if (res.success) {
          setProducts(res.products || []);
          if (res.pagination) {
            setTotalPages(res.pagination.totalPages || 1);
            setTotalCount(res.pagination.total || 0);
          }
        }
      } catch (err) {
        console.error('Failed to fetch products:', err);
      } finally {
        setLoading(false);
      }
    }

    loadFilteredProducts();
  }, [
    searchQuery,
    selectedCategory,
    selectedBrands,
    minPrice,
    maxPrice,
    minRating,
    inStockOnly,
    sortBy,
    currentPage
  ]);

  const handleResetFilters = () => {
    setSelectedCategory('all');
    setSelectedBrands([]);
    setMinPrice('');
    setMaxPrice('');
    setMinRating(0);
    setInStockOnly(false);
    setSortBy('newest');
    setSearchQuery('');
    setCurrentPage(1);
  };

  return (
    <div className="space-y-6 pb-16">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
              {selectedCategory !== 'all'
                ? categories.find((c) => c.slug === selectedCategory)?.name || 'Catalog'
                : 'Browse All Products'}
            </h1>
            <span className="px-2.5 py-0.5 text-xs font-black rounded-full bg-emerald-100 text-emerald-800">
              {totalCount} Items
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            {searchQuery ? `Search results for "${searchQuery}"` : 'Browse authentic electronics, fashion, groceries, and home goods'}
          </p>
        </div>
      </div>

      {/* Main Filter & Product Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Sidebar Filters */}
        <div className="lg:col-span-3 sticky top-24">
          <ProductFilters
            categories={categories}
            brands={brands}
            selectedCategory={selectedCategory}
            setSelectedCategory={(cat) => {
              setSelectedCategory(cat);
              setCurrentPage(1);
            }}
            selectedBrands={selectedBrands}
            setSelectedBrands={(b) => {
              setSelectedBrands(b);
              setCurrentPage(1);
            }}
            minPrice={minPrice}
            setMinPrice={(p) => {
              setMinPrice(p);
              setCurrentPage(1);
            }}
            maxPrice={maxPrice}
            setMaxPrice={(p) => {
              setMaxPrice(p);
              setCurrentPage(1);
            }}
            minRating={minRating}
            setMinRating={(r) => {
              setMinRating(r);
              setCurrentPage(1);
            }}
            inStockOnly={inStockOnly}
            setInStockOnly={(stk) => {
              setInStockOnly(stk);
              setCurrentPage(1);
            }}
            sortBy={sortBy}
            setSortBy={(s) => {
              setSortBy(s);
              setCurrentPage(1);
            }}
            onResetFilters={handleResetFilters}
          />
        </div>

        {/* Product Grid & Pagination */}
        <div className="lg:col-span-9 space-y-6">
          {loading ? (
            <ProductGridSkeleton count={9} />
          ) : products.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 mx-auto">
                <Search className="w-8 h-8" />
              </div>
              <h3 className="font-extrabold text-slate-900 text-lg">No Products Found</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                We couldn't find any products matching your active filters. Try broadening your criteria or reset filters.
              </p>
              <button
                onClick={handleResetFilters}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 transition-colors shadow-sm"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {products.map((prod) => (
                  <ProductCard
                    key={prod.id}
                    product={prod}
                    onOpenDetail={onOpenProductDetail}
                    onBuyNow={onBuyNow}
                  />
                ))}
              </div>

              {/* Pagination Controls */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between pt-6 border-t border-slate-200">
                  <span className="text-xs font-medium text-slate-500">
                    Page <strong>{currentPage}</strong> of <strong>{totalPages}</strong> ({totalCount} items)
                  </span>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                      disabled={currentPage <= 1}
                      className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-30 disabled:pointer-events-none transition-colors"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>

                    <div className="flex items-center gap-1">
                      {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                        let pageNum = i + 1;
                        if (totalPages > 5 && currentPage > 3) {
                          pageNum = currentPage - 2 + i;
                          if (pageNum > totalPages) pageNum = totalPages - 4 + i;
                        }
                        return (
                          <button
                            key={pageNum}
                            onClick={() => setCurrentPage(pageNum)}
                            className={`w-8 h-8 rounded-lg text-xs font-bold transition-all ${
                              currentPage === pageNum
                                ? 'bg-emerald-600 text-white shadow-sm'
                                : 'text-slate-700 hover:bg-slate-100'
                            }`}
                          >
                            {pageNum}
                          </button>
                        );
                      })}
                    </div>

                    <button
                      onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
                      disabled={currentPage >= totalPages}
                      className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-30 disabled:pointer-events-none transition-colors"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
