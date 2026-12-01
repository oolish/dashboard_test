export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
/** Supabase 환경변수가 있으면 DB 모드, 없으면 로컬 모드(메모리 데이터) */
/** 데모는 기본 공개 열람. PUBLIC_VIEW=false 일 때만 로그인 경로를 남긴다(현재 proxy는 로그인 자체를 쓰지 않음). */
export const isPublicView = () => process.env.PUBLIC_VIEW !== "false";
export const isSupabase = () => !!(SUPABASE_URL && SUPABASE_ANON);
