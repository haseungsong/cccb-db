"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const mainLinks = [
  { href: "/", label: "홈" },
  { href: "/cards", label: "연락처" },
  { href: "/upload", label: "명함 등록 (OCR)", cta: true },
  { href: "/events", label: "행사" },
  { href: "/network", label: "인맥 지도" },
];

const manageLinks = [
  { href: "/cards/new", label: "수동 등록" },
  { href: "/review", label: "검수·중복" },
  { href: "/broadcasts", label: "발송" },
  { href: "/insights", label: "인사이트" },
  { href: "/import", label: "엑셀 가져오기" },
  { href: "/import-photos", label: "사진 일괄 등록" },
];

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  if (href === "/cards") return pathname === "/cards" || (pathname.startsWith("/cards/") && pathname !== "/cards/new");
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SidebarNav() {
  const pathname = usePathname();
  return (
    <nav className="mt-8 flex flex-col gap-1 text-sm font-medium text-slate-700">
      {mainLinks.map((link) => {
        const active = isActive(pathname, link.href);
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={
              active
                ? "rounded-xl bg-cyan-600 px-3 py-2.5 font-semibold text-white shadow-sm"
                : link.cta
                  ? "rounded-xl border border-cyan-200 bg-cyan-50 px-3 py-2.5 font-semibold text-cyan-800 hover:bg-cyan-100"
                  : "rounded-xl px-3 py-2.5 hover:bg-slate-100"
            }
          >
            {link.label}
          </Link>
        );
      })}
      <div className="mt-4 px-3 text-xs font-semibold uppercase tracking-wide text-slate-400">관리</div>
      {manageLinks.map((link) => {
        const active = isActive(pathname, link.href);
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={
              active
                ? "rounded-xl bg-cyan-600 px-3 py-2 font-semibold text-white shadow-sm"
                : "rounded-xl px-3 py-2 hover:bg-slate-100"
            }
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function BottomNav() {
  const pathname = usePathname();
  const links = [
    { href: "/", label: "홈" },
    { href: "/cards", label: "연락처" },
    { href: "/upload", label: "명함 등록" },
    { href: "/events", label: "행사" },
    { href: "/network", label: "인맥 지도" },
  ];
  return (
    <nav className="fixed inset-x-0 bottom-0 z-50 grid grid-cols-5 border-t border-slate-200 bg-white/95 text-center text-xs font-semibold text-slate-500 backdrop-blur lg:hidden">
      {links.map((link) => {
        const active = isActive(pathname, link.href);
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={active ? "bg-cyan-50 py-3 text-cyan-700" : "py-3"}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
