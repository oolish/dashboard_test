"use client";
import { useActionState } from "react";
import { login } from "./actions";

export default function LoginPage() {
  const [state, action, pending] = useActionState(login, undefined);
  return (
    <div className="mx-auto mt-24 max-w-sm rounded-lg border border-slate-200 p-6">
      <h1 className="text-lg font-bold text-navy">CMS영재관 경영관리 (Demo)</h1>
      <p className="mt-1 text-xs text-slate-500">가상 데이터 데모입니다. 읽기 전용 데모 계정으로 로그인하세요.</p>
      <form action={action} className="mt-4 space-y-3">
        <input name="email" type="email" required placeholder="이메일" className="w-full rounded border border-slate-300 px-3 py-2 text-sm" />
        <input name="password" type="password" required placeholder="비밀번호" className="w-full rounded border border-slate-300 px-3 py-2 text-sm" />
        {state?.error && <div className="text-sm text-red-600">{state.error}</div>}
        <button disabled={pending} className="w-full rounded bg-navy py-2 text-sm font-semibold text-white disabled:opacity-50">{pending ? "로그인 중…" : "로그인"}</button>
      </form>
    </div>
  );
}
