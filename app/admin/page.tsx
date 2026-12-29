'use client';

import { useState } from 'react';
import {
  Package,
  ShoppingBag,
  Flag,
  Plus,
  EyeOff,
  CheckCircle2,
} from 'lucide-react';
import {
  MOCK_ORDERS,
  MOCK_PRODUCTS,
  MOCK_REPORTS,
  MOCK_MOOD_BOARD,
} from '@/data/mock';
import {
  CATEGORY_META,
  formatRs,
  type Category,
  type Order,
  type OrderStatus,
  type Product,
} from '@/lib/types';
import { ProductImage } from '@/components/ProductImage';
import { useToastStore } from '@/store/toast';

type AdminTab = 'products' | 'orders' | 'reports';

const ORDER_STATUSES: OrderStatus[] = [
  'placed',
  'packed',
  'shipped',
  'delivered',
  'cancelled',
];

export default function AdminPage() {
  const showToast = useToastStore((s) => s.showToast);

  const [tab, setTab] = useState<AdminTab>('products');
  const [products, setProducts] = useState<Product[]>(MOCK_PRODUCTS);
  const [orders, setOrders] = useState<Order[]>(MOCK_ORDERS);
  const [hiddenPostIds, setHiddenPostIds] = useState<string[]>([]);

  // New product form
  const [name, setName] = useState('');
  const [price, setPrice] = useState(150);
  const [category, setCategory] = useState<Category>('chocolates');
  const [stock, setStock] = useState(20);
  const [description, setDescription] = useState('');

  const handleAddProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || price <= 0) return;
    const slug = name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const newProduct: Product = {
      id: `local-prod-${Date.now()}`,
      slug: `${slug}-${Date.now().toString().slice(-3)}`,
      name: name.trim(),
      description:
        description.trim() || 'A cozy MoodMart gift ready to brighten a day.',
      price,
      category,
      image_url: null,
      stock,
      is_active: true,
      created_at: new Date().toISOString(),
    };
    setProducts((prev) => [newProduct, ...prev]);
    setName('');
    setDescription('');
    setPrice(150);
    setStock(20);
    showToast(`Added "${newProduct.name}" (mock preview)`);
  };

  const toggleProductActive = (id: string) => {
    setProducts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, is_active: !p.is_active } : p)),
    );
    showToast('Updated product visibility (mock preview)', 'info');
  };

  const updateOrderStatus = (id: string, nextStatus: OrderStatus) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === id ? { ...o, order_status: nextStatus } : o)),
    );
    showToast(`Order status updated to "${nextStatus}" (mock preview)`);
  };

  const hideReportedPost = (postId: string | null) => {
    if (!postId) return;
    setHiddenPostIds((prev) =>
      prev.includes(postId) ? prev : [...prev, postId],
    );
    showToast('Reported mood post hidden from board (mock preview)', 'info');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#4C1D4F]">
            Admin Dashboard
          </h1>
          <p className="text-sm text-[#4C1D4F]/75 mt-1">
            Manage products, update order status, and moderate reported content.
          </p>
        </div>
        <span className="self-start px-3.5 py-1.5 rounded-full bg-[#F1E9CC] text-[#4C1D4F] text-xs font-semibold">
          Phase 1 mock preview (RLS protected in Phase 2 & 5)
        </span>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          {
            id: 'products' as AdminTab,
            label: `Products (${products.length})`,
            icon: ShoppingBag,
          },
          {
            id: 'orders' as AdminTab,
            label: `Orders (${orders.length})`,
            icon: Package,
          },
          {
            id: 'reports' as AdminTab,
            label: `Reports (${MOCK_REPORTS.length})`,
            icon: Flag,
          },
        ].map(({ id, label, icon: Icon }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                active
                  ? 'bg-[#4C1D4F] text-white shadow-sm'
                  : 'bg-white text-[#4C1D4F] hover:bg-[#F1E9CC]'
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          );
        })}
      </div>

      {/* Products tab */}
      {tab === 'products' && (
        <div className="space-y-6">
          <form
            onSubmit={handleAddProduct}
            className="bg-white rounded-[28px] p-5 sm:p-6 shadow-sm border border-[#4C1D4F]/10 space-y-4"
          >
            <h2 className="text-lg font-bold text-[#4C1D4F] flex items-center gap-2">
              <Plus className="w-5 h-5" /> Add new product
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Product name"
                className="rounded-2xl bg-[#FBF8F1] border border-[#4C1D4F]/15 px-4 py-2.5 text-sm text-[#4C1D4F]"
              />
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as Category)}
                aria-label="Product category"
                className="rounded-2xl bg-[#FBF8F1] border border-[#4C1D4F]/15 px-4 py-2.5 text-sm text-[#4C1D4F]"
              >
                {Object.entries(CATEGORY_META).map(([key, meta]) => (
                  <option key={key} value={key}>
                    {meta.emoji} {meta.label}
                  </option>
                ))}
              </select>
              <input
                type="number"
                required
                min={1}
                value={price}
                onChange={(e) => setPrice(Number(e.target.value))}
                placeholder="Price (Rs.)"
                className="rounded-2xl bg-[#FBF8F1] border border-[#4C1D4F]/15 px-4 py-2.5 text-sm text-[#4C1D4F]"
              />
              <input
                type="number"
                required
                min={0}
                value={stock}
                onChange={(e) => setStock(Number(e.target.value))}
                placeholder="Stock"
                className="rounded-2xl bg-[#FBF8F1] border border-[#4C1D4F]/15 px-4 py-2.5 text-sm text-[#4C1D4F]"
              />
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Short description..."
                className="flex-1 rounded-2xl bg-[#FBF8F1] border border-[#4C1D4F]/15 px-4 py-2.5 text-sm text-[#4C1D4F]"
              />
              <button
                type="submit"
                className="px-6 py-2.5 rounded-full bg-[#4C1D4F] text-white text-sm font-semibold hover:bg-[#38133A] cursor-pointer"
              >
                Add Product
              </button>
            </div>
          </form>

          <div className="bg-white rounded-[28px] overflow-hidden shadow-sm border border-[#4C1D4F]/10">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#F1E9CC]/60 text-[#4C1D4F] text-xs uppercase">
                  <tr>
                    <th className="px-4 py-3 font-bold">Product</th>
                    <th className="px-4 py-3 font-bold">Category</th>
                    <th className="px-4 py-3 font-bold">Price</th>
                    <th className="px-4 py-3 font-bold">Stock</th>
                    <th className="px-4 py-3 font-bold">Status</th>
                    <th className="px-4 py-3 font-bold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#4C1D4F]/10">
                  {products.map((product) => (
                    <tr key={product.id} className="hover:bg-[#FBF8F1]/60">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3 min-w-[180px]">
                          <div className="w-10 h-10 rounded-lg overflow-hidden shrink-0 bg-[#FBF8F1]">
                            <ProductImage product={product} />
                          </div>
                          <span className="font-semibold text-[#4C1D4F]">
                            {product.name}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs capitalize text-[#4C1D4F]/75">
                        {CATEGORY_META[product.category].label}
                      </td>
                      <td className="px-4 py-3 font-bold text-[#4C1D4F]">
                        {formatRs(product.price)}
                      </td>
                      <td className="px-4 py-3 text-[#4C1D4F]/80">
                        {product.stock}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                            product.is_active
                              ? 'bg-emerald-100 text-emerald-900'
                              : 'bg-slate-200 text-slate-700'
                          }`}
                        >
                          {product.is_active ? 'Active' : 'Hidden'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => toggleProductActive(product.id)}
                          className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#F1E9CC]/80 text-[#4C1D4F] hover:bg-[#4C1D4F] hover:text-white transition-colors cursor-pointer"
                        >
                          {product.is_active ? 'Deactivate' : 'Activate'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Orders tab */}
      {tab === 'orders' && (
        <div className="bg-white rounded-[28px] overflow-hidden shadow-sm border border-[#4C1D4F]/10">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F1E9CC]/60 text-[#4C1D4F] text-xs uppercase">
                <tr>
                  <th className="px-4 py-3 font-bold">Order</th>
                  <th className="px-4 py-3 font-bold">Customer</th>
                  <th className="px-4 py-3 font-bold">Payment</th>
                  <th className="px-4 py-3 font-bold">Total</th>
                  <th className="px-4 py-3 font-bold">Order Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#4C1D4F]/10">
                {orders.map((order) => (
                  <tr key={order.id} className="hover:bg-[#FBF8F1]/60">
                    <td className="px-4 py-3 font-bold text-[#4C1D4F] whitespace-nowrap">
                      #{order.id.slice(-4).toUpperCase()}
                      {order.recommendation_id && (
                        <span className="ml-1.5 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#F1E9CC]">
                          Mood
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 min-w-[160px]">
                      <p className="font-semibold text-[#4C1D4F]">
                        {order.full_name}
                      </p>
                      <p className="text-xs text-[#4C1D4F]/60">{order.phone}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-900 capitalize">
                        {order.payment_status}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-bold text-[#4C1D4F]">
                      {formatRs(order.total)}
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={order.order_status}
                        aria-label={`Order status for ${order.id}`}
                        onChange={(e) =>
                          updateOrderStatus(
                            order.id,
                            e.target.value as OrderStatus,
                          )
                        }
                        className="rounded-full bg-[#FBF8F1] border border-[#4C1D4F]/20 px-3 py-1.5 text-xs font-semibold text-[#4C1D4F] capitalize cursor-pointer"
                      >
                        {ORDER_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Reports tab */}
      {tab === 'reports' && (
        <div className="space-y-4">
          {MOCK_REPORTS.map((report) => {
            const targetPost = MOCK_MOOD_BOARD.find(
              (p) => p.id === report.mood_post_id,
            );
            const isHidden =
              report.mood_post_id &&
              hiddenPostIds.includes(report.mood_post_id);

            return (
              <article
                key={report.id}
                className="bg-white rounded-[28px] p-5 sm:p-6 shadow-sm border border-[#4C1D4F]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-2 max-w-2xl">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-900">
                      Reported {report.mood_post_id ? 'Mood Post' : 'Package'}
                    </span>
                    <span className="text-xs text-[#4C1D4F]/55">
                      {new Date(report.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-[#4C1D4F]">
                    Reason: {report.reason}
                  </p>
                  {targetPost && (
                    <p className="text-xs text-[#4C1D4F]/75 italic bg-[#FBF8F1] rounded-xl p-3">
                      &ldquo;{targetPost.message}&rdquo;
                    </p>
                  )}
                </div>

                {isHidden ? (
                  <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-emerald-100 text-emerald-900 text-xs font-bold self-start sm:self-center">
                    <CheckCircle2 className="w-4 h-4" />
                    Hidden
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => hideReportedPost(report.mood_post_id)}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 self-start sm:self-center cursor-pointer"
                  >
                    <EyeOff className="w-4 h-4" />
                    Hide Content
                  </button>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
