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

export default function SearchClient() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Result[]>([]);
  const [isPending, startTransition] = useTransition();
  const [searched, setSearched] = useState(false);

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
        <mark key={i} className="bg-[var(--secondary-container)] text-[var(--on-surface)] rounded px-0.5">
          {part}
        </mark>
      ) : part
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-6">
      <h1 className="text-2xl font-bold mb-6">성경 검색</h1>

      <form onSubmit={handleSearch} className="flex gap-2 mb-8">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="검색어를 입력하세요 (예: 믿음, 사랑, 구원)"
          className="flex-1 px-4 py-3 rounded-full border border-[var(--outline-variant)] bg-[var(--surface-container-low)] focus:outline-none focus:border-[var(--primary)] text-[var(--on-surface)]"
        />
        <button
          type="submit"
          disabled={isPending}
          className="px-6 py-3 rounded-full bg-[var(--primary)] text-white font-semibold hover:opacity-90 transition-opacity disabled:opacity-50"
        >
          {isPending ? "검색 중..." : "검색"}
        </button>
      </form>

      {searched && (
        <p className="text-sm text-[var(--outline)] mb-4">
          {results.length > 0 ? `${results.length}개의 구절을 찾았습니다` : "검색 결과가 없습니다"}
        </p>
      )}

      <div className="space-y-3">
        {results.map((v) => (
          <Link
            key={v.id}
            href={`/?book=${v.book_id}&chapter=${v.chapter}`}
            className="block p-4 rounded-2xl bg-[var(--surface-container-low)] border border-[var(--outline-variant)] hover:border-[var(--primary)] hover:bg-[var(--surface-container-high)] transition-colors"
          >
            <p className="text-xs font-semibold text-[var(--secondary)] mb-1">
              {v.books?.name} {v.chapter}:{v.verse}
            </p>
            <p className="leading-7 font-[var(--font-nanum-myeongjo)] text-[15px]">
              {highlight(v.text, query)}
            </p>
          </Link>
        ))}
      </div>

      {!searched && (
        <div className="text-center py-20 text-[var(--outline)]">
          <span className="material-symbols-outlined text-6xl block mb-4">search</span>
          <p>단어나 구절로 성경을 검색해보세요</p>
          <div className="flex flex-wrap justify-center gap-2 mt-4">
            {["믿음", "소망", "사랑", "구원", "은혜", "기도"].map((kw) => (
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
      )}
    </div>
  );
}
