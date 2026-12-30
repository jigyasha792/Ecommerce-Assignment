import { Database } from 'lucide-react';

export function SupabaseBanner({ context }: { context: string }) {
  return (
    <div className="bg-[#F1E9CC]/85 border border-[#4C1D4F]/20 rounded-2xl p-4 flex items-start gap-3 text-xs sm:text-sm text-[#4C1D4F]">
      <Database className="w-5 h-5 shrink-0 mt-0.5 text-[#4C1D4F]" />
      <div className="space-y-1">
        <p className="font-bold">Supabase is not connected yet ({context})</p>
        <p className="text-[#4C1D4F]/80">
          Add <code className="bg-white/80 px-1.5 py-0.5 rounded font-semibold">NEXT_PUBLIC_SUPABASE_URL</code>,{' '}
          <code className="bg-white/80 px-1.5 py-0.5 rounded font-semibold">NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code>, and{' '}
          <code className="bg-white/80 px-1.5 py-0.5 rounded font-semibold">SUPABASE_SECRET_KEY</code> to{' '}
          <code className="bg-white/80 px-1.5 py-0.5 rounded font-semibold">.env.local</code>, then run{' '}
          <code className="bg-white/80 px-1.5 py-0.5 rounded font-semibold">supabase/schema.sql</code> in the Supabase SQL Editor.
        </p>
      </div>
    </div>
  );
}
