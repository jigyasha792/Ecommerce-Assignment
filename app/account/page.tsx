import { Suspense } from 'react';
import { getCurrentAuth } from '@/lib/auth';
import { AccountClient } from '@/components/AccountClient';

async function AccountContent() {
  const { configured, user, profile } = await getCurrentAuth();
  return (
    <AccountClient configured={configured} user={user} profile={profile} />
  );
}

export default function AccountPage() {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-center text-sm font-medium text-[#4C1D4F]/70">
          Loading account...
        </div>
      }
    >
      <AccountContent />
    </Suspense>
  );
}
