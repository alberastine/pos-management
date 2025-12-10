import { createClient } from '@supabase/supabase-js';

// Credentials provided in project requirements
// Using these as fallbacks allows the app to try connecting to the specified instance
// instead of a placeholder URL that causes 'Failed to fetch' DNS errors.
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://rlulhmhdqwkduckastqy.supabase.co';
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY || 'sb_publishable_qUY1Lcjza11tEWOSi51QkQ_LNd40Inc';

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);