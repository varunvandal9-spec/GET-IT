import React, { useState, useEffect } from 'react';
import ManagerSidebar from '../components/manager/ManagerSidebar';
import StatWidgets from '../components/manager/StatWidgets';
import AnalyticsCharts from '../components/manager/AnalyticsCharts';
import OrderManagementTable from '../components/manager/OrderManagementTable';
import AssignWorkerModal from '../components/manager/AssignWorkerModal';
import ProductManagerTable from '../components/manager/ProductManagerTable';
import ProductFormModal from '../components/manager/ProductFormModal';
import WorkerManagerTable from '../components/manager/WorkerManagerTable';
import CustomerListTable from '../components/manager/CustomerListTable';
import CategoryManagerPanel from '../components/manager/CategoryManagerPanel';
import CouponManagerPanel from '../components/manager/CouponManagerPanel';
import ReturnManagerPanel from '../components/manager/ReturnManagerPanel';
import ProductImportModal from '../components/manager/ProductImportModal';
import Modal from '../components/common/Modal';
import Badge from '../components/common/Badge';
import { apiFetch } from '../config/api';
import { RefreshCw, Loader2, ShieldCheck, Truck, Package, Clock, Phone, MapPin } from 'lucide-react';

export default function ManagerDashboardPage({ onBackToStore }) {
  const [currentTab, setCurrentTab] = useState('dashboard'); // 'dashboard' | 'orders' | 'products' | 'deliveries' | 'customers'
  const [stats, setStats] = useState(null);
  const [charts, setCharts] = useState(null);
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [workers, setWorkers] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modals state
  const [assignModalOrder, setAssignModalOrder] = useState(null);
  const [productModalProduct, setProductModalProduct] = useState(null);
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [viewOrderDetails, setViewOrderDetails] = useState(null);

  const fetchManagerData = async () => {
    try {
      setLoading(true);
      const [statsRes, ordersRes, productsRes, catsRes, workersRes, custsRes] = await Promise.all([
        apiFetch('/manager/stats'),
        apiFetch('/orders?limit=100'),
        apiFetch('/products?limit=100'),
        apiFetch('/products/categories'),
        apiFetch('/manager/workers'),
        apiFetch('/manager/customers')
      ]);

      if (statsRes.success) {
        setStats(statsRes.stats);
        setCharts(statsRes.charts);
      }
      if (ordersRes.success) setOrders(ordersRes.orders || []);
      if (productsRes.success) setProducts(productsRes.products || []);
      if (catsRes.success) setCategories(catsRes.categories || []);
      if (workersRes.success) setWorkers(workersRes.workers || []);
      if (custsRes.success) setCustomers(custsRes.customers || []);
    } catch (err) {
      console.error('Failed to load manager data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchManagerData();
  }, []);

  const handleOrderAssigned = (updatedOrder) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === updatedOrder.id ? { ...o, ...updatedOrder } : o))
    );
    fetchManagerData();
  };

  const handleProductSaved = (newOrUpdated) => {
    fetchManagerData();
  };

  const handleDeleteProduct = async (productId) => {
    if (!window.confirm('Are you sure you want to delete/deactivate this product?')) return;
    try {
      const res = await apiFetch(`/products/${productId}`, { method: 'DELETE' });
      if (res.success) {
        fetchManagerData();
      }
    } catch (err) {
      alert(err.message || 'Failed to delete product.');
    }
  };

  const handleWorkerCreated = () => {
    fetchManagerData();
  };

  const handleWorkerStatusUpdated = (workerId, newStatus) => {
    setWorkers((prev) =>
      prev.map((w) => (w.id === workerId ? { ...w, status: newStatus } : w))
    );
  };

  return (
    <div className="py-6 pb-20 space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-slate-900 text-emerald-400 flex items-center justify-center font-black">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-black text-slate-900">GET IT Operations Central</h1>
              <span className="px-2.5 py-0.5 text-[10px] font-black uppercase rounded-full bg-emerald-100 text-emerald-800">
                Company Admin
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">Real-time fulfillment, inventory replenishment, and delivery oversight</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchManagerData}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh Telemetry</span>
          </button>
        </div>
      </div>

      {/* Main Layout: Sidebar + Tab Content */}
      <div className="flex flex-col lg:flex-row gap-8 items-start">
        <ManagerSidebar
          currentTab={currentTab}
          setCurrentTab={setCurrentTab}
          stats={stats}
          onBackToStore={onBackToStore}
        />

        {/* Content Canvas */}
        <main className="flex-1 w-full space-y-6">
          {loading ? (
            <div className="min-h-[400px] bg-white rounded-3xl border border-slate-200 flex flex-col items-center justify-center text-slate-400 space-y-3">
              <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
              <p className="text-xs font-bold uppercase tracking-wider">Compiling Management Analytics...</p>
            </div>
          ) : (
            <>
              {/* Tab 1: Executive Dashboard */}
              {currentTab === 'dashboard' && (
                <div className="space-y-6 animate-fade-in">
                  <StatWidgets stats={stats} />
                  <AnalyticsCharts charts={charts} />
                  <OrderManagementTable
                    orders={orders.slice(0, 10)}
                    onOpenAssignModal={(o) => setAssignModalOrder(o)}
                    onViewOrderDetails={(o) => setViewOrderDetails(o)}
                  />
                </div>
              )}

              {/* Tab 2: Order Management */}
              {currentTab === 'orders' && (
                <div className="animate-fade-in">
                  <OrderManagementTable
                    orders={orders}
                    onOpenAssignModal={(o) => setAssignModalOrder(o)}
                    onViewOrderDetails={(o) => setViewOrderDetails(o)}
                  />
                </div>
              )}

              {/* Tab 2b: Returns & Exchanges */}
              {currentTab === 'returns' && (
                <div className="animate-fade-in">
                  <ReturnManagerPanel />
                </div>
              )}

              {/* Tab 3: Product Inventory */}
              {currentTab === 'products' && (
                <div className="animate-fade-in">
                  <ProductManagerTable
                    products={products}
                    categories={categories}
                    onOpenAddModal={() => {
                      setProductModalProduct(null);
                      setProductModalOpen(true);
                    }}
                    onOpenImportModal={() => setImportModalOpen(true)}
                    onOpenEditModal={(p) => {
                      setProductModalProduct(p);
                      setProductModalOpen(true);
                    }}
                    onDeleteProduct={handleDeleteProduct}
                    onStockUpdated={(id, qty) => {
                      setProducts((prev) =>
                        prev.map((item) => (item.id === id ? { ...item, stock_quantity: qty } : item))
                      );
                    }}
                  />
                </div>
              )}

              {/* Tab 4: Categories */}
              {currentTab === 'categories' && (
                <div className="animate-fade-in">
                  <CategoryManagerPanel categories={categories} onChanged={fetchManagerData} />
                </div>
              )}

              {/* Tab 5: Coupons & Discounts */}
              {currentTab === 'coupons' && (
                <div className="animate-fade-in">
                  <CouponManagerPanel />
                </div>
              )}

              {/* Tab 6: Delivery Operations */}
              {currentTab === 'deliveries' && (
                <div className="animate-fade-in">
                  <WorkerManagerTable
                    workers={workers}
                    onWorkerUpdated={handleWorkerStatusUpdated}
                    onWorkerCreated={handleWorkerCreated}
                  />
                </div>
              )}

              {/* Tab 5: Customer Directory */}
              {currentTab === 'customers' && (
                <div className="animate-fade-in">
                  <CustomerListTable customers={customers} />
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {/* Assign Delivery Partner Modal */}
      <AssignWorkerModal
        isOpen={!!assignModalOrder}
        order={assignModalOrder}
        workers={workers}
        onClose={() => setAssignModalOrder(null)}
        onAssigned={handleOrderAssigned}
      />

      {/* Add / Edit Product Modal */}
      <ProductFormModal
        isOpen={productModalOpen}
        product={productModalProduct}
        categories={categories}
        onClose={() => {
          setProductModalOpen(false);
          setProductModalProduct(null);
        }}
        onSaved={handleProductSaved}
      />

      {/* Verified Supplier Catalogue Import Modal */}
      <ProductImportModal
        isOpen={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        onImported={fetchManagerData}
      />

      {/* Detailed Order Inspector Modal */}
      <Modal
        isOpen={!!viewOrderDetails}
        onClose={() => setViewOrderDetails(null)}
        title={`Order Details: ${viewOrderDetails?.order_number}`}
        maxWidth="max-w-2xl"
      >
        {viewOrderDetails && (
          <div className="space-y-4 text-xs">
            <div className="flex justify-between items-center pb-3 border-b border-slate-100">
              <Badge status={viewOrderDetails.order_status} />
              <span className="font-black text-slate-900 text-sm">
                ₹{viewOrderDetails.total_amount?.toLocaleString('en-IN')}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200">
              <div>
                <p className="font-bold text-slate-500 uppercase text-[10px]">Customer</p>
                <p className="font-extrabold text-slate-900 text-sm mt-0.5">{viewOrderDetails.shipping_name || viewOrderDetails.customer_name}</p>
                <p className="text-slate-600">{viewOrderDetails.shipping_phone || viewOrderDetails.customer_phone}</p>
              </div>

              <div>
                <p className="font-bold text-slate-500 uppercase text-[10px]">Assigned Delivery Partner</p>
                <p className="font-extrabold text-slate-900 text-sm mt-0.5">{viewOrderDetails.worker_name || 'Unassigned'}</p>
                <p className="text-slate-600">{viewOrderDetails.worker_phone || 'Awaiting assignment'}</p>
              </div>

              <div className="col-span-2 pt-2 border-t border-slate-200 flex flex-wrap justify-between gap-2">
                <div>
                  <p className="font-bold text-slate-500 uppercase text-[10px]">Payment Method / Status</p>
                  <p className="font-bold text-slate-900 uppercase">{viewOrderDetails.payment_method} • {viewOrderDetails.payment_status}</p>
                </div>
                {viewOrderDetails.razorpay_payment_id && (
                  <div>
                    <p className="font-bold text-slate-500 uppercase text-[10px]">Razorpay Payment ID</p>
                    <p className="font-mono text-slate-800">{viewOrderDetails.razorpay_payment_id}</p>
                  </div>
                )}
                {viewOrderDetails.coupon_code && (
                  <div>
                    <p className="font-bold text-slate-500 uppercase text-[10px]">Coupon</p>
                    <p className="font-bold text-emerald-700">{viewOrderDetails.coupon_code} (-₹{Number(viewOrderDetails.coupon_discount || 0).toLocaleString('en-IN')})</p>
                  </div>
                )}
              </div>
              <div className="col-span-2 pt-2 border-t border-slate-200">
                <p className="font-bold text-slate-500 uppercase text-[10px]">Shipping Destination</p>
                <p className="text-slate-800 font-medium">{viewOrderDetails.shipping_address}, {viewOrderDetails.shipping_city} ({viewOrderDetails.shipping_postal_code})</p>
                {viewOrderDetails.delivery_instructions && (
                  <p className="text-emerald-800 mt-1">Instructions: {viewOrderDetails.delivery_instructions}</p>
                )}
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setViewOrderDetails(null)}
                className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
