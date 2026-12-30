import { Suspense } from 'react';
import { getCurrentAuth } from '@/lib/auth';
import { getAccountMoodData } from '@/lib/data/moods';
import { AccountClient } from '@/components/AccountClient';

async function AccountContent() {
  const { configured, user, profile } = await getCurrentAuth();
  const moodData = await getAccountMoodData(user?.id ?? null);

  return (
    <AccountClient
      configured={configured}
      user={user}
      profile={profile}
      initialMyPosts={moodData.myPosts}
      initialReceivedRecs={moodData.receivedRecs}
      initialSentRecs={moodData.sentRecs}
      moodLoadError={moodData.error}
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
