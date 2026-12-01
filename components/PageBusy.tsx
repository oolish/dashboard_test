"use client";
import { useEffect, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { usePathname, useSearchParams } from "next/navigation";
import { BusyScreen } from "@/components/BusyScreen";

let busy = false;
let hideTimer: number | null = null;
let shownAt = 0;
const listeners = new Set<() => void>();
const emit = () => { for (const l of listeners) l(); };

export function setPageBusy(on: boolean) {
  if (on) {
    if (hideTimer != null) { window.clearTimeout(hideTimer); hideTimer = null; }
    shownAt = Date.now();
    if (!busy) { busy = true; emit(); }
    return;
  }
  if (!busy) return;
  const wait = Math.max(0, 300 - (Date.now() - shownAt));
  hideTimer = window.setTimeout(() => {
    busy = false;
    hideTimer = null;
    emit();
  }, wait);
}

const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

/** 탭 이동·월 전환처럼 서버가 다시 그리는 동안 안내와 대기 커서를 띄운다. */
export function PageBusy() {
  const path = usePathname();
  const sp = useSearchParams();
  const on = useSyncExternalStore(subscribe, () => busy, () => false);
  const qs = sp.toString();

  useEffect(() => { setPageBusy(false); }, [path, qs]);

  useEffect(() => {
    const nav = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as HTMLElement | null)?.closest("a");
      if (!a || a.hasAttribute("download") || (a.target && a.target !== "_self")) return;
      let url: URL;
      try { url = new URL(a.href); } catch { return; }
      if (url.origin !== location.origin) return;
      if (url.pathname === location.pathname && url.search === location.search) return;
      setPageBusy(true);
    };
    const back = () => setPageBusy(true);
    document.addEventListener("click", nav, true);
    window.addEventListener("popstate", back);
    return () => {
      document.removeEventListener("click", nav, true);
      window.removeEventListener("popstate", back);
    };
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("busy-wait", on);
    return () => document.documentElement.classList.remove("busy-wait");
  }, [on]);

  useEffect(() => {
    if (!on) return;
    const t = window.setTimeout(() => setPageBusy(false), 15000);
    return () => window.clearTimeout(t);
  }, [on]);

  if (!on || typeof document === "undefined") return null;
  return createPortal(<BusyScreen overlay />, document.body);
}
