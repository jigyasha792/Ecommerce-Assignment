'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  Package,
  ShoppingBag,
  Flag,
  Plus,
  Pencil,
  EyeOff,
  CheckCircle2,
  X,
  Loader2,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import type { AdminReport } from '@/lib/data/admin';
import {
  CATEGORY_META,
  formatRs,
  type Category,
  type Order,
  type OrderStatus,
  type Product,
} from '@/lib/types';
import { ProductImage } from '@/components/ProductImage';
import { EmptyState } from '@/components/EmptyState';
import { useToastStore } from '@/store/toast';

type AdminTab = 'products' | 'orders' | 'reports';

const ORDER_STATUSES: OrderStatus[] = [
  'placed',
  'packed',
  'shipped',
  'delivered',
  'cancelled',
];

interface AdminClientProps {
  configured: boolean;
  initialProducts: Product[];
  initialOrders: Order[];
  initialReports: AdminReport[];
}

export function AdminClient({
  configured,
  initialProducts,
  initialOrders,
  initialReports,
}: AdminClientProps) {
  const router = useRouter();
  const showToast = useToastStore((s) => s.showToast);

  const [tab, setTab] = useState<AdminTab>('products');
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [orders, setOrders] = useState<Order[]>(initialOrders);
  const [reports, setReports] = useState<AdminReport[]>(initialReports);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Add product form
  const [name, setName] = useState('');
  const [price, setPrice] = useState(150);
  const [category, setCategory] = useState<Category>('chocolates');
  const [stock, setStock] = useState(20);
  const [imageUrl, setImageUrl] = useState('');
  const [description, setDescription] = useState('');
  const [creating, setCreating] = useState(false);

  // Edit product modal
  const [editing, setEditing] = useState<Product | null>(null);
  const [editName, setEditName] = useState('');
  const [editPrice, setEditPrice] = useState(150);
  const [editCategory, setEditCategory] = useState<Category>('chocolates');
  const [editStock, setEditStock] = useState(0);
  const [editImageUrl, setEditImageUrl] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const openEditModal = (product: Product) => {
    setEditing(product);
    setEditName(product.name);
    setEditPrice(product.price);
    setEditCategory(product.category);
    setEditStock(product.stock);
    setEditImageUrl(product.image_url ?? '');
    setEditDescription(product.description);
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || price <= 0) return;

    const slugBase = name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const slug = `${slugBase || 'product'}-${Date.now().toString().slice(-4)}`;
    const payload = {
      slug,
      name: name.trim(),
      description:
        description.trim() || 'A cozy MoodMart gift ready to brighten a day.',
      price: Math.round(Number(price)),
      category,
      image_url: imageUrl.trim() || null,
      stock: Math.max(0, Math.round(Number(stock))),
      is_active: true,
    };

    if (!configured) {
      const localProduct: Product = {
        id: `local-prod-${Date.now()}`,
        ...payload,
        created_at: new Date().toISOString(),
      };
      setProducts((prev) => [localProduct, ...prev]);
      setName('');
      setDescription('');
      setImageUrl('');
      setPrice(150);
      setStock(20);
      showToast(`Added "${localProduct.name}" (preview)`);
      return;
    }

    setCreating(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from('products')
        .insert(payload)
        .select(
          'id, slug, name, description, price, category, image_url, stock, is_active, created_at',
        )
        .single();

      if (error || !data) {
        showToast(error?.message ?? 'Could not add product.', 'error');
        return;
      }

      setProducts((prev) => [data as Product, ...prev]);
      setName('');
      setDescription('');
      setImageUrl('');
      setPrice(150);
      setStock(20);
      showToast(`Added "${data.name}" to the shop!`);
      router.refresh();
    } finally {
      setCreating(false);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editName.trim() || editPrice <= 0) return;

    const updates = {
      name: editName.trim(),
      description: editDescription.trim(),
      price: Math.round(Number(editPrice)),
      category: editCategory,
      stock: Math.max(0, Math.round(Number(editStock))),
      image_url: editImageUrl.trim() || null,
    };

    if (!configured) {
      setProducts((prev) =>
        prev.map((p) => (p.id === editing.id ? { ...p, ...updates } : p)),
      );
      showToast(`Updated "${updates.name}" (preview)`);
      setEditing(null);
      return;
    }

    setSavingEdit(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from('products')
        .update(updates)
        .eq('id', editing.id)
        .select(
          'id, slug, name, description, price, category, image_url, stock, is_active, created_at',
        )
        .single();

      if (error || !data) {
        showToast(error?.message ?? 'Could not update product.', 'error');
        return;
      }

      setProducts((prev) =>
        prev.map((p) => (p.id === editing.id ? (data as Product) : p)),
      );
      showToast(`Saved changes to "${data.name}"`);
      setEditing(null);
      router.refresh();
    } finally {
      setSavingEdit(false);
    }
  };

  const toggleProductActive = async (product: Product) => {
    const nextActive = !product.is_active;

    if (!configured) {
      setProducts((prev) =>
        prev.map((p) =>
          p.id === product.id ? { ...p, is_active: nextActive } : p,
        ),
      );
      showToast(
        `${product.name} ${nextActive ? 'activated' : 'deactivated'} (preview)`,
        'info',
      );
      return;
    }

    setBusyId(product.id);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from('products')
        .update({ is_active: nextActive })
        .eq('id', product.id);

      if (error) {
        showToast(error.message, 'error');
        return;
      }

      setProducts((prev) =>
        prev.map((p) =>
          p.id === product.id ? { ...p, is_active: nextActive } : p,
        ),
      );
      showToast(
        `${product.name} is now ${nextActive ? 'visible in shop' : 'hidden'}.`,
        'info',
      );
      router.refresh();
    } finally {
      setBusyId(null);
    }
  };

  const updateOrderStatus = async (id: string, nextStatus: OrderStatus) => {
    if (!configured) {
      setOrders((prev) =>
        prev.map((o) => (o.id === id ? { ...o, order_status: nextStatus } : o)),
      );
      showToast(`Order status set to "${nextStatus}" (preview)`);
      return;
    }

    setBusyId(id);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from('orders')
        .update({ order_status: nextStatus })
        .eq('id', id);

      if (error) {
        showToast(error.message, 'error');
        return;
      }

      setOrders((prev) =>
        prev.map((o) => (o.id === id ? { ...o, order_status: nextStatus } : o)),
      );
      showToast(`Order status updated to "${nextStatus}".`);
      router.refresh();
    } finally {
      setBusyId(null);
    }
  };

  const hideReportedContent = async (report: AdminReport) => {
    const isPost = Boolean(report.mood_post_id);
    const targetId = report.mood_post_id ?? report.recommendation_id;
    if (!targetId) return;

    if (!configured) {
      setReports((prev) =>
        prev.map((r) => {
          if (r.id !== report.id) return r;
          return isPost
            ? {
                ...r,
                mood_post: r.mood_post
                  ? { ...r.mood_post, status: 'hidden' }
                  : null,
              }
            : {
                ...r,
                recommendation: r.recommendation
                  ? { ...r.recommendation, status: 'hidden' }
                  : null,
              };
        }),
      );
      showToast('Reported content hidden (preview)', 'info');
      return;
    }

    setBusyId(report.id);
    try {
      const supabase = createClient();
      const table = isPost ? 'mood_posts' : 'recommendations';
      const { error } = await supabase
        .from(table)
        .update({ status: 'hidden' })
        .eq('id', targetId);

      if (error) {
        showToast(error.message, 'error');
        return;
      }

      setReports((prev) =>
        prev.map((r) => {
          if (isPost && r.mood_post_id === targetId) {
            return {
              ...r,
              mood_post: r.mood_post
                ? { ...r.mood_post, status: 'hidden' }
                : null,
            };
          }
          if (!isPost && r.recommendation_id === targetId) {
            return {
              ...r,
              recommendation: r.recommendation
                ? { ...r.recommendation, status: 'hidden' }
                : null,
            };
          }
          return r;
        }),
      );
      showToast('Content hidden from users.', 'info');
      router.refresh();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-[#4C1D4F]">
          Admin Dashboard
        </h1>
        <p className="text-sm text-[#4C1D4F]/75 mt-1">
          Manage products, update order status, and moderate reported content.
        </p>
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
            label: `Reports (${reports.length})`,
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
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Short description..."
                className="sm:col-span-6 rounded-2xl bg-[#FBF8F1] border border-[#4C1D4F]/15 px-4 py-2.5 text-sm text-[#4C1D4F]"
              />
              <input
                type="text"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="Image URL (e.g. /products/new.png)"
                className="sm:col-span-4 rounded-2xl bg-[#FBF8F1] border border-[#4C1D4F]/15 px-4 py-2.5 text-sm text-[#4C1D4F]"
              />
              <button
                type="submit"
                disabled={creating}
                className="sm:col-span-2 px-5 py-2.5 rounded-full bg-[#4C1D4F] text-white text-sm font-semibold hover:bg-[#38133A] disabled:opacity-60 inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {creating && <Loader2 className="w-4 h-4 animate-spin" />}
                Add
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
                    <th className="px-4 py-3 font-bold text-right">Actions</th>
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
                      <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(product)}
                          aria-label={`Edit ${product.name}`}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold bg-[#FBF8F1] text-[#4C1D4F] border border-[#4C1D4F]/15 hover:bg-[#F1E9CC] transition-colors cursor-pointer"
                        >
                          <Pencil className="w-3 h-3" />
                          Edit
                        </button>
                        <button
                          type="button"
                          disabled={busyId === product.id}
                          onClick={() => toggleProductActive(product)}
                          className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#F1E9CC]/80 text-[#4C1D4F] hover:bg-[#4C1D4F] hover:text-white disabled:opacity-50 transition-colors cursor-pointer"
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
      {tab === 'orders' &&
        (orders.length === 0 ? (
          <EmptyState
            emoji="📦"
            title="No orders yet"
            description="Completed and pending customer orders will appear here."
          />
        ) : (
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
                      <td className="px-4 py-3 min-w-[180px]">
                        <p className="font-semibold text-[#4C1D4F]">
                          {order.full_name}
                        </p>
                        <p className="text-xs text-[#4C1D4F]/60">
                          {order.phone} · {order.address}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`text-xs font-bold px-2.5 py-1 rounded-full capitalize ${
                            order.payment_status === 'paid'
                              ? 'bg-emerald-100 text-emerald-900'
                              : order.payment_status === 'failed'
                                ? 'bg-rose-100 text-rose-900'
                                : 'bg-amber-100 text-amber-900'
                          }`}
                        >
                          {order.payment_status}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-bold text-[#4C1D4F]">
                        {formatRs(order.total)}
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={order.order_status}
                          disabled={busyId === order.id}
                          aria-label={`Order status for ${order.id}`}
                          onChange={(e) =>
                            updateOrderStatus(
                              order.id,
                              e.target.value as OrderStatus,
                            )
                          }
                          className="rounded-full bg-[#FBF8F1] border border-[#4C1D4F]/20 px-3 py-1.5 text-xs font-semibold text-[#4C1D4F] capitalize disabled:opacity-50 cursor-pointer"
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
        ))}

      {/* Reports tab */}
      {tab === 'reports' &&
        (reports.length === 0 ? (
          <EmptyState
            emoji="🛡️"
            title="No reports to review"
            description="When a customer flags a mood post or package, it will appear here."
          />
        ) : (
          <div className="space-y-4">
            {reports.map((report) => {
              const isPost = Boolean(report.mood_post_id);
              const contentStatus = isPost
                ? report.mood_post?.status
                : report.recommendation?.status;
              const isHidden = contentStatus === 'hidden';
              const snippet = isPost
                ? report.mood_post?.message
                : report.recommendation?.note;

              return (
                <article
                  key={report.id}
                  className="bg-white rounded-[28px] p-5 sm:p-6 shadow-sm border border-[#4C1D4F]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-2 max-w-2xl">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-900">
                        Reported {isPost ? 'Mood Post' : 'Package'}
                      </span>
                      {contentStatus && (
                        <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#F1E9CC]/80 text-[#4C1D4F] capitalize">
                          Status: {contentStatus}
                        </span>
                      )}
                      <span className="text-xs text-[#4C1D4F]/55">
                        {new Date(report.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-[#4C1D4F]">
                      Reason: {report.reason}
                    </p>
                    {snippet && (
                      <p className="text-xs text-[#4C1D4F]/75 italic bg-[#FBF8F1] rounded-xl p-3">
                        &ldquo;{snippet}&rdquo;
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
                      disabled={busyId === report.id}
                      onClick={() => hideReportedContent(report)}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 disabled:opacity-50 self-start sm:self-center cursor-pointer"
                    >
                      <EyeOff className="w-4 h-4" />
                      {busyId === report.id ? 'Hiding...' : 'Hide Content'}
                    </button>
                  )}
                </article>
              );
            })}
          </div>
        ))}

      {/* Edit Product Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button
            type="button"
            aria-label="Close edit modal"
            onClick={() => setEditing(null)}
            className="absolute inset-0 bg-[#4C1D4F]/40 backdrop-blur-[2px] cursor-pointer"
          />
          <form
            onSubmit={handleSaveEdit}
            role="dialog"
            aria-modal="true"
            aria-label={`Edit ${editing.name}`}
            className="relative z-10 w-full max-w-lg bg-white rounded-[30px] p-6 shadow-2xl border border-[#4C1D4F]/10 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#4C1D4F]">Edit product</h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                aria-label="Close"
                className="w-8 h-8 rounded-full bg-[#FBF8F1] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2 space-y-1">
                <label className="text-xs font-bold text-[#4C1D4F]/65">
                  Name
                </label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full rounded-2xl bg-[#FBF8F1] border border-[#4C1D4F]/15 px-4 py-2.5 text-sm text-[#4C1D4F]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-[#4C1D4F]/65">
                  Category
                </label>
                <select
                  value={editCategory}
                  onChange={(e) => setEditCategory(e.target.value as Category)}
                  className="w-full rounded-2xl bg-[#FBF8F1] border border-[#4C1D4F]/15 px-4 py-2.5 text-sm text-[#4C1D4F]"
                >
                  {Object.entries(CATEGORY_META).map(([key, meta]) => (
                    <option key={key} value={key}>
                      {meta.emoji} {meta.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-[#4C1D4F]/65">
                    Price
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={editPrice}
                    onChange={(e) => setEditPrice(Number(e.target.value))}
                    className="w-full rounded-2xl bg-[#FBF8F1] border border-[#4C1D4F]/15 px-3 py-2.5 text-sm text-[#4C1D4F]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-[#4C1D4F]/65">
                    Stock
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={editStock}
                    onChange={(e) => setEditStock(Number(e.target.value))}
                    className="w-full rounded-2xl bg-[#FBF8F1] border border-[#4C1D4F]/15 px-3 py-2.5 text-sm text-[#4C1D4F]"
                  />
                </div>
              </div>
              <div className="sm:col-span-2 space-y-1">
                <label className="text-xs font-bold text-[#4C1D4F]/65">
                  Image URL
                </label>
                <input
                  type="text"
                  value={editImageUrl}
                  onChange={(e) => setEditImageUrl(e.target.value)}
                  placeholder="/products/dark-chocolate.png"
                  className="w-full rounded-2xl bg-[#FBF8F1] border border-[#4C1D4F]/15 px-4 py-2.5 text-sm text-[#4C1D4F]"
                />
              </div>
              <div className="sm:col-span-2 space-y-1">
                <label className="text-xs font-bold text-[#4C1D4F]/65">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="w-full rounded-2xl bg-[#FBF8F1] border border-[#4C1D4F]/15 px-4 py-2.5 text-sm text-[#4C1D4F] resize-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 rounded-full text-xs font-semibold text-[#4C1D4F] bg-[#F1E9CC]/60 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingEdit}
                className="px-5 py-2 rounded-full text-xs font-semibold text-white bg-[#4C1D4F] hover:bg-[#38133A] disabled:opacity-60 inline-flex items-center gap-1.5 cursor-pointer"
              >
                {savingEdit && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
