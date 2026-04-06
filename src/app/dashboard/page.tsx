import { createClient } from "@/lib/supabase/server";
import DashboardClient from "@/components/dashboard/DashboardClient";

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  let progress: { book_id: number; chapter: number; last_read_at: string }[] = [];
  let bookmarks: { id: string; note: string | null; created_at: string; verses: { chapter: number; verse: number; text: string; books: { name: string } | null } | null }[] = [];

  if (user) {
    const [{ data: p }, { data: b }] = await Promise.all([
      supabase
        .from("reading_progress")
        .select("book_id, chapter, last_read_at")
        .order("last_read_at", { ascending: false })
        .limit(10),
      supabase
        .from("bookmarks")
        .select("id, note, created_at, verses(chapter, verse, text, books(name))")
        .order("created_at", { ascending: false })
        .limit(10),
    ]);
    progress = p ?? [];
    bookmarks = b ?? [];
  }

  const { data: books } = await supabase
    .from("books")
    .select("id, name, chapter_count");

  const totalChapters = books?.reduce((sum, b) => sum + b.chapter_count, 0) ?? 1189;
  const readChapters = progress.length;

  return (
    <DashboardClient
      user={user}
      progress={progress}
      bookmarks={bookmarks as []}
      totalChapters={totalChapters}
      readChapters={readChapters}
      books={books ?? []}
    />
  );
}
