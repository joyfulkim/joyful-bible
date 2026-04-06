export type Book = {
  id: number
  name: string
  abbreviation: string
  testament: 'old' | 'new'
  chapter_count: number
}

export type Verse = {
  id: number
  book_id: number
  chapter: number
  verse: number
  text: string
  book?: Book
}

export type ReadingProgress = {
  id: string
  user_id: string
  book_id: number
  chapter: number
  last_read_at: string
}

export type Bookmark = {
  id: string
  user_id: string
  verse_id: number
  note?: string
  created_at: string
  verse?: Verse
}

export type BibleCharacter = {
  id: string
  name: string
  description: string
  first_appearance_book_id?: number
  first_appearance_chapter?: number
  tags: string[]
}
