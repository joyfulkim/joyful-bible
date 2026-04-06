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
  notes: { id: string; book_id: number; chapter: number; content: string; updated_at: string }[];
  totalChapters: number;
  readChapters: number;
  books: { id: number; name: string; chapter_count: number }[];
};

function calculateStreak(progress: { last_read_at: string }[]): number {
  if (progress.length === 0) return 0;
  const dates = [...new Set(progress.map((p) => p.last_read_at.split("T")[0]))].sort().reverse();
  let streak = 0;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  let expected = today;
  for (const dateStr of dates) {
    const d = new Date(dateStr + "T00:00:00");
    const diff = Math.round((expected.getTime() - d.getTime()) / 86400000);
    if (diff <= 1) { streak++; expected = d; }
    else break;
  }
  return streak;
}

const QUOTES = [
  { text: "주의 말씀은 내 발에 등이요 내 길에 빛이니이다.", ref: "시편 119:105" },
  { text: "내게 능력 주시는 자 안에서 내가 모든 것을 할 수 있느니라.", ref: "빌립보서 4:13" },
  { text: "여호와를 앙망하는 자는 새 힘을 얻으리니.", ref: "이사야 40:31" },
];

export default function DashboardClient({
  user, progress, bookmarks, notes, totalChapters, readChapters, books,
}: Props) {
  const percent = Math.round((readChapters / totalChapters) * 100);
  const streak = calculateStreak(progress);
  const lastRead = progress[0];
  const lastBook = books.find((b) => b.id === lastRead?.book_id);
  const todayQuote = QUOTES[new Date().getDay() % QUOTES.length];

  if (!user) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <span className="material-symbols-outlined text-6xl block mb-4 text-[var(--outline)]">person</span>
        <h2 className="text-xl font-bold mb-2">로그인이 필요합니다</h2>
        <p className="text-[var(--outline)] mb-6">로그인하면 읽기 기록과 북마크를 저장할 수 있어요.</p>
        <Link href="/auth/login" className="px-6 py-3 rounded-full bg-[var(--primary)] text-white font-semibold">로그인하기</Link>
      </div>
    );
  }

  // Per-book progress (group progress by book)
  const bookProgress = books
    .map((b) => {
      const readCount = progress.filter((p) => p.book_id === b.id).length;
      return { ...b, readCount, pct: Math.round((readCount / b.chapter_count) * 100) };
    })
    .filter((b) => b.readCount > 0)
    .sort((a, b) => b.pct - a.pct)
    .slice(0, 8);

  return (
    <div className="flex" style={{ minHeight: "calc(100vh - 3.5rem)" }}>
      {/* Left Sidebar */}
      <aside className="hidden md:flex flex-col w-64 shrink-0 bg-[var(--surface-container-low)] border-r border-[var(--outline-variant)] py-8 px-2 sticky top-14 h-[calc(100vh-3.5rem)] overflow-y-auto">
        <div className="px-6 mb-8">
          <h2 className="text-base font-bold text-[var(--primary)] font-[var(--font-nanum-myeongjo)]">타임라인</h2>
          <p className="text-[10px] text-[var(--outline)] uppercase tracking-widest">연대순</p>
        </div>
        {[
          { label: "창조 시대", icon: "history_edu" },
          { label: "족장 시대", icon: "groups" },
          { label: "출애굽 시대", icon: "directions_walk" },
          { label: "사사 시대", icon: "gavel" },
          { label: "왕국 시대", icon: "fort" },
        ].map((item, i) => (
          <div
            key={i}
            className={`flex items-center gap-4 px-6 py-3 border-l-4 transition-all cursor-pointer ${
              i === 0 ? "border-[var(--primary)] text-[var(--primary)] bg-white font-bold" : "border-transparent text-[var(--outline)] hover:text-[var(--primary)] hover:bg-white/50"
            }`}
          >
            <span className="material-symbols-outlined text-[20px]">{item.icon}</span>
            <span className="text-sm">{item.label}</span>
          </div>
        ))}
      </aside>

      {/* Main */}
      <main className="flex-1 px-6 lg:px-10 py-8 overflow-y-auto max-w-5xl">
        {/* Hero Section */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-10">
          {/* Welcome + Streak */}
          <div className="lg:col-span-2 rounded-2xl p-8 flex flex-col justify-between min-h-[220px]"
            style={{ background: "linear-gradient(135deg, var(--primary) 0%, var(--primary-container) 100%)", color: "white" }}>
            <div>
              <h1 className="text-3xl font-bold font-[var(--font-nanum-myeongjo)] mb-2">
                환영합니다{user.email ? ", " + user.email.split("@")[0] : ""}님.
              </h1>
              <p className="opacity-80 text-sm max-w-md">"{todayQuote.text}" — {todayQuote.ref}</p>
            </div>
            <div className="flex items-end justify-between mt-6">
              <div className="flex items-center gap-4">
                <div className="bg-white/20 p-3 rounded-full">
                  <span className="material-symbols-outlined text-4xl" style={{ fontVariationSettings: "'FILL' 1" }}>local_fire_department</span>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-widest opacity-70">연속 읽기</p>
                  <p className="text-3xl font-bold">{streak}일째</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-[10px] uppercase tracking-widest opacity-70">전체 진행도</p>
                <p className="text-xl font-medium">{percent}%</p>
                <p className="text-xs opacity-60">{readChapters} / {totalChapters} 장</p>
              </div>
            </div>
          </div>

          {/* Last Read */}
          <div className="bg-[var(--surface-container-lowest)] p-6 rounded-2xl border border-[var(--outline-variant)] flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <span className="material-symbols-outlined text-[var(--secondary)] text-[20px]">bookmark</span>
                <span className="text-[10px] font-bold uppercase tracking-widest text-[var(--secondary)]">마지막으로 읽은 곳</span>
              </div>
              {lastRead && lastBook ? (
                <>
                  <h3 className="text-2xl font-bold text-[var(--primary)] font-[var(--font-nanum-myeongjo)] mb-1">{lastBook.name} {lastRead.chapter}장</h3>
                  <p className="text-xs text-[var(--outline)]">{new Date(lastRead.last_read_at).toLocaleDateString("ko-KR")}</p>
                </>
              ) : (
                <p className="text-[var(--outline)] text-sm">아직 읽은 기록이 없어요.</p>
              )}
            </div>
            {lastRead && (
              <Link
                href={`/?book=${lastRead.book_id}&chapter=${lastRead.chapter}`}
                className="mt-4 w-full py-3 bg-[var(--primary)] text-white rounded-full font-bold flex items-center justify-center gap-2 text-sm hover:opacity-90 transition-opacity"
              >
                계속 읽기
                <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
              </Link>
            )}
          </div>
        </section>

        {/* Per-book Progress Grid */}
        {bookProgress.length > 0 && (
          <section className="mb-10">
            <div className="flex items-end justify-between mb-6 px-1">
              <div>
                <h2 className="text-2xl font-bold text-[var(--primary)] font-[var(--font-nanum-myeongjo)]">읽기 진도</h2>
                <p className="text-[var(--outline)] text-sm">말씀을 향한 여정.</p>
              </div>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {bookProgress.map((b) => (
                <Link
                  key={b.id}
                  href={`/?book=${b.id}&chapter=1`}
                  className="bg-[var(--surface-container-low)] p-5 rounded-2xl hover:border-[var(--primary)] border border-transparent transition-all"
                >
                  <div className="flex justify-between items-start mb-3">
                    <span className="text-sm font-bold text-[var(--primary)]">{b.name}</span>
                    <span className="text-[10px] text-[var(--outline)]">{b.readCount}/{b.chapter_count}</span>
                  </div>
                  <div className="h-2 w-full bg-[var(--surface-container-highest)] rounded-full overflow-hidden mb-1">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${b.pct}%`, background: b.pct === 100 ? "var(--secondary)" : "var(--primary)" }}
                    />
                  </div>
                  <p className={`text-right text-xs font-bold ${b.pct === 100 ? "text-[var(--secondary)]" : "text-[var(--primary)]"}`}>
                    {b.pct === 100 ? "완독" : `${b.pct}%`}
                  </p>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Recent Notes + Bookmarks Grid */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            {notes.length > 0 && (
              <>
                <h2 className="text-2xl font-bold text-[var(--primary)] font-[var(--font-nanum-myeongjo)] mb-6">최근 묵상 노트</h2>
                <div className="space-y-4">
                  {notes.slice(0, 5).map((n) => {
                    const book = books.find((b) => b.id === n.book_id);
                    return (
                      <article key={n.id} className="bg-[var(--surface-container-lowest)] p-6 rounded-2xl border border-[var(--outline-variant)] hover:shadow-md transition-shadow">
                        <div className="flex justify-between items-center mb-3">
                          <span className="text-xs font-bold text-[var(--secondary)] uppercase tracking-widest">
                            {book?.name} {n.chapter}장
                          </span>
                          <span className="text-xs text-[var(--outline)]">
                            {new Date(n.updated_at).toLocaleDateString("ko-KR")}
                          </span>
                        </div>
                        <p className="text-sm text-[var(--outline)] leading-relaxed line-clamp-3">{n.content}</p>
                      </article>
                    );
                  })}
                </div>
              </>
            )}

            {bookmarks.length > 0 && (
              <div className={notes.length > 0 ? "mt-8" : ""}>
                <h2 className="text-2xl font-bold text-[var(--primary)] font-[var(--font-nanum-myeongjo)] mb-6">저장된 북마크</h2>
                <div className="space-y-3">
                  {bookmarks.slice(0, 5).map((bm) => (
                    <div key={bm.id} className="p-5 rounded-2xl bg-[var(--secondary-container)] border border-[var(--outline-variant)]">
                      <p className="text-xs font-bold text-[var(--secondary)] mb-1">
                        {bm.verses?.books?.name} {bm.verses?.chapter}:{bm.verses?.verse}
                      </p>
                      <p className="text-sm leading-6 font-[var(--font-nanum-myeongjo)]">{bm.verses?.text}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {notes.length === 0 && bookmarks.length === 0 && progress.length === 0 && (
              <div className="text-center py-16 text-[var(--outline)]">
                <span className="material-symbols-outlined text-5xl block mb-3">auto_stories</span>
                <p>아직 읽기 기록이 없어요.</p>
                <Link href="/" className="inline-block mt-4 px-5 py-2 rounded-full bg-[var(--primary)] text-white text-sm font-semibold">
                  성경 읽기 시작하기
                </Link>
              </div>
            )}
          </div>

          {/* Stats side */}
          <div className="space-y-6">
            <div className="bg-[var(--surface-container-low)] rounded-2xl overflow-hidden border border-[var(--outline-variant)]">
              <div className="bg-gradient-to-br from-[var(--primary)] to-[var(--primary-container)] p-6 text-white">
                <h3 className="font-bold text-lg font-[var(--font-nanum-myeongjo)]">통계</h3>
              </div>
              <div className="p-6 space-y-4">
                <div className="flex justify-between">
                  <span className="text-sm text-[var(--outline)]">읽은 장</span>
                  <span className="font-bold text-[var(--primary)]">{readChapters}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-[var(--outline)]">북마크</span>
                  <span className="font-bold text-[var(--secondary)]">{bookmarks.length}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-[var(--outline)]">묵상 노트</span>
                  <span className="font-bold text-[var(--primary)]">{notes.length}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-[var(--outline)]">연속 읽기</span>
                  <span className="font-bold text-[var(--primary)]">{streak}일</span>
                </div>
              </div>
            </div>

            <div className="p-6 rounded-2xl border-2 border-dashed border-[var(--outline-variant)] flex flex-col items-center justify-center text-center">
              <span className="material-symbols-outlined text-4xl text-[var(--outline-variant)] mb-3">add_circle</span>
              <p className="font-bold text-[var(--primary)] text-sm">새 읽기 계획 시작</p>
              <p className="text-xs text-[var(--outline)] mt-1">목표를 설정하고 꾸준히 읽어보세요</p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
