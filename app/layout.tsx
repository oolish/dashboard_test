import "./globals.css";
import type { Metadata } from "next";
import { Suspense } from "react";
import { Header, Nav } from "@/components/Controls";
import { PeriodProvider } from "@/components/Period";
import { PageBusy } from "@/components/PageBusy";
import { DEFAULT_YM, dataMode } from "@/lib/data";
import { ymOfIndex } from "@/lib/seed/generate";

export const metadata: Metadata = { title: "CMS영재관 경영관리 (Demo)", description: "가상 데이터 기반 월마감 경영관리 대시보드" };

const MONTHS = Array.from({ length: 22 }, (_, i) => ymOfIndex(i + 1));

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>
        <Suspense fallback={null}>
          <PeriodProvider defaultYm={DEFAULT_YM}>
            <PageBusy />
            <Header months={MONTHS} defaultYm={DEFAULT_YM} mode={dataMode()} />
            <div className="flex min-h-[calc(100vh-57px)]">
              <Nav defaultYm={DEFAULT_YM} />
              <main className="min-w-0 flex-1 p-5">
                {children}
                <footer className="mt-8 border-t border-slate-200 pt-3 text-xs text-slate-400">
                  캠퍼스 단위 데이터는 가상입니다. 브랜드 합계는 공시·보도 수치에 맞춰 보정했습니다. 회사 내부 자료는 사용하지 않았습니다.
                </footer>
              </main>
            </div>
          </PeriodProvider>
        </Suspense>
      </body>
    </html>
  );
}
