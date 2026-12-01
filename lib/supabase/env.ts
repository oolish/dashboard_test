export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
/** Supabase 환경변수가 있으면 DB 모드, 없으면 로컬 모드(메모리 데이터) */
export const isSupabase = () => !!(SUPABASE_URL && SUPABASE_ANON);
