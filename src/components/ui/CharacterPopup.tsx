"use client";
import { useEffect } from "react";

type Character = {
  id: string;
  name: string;
  description: string;
  tags: string[];
  first_book_id?: number;
  first_chapter?: number;
  firstBookName?: string;
};

type Props = {
  character: Character;
  onClose: () => void;
};

export default function CharacterPopup({ character, onClose }: Props) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md bg-[var(--surface)] rounded-t-3xl sm:rounded-3xl p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 핸들 (모바일) */}
        <div className="w-12 h-1 rounded-full bg-[var(--outline-variant)] mx-auto mb-5 sm:hidden" />

        <div className="flex items-start justify-between mb-4">
          <div>
            <h2 className="text-2xl font-bold">{character.name}</h2>
            {character.first_book_id && (
              <p className="text-sm text-[var(--outline)] mt-0.5">
                첫 등장: {character.firstBookName} {character.first_chapter}장
              </p>
            )}
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-[var(--surface-container-high)] transition-colors"
          >
            <span className="material-symbols-outlined text-[22px]">close</span>
          </button>
        </div>

        {character.tags.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-4">
            {character.tags.map((tag) => (
              <span
                key={tag}
                className="px-3 py-1 rounded-full text-xs bg-[var(--secondary-container)] text-[var(--on-secondary-container)] font-medium"
              >
                {tag}
              </span>
            ))}
          </div>
        )}

        <p className="leading-7 text-[15px] text-[var(--on-surface)]">{character.description}</p>
      </div>
    </div>
  );
}
