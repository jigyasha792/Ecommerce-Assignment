import { Suspense } from 'react';
import { getCurrentAuth } from '@/lib/auth';
import { getAccountMoodData } from '@/lib/data/moods';
import { getMyOrders } from '@/lib/data/orders';
import { AccountClient } from '@/components/AccountClient';

async function AccountContent() {
  const { configured, user, profile } = await getCurrentAuth();
  const [moodData, ordersData] = await Promise.all([
    getAccountMoodData(user?.id ?? null),
    getMyOrders(user?.id ?? null),
  ]);

  return (
    <AccountClient
      configured={configured}
      user={user}
      profile={profile}
      initialMyPosts={moodData.myPosts}
      initialReceivedRecs={moodData.receivedRecs}
      initialSentRecs={moodData.sentRecs}
      moodLoadError={moodData.error}
      initialOrders={ordersData.orders}
      ordersLoadError={ordersData.error}
    />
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
