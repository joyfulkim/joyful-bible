-- =============================================
-- 조이플 성경 (Joyful Bible) DB Schema
-- =============================================

-- 성경 책 목록
CREATE TABLE IF NOT EXISTS books (
  id          SMALLINT PRIMARY KEY,
  name        TEXT NOT NULL,
  abbr        TEXT NOT NULL,
  testament   TEXT NOT NULL CHECK (testament IN ('old', 'new')),
  chapter_count SMALLINT NOT NULL
);

-- 성경 구절
CREATE TABLE IF NOT EXISTS verses (
  id          SERIAL PRIMARY KEY,
  book_id     SMALLINT NOT NULL REFERENCES books(id),
  chapter     SMALLINT NOT NULL,
  verse       SMALLINT NOT NULL,
  text        TEXT NOT NULL,
  UNIQUE (book_id, chapter, verse)
);

-- 전문 검색 인덱스 (한국어)
CREATE INDEX IF NOT EXISTS idx_verses_text_search
  ON verses USING GIN (to_tsvector('simple', text));

-- 성경 인물/장소
CREATE TABLE IF NOT EXISTS characters (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        TEXT NOT NULL,
  description TEXT,
  tags        TEXT[] DEFAULT '{}',
  first_book_id SMALLINT REFERENCES books(id),
  first_chapter SMALLINT
);

-- =============================================
-- 사용자 데이터 (Row Level Security 적용)
-- =============================================

-- 읽기 진행률
CREATE TABLE IF NOT EXISTS reading_progress (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  book_id     SMALLINT NOT NULL REFERENCES books(id),
  chapter     SMALLINT NOT NULL,
  last_read_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, book_id, chapter)
);

-- 북마크
CREATE TABLE IF NOT EXISTS bookmarks (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  verse_id    INTEGER NOT NULL REFERENCES verses(id),
  note        TEXT,
  color       TEXT DEFAULT 'yellow',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 묵상 노트
CREATE TABLE IF NOT EXISTS notes (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  book_id     SMALLINT NOT NULL REFERENCES books(id),
  chapter     SMALLINT NOT NULL,
  content     TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- =============================================
-- Row Level Security
-- =============================================

ALTER TABLE reading_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE notes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "본인 읽기 진행률만 접근" ON reading_progress
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "본인 북마크만 접근" ON bookmarks
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "본인 노트만 접근" ON notes
  FOR ALL USING (auth.uid() = user_id);

-- 성경 데이터는 누구나 읽기 가능
CREATE POLICY "성경 구절 공개 읽기" ON verses FOR SELECT USING (true);
CREATE POLICY "성경 책 목록 공개 읽기" ON books FOR SELECT USING (true);
CREATE POLICY "인물 정보 공개 읽기" ON characters FOR SELECT USING (true);

-- =============================================
-- 성경 책 목록 초기 데이터 (개역개정)
-- =============================================

INSERT INTO books (id, name, abbr, testament, chapter_count) VALUES
  (1,  '창세기',     '창',  'old', 50),
  (2,  '출애굽기',   '출',  'old', 40),
  (3,  '레위기',     '레',  'old', 27),
  (4,  '민수기',     '민',  'old', 36),
  (5,  '신명기',     '신',  'old', 34),
  (6,  '여호수아',   '수',  'old', 24),
  (7,  '사사기',     '삿',  'old', 21),
  (8,  '룻기',       '룻',  'old', 4),
  (9,  '사무엘상',   '삼상','old', 31),
  (10, '사무엘하',   '삼하','old', 24),
  (11, '열왕기상',   '왕상','old', 22),
  (12, '열왕기하',   '왕하','old', 25),
  (13, '역대상',     '대상','old', 29),
  (14, '역대하',     '대하','old', 36),
  (15, '에스라',     '스',  'old', 10),
  (16, '느헤미야',   '느',  'old', 13),
  (17, '에스더',     '에',  'old', 10),
  (18, '욥기',       '욥',  'old', 42),
  (19, '시편',       '시',  'old', 150),
  (20, '잠언',       '잠',  'old', 31),
  (21, '전도서',     '전',  'old', 12),
  (22, '아가',       '아',  'old', 8),
  (23, '이사야',     '사',  'old', 66),
  (24, '예레미야',   '렘',  'old', 52),
  (25, '예레미야애가','애', 'old', 5),
  (26, '에스겔',     '겔',  'old', 48),
  (27, '다니엘',     '단',  'old', 12),
  (28, '호세아',     '호',  'old', 14),
  (29, '요엘',       '욜',  'old', 3),
  (30, '아모스',     '암',  'old', 9),
  (31, '오바댜',     '옵',  'old', 1),
  (32, '요나',       '욘',  'old', 4),
  (33, '미가',       '미',  'old', 7),
  (34, '나훔',       '나',  'old', 3),
  (35, '하박국',     '합',  'old', 3),
  (36, '스바냐',     '습',  'old', 3),
  (37, '학개',       '학',  'old', 2),
  (38, '스가랴',     '슥',  'old', 14),
  (39, '말라기',     '말',  'old', 4),
  (40, '마태복음',   '마',  'new', 28),
  (41, '마가복음',   '막',  'new', 16),
  (42, '누가복음',   '눅',  'new', 24),
  (43, '요한복음',   '요',  'new', 21),
  (44, '사도행전',   '행',  'new', 28),
  (45, '로마서',     '롬',  'new', 16),
  (46, '고린도전서', '고전','new', 16),
  (47, '고린도후서', '고후','new', 13),
  (48, '갈라디아서', '갈',  'new', 6),
  (49, '에베소서',   '엡',  'new', 6),
  (50, '빌립보서',   '빌',  'new', 4),
  (51, '골로새서',   '골',  'new', 4),
  (52, '데살로니가전서','살전','new', 5),
  (53, '데살로니가후서','살후','new', 3),
  (54, '디모데전서', '딤전','new', 6),
  (55, '디모데후서', '딤후','new', 4),
  (56, '디도서',     '딛',  'new', 3),
  (57, '빌레몬서',   '몬',  'new', 1),
  (58, '히브리서',   '히',  'new', 13),
  (59, '야고보서',   '약',  'new', 5),
  (60, '베드로전서', '벧전','new', 5),
  (61, '베드로후서', '벧후','new', 3),
  (62, '요한일서',   '요일','new', 5),
  (63, '요한이서',   '요이','new', 1),
  (64, '요한삼서',   '요삼','new', 1),
  (65, '유다서',     '유',  'new', 1),
  (66, '요한계시록', '계',  'new', 22)
ON CONFLICT (id) DO NOTHING;
