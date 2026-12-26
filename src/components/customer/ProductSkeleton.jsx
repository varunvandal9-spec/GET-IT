import React from 'react';

export function ProductCardSkeleton() {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden flex flex-col">
      <div className="h-48 sm:h-52 w-full skeleton" />
      <div className="p-4 space-y-3">
        <div className="flex justify-between">
          <div className="h-3 w-16 rounded skeleton" />
          <div className="h-3 w-14 rounded skeleton" />
        </div>
        <div className="h-4 w-full rounded skeleton" />
        <div className="h-4 w-2/3 rounded skeleton" />
        <div className="h-5 w-24 rounded skeleton" />
        <div className="grid grid-cols-2 gap-2 pt-2">
          <div className="h-9 rounded-xl skeleton" />
          <div className="h-9 rounded-xl skeleton" />
        </div>
      </div>
    </div>
  );
}

export default function ProductGridSkeleton({ count = 8 }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
      {Array.from({ length: count }).map((_, i) => (
        <ProductCardSkeleton key={i} />
      ))}
    </div>
  );
}
