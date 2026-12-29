interface EmptyStateProps {
  emoji: string;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export function EmptyState({
  emoji,
  title,
  description,
  action,
}: EmptyStateProps) {
  return (
    <div className="bg-white rounded-[28px] border border-[#4C1D4F]/10 p-8 sm:p-10 text-center flex flex-col items-center gap-2 shadow-sm">
      <div className="w-16 h-16 rounded-full bg-[#F1E9CC]/70 flex items-center justify-center text-3xl mb-1">
        {emoji}
      </div>
      <h3 className="text-lg font-bold text-[#4C1D4F]">{title}</h3>
      <p className="text-sm text-[#4C1D4F]/70 max-w-sm">{description}</p>
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}
