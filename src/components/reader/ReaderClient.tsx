"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Book, Verse } from "@/types/bible";

type Props = {
  books: Book[];
  verses: Verse[];
  currentBook: Book | null;
  currentChapter: number;
};

export default function ReaderClient({ books, verses, currentBook, currentChapter }: Props) {
  const router = useRouter();
  const [showBookList, setShowBookList] = useState(false);
  const [fontSize, setFontSize] = useState(18);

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
            <p key={v.id} className="leading-8 group flex gap-3">
              <span className="text-[var(--secondary)] font-bold text-sm mt-1.5 w-7 shrink-0 text-right">
                {v.verse}
              </span>
              <span className="font-[var(--font-nanum-myeongjo)]">{v.text}</span>
            </p>
          ))}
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
