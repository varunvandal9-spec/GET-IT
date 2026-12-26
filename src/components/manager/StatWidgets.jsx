import React from 'react';
import {
  DollarSign,
  PackageCheck,
  Clock,
  Truck,
  CheckCircle2,
  XCircle,
  Users,
  ShoppingBag
} from 'lucide-react';

export default function StatWidgets({ stats }) {
  if (!stats) return null;

  const cards = [
    {
      title: 'Total Gross Revenue',
      value: `₹${stats.totalRevenue?.toLocaleString('en-IN') || 0}`,
      icon: DollarSign,
      color: 'from-emerald-500 to-teal-600',
      textColor: 'text-emerald-700',
      bgColor: 'bg-emerald-50',
      borderColor: 'border-emerald-200'
    },
    {
      title: 'Total Orders Placed',
      value: stats.totalOrders || 0,
      icon: PackageCheck,
      color: 'from-blue-500 to-indigo-600',
      textColor: 'text-blue-700',
      bgColor: 'bg-blue-50',
      borderColor: 'border-blue-200'
    },
    {
      title: 'Pending Fulfillment',
      value: stats.pendingOrders || 0,
      icon: Clock,
      color: 'from-amber-500 to-orange-600',
      textColor: 'text-amber-800',
      bgColor: 'bg-amber-50',
      borderColor: 'border-amber-200'
    },
    {
      title: 'Active Out for Delivery',
      value: stats.outForDelivery || 0,
      icon: Truck,
      color: 'from-orange-500 to-rose-600',
      textColor: 'text-orange-700',
      bgColor: 'bg-orange-50',
      borderColor: 'border-orange-200'
    },
    {
      title: 'Completed Deliveries',
      value: stats.completedOrders || 0,
      icon: CheckCircle2,
      color: 'from-emerald-600 to-green-700',
      textColor: 'text-emerald-800',
      bgColor: 'bg-emerald-50',
      borderColor: 'border-emerald-200'
    },
    {
      title: 'Cancelled Orders',
      value: stats.cancelledOrders || 0,
      icon: XCircle,
      color: 'from-rose-500 to-red-600',
      textColor: 'text-rose-700',
      bgColor: 'bg-rose-50',
      borderColor: 'border-rose-200'
    },
    {
      title: 'Active Delivery Workers',
      value: stats.totalWorkers || 0,
      icon: Users,
      color: 'from-indigo-500 to-purple-600',
      textColor: 'text-indigo-700',
      bgColor: 'bg-indigo-50',
      borderColor: 'border-indigo-200'
    },
    {
      title: 'Catalog Products',
      value: stats.totalProducts || 0,
      icon: ShoppingBag,
      color: 'from-slate-700 to-slate-900',
      textColor: 'text-slate-700',
      bgColor: 'bg-slate-50',
      borderColor: 'border-slate-200'
    }
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((card, idx) => {
        const IconComp = card.icon;
        return (
          <div
            key={idx}
            className={`p-5 rounded-2xl bg-white border ${card.borderColor} shadow-xs flex items-center justify-between transition-all hover:shadow-md`}
          >
            <div>
              <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">{card.title}</p>
              <h4 className="text-2xl font-black text-slate-900 mt-1">{card.value}</h4>
            </div>

            <div className={`w-12 h-12 rounded-2xl ${card.bgColor} ${card.textColor} flex items-center justify-center flex-shrink-0 shadow-inner`}>
              <IconComp className="w-6 h-6" />
            </div>
          </div>
        );
      })}
    </div>
  );
}
