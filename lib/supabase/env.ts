export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
/** Supabase 환경변수가 있으면 DB 모드, 없으면 로컬 모드(메모리 데이터) */
/** PUBLIC_VIEW=true: 로그인 없이 누구나 열람(읽기 전용). 서버가 service_role로 읽어 화면만 렌더링한다. 서버 전용 변수. */
export const isPublicView = () => isSupabase() && process.env.PUBLIC_VIEW === "true";
export const isSupabase = () => !!(SUPABASE_URL && SUPABASE_ANON);
