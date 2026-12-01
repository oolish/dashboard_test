import { cache } from "react";
import { generate, Dataset } from "@/lib/seed/generate";
import { isPublicView, isSupabase } from "@/lib/supabase/env";
import { supabaseServer } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { loadFromSupabase } from "@/lib/supabase/load";

export const DEFAULT_YM = "2026-10";
let local: Dataset | null = null;

/** DB 모드(Supabase 환경변수 있음): 로그인한 사용자의 세션으로 DB에서 읽는다. 없으면 로컬 모드(메모리 생성 데이터). 요청당 1회만 로드. */
export const getDataset = cache(async (): Promise<Dataset> => {
  if (!isSupabase()) return (local ??= generate());
  if (isPublicView()) return loadFromSupabase(supabaseAdmin()); // 공개 열람: 읽기 전용 조회만 수행
  return loadFromSupabase(await supabaseServer());
});
export const dataMode = () => (isPublicView() ? "public" : isSupabase() ? "supabase" : "local");
