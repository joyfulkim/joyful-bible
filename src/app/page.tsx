import { createClient } from "@/lib/supabase/server";
import ReaderClient from "@/components/reader/ReaderClient";

export default async function ReaderPage({
  searchParams,
}: {
  searchParams: Promise<{ book?: string; chapter?: string }>;
}) {
  const { book = "1", chapter = "1" } = await searchParams;
  const supabase = await createClient();

  const [{ data: books }, { data: verses }, { data: { user } }] = await Promise.all([
    supabase.from("books").select("id,name,abbr,testament,chapter_count").order("id"),
    supabase
      .from("verses")
      .select("id,chapter,verse,text")
      .eq("book_id", Number(book))
      .eq("chapter", Number(chapter))
      .order("verse"),
    supabase.auth.getUser(),
  ]);

  const currentBook = books?.find((b) => b.id === Number(book));

  return (
    <ReaderClient
      books={books ?? []}
      verses={verses ?? []}
      currentBook={currentBook ?? null}
      currentChapter={Number(chapter)}
      user={user}
    />
  );
}
