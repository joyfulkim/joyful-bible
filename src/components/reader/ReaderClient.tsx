"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Book, Verse } from "@/types/bible";
import type { User } from "@supabase/supabase-js";

const TIMELINE = [
  { label: "창조 시대", icon: "history_edu", bookRange: [1, 2] },
  { label: "족장 시대", icon: "groups", bookRange: [1, 11] },
  { label: "출애굽 시대", icon: "directions_walk", bookRange: [2, 5] },
  { label: "사사 시대", icon: "gavel", bookRange: [6, 8] },
  { label: "왕국 시대", icon: "fort", bookRange: [9, 17] },
];

const LEARNING = {
  terms: [
    { word: "엘로힘 (하나님)", def: "엘의 복수형으로 위엄과 권능을 강조합니다. 창세기 1장에서 32회 사용." },
    { word: "바라 (창조하다)", def: "오직 하나님만이 주어인 동사로, 무(無)에서의 창조를 의미합니다." },
  ],
  related: [
    { ref: "요한복음 1:1-3", text: "태초에 말씀이 계시니라 이 말씀이 하나님과 함께 계셨으니..." },
    { ref: "시편 104편", text: "자연 속에 나타난 하나님의 창조 사역을 노래합니다." },
  ],
};

const CHARACTER_MAP: Record<string, { name: string; desc: string; tags: string[]; verses: { ref: string; text: string }[] }> = {
  "하나님": {
    name: "하나님", desc: "성경 전체의 주인공이신 창조주 하나님. 전능하시고 영원하신 분입니다.",
    tags: ["삼위일체", "창조주", "전능"],
    verses: [{ ref: "창세기 1:1", text: "태초에 하나님이 천지를 창조하시니라" }, { ref: "요한복음 3:16", text: "하나님이 세상을 이처럼 사랑하사..." }],
  },
  "아브라함": {
    name: "아브라함", desc: "믿음의 조상. 하나님의 부르심에 순종하여 고향을 떠나 가나안 땅으로 간 이스라엘의 첫 족장입니다.",
    tags: ["족장", "믿음", "언약"],
    verses: [{ ref: "창세기 12:1", text: "여호와께서 아브람에게 이르시되 너는 너의 고향을 떠나..." }, { ref: "히브리서 11:8", text: "믿음으로 아브라함은 부르심을 받았을 때에 순종하여..." }],
  },
  "모세": {
    name: "모세", desc: "이스라엘을 애굽에서 이끌어 낸 지도자. 하나님께 율법을 받아 백성에게 전했습니다.",
    tags: ["지도자", "출애굽", "율법"],
    verses: [{ ref: "출애굽기 3:10", text: "이제 내가 너를 바로에게 보내어 이스라엘을 인도하라" }, { ref: "신명기 34:10", text: "그 후에는 이스라엘에 모세와 같은 선지자가 일어나지 못하였나니..." }],
  },
  "다윗": {
    name: "다윗", desc: "이스라엘의 위대한 왕이자 시편의 주요 저자. 하나님의 마음에 합한 사람으로 불렸습니다.",
    tags: ["왕", "시편", "언약"],
    verses: [{ ref: "사무엘상 13:14", text: "그의 마음에 맞는 사람을 구하여 그를 그 백성의 지도자로 삼으셨느니라" }, { ref: "시편 23:1", text: "여호와는 나의 목자시니 내게 부족함이 없으리로다" }],
  },
  "예수": {
    name: "예수 그리스도", desc: "하나님의 아들, 구원자이신 메시아. 세상 죄를 지고 가는 하나님의 어린 양입니다.",
    tags: ["구원자", "메시아", "하나님의 아들"],
    verses: [{ ref: "요한복음 1:14", text: "말씀이 육신이 되어 우리 가운데 거하시매..." }, { ref: "요한복음 11:25", text: "나는 부활이요 생명이니 나를 믿는 자는 죽어도 살겠고" }],
  },
};

const KEYWORDS = Object.keys(CHARACTER_MAP);

function renderVerseText(
  text: string,
  onKeywordClick: (kw: string) => void
): React.ReactNode[] {
  const regex = new RegExp(`(${KEYWORDS.join("|")})`, "g");
  const parts = text.split(regex);
  return parts.map((part, i) =>
    KEYWORDS.includes(part) ? (
      <span
        key={i}
        onClick={() => onKeywordClick(part)}
        className="border-b-2 border-dashed border-[var(--secondary)] cursor-pointer hover:bg-[var(--secondary-container)] hover:bg-opacity-40 px-0.5 rounded transition-colors"
      >
        {part}
      </span>
    ) : (
      part
    )
  );
}

type Props = {
  books: Book[];
  verses: Verse[];
  currentBook: Book | null;
  currentChapter: number;
  user: User | null;
};

export default function ReaderClient({ books, verses, currentBook, currentChapter, user }: Props) {
  const router = useRouter();
  const [showBookList, setShowBookList] = useState(false);
  const [fontSize, setFontSize] = useState(18);
  const [bookmarkedIds, setBookmarkedIds] = useState<Set<number>>(new Set());
  const [note, setNote] = useState("");
  const [noteSaved, setNoteSaved] = useState(false);
  const [showNote, setShowNote] = useState(false);
  const [selectedKeyword, setSelectedKeyword] = useState<string | null>(null);

  const oldTestament = books.filter((b) => b.testament === "old");
  const newTestament = books.filter((b) => b.testament === "new");

  const prevChapter = currentChapter > 1 ? `/?book=${currentBook?.id}&chapter=${currentChapter - 1}` : null;
  const nextChapter = currentBook && currentChapter < currentBook.chapter_count ? `/?book=${currentBook?.id}&chapter=${currentChapter + 1}` : null;

  // Save reading progress
  useEffect(() => {
    if (!user || !currentBook) return;
    const supabase = createClient();
    supabase.from("reading_progress").upsert(
      { user_id: user.id, book_id: currentBook.id, chapter: currentChapter, last_read_at: new Date().toISOString() },
      { onConflict: "user_id,book_id,chapter" }
    );
  }, [user?.id, currentBook?.id, currentChapter]);

  // Load bookmarks + note
  useEffect(() => {
    if (!user || !currentBook || verses.length === 0) return;
    const supabase = createClient();
    const verseIds = verses.map((v) => v.id);
    supabase.from("bookmarks").select("verse_id").in("verse_id", verseIds).then(({ data }) => {
      if (data) setBookmarkedIds(new Set(data.map((b) => b.verse_id)));
    });
    supabase.from("notes").select("content")
      .eq("user_id", user.id).eq("book_id", currentBook.id).eq("chapter", currentChapter)
      .single().then(({ data }) => setNote(data?.content ?? ""));
  }, [user?.id, currentBook?.id, currentChapter, verses.length]);

  async function toggleBookmark(verseId: number) {
    if (!user) { router.push("/auth/login"); return; }
    const supabase = createClient();
    if (bookmarkedIds.has(verseId)) {
      await supabase.from("bookmarks").delete().eq("verse_id", verseId).eq("user_id", user.id);
      setBookmarkedIds((prev) => { const next = new Set(prev); next.delete(verseId); return next; });
    } else {
      await supabase.from("bookmarks").insert({ user_id: user.id, verse_id: verseId });
      setBookmarkedIds((prev) => new Set(prev).add(verseId));
    }
  }

  async function saveNote() {
    if (!user || !currentBook) return;
    const supabase = createClient();
    await supabase.from("notes").upsert(
      { user_id: user.id, book_id: currentBook.id, chapter: currentChapter, content: note },
      { onConflict: "user_id,book_id,chapter" }
    );
    setNoteSaved(true);
    setTimeout(() => setNoteSaved(false), 2000);
  }

  const activeTimeline = TIMELINE.findIndex(
    (t) => currentBook && currentBook.id >= t.bookRange[0] && currentBook.id <= t.bookRange[1]
  );

  return (
    <div className="flex" style={{ height: "calc(100vh - 3.5rem)" }}>
      {/* Left: Timeline Sidebar */}
      <aside className="hidden md:flex flex-col w-64 shrink-0 bg-[var(--surface-container-low)] border-r border-[var(--outline-variant)] overflow-y-auto py-8 px-2">
        <div className="px-6 mb-6">
          <h2 className="text-base font-bold text-[var(--primary)] font-[var(--font-nanum-myeongjo)]">연대기</h2>
          <p className="text-[10px] text-[var(--outline)] uppercase tracking-widest font-medium">시간 순서</p>
        </div>
        <nav className="flex-1 space-y-1">
          {TIMELINE.map((item, i) => (
            <div
              key={i}
              className={`flex items-center gap-3 py-3 px-6 border-l-4 transition-all duration-200 ${
                i === activeTimeline
                  ? "border-[var(--primary)] text-[var(--primary)] bg-white dark:bg-slate-800 font-bold"
                  : "border-transparent text-[var(--outline)] hover:text-[var(--primary)] hover:bg-white/50"
              }`}
            >
              <span className="material-symbols-outlined text-[20px]">{item.icon}</span>
              <span className="text-sm">{item.label}</span>
            </div>
          ))}
        </nav>
        {/* 진행도 */}
        <div className="mx-4 mt-4 p-4 rounded-xl bg-[var(--surface-container-high)]">
          <p className="text-[10px] font-bold text-[var(--primary)] uppercase tracking-tight mb-2">현재 진행도</p>
          <div className="h-1.5 w-full bg-[var(--surface-container)] rounded-full overflow-hidden">
            <div className="h-full bg-[var(--primary)] w-1/4 rounded-full" />
          </div>
          <p className="text-[10px] text-[var(--outline)] italic mt-1">성경 전체의 약 {Math.round(((currentBook?.id ?? 1) / 66) * 100)}% 진행 중</p>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto" style={{ scrollbarWidth: "thin" }}>
        <div className="max-w-3xl mx-auto px-6 md:px-10 py-10">
          {/* Chapter Header */}
          <div className="flex justify-between items-end mb-10">
            <div>
              <p className="text-[var(--secondary)] font-bold tracking-[0.2em] text-xs uppercase mb-2">
                {currentBook?.testament === "old" ? "구약 성경" : "신약 성경"}
              </p>
              <h1
                className="text-4xl md:text-6xl font-bold text-[var(--primary)] leading-tight"
                style={{ fontFamily: "var(--font-nanum-myeongjo)" }}
              >
                {currentBook?.name} {currentChapter}장
              </h1>
            </div>
            <div className="flex flex-col items-end gap-2">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setFontSize((f) => Math.max(14, f - 2))}
                  className="w-8 h-8 rounded-full border border-[var(--outline-variant)] flex items-center justify-center text-sm hover:bg-[var(--surface-container-high)]"
                >A-</button>
                <button
                  onClick={() => setFontSize((f) => Math.min(28, f + 2))}
                  className="w-8 h-8 rounded-full border border-[var(--outline-variant)] flex items-center justify-center text-sm hover:bg-[var(--surface-container-high)]"
                >A+</button>
              </div>
              <button
                onClick={() => setShowBookList(!showBookList)}
                className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-[var(--primary-container)] text-[var(--on-primary-container)] text-sm font-semibold"
              >
                <span className="material-symbols-outlined text-[18px]">menu_book</span>
                책 선택
                <span className="material-symbols-outlined text-[16px]">{showBookList ? "expand_less" : "expand_more"}</span>
              </button>
            </div>
          </div>

          {/* Book Selector */}
          {showBookList && (
            <div className="mb-8 p-4 rounded-2xl bg-[var(--surface-container-low)] border border-[var(--outline-variant)]">
              <p className="text-xs font-semibold text-[var(--outline)] mb-3">구약 ({oldTestament.length}권)</p>
              <div className="grid grid-cols-7 gap-1 mb-4">
                {oldTestament.map((b) => (
                  <button
                    key={b.id}
                    onClick={() => { router.push(`/?book=${b.id}&chapter=1`); setShowBookList(false); }}
                    className={`text-xs px-1 py-1.5 rounded-lg text-center transition-colors ${b.id === currentBook?.id ? "bg-[var(--primary)] text-white" : "hover:bg-[var(--surface-container-high)]"}`}
                  >{b.abbr}</button>
                ))}
              </div>
              <p className="text-xs font-semibold text-[var(--outline)] mb-3">신약 ({newTestament.length}권)</p>
              <div className="grid grid-cols-7 gap-1">
                {newTestament.map((b) => (
                  <button
                    key={b.id}
                    onClick={() => { router.push(`/?book=${b.id}&chapter=1`); setShowBookList(false); }}
                    className={`text-xs px-1 py-1.5 rounded-lg text-center transition-colors ${b.id === currentBook?.id ? "bg-[var(--primary)] text-white" : "hover:bg-[var(--surface-container-high)]"}`}
                  >{b.abbr}</button>
                ))}
              </div>
            </div>
          )}

          {/* Verses */}
          {verses.length === 0 ? (
            <div className="text-center py-20 text-[var(--outline)]">
              <span className="material-symbols-outlined text-6xl block mb-4">menu_book</span>
              <p>성경 본문 데이터가 없습니다.</p>
            </div>
          ) : (
            <div className="space-y-2" style={{ fontSize }}>
              {verses.map((v) => (
                <p key={v.id} className="leading-9 group flex gap-3 items-start">
                  <span className="text-[var(--secondary)] font-bold text-sm mt-1.5 w-7 shrink-0 text-right select-none">{v.verse}</span>
                  <span className="font-[var(--font-nanum-myeongjo)] flex-1">
                    {renderVerseText(v.text, setSelectedKeyword)}
                  </span>
                  <button
                    onClick={() => toggleBookmark(v.id)}
                    className={`shrink-0 mt-1 opacity-0 group-hover:opacity-100 transition-opacity w-7 h-7 flex items-center justify-center rounded-full hover:bg-[var(--surface-container-high)] ${bookmarkedIds.has(v.id) ? "!opacity-100 text-[var(--secondary)]" : "text-[var(--outline)]"}`}
                    title="북마크"
                  >
                    <span className="material-symbols-outlined text-[18px]">
                      {bookmarkedIds.has(v.id) ? "bookmark" : "bookmark_border"}
                    </span>
                  </button>
                </p>
              ))}
            </div>
          )}

          {/* Prev / Next */}
          <div className="flex justify-between mt-12 pt-6 border-t border-[var(--outline-variant)]">
            {prevChapter ? (
              <Link href={prevChapter} className="flex items-center gap-1 px-4 py-2 rounded-full border border-[var(--outline-variant)] hover:bg-[var(--surface-container-high)] transition-colors text-sm">
                <span className="material-symbols-outlined text-[18px]">chevron_left</span>{currentChapter - 1}장
              </Link>
            ) : <div />}
            {nextChapter && (
              <Link href={nextChapter} className="flex items-center gap-1 px-4 py-2 rounded-full border border-[var(--outline-variant)] hover:bg-[var(--surface-container-high)] transition-colors text-sm">
                {currentChapter + 1}장<span className="material-symbols-outlined text-[18px]">chevron_right</span>
              </Link>
            )}
          </div>
        </div>

        {/* Notepad Bottom Panel */}
        <div
          className={`sticky bottom-0 left-0 w-full bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border-t border-[var(--outline-variant)] transition-all duration-300 ${showNote ? "translate-y-0" : "translate-y-full hidden"}`}
        >
          <div className="max-w-3xl mx-auto px-6 py-4">
            <div className="w-10 h-1.5 bg-[var(--surface-container-highest)] rounded-full mx-auto mb-4" />
            <div className="flex justify-between items-center mb-3">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[var(--secondary)] text-[20px]">edit_note</span>
                <h3 className="font-bold text-[var(--primary)] text-sm">오늘의 묵상 — {currentBook?.name} {currentChapter}장</h3>
              </div>
              <div className="flex gap-2">
                <button onClick={saveNote} disabled={!user} className="px-4 py-1.5 rounded-full bg-[var(--primary)] text-white text-sm font-semibold hover:opacity-90 disabled:opacity-40">
                  {noteSaved ? "저장됨 ✓" : "저장"}
                </button>
                <button onClick={() => setShowNote(false)} className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-[var(--surface-container-high)]">
                  <span className="material-symbols-outlined text-[18px]">close</span>
                </button>
              </div>
            </div>
            {!user && (
              <p className="text-xs text-[var(--outline)] mb-2">
                <Link href="/auth/login" className="text-[var(--primary)] underline">로그인</Link> 후 저장 가능
              </p>
            )}
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="창조를 통한 하나님의 주권에 대한 묵상을 기록하세요..."
              rows={4}
              className="w-full resize-none rounded-xl border border-[var(--outline-variant)] bg-[var(--surface-container-lowest)] px-4 py-3 text-sm leading-7 focus:outline-none focus:border-[var(--primary)] text-[var(--on-surface)]"
            />
          </div>
        </div>
      </main>

      {/* Right: Learning Tools Sidebar */}
      <aside className="hidden xl:flex flex-col w-72 shrink-0 bg-[var(--surface-container-low)] border-l border-[var(--outline-variant)] overflow-y-auto p-8" style={{ scrollbarWidth: "thin" }}>
        <div className="flex items-center justify-between mb-6">
          <h4 className="text-xs font-bold uppercase tracking-widest text-[var(--secondary)]">학습 도구</h4>
          <button
            onClick={() => setShowNote(!showNote)}
            className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${showNote ? "bg-[var(--secondary-container)] text-[var(--on-secondary-container)]" : "border border-[var(--outline-variant)] text-[var(--outline)] hover:bg-[var(--surface-container-high)]"}`}
          >
            <span className="material-symbols-outlined text-[16px]">edit_note</span>묵상
          </button>
        </div>
        <section className="mb-8">
          <h5 className="font-bold text-[var(--primary)] mb-3 font-[var(--font-nanum-myeongjo)]">주요 용어</h5>
          <div className="space-y-3">
            {LEARNING.terms.map((t, i) => (
              <div key={i} className="p-3 bg-[var(--surface-container-lowest)] rounded-xl">
                <p className="text-xs font-bold text-[var(--primary)] mb-1">{t.word}</p>
                <p className="text-xs text-[var(--outline)] leading-relaxed">{t.def}</p>
              </div>
            ))}
          </div>
        </section>
        <section>
          <h5 className="font-bold text-[var(--primary)] mb-3 font-[var(--font-nanum-myeongjo)]">관련 성경 구절</h5>
          <div className="space-y-2">
            {LEARNING.related.map((r, i) => (
              <div key={i} className="p-3 hover:bg-[var(--surface-container-high)] rounded-xl transition-colors cursor-pointer">
                <p className="text-xs font-bold text-[var(--primary)] mb-1">{r.ref}</p>
                <p className="text-[11px] text-[var(--outline)] italic line-clamp-2">"{r.text}"</p>
              </div>
            ))}
          </div>
        </section>
      </aside>

      {/* Character Popup */}
      {selectedKeyword && CHARACTER_MAP[selectedKeyword] && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--primary)] bg-opacity-20 backdrop-blur-sm"
          onClick={() => setSelectedKeyword(null)}
        >
          <div
            className="bg-[var(--surface-container-lowest)] w-full max-w-lg rounded-3xl overflow-hidden shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative bg-gradient-to-br from-[var(--primary)] to-[var(--primary-container)] p-8 text-white">
              <button
                onClick={() => setSelectedKeyword(null)}
                className="absolute top-4 right-4 w-9 h-9 flex items-center justify-center rounded-full bg-white/20 hover:bg-white/30 transition-colors"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-white/70 mb-2 block">성경 인물</span>
              <h2 className="text-3xl font-bold font-[var(--font-nanum-myeongjo)]">{CHARACTER_MAP[selectedKeyword].name}</h2>
            </div>
            <div className="p-8">
              <p className="text-sm text-[var(--on-surface)] leading-relaxed mb-5">{CHARACTER_MAP[selectedKeyword].desc}</p>
              <div className="flex flex-wrap gap-2 mb-6">
                {CHARACTER_MAP[selectedKeyword].tags.map((tag) => (
                  <span key={tag} className="bg-[var(--surface-container-high)] px-3 py-1 rounded-full text-xs font-bold text-[var(--primary)]">{tag}</span>
                ))}
              </div>
              <h3 className="text-[10px] uppercase tracking-widest text-[var(--outline)] font-bold mb-3">관련 성경 구절</h3>
              <div className="space-y-2">
                {CHARACTER_MAP[selectedKeyword].verses.map((v) => (
                  <div key={v.ref} className="p-3 rounded-xl bg-[var(--surface-container-low)] border-l-2 border-[var(--secondary)]">
                    <p className="text-xs font-bold text-[var(--primary)] mb-1">{v.ref}</p>
                    <p className="text-xs text-[var(--outline)] italic">"{v.text}"</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
