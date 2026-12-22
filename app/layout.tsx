import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import { signOutAction } from "@/app/auth/actions";
import { getOptionalActorContext } from "@/lib/auth/actor";
import { PwaRegister } from "@/app/_components/pwa-register";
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
            <Link href="/" className="px-2">
              <span className="block text-base font-bold tracking-tight text-slate-950">CCCB Contact Hub</span>
              <span className="text-xs text-slate-500">문화원 통합 명함 DB</span>
            </Link>
            <nav className="mt-8 flex flex-col gap-1 text-sm font-medium text-slate-700">
              <Link href="/" className="rounded-xl px-3 py-2.5 hover:bg-slate-100">홈</Link>
              <Link href="/cards" className="rounded-xl px-3 py-2.5 hover:bg-slate-100">연락처</Link>
              <Link href="/upload" className="rounded-xl bg-cyan-600 px-3 py-2.5 font-semibold text-white hover:bg-cyan-700">명함 등록 (OCR)</Link>
              <Link href="/events" className="rounded-xl px-3 py-2.5 hover:bg-slate-100">행사</Link>
              <div className="mt-4 px-3 text-xs font-semibold uppercase tracking-wide text-slate-400">관리</div>
              <Link href="/cards/new" className="rounded-xl px-3 py-2 hover:bg-slate-100">수동 등록</Link>
              <Link href="/review" className="rounded-xl px-3 py-2 hover:bg-slate-100">검수·중복</Link>
              <Link href="/broadcasts" className="rounded-xl px-3 py-2 hover:bg-slate-100">발송</Link>
              <Link href="/insights" className="rounded-xl px-3 py-2 hover:bg-slate-100">인사이트</Link>
              <Link href="/import" className="rounded-xl px-3 py-2 hover:bg-slate-100">엑셀 가져오기</Link>
              <Link href="/import-photos" className="rounded-xl px-3 py-2 hover:bg-slate-100">사진 일괄 등록</Link>
            </nav>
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
          <nav className="fixed inset-x-0 bottom-0 z-50 grid grid-cols-4 border-t border-slate-200 bg-white/95 text-center text-xs font-semibold text-slate-700 backdrop-blur lg:hidden">
            <Link href="/" className="py-3">홈</Link>
            <Link href="/cards" className="py-3">연락처</Link>
            <Link href="/upload" className="py-3 text-cyan-700">명함 등록</Link>
            <Link href="/events" className="py-3">행사</Link>
          </nav>
        ) : null}
      </body>
    </html>
  );
}
