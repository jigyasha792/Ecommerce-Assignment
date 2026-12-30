import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { ShieldAlert } from 'lucide-react';
import { getCurrentAuth } from '@/lib/auth';
import { getActiveProducts } from '@/lib/data/products';
import { AdminClient } from '@/components/AdminClient';
import { SupabaseBanner } from '@/components/SupabaseBanner';

async function AdminContent() {
  const { configured, user, profile } = await getCurrentAuth();

  if (!configured) {
    const { products } = await getActiveProducts();
    return (
      <div className="space-y-6">
        <SupabaseBanner context="/admin role checks activate once Supabase is configured" />
        <AdminClient initialProducts={products} />
      </div>
    );
  }

  if (!user) {
    redirect('/account?next=/admin');
  }

  if (profile?.role !== 'admin') {
    return (
      <div className="max-w-md mx-auto py-10">
        <div className="bg-white rounded-[32px] p-8 shadow-sm border border-rose-200 text-center space-y-4">
          <div className="w-16 h-16 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-extrabold text-[#4C1D4F]">
            Access Denied
          </h1>
          <p className="text-sm text-[#4C1D4F]/75">
            This page is restricted to MoodMart admins. Your current role is{' '}
            <strong className="capitalize">
              {profile?.role ?? 'customer'}
            </strong>
            .
          </p>
          <Link
            href="/account"
            className="inline-flex px-6 py-2.5 rounded-full bg-[#4C1D4F] text-white text-sm font-semibold hover:bg-[#38133A]"
          >
            Back to Account
          </Link>
        </div>
      </div>
    );
  }

  const { products } = await getActiveProducts();
  return <AdminClient initialProducts={products} />;
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-center text-sm font-medium text-[#4C1D4F]/70">
          Verifying admin access...
        </div>
      }
    >
      <AdminContent />
    </Suspense>
  );
}
