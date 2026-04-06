-- Add unique constraint to notes for upsert
ALTER TABLE notes ADD CONSTRAINT notes_user_book_chapter_unique
  UNIQUE (user_id, book_id, chapter);

-- Add unique constraint to bookmarks (one bookmark per verse per user)
ALTER TABLE bookmarks ADD CONSTRAINT bookmarks_user_verse_unique
  UNIQUE (user_id, verse_id);

-- Add updated_at trigger for notes
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER notes_updated_at
  BEFORE UPDATE ON notes
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
