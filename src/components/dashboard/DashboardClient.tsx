"use client";
import Link from "next/link";
import type { User } from "@supabase/supabase-js";

type Props = {
  user: User | null;
  progress: { book_id: number; chapter: number; last_read_at: string }[];
  bookmarks: {
    id: string;
    note: string | null;
    created_at: string;
    verses: { chapter: number; verse: number; text: string; books: { name: string } | null } | null;
  }[];
  totalChapters: number;
  readChapters: number;
  books: { id: number; name: string; chapter_count: number }[];
};

export default function DashboardClient({
  user,
  progress,
  bookmarks,
  totalChapters,
  readChapters,
  books,
}: Props) {
  const percent = Math.round((readChapters / totalChapters) * 100);

  if (!user) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <span className="material-symbols-outlined text-6xl block mb-4 text-[var(--outline)]">person</span>
        <h2 className="text-xl font-bold mb-2">로그인이 필요합니다</h2>
        <p className="text-[var(--outline)] mb-6">로그인하면 읽기 기록과 북마크를 저장할 수 있어요.</p>
        <Link
          href="/auth/login"
          className="px-6 py-3 rounded-full bg-[var(--primary)] text-white font-semibold"
        >
          로그인하기
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-6">
      <h1 className="text-2xl font-bold mb-6">독서 대시보드</h1>

      {/* 진행률 카드 */}
      <div className="p-6 rounded-2xl bg-[var(--primary-container)] text-[var(--on-primary-container)] mb-6">
        <p className="text-sm font-semibold mb-1">전체 읽기 진행률</p>
        <p className="text-4xl font-bold mb-3">{percent}%</p>
        <div className="h-2 rounded-full bg-[var(--primary)] bg-opacity-30 overflow-hidden">
          <div
            className="h-full rounded-full bg-[var(--on-primary-container)] transition-all"
            style={{ width: `${percent}%` }}
          />
        </div>
        <p className="text-sm mt-2 opacity-70">{readChapters} / {totalChapters} 장 읽음</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        {/* 통계 카드들 */}
        <div className="p-5 rounded-2xl bg-[var(--surface-container-low)] border border-[var(--outline-variant)]">
          <p className="text-sm text-[var(--outline)] mb-1">읽은 장</p>
          <p className="text-3xl font-bold text-[var(--primary)]">{readChapters}</p>
        </div>
        <div className="p-5 rounded-2xl bg-[var(--surface-container-low)] border border-[var(--outline-variant)]">
          <p className="text-sm text-[var(--outline)] mb-1">저장된 북마크</p>
          <p className="text-3xl font-bold text-[var(--secondary)]">{bookmarks.length}</p>
        </div>
      </div>

      {/* 최근 읽은 곳 */}
      {progress.length > 0 && (
        <section className="mb-6">
          <h2 className="text-lg font-bold mb-3">최근 읽은 곳</h2>
          <div className="space-y-2">
            {progress.slice(0, 5).map((p, i) => {
              const book = books.find((b) => b.id === p.book_id);
              return (
                <Link
                  key={i}
                  href={`/?book=${p.book_id}&chapter=${p.chapter}`}
                  className="flex items-center justify-between p-4 rounded-xl bg-[var(--surface-container-low)] border border-[var(--outline-variant)] hover:border-[var(--primary)] transition-colors"
                >
                  <span className="font-semibold">{book?.name} {p.chapter}장</span>
                  <span className="text-xs text-[var(--outline)]">
                    {new Date(p.last_read_at).toLocaleDateString("ko-KR")}
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* 북마크 */}
      {bookmarks.length > 0 && (
        <section>
          <h2 className="text-lg font-bold mb-3">저장된 북마크</h2>
          <div className="space-y-2">
            {bookmarks.map((bm) => (
              <div
                key={bm.id}
                className="p-4 rounded-xl bg-[var(--secondary-container)] border border-[var(--outline-variant)]"
              >
                <p className="text-xs font-semibold text-[var(--secondary)] mb-1">
                  {bm.verses?.books?.name} {bm.verses?.chapter}:{bm.verses?.verse}
                </p>
                <p className="text-sm leading-6 font-[var(--font-nanum-myeongjo)]">{bm.verses?.text}</p>
                {bm.note && (
                  <p className="text-xs mt-2 text-[var(--on-surface)] opacity-70 italic">{bm.note}</p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {progress.length === 0 && bookmarks.length === 0 && (
        <div className="text-center py-10 text-[var(--outline)]">
          <span className="material-symbols-outlined text-5xl block mb-3">auto_stories</span>
          <p>아직 읽기 기록이 없어요.</p>
          <Link href="/" className="inline-block mt-4 px-5 py-2 rounded-full bg-[var(--primary)] text-white text-sm font-semibold">
            성경 읽기 시작하기
          </Link>
        </div>
      )}
    </div>
  );
}
