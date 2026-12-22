import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import { signOutAction } from "@/app/auth/actions";
import { getOptionalActorContext } from "@/lib/auth/actor";
import { PwaRegister } from "@/app/_components/pwa-register";
import { BottomNav, SidebarNav } from "@/app/_components/nav-links";
import { getStaffOverview } from "@/lib/contacts/queries";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "문화원 통합 명함 DB",
  description: "기존 엑셀 DB와 신규 명함 OCR 데이터를 통합 관리하는 문화원 연락처 시스템",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, statusBarStyle: "default", title: "명함DB" },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0891b2",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const actor = await getOptionalActorContext();
  const staffOverview = actor ? await getStaffOverview().catch(() => null) : null;

  return (
    <html
      lang="ko"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[radial-gradient(circle_at_top,_#e0f2fe,_#f8fafc_38%,_#f8fafc_100%)] text-slate-900">
        <div className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/85 backdrop-blur-xl lg:hidden">
          <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
            <Link href="/" className="flex flex-col">
              <span className="text-sm font-semibold tracking-tight text-slate-950">
                CCCB Contact Hub
              </span>
              <span className="text-xs text-slate-500">연락처 · 행사 · 검수 · 공유</span>
            </Link>
            <Link href="/help" aria-label="사용 매뉴얼" className="absolute right-4 top-4 flex h-7 w-7 items-center justify-center rounded-full border border-cyan-300 bg-cyan-50 text-sm font-bold text-cyan-800">?</Link>
            {actor ? (
              <div className="flex w-full flex-col gap-3 lg:w-auto lg:items-end">
                <nav className="flex w-full flex-wrap items-center gap-2 rounded-[1.5rem] border border-slate-200 bg-white px-2 py-2 text-sm text-slate-700 shadow-sm lg:w-auto lg:rounded-full">
                  <Link href="/" className="rounded-full px-3 py-2 font-medium hover:bg-slate-100">홈</Link>
                  <Link href="/cards" className="rounded-full px-3 py-2 font-medium hover:bg-slate-100">연락처</Link>
                  <Link href="/upload" className="rounded-full bg-cyan-600 px-4 py-2 font-semibold text-white hover:bg-cyan-700">명함 등록</Link>
                  <Link href="/events" className="rounded-full px-3 py-2 font-medium hover:bg-slate-100">행사</Link>
                  <details className="relative">
                    <summary className="cursor-pointer list-none rounded-full px-3 py-2 font-medium hover:bg-slate-100">관리</summary>
                    <div className="absolute right-0 z-50 mt-2 w-44 rounded-2xl border border-slate-200 bg-white p-2 shadow-lg">
                      <Link href="/cards/new" className="block rounded-xl px-3 py-2 hover:bg-slate-100">수동 등록</Link>
                      <Link href="/review" className="block rounded-xl px-3 py-2 hover:bg-slate-100">검수·중복</Link>
                      <Link href="/broadcasts" className="block rounded-xl px-3 py-2 hover:bg-slate-100">발송</Link>
                      <Link href="/insights" className="block rounded-xl px-3 py-2 hover:bg-slate-100">인사이트</Link>
                      <Link href="/import" className="block rounded-xl px-3 py-2 hover:bg-slate-100">엑셀 가져오기</Link>
                    </div>
                  </details>
                </nav>
                <div className="flex items-center gap-3 text-sm">
                  <div className="rounded-full border border-slate-200 bg-white px-4 py-2 text-slate-700 shadow-sm">
                    <span className="font-semibold text-slate-950">{actor.displayName}</span>
                    <span className="text-slate-500">
                      {actor.teamName ? ` · ${actor.teamName}` : ""}
                    </span>
                  </div>
                  <form action={signOutAction}>
                    <button
                      type="submit"
                      className="rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50"
                    >
                      로그아웃
                    </button>
                  </form>
                </div>
              </div>
            ) : null}
          </div>
        </div>
        {actor ? (
          <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 flex-col border-r border-slate-200 bg-white/90 px-4 py-6 backdrop-blur lg:flex">
            <div className="flex items-start justify-between px-2">
              <Link href="/">
                <span className="block text-base font-bold tracking-tight text-slate-950">CCCB Contact Hub</span>
                <span className="text-xs text-slate-500">문화원 통합 명함 DB</span>
              </Link>
              <Link href="/help" aria-label="사용 매뉴얼" title="사용 매뉴얼" className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-cyan-300 bg-cyan-50 text-sm font-bold text-cyan-800 hover:bg-cyan-100">?</Link>
            </div>
            <SidebarNav />
            {staffOverview ? (
              <div className="mt-5 min-h-0 flex-1 overflow-y-auto border-t border-slate-200 pt-4">
                <div className="px-2 text-xs font-bold uppercase tracking-wide text-slate-400">담당자별 관리</div>
                <div className="mt-2 space-y-0.5">
                  {staffOverview.staff.map((staff) => (
                    <Link
                      key={staff.name}
                      href={`/cards?owner=${encodeURIComponent(staff.name)}`}
                      className="flex items-center justify-between rounded-xl px-2 py-1.5 text-sm text-slate-700 hover:bg-cyan-50 hover:text-cyan-900"
                    >
                      <span className="font-medium">{staff.name}</span>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-600">{staff.count}</span>
                    </Link>
                  ))}
                  <Link
                    href="/staff"
                    className="mt-2 flex items-center justify-center rounded-xl border border-dashed border-cyan-300 px-2 py-1.5 text-sm font-semibold text-cyan-800 hover:bg-cyan-50"
                  >
                    + 담당자 추가
                  </Link>
                  <Link
                    href="/cards?missing=owner"
                    className="flex items-center justify-between rounded-xl px-2 py-1.5 text-sm font-semibold text-amber-800 hover:bg-amber-50"
                  >
                    <span>담당 미지정</span>
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold">{staffOverview.unassigned}</span>
                  </Link>
                </div>
              </div>
            ) : null}
            <div className="mt-auto border-t border-slate-200 pt-4 text-sm">
              <div className="px-2 font-semibold text-slate-950">{actor.displayName}</div>
              {actor.teamName ? <div className="px-2 text-xs text-slate-500">{actor.teamName}</div> : null}
              <form action={signOutAction} className="mt-3">
                <button type="submit" className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2 font-medium text-slate-700 hover:bg-slate-50">로그아웃</button>
              </form>
            </div>
          </aside>
        ) : null}
        <div className="flex min-h-[calc(100vh-73px)] flex-col pb-20 lg:min-h-screen lg:pb-0 lg:pl-60">{children}</div>
        <PwaRegister />
        {actor ? (
          <BottomNav />
        ) : null}
      </body>
    </html>
  );
}
