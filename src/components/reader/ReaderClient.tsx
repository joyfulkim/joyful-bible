"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Book, Verse } from "@/types/bible";
import type { User } from "@supabase/supabase-js";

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

  const oldTestament = books.filter((b) => b.testament === "old");
  const newTestament = books.filter((b) => b.testament === "new");

  const prevChapter =
    currentChapter > 1
      ? `/?book=${currentBook?.id}&chapter=${currentChapter - 1}`
      : null;
  const nextChapter =
    currentBook && currentChapter < currentBook.chapter_count
      ? `/?book=${currentBook?.id}&chapter=${currentChapter + 1}`
      : null;

  // Save reading progress when chapter loads
  useEffect(() => {
    if (!user || !currentBook) return;
    const supabase = createClient();
    supabase.from("reading_progress").upsert(
      {
        user_id: user.id,
        book_id: currentBook.id,
        chapter: currentChapter,
        last_read_at: new Date().toISOString(),
      },
      { onConflict: "user_id,book_id,chapter" }
    );
  }, [user?.id, currentBook?.id, currentChapter]);

  // Load bookmarks and note for this chapter
  useEffect(() => {
    if (!user || !currentBook || verses.length === 0) return;
    const supabase = createClient();
    const verseIds = verses.map((v) => v.id);
    supabase
      .from("bookmarks")
      .select("verse_id")
      .in("verse_id", verseIds)
      .then(({ data }) => {
        if (data) setBookmarkedIds(new Set(data.map((b) => b.verse_id)));
      });

    supabase
      .from("notes")
      .select("content")
      .eq("user_id", user.id)
      .eq("book_id", currentBook.id)
      .eq("chapter", currentChapter)
      .single()
      .then(({ data }) => {
        setNote(data?.content ?? "");
      });
  }, [user?.id, currentBook?.id, currentChapter, verses.length]);

  async function toggleBookmark(verseId: number) {
    if (!user) {
      router.push("/auth/login");
      return;
    }
    const supabase = createClient();
    if (bookmarkedIds.has(verseId)) {
      await supabase.from("bookmarks").delete().eq("verse_id", verseId).eq("user_id", user.id);
      setBookmarkedIds((prev) => {
        const next = new Set(prev);
        next.delete(verseId);
        return next;
      });
    } else {
      await supabase.from("bookmarks").insert({ user_id: user.id, verse_id: verseId });
      setBookmarkedIds((prev) => new Set(prev).add(verseId));
    }
  }

  async function saveNote() {
    if (!user || !currentBook) return;
    const supabase = createClient();
    await supabase.from("notes").upsert(
      {
        user_id: user.id,
        book_id: currentBook.id,
        chapter: currentChapter,
        content: note,
      },
      { onConflict: "user_id,book_id,chapter" }
    );
    setNoteSaved(true);
    setTimeout(() => setNoteSaved(false), 2000);
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-6">
      {/* 상단 컨트롤 */}
      <div className="flex items-center justify-between mb-6">
        <button
          onClick={() => setShowBookList(!showBookList)}
          className="flex items-center gap-2 px-4 py-2 rounded-full bg-[var(--primary-container)] text-[var(--on-primary-container)] font-semibold"
        >
          <span className="material-symbols-outlined text-[20px]">menu_book</span>
          {currentBook?.name ?? "책 선택"} {currentChapter}장
          <span className="material-symbols-outlined text-[18px]">
            {showBookList ? "expand_less" : "expand_more"}
          </span>
        </button>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowNote(!showNote)}
            className={`w-8 h-8 rounded-full border flex items-center justify-center transition-colors ${
              showNote
                ? "bg-[var(--secondary-container)] border-[var(--secondary)]"
                : "border-[var(--outline-variant)]"
            }`}
            title="묵상 노트"
          >
            <span className="material-symbols-outlined text-[18px]">edit_note</span>
          </button>
          <button
            onClick={() => setFontSize((f) => Math.max(14, f - 2))}
            className="w-8 h-8 rounded-full border border-[var(--outline-variant)] flex items-center justify-center text-sm"
          >
            A-
          </button>
          <button
            onClick={() => setFontSize((f) => Math.min(28, f + 2))}
            className="w-8 h-8 rounded-full border border-[var(--outline-variant)] flex items-center justify-center text-sm"
          >
            A+
          </button>
        </div>
      </div>

      {/* 책 선택 드롭다운 */}
      {showBookList && (
        <div className="mb-6 p-4 rounded-2xl bg-[var(--surface-container-low)] border border-[var(--outline-variant)]">
          <p className="text-xs font-semibold text-[var(--outline)] mb-3">구약 ({oldTestament.length}권)</p>
          <div className="grid grid-cols-6 gap-1 mb-4">
            {oldTestament.map((b) => (
              <button
                key={b.id}
                onClick={() => {
                  router.push(`/?book=${b.id}&chapter=1`);
                  setShowBookList(false);
                }}
                className={`text-xs px-2 py-1.5 rounded-lg text-center transition-colors ${
                  b.id === currentBook?.id
                    ? "bg-[var(--primary)] text-white"
                    : "hover:bg-[var(--surface-container-high)]"
                }`}
              >
                {b.abbr}
              </button>
            ))}
          </div>
          <p className="text-xs font-semibold text-[var(--outline)] mb-3">신약 ({newTestament.length}권)</p>
          <div className="grid grid-cols-6 gap-1">
            {newTestament.map((b) => (
              <button
                key={b.id}
                onClick={() => {
                  router.push(`/?book=${b.id}&chapter=1`);
                  setShowBookList(false);
                }}
                className={`text-xs px-2 py-1.5 rounded-lg text-center transition-colors ${
                  b.id === currentBook?.id
                    ? "bg-[var(--primary)] text-white"
                    : "hover:bg-[var(--surface-container-high)]"
                }`}
              >
                {b.abbr}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 본문 */}
      {verses.length === 0 ? (
        <div className="text-center py-20 text-[var(--outline)]">
          <span className="material-symbols-outlined text-6xl block mb-4">menu_book</span>
          <p>성경 본문 데이터가 없습니다.</p>
          <p className="text-sm mt-2">Supabase에 성경 본문을 업로드해주세요.</p>
        </div>
      ) : (
        <div className="space-y-1" style={{ fontSize }}>
          {verses.map((v) => (
            <p key={v.id} className="leading-8 group flex gap-3 items-start">
              <span className="text-[var(--secondary)] font-bold text-sm mt-1.5 w-7 shrink-0 text-right">
                {v.verse}
              </span>
              <span className="font-[var(--font-nanum-myeongjo)] flex-1">{v.text}</span>
              <button
                onClick={() => toggleBookmark(v.id)}
                className={`shrink-0 mt-1 opacity-0 group-hover:opacity-100 transition-opacity w-7 h-7 flex items-center justify-center rounded-full hover:bg-[var(--surface-container-high)] ${
                  bookmarkedIds.has(v.id) ? "!opacity-100 text-[var(--secondary)]" : "text-[var(--outline)]"
                }`}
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

      {/* 묵상 노트 */}
      {showNote && (
        <div className="mt-8 p-4 rounded-2xl bg-[var(--surface-container-low)] border border-[var(--outline-variant)]">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm font-semibold flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[18px] text-[var(--secondary)]">edit_note</span>
              묵상 노트 — {currentBook?.name} {currentChapter}장
            </p>
            <button
              onClick={saveNote}
              disabled={!user}
              className="px-4 py-1.5 rounded-full bg-[var(--primary)] text-white text-sm font-semibold hover:opacity-90 disabled:opacity-40 transition-opacity"
            >
              {noteSaved ? "저장됨 ✓" : "저장"}
            </button>
          </div>
          {!user && (
            <p className="text-xs text-[var(--outline)] mb-2">
              노트를 저장하려면{" "}
              <Link href="/auth/login" className="text-[var(--primary)] underline">
                로그인
              </Link>
              이 필요합니다.
            </p>
          )}
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="이 장에서 받은 묵상을 기록하세요..."
            rows={6}
            className="w-full resize-none rounded-xl border border-[var(--outline-variant)] bg-[var(--surface-container-lowest)] px-4 py-3 text-sm leading-7 focus:outline-none focus:border-[var(--primary)] text-[var(--on-surface)]"
          />
        </div>
      )}

      {/* 이전/다음 장 */}
      <div className="flex justify-between mt-10 pt-6 border-t border-[var(--outline-variant)]">
        {prevChapter ? (
          <Link
            href={prevChapter}
            className="flex items-center gap-1 px-4 py-2 rounded-full border border-[var(--outline-variant)] hover:bg-[var(--surface-container-high)] transition-colors text-sm"
          >
            <span className="material-symbols-outlined text-[18px]">chevron_left</span>
            {currentChapter - 1}장
          </Link>
        ) : <div />}
        {nextChapter && (
          <Link
            href={nextChapter}
            className="flex items-center gap-1 px-4 py-2 rounded-full border border-[var(--outline-variant)] hover:bg-[var(--surface-container-high)] transition-colors text-sm"
          >
            {currentChapter + 1}장
            <span className="material-symbols-outlined text-[18px]">chevron_right</span>
          </Link>
        )}
      </div>
    </div>
  );
}
