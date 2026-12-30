import { createClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';

export interface Profile {
  id: string;
  display_name: string | null;
  role: 'customer' | 'admin';
  created_at: string;
}

export interface AuthContextResult {
  configured: boolean;
  user: { id: string; email: string | null } | null;
  profile: Profile | null;
}

export async function getCurrentAuth(): Promise<AuthContextResult> {
  if (!isSupabaseConfigured()) {
    return { configured: false, user: null, profile: null };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { configured: true, user: null, profile: null };
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, display_name, role, created_at')
    .eq('id', user.id)
    .maybeSingle();

  return {
    configured: true,
    user: { id: user.id, email: user.email ?? null },
    profile: (profile as Profile | null) ?? null,
  };
}
