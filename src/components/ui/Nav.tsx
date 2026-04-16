"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Fragment, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { User } from "@supabase/supabase-js";

const links = [
  { href: "/", label: "읽기", icon: "menu_book" },
  { href: "/search", label: "검색", icon: "search" },
  { href: "/dashboard", label: "대시보드", icon: "bar_chart" },
];

export default function Nav() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [user, setUser] = useState<User | null>(null);
  const [dark, setDark] = useState(() => {
    if (typeof window === "undefined") return false;
    return localStorage.getItem("theme") === "dark";
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem("theme", dark ? "dark" : "light");
  }, [dark]);

  function toggleDark() {
    const next = !dark;
    setDark(next);
    if (next) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
  }

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => setUser(data.user));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_, session) => {
      setUser(session?.user ?? null);
    });
    return () => subscription.unsubscribe();
  }, []);

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    setMobileMenuOpen(false);
    router.push("/");
  }

  function toggleNoteInHeader() {
    if (pathname !== "/") return;

    const params = new URLSearchParams(searchParams.toString());
    const nextOpen = params.get("note") !== "1";

    if (nextOpen) {
      params.set("note", "1");
    } else {
      params.delete("note");
    }

    const nextQuery = params.toString();
    router.replace(nextQuery ? `/?${nextQuery}` : "/", { scroll: false });
  }

  const noteOpen = searchParams.get("note") === "1";

  return (
    <header className="sticky top-0 z-50 bg-[var(--surface-container-low)] border-b border-[var(--outline-variant)]">
      <div className="max-w-4xl mx-auto px-4 h-14 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <Image src="/logo.png" alt="조이플 성경" width={28} height={28} className="rounded-md" />
          <span className="text-lg font-bold text-[var(--primary)]">조이플 성경</span>
        </Link>
        <div className="flex items-center gap-1">
          <button
            onClick={toggleDark}
            className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--outline)] hover:bg-[var(--surface-container-high)] transition-colors"
            aria-label="다크모드 전환"
          >
            <span className="material-symbols-outlined text-[20px]">{dark ? "light_mode" : "dark_mode"}</span>
          </button>
          <nav className="hidden md:flex gap-1">
            {links.map(({ href, label, icon }) => {
              const active = pathname === href;
              return (
                <Fragment key={href}>
                  <Link
                    href={href}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm transition-colors ${
                      active
                        ? "bg-[var(--primary-container)] text-[var(--on-primary-container)]"
                        : "text-[var(--outline)] hover:bg-[var(--surface-container-high)]"
                    }`}
                  >
                    <span className="material-symbols-outlined text-[18px]">{icon}</span>
                    {label}
                  </Link>
                  {href === "/search" && pathname === "/" && (
                    <button
                      type="button"
                      onClick={toggleNoteInHeader}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm transition-colors ${
                        noteOpen
                          ? "bg-[var(--secondary-container)] text-[var(--on-secondary-container)]"
                          : "text-[var(--outline)] hover:bg-[var(--surface-container-high)]"
                      }`}
                    >
                      <span className="material-symbols-outlined text-[18px]">edit_note</span>
                      묵상
                    </button>
                  )}
                </Fragment>
              );
            })}
          </nav>
          <div className="hidden md:block ml-2 pl-2 border-l border-[var(--outline-variant)]">
            {user ? (
              <button
                onClick={handleLogout}
                className="text-sm text-[var(--outline)] hover:text-[var(--on-surface)] px-2 py-1.5 rounded-full hover:bg-[var(--surface-container-high)] transition-colors"
              >
                로그아웃
              </button>
            ) : (
              <Link
                href="/auth/login"
                className="text-sm font-semibold text-[var(--primary)] px-3 py-1.5 rounded-full border border-[var(--primary)] hover:bg-[var(--primary)] hover:text-white transition-colors"
              >
                로그인
              </Link>
            )}
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden w-9 h-9 rounded-full flex items-center justify-center text-[var(--outline)] hover:bg-[var(--surface-container-high)] transition-colors"
            aria-label="메뉴 열기"
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-menu"
          >
            <span className="material-symbols-outlined text-[22px]">
              {mobileMenuOpen ? "close" : "menu"}
            </span>
          </button>
        </div>
      </div>
      {mobileMenuOpen && (
        <div
          id="mobile-nav-menu"
          className="md:hidden border-t border-[var(--outline-variant)] bg-[var(--surface-container-lowest)]"
        >
          <nav className="px-4 py-3 flex flex-col gap-2">
            {links.map(({ href, label, icon }) => {
              const active = pathname === href;

              return (
                <Fragment key={href}>
                  <Link
                    href={href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-semibold transition-colors ${
                      active
                        ? "bg-[var(--primary-container)] text-[var(--on-primary-container)]"
                        : "text-[var(--on-surface)] hover:bg-[var(--surface-container-high)]"
                    }`}
                  >
                    <span className="material-symbols-outlined text-[20px]">{icon}</span>
                    {label}
                  </Link>
                  {href === "/search" && pathname === "/" && (
                    <button
                      type="button"
                      onClick={() => {
                        toggleNoteInHeader();
                        setMobileMenuOpen(false);
                      }}
                      className={`flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-semibold transition-colors ${
                        noteOpen
                          ? "bg-[var(--secondary-container)] text-[var(--on-secondary-container)]"
                          : "text-[var(--on-surface)] hover:bg-[var(--surface-container-high)]"
                      }`}
                    >
                      <span className="material-symbols-outlined text-[20px]">edit_note</span>
                      묵상
                    </button>
                  )}
                </Fragment>
              );
            })}
            {user ? (
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-semibold text-[var(--outline)] hover:text-[var(--on-surface)] hover:bg-[var(--surface-container-high)] transition-colors"
              >
                <span className="material-symbols-outlined text-[20px]">logout</span>
                로그아웃
              </button>
            ) : (
              <Link
                href="/auth/login"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-semibold text-[var(--primary)] border border-[var(--primary)] hover:bg-[var(--primary)] hover:text-white transition-colors"
              >
                <span className="material-symbols-outlined text-[20px]">login</span>
                로그인
              </Link>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
