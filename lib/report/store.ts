// 로컬 모드 저장소 (프로세스 메모리). 배포 시에는 Supabase ai_reports / report_calls 사용.
export interface StoredReport { id: string; ym: string; content_md: string; model: string; numbers_verified: boolean; created_at: string }
const g = globalThis as unknown as { __reports?: StoredReport[]; __calls?: number[] };
export const reports = (g.__reports ??= []);
export const calls = (g.__calls ??= []);
