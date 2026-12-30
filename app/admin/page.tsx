import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { ShieldAlert } from 'lucide-react';
import { getCurrentAuth } from '@/lib/auth';
import { getAdminData } from '@/lib/data/admin';
import { AdminClient } from '@/components/AdminClient';
import { SupabaseBanner } from '@/components/SupabaseBanner';
import { EmptyState } from '@/components/EmptyState';

async function AdminContent() {
  const { configured, user, profile } = await getCurrentAuth();

  if (!configured) {
    const adminData = await getAdminData();
    return (
      <div className="space-y-6">
        <SupabaseBanner context="/admin role checks and mutations activate once Supabase is configured" />
        <AdminClient
          configured={false}
          initialProducts={adminData.products}
          initialOrders={adminData.orders}
          initialReports={adminData.reports}
        />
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

  const adminData = await getAdminData();

  if (adminData.error) {
    return (
      <EmptyState
        emoji="⚠️"
        title="Could not load admin dashboard"
        description={adminData.error}
      />
    );
  }

  return (
    <AdminClient
      configured={true}
      initialProducts={adminData.products}
      initialOrders={adminData.orders}
      initialReports={adminData.reports}
    />
  );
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
