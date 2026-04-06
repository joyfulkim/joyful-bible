import { createClient } from "@/lib/supabase/server";
import DashboardClient from "@/components/dashboard/DashboardClient";

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let progress: any[] = [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let bookmarks: any[] = [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let notes: any[] = [];

  if (user) {
    const [{ data: p }, { data: b }, { data: n }] = await Promise.all([
      supabase
        .from("reading_progress")
        .select("book_id, chapter, last_read_at")
        .order("last_read_at", { ascending: false })
        .limit(100),
      supabase
        .from("bookmarks")
        .select("id, note, created_at, verses(chapter, verse, text, books(name))")
        .order("created_at", { ascending: false })
        .limit(10),
      supabase
        .from("notes")
        .select("id, book_id, chapter, content, updated_at")
        .order("updated_at", { ascending: false })
        .limit(10),
    ]);
    progress = p ?? [];
    bookmarks = b ?? [];
    notes = n ?? [];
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
      bookmarks={bookmarks}
      notes={notes}
      totalChapters={totalChapters}
      readChapters={readChapters}
      books={books ?? []}
    />
  );
}
