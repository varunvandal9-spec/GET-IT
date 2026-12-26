import React from 'react';
import {
  Smartphone,
  Laptop,
  Headphones,
  Watch,
  Camera,
  Shirt,
  Sparkles,
  Footprints,
  Utensils,
  Armchair,
  Heart,
  ShoppingBag,
  BookOpen,
  Dumbbell,
  Gamepad2,
  Briefcase,
  Activity,
  Car,
  Grid
} from 'lucide-react';

const iconMap = {
  Smartphone,
  Laptop,
  Headphones,
  Watch,
  Camera,
  Shirt,
  Sparkles,
  Footprints,
  Utensils,
  Armchair,
  Heart,
  ShoppingBag,
  BookOpen,
  Dumbbell,
  Gamepad2,
  Briefcase,
  Activity,
  Car
};

export default function CategoryList({ categories, selectedCategory, onSelectCategory }) {
  return (
    <div className="my-8">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">Explore by Category</h2>
          <p className="text-xs sm:text-sm text-slate-500">Over 1,300+ items across 18 specialized departments</p>
        </div>
        {selectedCategory !== 'all' && (
          <button
            onClick={() => onSelectCategory('all')}
            className="text-xs font-bold text-emerald-600 hover:text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-200 transition-colors"
          >
            Clear Filter (Show All)
          </button>
        )}
      </div>

      {/* Horizontal Scrolling Chips / Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 lg:grid-cols-9 gap-3">
        {/* All Products Pill */}
        <button
          onClick={() => onSelectCategory('all')}
          className={`flex flex-col items-center justify-center p-3 rounded-2xl border text-center transition-all group ${
            selectedCategory === 'all'
              ? 'bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-600/20'
              : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-300 hover:shadow-sm'
          }`}
        >
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-2 transition-transform group-hover:scale-110 ${
            selectedCategory === 'all' ? 'bg-white/20 text-white' : 'bg-emerald-50 text-emerald-600'
          }`}>
            <Grid className="w-5 h-5" />
          </div>
          <span className="text-xs font-bold truncate max-w-full">All Items</span>
          <span className={`text-[10px] mt-0.5 ${selectedCategory === 'all' ? 'text-emerald-100' : 'text-slate-400'}`}>
            All 18 Depts
          </span>
        </button>

        {categories.map((cat) => {
          const IconComp = iconMap[cat.icon] || ShoppingBag;
          const isSelected = selectedCategory === cat.slug || selectedCategory === String(cat.id);

          return (
            <button
              key={cat.id}
              onClick={() => onSelectCategory(cat.slug)}
              className={`flex flex-col items-center justify-center p-3 rounded-2xl border text-center transition-all group ${
                isSelected
                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-600/20'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-300 hover:shadow-sm'
              }`}
            >
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-2 transition-transform group-hover:scale-110 ${
                isSelected ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700 group-hover:bg-emerald-50 group-hover:text-emerald-600'
              }`}>
                <IconComp className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold line-clamp-1 max-w-full">{cat.name}</span>
              <span className={`text-[10px] mt-0.5 ${isSelected ? 'text-emerald-100' : 'text-slate-400'}`}>
                {cat.product_count || 60}+ items
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
