import { cache } from "react";
import { generate, Dataset } from "@/lib/seed/generate";
import { isPublicView, isSupabase } from "@/lib/supabase/env";
import { supabaseServer } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { loadFromSupabase } from "@/lib/supabase/load";

export const DEFAULT_YM = "2026-10";
let local: Dataset | null = null;

/** DB 모드: 공개 열람이면 service_role로 읽기만 한다. 없으면 로컬 모드(메모리 데이터). */
export const getDataset = cache(async (): Promise<Dataset> => {
  if (!isSupabase()) return (local ??= generate());
  if (isPublicView()) return loadFromSupabase(supabaseAdmin()); // 공개 열람: 읽기 전용 조회만 수행
  return loadFromSupabase(await supabaseServer());
});
export const dataMode = () => (isSupabase() ? "public" : "local");
