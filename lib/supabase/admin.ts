import "server-only";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_URL } from "@/lib/supabase/env";

/** service_role 클라이언트. RLS를 우회한다. /api/report의 쓰기 단계에서만 사용. 클라이언트 번들에 들어가면 안 된다. */
export function supabaseAdmin() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("SUPABASE_SERVICE_ROLE_KEY가 설정되지 않았습니다.");
  return createClient(SUPABASE_URL, key, { auth: { persistSession: false } });
}
