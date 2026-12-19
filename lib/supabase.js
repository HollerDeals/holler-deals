import { createClient } from '@supabase/supabase-js';

// The URL and publishable key are safe to ship to browsers: Supabase's
// row-level security rules decide what each visitor or business can see.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://hkhyhnrxqtllpqasikyz.supabase.co';
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'sb_publishable_0rhGYC6tbJUZoj3Q_npz4A_PyS5GmwL';

export const supabase = createClient(url, key, {
  auth: { persistSession: true, autoRefreshToken: true },
});
