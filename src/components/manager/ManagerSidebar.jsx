import React from 'react';
import {
  LayoutDashboard,
  ShoppingBag,
  PackageCheck,
  Truck,
  Users,
  Layers,
  Tag,
  FolderTree,
  RotateCcw,
  ArrowLeft
} from 'lucide-react';

export default function ManagerSidebar({ currentTab, setCurrentTab, stats, onBackToStore }) {
  const menuItems = [
    { id: 'dashboard', label: 'Executive Dashboard', icon: LayoutDashboard },
    { id: 'orders', label: 'Order Management', icon: PackageCheck, badge: stats?.pendingOrders },
    { id: 'returns', label: 'Returns & Exchanges', icon: RotateCcw },
    { id: 'products', label: 'Product Inventory', icon: ShoppingBag, count: stats?.totalProducts },
    { id: 'categories', label: 'Categories', icon: FolderTree },
    { id: 'coupons', label: 'Coupons & Discounts', icon: Tag },
    { id: 'deliveries', label: 'Delivery Operations', icon: Truck, count: stats?.totalWorkers },
    { id: 'customers', label: 'Customer Directory', icon: Users, count: stats?.totalCustomers }
  ];

  return (
    <aside className="w-full lg:w-64 bg-slate-900 text-white rounded-3xl p-5 shadow-2xl flex flex-col justify-between space-y-6 flex-shrink-0 border border-slate-800">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3 px-2">
          <div className="w-10 h-10 rounded-xl bg-emerald-600 flex items-center justify-center text-white shadow-md shadow-emerald-600/30">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-black text-white text-base">Control Hub</h3>
            <p className="text-[11px] text-emerald-400 font-semibold">GET IT Management</p>
          </div>
        </div>

        {/* Navigation list */}
        <nav className="space-y-1">
          {menuItems.map((item) => {
            const IconComp = item.icon;
            const isActive = currentTab === item.id;

            return (
              <button
                key={item.id}
                onClick={() => setCurrentTab(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-3 rounded-2xl text-xs font-bold transition-all ${
                  isActive
                    ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/25'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/80'
                }`}
              >
                <div className="flex items-center gap-3">
                  <IconComp className="w-4 h-4" />
                  <span>{item.label}</span>
                </div>

                {item.badge !== undefined && item.badge > 0 && (
                  <span className="px-2 py-0.5 text-[10px] font-black rounded-full bg-emerald-400 text-slate-950">
                    {item.badge}
                  </span>
                )}
                {item.count !== undefined && !item.badge && (
                  <span className="text-[10px] text-slate-500 font-mono">
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Back to Customer Storefront CTA */}
      <div className="pt-4 border-t border-slate-800">
        <button
          onClick={onBackToStore}
          className="w-full py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-bold transition-colors flex items-center justify-center gap-2"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Switch to Storefront</span>
        </button>
      </div>
    </aside>
  );
}
