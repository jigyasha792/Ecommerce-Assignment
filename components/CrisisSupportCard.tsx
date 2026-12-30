import { HeartHandshake, X } from 'lucide-react';

interface CrisisSupportCardProps {
  onDismiss?: () => void;
}

export function CrisisSupportCard({ onDismiss }: CrisisSupportCardProps) {
  return (
    <div
      role="alert"
      className="bg-[#FDF4F6] border border-rose-200 rounded-2xl p-4 sm:p-5 text-[#4C1D4F] space-y-2"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 font-bold text-sm sm:text-base">
          <HeartHandshake className="w-5 h-5 text-rose-600 shrink-0" />
          You don&apos;t have to carry this alone
        </div>
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Close message"
            className="text-[#4C1D4F]/50 hover:text-[#4C1D4F] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
      <p className="text-xs sm:text-sm leading-relaxed text-[#4C1D4F]/85">
        Your message wasn&apos;t published because MoodMart isn&apos;t a crisis
        support service. If you&apos;re feeling overwhelmed or thinking about
        hurting yourself, please reach out right away to a close friend, family
        member, counselor, or your local emergency services.
      </p>
      <p className="text-xs font-semibold text-[#4C1D4F]/75">
        In Nepal, you can contact emergency services at <strong>100</strong> or
        reach out to the mental health helpline at <strong>1166</strong>{' '}
        (available 24/7).
      </p>
    </div>
  );
}
