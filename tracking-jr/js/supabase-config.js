const SUPABASE_URL = 'https://jlnanciqiikwvbmfuaap.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_ZQD3ymSgYpRwilwZnci_qg_oeXIu3Ob';

const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

async function cekSesiAdmin() {
  const { data: { session } } = await db.auth.getSession();
  return session;
}