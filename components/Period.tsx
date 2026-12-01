"use client";
import { createContext, startTransition, useCallback, useContext, useEffect, useMemo, useSyncExternalStore } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { setPageBusy } from "@/components/PageBusy";

type Snap = { ym: string; ytd: boolean };
type Period = Snap & {
  qs: string;
  setYm: (ym: string) => void;
  setYtd: (ytd: boolean) => void;
};

const Ctx = createContext<Period | null>(null);

let clientKey: string | null = null;
const listeners = new Set<() => void>();
const emit = () => { for (const l of listeners) l(); };
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
const keyOf = (s: Snap) => `${s.ym}|${s.ytd ? "1" : "0"}`;
const parse = (k: string): Snap => { const [ym, flag] = k.split("|"); return { ym, ytd: flag === "1" }; };
const setClient = (next: Snap) => {
  const k = keyOf(next);
  if (clientKey === k) return;
  clientKey = k;
  emit();
};

/** 월·YTD는 홈에서 서버를 다시 타지 않고 바꾸고, 캠퍼스 등 서버 페이지는 URL로 재조회한다. */
export function PeriodProvider({ defaultYm, children }: { defaultYm: string; children: React.ReactNode }) {
  const sp = useSearchParams();
  const path = usePathname();
  const router = useRouter();
  const urlKey = keyOf({ ym: sp.get("ym") ?? defaultYm, ytd: sp.get("mode") === "ytd" });

  const key = useSyncExternalStore(
    subscribe,
    () => clientKey ?? urlKey,
    () => urlKey,
  );
  const snap = parse(key);

  useEffect(() => {
    if (path !== "/") setClient(parse(urlKey));
  }, [path, urlKey]);

  const write = useCallback((nextYm: string, nextYtd: boolean) => {
    setClient({ ym: nextYm, ytd: nextYtd });
    const n = new URLSearchParams(sp.toString());
    n.set("ym", nextYm);
    n.set("mode", nextYtd ? "ytd" : "month");
    const url = `${path}?${n.toString()}`;
    setPageBusy(true);
    if (path === "/") {
      window.history.replaceState(window.history.state, "", url);
      setPageBusy(false);
    } else {
      startTransition(() => router.replace(url, { scroll: false }));
    }
  }, [path, router, sp]);

  const value = useMemo<Period>(() => ({
    ...snap, qs: `ym=${snap.ym}&mode=${snap.ytd ? "ytd" : "month"}`,
    setYm: (m) => write(m, snap.ytd),
    setYtd: (v) => write(snap.ym, v),
  }), [snap, write]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function usePeriod() {
  const v = useContext(Ctx);
  if (!v) throw new Error("PeriodProvider 안에서만 사용할 수 있습니다.");
  return v;
}
