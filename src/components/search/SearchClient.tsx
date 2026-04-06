"use client";
import { useState, useTransition } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type Result = {
  id: number;
  book_id: number;
  chapter: number;
  verse: number;
  text: string;
  books: { name: string; abbr: string } | null;
};

const FILTER_CATEGORIES = [
  { label: "전체", icon: "history_edu" },
  { label: "인물", icon: "groups" },
  { label: "지명", icon: "directions_walk" },
  { label: "주제", icon: "gavel" },
];

const ERA_TAGS = ["창조 시대", "족장 시대", "출애굽 시대", "사사 시대", "왕국 시대", "신약 시대"];

const FEATURED_THEMES = [
  { label: "믿음의 조상", desc: "아브라함, 이삭, 야곱의 신앙 여정", icon: "groups" },
  { label: "구원의 은혜", desc: "에베소서 2:8-9에 나타난 은혜의 교리", icon: "auto_stories" },
];

const POPULAR_KEYWORDS = ["믿음", "소망", "사랑", "구원", "은혜", "기도", "하나님", "예수"];

export default function SearchClient() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Result[]>([]);
  const [isPending, startTransition] = useTransition();
  const [searched, setSearched] = useState(false);
  const [activeFilter, setActiveFilter] = useState("전체");

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!query.trim()) return;
    startTransition(async () => {
      const supabase = createClient();
      const { data } = await supabase
        .from("verses")
        .select("id, book_id, chapter, verse, text, books(name, abbr)")
        .textSearch("text", query.trim(), { type: "plain" })
        .limit(50);
      setResults((data as unknown as Result[]) ?? []);
      setSearched(true);
    });
  }

  function highlight(text: string, q: string) {
    if (!q) return text;
    const regex = new RegExp(`(${q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "gi");
    return text.split(regex).map((part, i) =>
      regex.test(part) ? (
        <mark key={i} className="bg-[var(--secondary-container)] text-[var(--on-surface)] rounded px-0.5">{part}</mark>
      ) : part
    );
  }

  // Get surrounding context text (simplified - show full text with highlight)
  function getContext(text: string) {
    return text.length > 80 ? text.slice(0, 80) + "..." : text;
  }

  return (
    <div className="flex" style={{ minHeight: "calc(100vh - 3.5rem)" }}>
      {/* Left Filter Sidebar */}
      <aside className="hidden lg:flex flex-col w-64 shrink-0 bg-[var(--surface-container-low)] border-r border-[var(--outline-variant)] py-8 px-4 sticky top-14 h-[calc(100vh-3.5rem)] overflow-y-auto">
        <div className="mb-6">
          <h3 className="text-base font-bold text-[var(--primary)] font-[var(--font-nanum-myeongjo)] mb-1">상세 검색</h3>
          <p className="text-[10px] text-[var(--outline)] uppercase tracking-widest">필터링</p>
        </div>
        <nav className="space-y-1 mb-8">
          <div className="text-[10px] font-bold text-[var(--primary)] text-opacity-50 px-2 py-2 uppercase tracking-tighter opacity-60">카테고리별</div>
          {FILTER_CATEGORIES.map((cat) => (
            <button
              key={cat.label}
              onClick={() => setActiveFilter(cat.label)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium border-l-4 transition-all ${
                activeFilter === cat.label
                  ? "border-[var(--primary)] text-[var(--primary)] bg-white font-bold"
                  : "border-transparent text-[var(--outline)] hover:text-[var(--primary)] hover:bg-white/50"
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">{cat.icon}</span>
              {cat.label}
            </button>
          ))}
        </nav>
        <div>
          <div className="text-[10px] font-bold opacity-60 px-2 py-2 uppercase tracking-tighter text-[var(--primary)]">시대별</div>
          <div className="flex flex-wrap gap-2 px-2 pt-2">
            {ERA_TAGS.map((era) => (
              <span key={era} className="px-2 py-1 bg-[var(--surface-container-highest)] rounded text-[10px] font-bold text-[var(--primary)] cursor-pointer hover:bg-[var(--secondary-container)] transition-colors">
                {era}
              </span>
            ))}
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 px-6 md:px-10 py-8 max-w-4xl">
        {/* Search Bar (mobile) */}
        <form onSubmit={handleSearch} className="flex gap-2 mb-8 lg:hidden">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="검색어를 입력하세요"
            className="flex-1 px-4 py-3 rounded-full border border-[var(--outline-variant)] bg-[var(--surface-container-low)] focus:outline-none focus:border-[var(--primary)] text-[var(--on-surface)]"
          />
          <button type="submit" disabled={isPending} className="px-6 py-3 rounded-full bg-[var(--primary)] text-white font-semibold hover:opacity-90 disabled:opacity-50">
            {isPending ? "검색 중..." : "검색"}
          </button>
        </form>

        {/* Desktop Search Bar */}
        <form onSubmit={handleSearch} className="hidden lg:flex items-center gap-2 mb-8 bg-[var(--surface-container-high)] px-5 py-3 rounded-full border border-[var(--outline-variant)] focus-within:border-[var(--primary)] transition-colors">
          <span className="material-symbols-outlined text-[var(--outline)] text-[20px]">search</span>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="은혜, 다윗, 또는 출애굽기 20장 검색..."
            className="flex-1 bg-transparent border-none focus:outline-none text-[var(--on-surface)] text-sm"
          />
          <button type="submit" disabled={isPending} className="px-5 py-1.5 rounded-full bg-[var(--primary)] text-white text-sm font-semibold hover:opacity-90 disabled:opacity-50">
            {isPending ? "검색 중..." : "검색"}
          </button>
        </form>

        {/* Search Results */}
        {searched ? (
          <>
            <div className="mb-8">
              <span className="text-[var(--secondary)] font-bold text-xs tracking-widest uppercase mb-2 block">검색 결과</span>
              <h1 className="text-4xl font-bold text-[var(--primary)] mb-3 font-[var(--font-nanum-myeongjo)]">"{query}"</h1>
              <p className="text-[var(--outline)] text-sm">
                {results.length > 0 ? `${results.length}개의 구절을 찾았습니다` : "검색 결과가 없습니다"}
              </p>
            </div>

            {/* Featured bento (only when results > 0) */}
            {results.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-10">
                <div className="md:col-span-2 bg-[var(--surface-container-lowest)] p-6 rounded-2xl relative overflow-hidden border border-[var(--outline-variant)]">
                  <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--secondary)] mb-2 block">주요 주제</span>
                  <h2 className="text-xl font-bold text-[var(--primary)] mb-2 font-[var(--font-nanum-myeongjo)]">"{query}"의 성경적 의미</h2>
                  <p className="text-sm text-[var(--outline)] leading-relaxed">총 {results.length}개 구절에서 발견되었습니다. 관련 구절을 통해 더 깊이 탐구해보세요.</p>
                  <span className="material-symbols-outlined absolute right-4 bottom-4 text-[80px] opacity-5">auto_stories</span>
                </div>
                <div className="bg-[var(--surface-container-low)] p-6 rounded-2xl border border-[var(--outline-variant)]">
                  <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--outline)] mb-2 block">많이 나오는 책</span>
                  <div className="space-y-2 mt-2">
                    {Object.entries(
                      results.reduce((acc, r) => {
                        const name = r.books?.name ?? "기타";
                        acc[name] = (acc[name] ?? 0) + 1;
                        return acc;
                      }, {} as Record<string, number>)
                    ).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([name, cnt]) => (
                      <div key={name} className="flex justify-between items-center">
                        <span className="text-xs font-bold text-[var(--primary)]">{name}</span>
                        <span className="text-xs text-[var(--outline)]">{cnt}절</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Verse Results */}
            <div className="space-y-6">
              {results.map((v) => (
                <div key={v.id} className="group bg-[var(--surface-container-lowest)] hover:bg-white p-6 rounded-2xl border border-[var(--outline-variant)] hover:border-[var(--primary)] hover:shadow-sm transition-all">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <span className="text-xs font-bold text-[var(--secondary)] uppercase tracking-widest mb-1 block">
                        {v.books?.name} {v.chapter}:{v.verse}
                      </span>
                      <h3 className="text-lg font-bold text-[var(--primary)] font-[var(--font-nanum-myeongjo)] leading-snug">
                        "{highlight(v.text.length > 60 ? v.text.slice(0, 60) + "..." : v.text, query)}"
                      </h3>
                    </div>
                    <Link
                      href={`/?book=${v.book_id}&chapter=${v.chapter}`}
                      className="shrink-0 ml-3 text-[var(--outline)] hover:text-[var(--primary)] transition-colors"
                    >
                      <span className="material-symbols-outlined">bookmark_border</span>
                    </Link>
                  </div>
                  {/* Context snippet */}
                  <div className="bg-[var(--surface-container-low)] px-4 py-3 rounded-xl border-l-2 border-[var(--secondary)] border-opacity-30">
                    <p className="text-sm text-[var(--outline)] italic leading-relaxed">
                      {highlight(v.text, query)}
                    </p>
                  </div>
                  <div className="mt-4 flex items-center gap-4 text-xs font-bold text-[var(--outline)] uppercase tracking-tight">
                    <Link href={`/?book=${v.book_id}&chapter=${v.chapter}`} className="flex items-center gap-1 hover:text-[var(--primary)] transition-colors">
                      <span className="material-symbols-outlined text-[16px]">open_in_new</span>본문 보기
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : (
          /* Initial state */
          <div className="py-16">
            {/* Featured themes */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-10">
              {FEATURED_THEMES.map((theme) => (
                <button
                  key={theme.label}
                  onClick={() => { setQuery(theme.label.split(" ")[1] ?? theme.label); }}
                  className="text-left p-6 rounded-2xl bg-[var(--surface-container-low)] border border-[var(--outline-variant)] hover:border-[var(--primary)] hover:bg-[var(--surface-container-high)] transition-all"
                >
                  <span className="material-symbols-outlined text-[var(--secondary)] mb-2 block">{theme.icon}</span>
                  <p className="font-bold text-[var(--primary)] mb-1">{theme.label}</p>
                  <p className="text-xs text-[var(--outline)]">{theme.desc}</p>
                </button>
              ))}
            </div>
            <div className="text-center text-[var(--outline)]">
              <span className="material-symbols-outlined text-5xl block mb-3">search</span>
              <p className="mb-4">단어나 구절로 성경을 검색해보세요</p>
              <div className="flex flex-wrap justify-center gap-2">
                {POPULAR_KEYWORDS.map((kw) => (
                  <button
                    key={kw}
                    onClick={() => setQuery(kw)}
                    className="px-3 py-1.5 rounded-full border border-[var(--outline-variant)] text-sm hover:bg-[var(--surface-container-high)] transition-colors"
                  >
                    {kw}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
