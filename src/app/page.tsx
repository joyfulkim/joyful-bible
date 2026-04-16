import ReaderClient from "@/components/reader/ReaderClient";
import { createClient } from "@/lib/supabase/server";

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

export default async function ReaderPage({
  searchParams,
}: {
  searchParams: Promise<{ book?: string; chapter?: string; verse?: string; note?: string }>;
}) {
  const { book = "1", chapter = "1", verse, note } = await searchParams;
  const requestedBookId = Number.parseInt(book, 10);
  const requestedChapter = Number.parseInt(chapter, 10);
  const requestedVerse = Number.parseInt(verse ?? "", 10);
  const noteOpen = note === "1";

  const supabase = await createClient();

  const [{ data: books }, { data: { user } }] = await Promise.all([
    supabase.from("books").select("id,name,abbr,testament,chapter_count").order("id"),
    supabase.auth.getUser(),
  ]);

  const safeBooks = books ?? [];
  const currentBook = safeBooks.find((item) => item.id === requestedBookId) ?? safeBooks[0] ?? null;
  const currentChapter = currentBook
    ? clamp(Number.isFinite(requestedChapter) ? requestedChapter : 1, 1, currentBook.chapter_count)
    : 1;

  const { data: verses } = currentBook
    ? await supabase
        .from("verses")
        .select("id,book_id,chapter,verse,text")
        .eq("book_id", currentBook.id)
        .eq("chapter", currentChapter)
        .order("verse")
    : { data: [] };

  const safeVerses = verses ?? [];
  const currentVerse =
    safeVerses.find((item) => item.verse === requestedVerse)?.verse ?? safeVerses[0]?.verse ?? 1;

  return (
    <ReaderClient
      key={currentBook ? `${currentBook.id}-${currentChapter}` : "reader"}
      books={safeBooks}
      verses={safeVerses}
      currentBook={currentBook}
      currentChapter={currentChapter}
      currentVerse={currentVerse}
      noteOpen={noteOpen}
      user={user}
    />
  );
}
