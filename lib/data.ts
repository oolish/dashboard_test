import { cache } from "react";
import { unstable_cache } from "next/cache";
import { generate, Dataset } from "@/lib/seed/generate";
import { isPublicView, isSupabase } from "@/lib/supabase/env";
import { supabaseServer } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { loadFromSupabase } from "@/lib/supabase/load";

export const DEFAULT_YM = "2026-10";
let local: Dataset | null = null;

/** 월/YTD 전환마다 DB를 다시 긁지 않도록 5분 캐시. 시드 후 반영이 안 되면 최대 5분 기다리거나 재배포. */
const loadCached = unstable_cache(
  async () => loadFromSupabase(supabaseAdmin()),
  ["cms-dataset-v1"],
  { revalidate: 300 },
);

/** DB 모드: 공개 열람이면 service_role로 읽기만 한다. 없으면 로컬 모드(메모리 데이터). */
export const getDataset = cache(async (): Promise<Dataset> => {
  if (!isSupabase()) return (local ??= generate());
  if (isPublicView()) return loadCached();
  return loadFromSupabase(await supabaseServer());
});
export const dataMode = () => (isSupabase() ? "public" : "local");
