"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { BIBLE_PLACE_INFO_MAP } from "@/data/biblePlaceInfo";
import { createClient } from "@/lib/supabase/client";
import type { Book, Verse } from "@/types/bible";
import type { InfoEntry } from "@/types/info";

type CrossReferenceItem = {
  bookId: number;
  chapter: number;
  verse: number;
  text: string;
  matches: string[];
};

const COMMON_CROSS_REFERENCE_TERMS = new Set([
  "하나님",
  "여호와",
  "주",
  "주님",
  "예수",
  "그리스도",
  "말씀",
  "이스라엘",
  "백성",
  "사람",
  "우리",
  "너희",
  "그들",
  "내가",
  "네가",
  "이는",
  "그",
  "이",
  "저",
]);

const EXCLUDED_INFO_KEYWORDS = new Set([
  "하나님",
  "예수",
  "예수님",
  "예수 그리스도",
  "성령",
  "성령님",
  "성령 하나님",
]);

const CORE_INFO_MAP: Record<string, InfoEntry> = {
  하나님: {
    name: "하나님",
    kind: "주제",
    desc: "성경 전체의 주인공이신 창조주 하나님. 전능하시고 영원하신 분입니다.",
    tags: ["삼위일체", "창조주", "전능"],
    verses: [
      { ref: "창세기 1:1", text: "태초에 하나님이 천지를 창조하시니라" },
      { ref: "요한복음 3:16", text: "하나님이 세상을 이처럼 사랑하사..." },
    ],
  },
  아브라함: {
    name: "아브라함",
    kind: "인물",
    desc: "믿음의 조상. 하나님의 부르심에 순종하여 고향을 떠나 가나안 땅으로 간 이스라엘의 첫 족장입니다.",
    tags: ["족장", "믿음", "언약"],
    verses: [
      {
        ref: "창세기 12:1",
        text: "여호와께서 아브람에게 이르시되 너는 너의 고향을 떠나...",
      },
      {
        ref: "히브리서 11:8",
        text: "믿음으로 아브라함은 부르심을 받았을 때에 순종하여...",
      },
    ],
  },
  모세: {
    name: "모세",
    kind: "인물",
    desc: "이스라엘을 애굽에서 이끌어 낸 지도자. 하나님께 율법을 받아 백성에게 전했습니다.",
    tags: ["지도자", "출애굽", "율법"],
    verses: [
      {
        ref: "출애굽기 3:10",
        text: "이제 내가 너를 바로에게 보내어 이스라엘을 인도하라",
      },
      {
        ref: "신명기 34:10",
        text: "그 후에는 이스라엘에 모세와 같은 선지자가 일어나지 못하였나니...",
      },
    ],
  },
  다윗: {
    name: "다윗",
    kind: "인물",
    desc: "이스라엘의 위대한 왕이자 시편의 주요 저자. 하나님의 마음에 합한 사람으로 불렸습니다.",
    tags: ["왕", "시편", "언약"],
    verses: [
      {
        ref: "사무엘상 13:14",
        text: "그의 마음에 맞는 사람을 구하여 그를 그 백성의 지도자로 삼으셨느니라",
      },
      { ref: "시편 23:1", text: "여호와는 나의 목자시니 내게 부족함이 없으리로다" },
    ],
  },
  예수: {
    name: "예수 그리스도",
    kind: "인물",
    desc: "하나님의 아들, 구원자이신 메시아. 세상 죄를 지고 가는 하나님의 어린 양입니다.",
    tags: ["구원자", "메시아", "하나님의 아들"],
    verses: [
      { ref: "요한복음 1:14", text: "말씀이 육신이 되어 우리 가운데 거하시매..." },
      {
        ref: "요한복음 11:25",
        text: "나는 부활이요 생명이니 나를 믿는 자는 죽어도 살겠고",
      },
    ],
  },
  아담: {
    name: "아담",
    kind: "인물",
    desc: "하나님께서 창조하신 첫 사람으로, 인류의 시작을 대표하는 인물입니다.",
    tags: ["창조", "인류", "에덴"],
    verses: [
      { ref: "창세기 2:7", text: "여호와 하나님이 땅의 흙으로 사람을 지으시고..." },
      { ref: "로마서 5:14", text: "아담은 오실 자의 모형이라" },
    ],
  },
  하와: {
    name: "하와",
    kind: "인물",
    desc: "아담의 아내이자 모든 산 자의 어머니로 불리는 인물입니다.",
    tags: ["에덴", "창조", "가정"],
    verses: [
      { ref: "창세기 3:20", text: "아담이 그의 아내의 이름을 하와라 불렀으니..." },
      { ref: "고린도후서 11:3", text: "뱀이 그 간계로 하와를 미혹한 것 같이..." },
    ],
  },
  노아: {
    name: "노아",
    kind: "인물",
    desc: "홍수 심판 가운데 방주를 준비한 의로운 사람으로, 새로운 시작을 상징합니다.",
    tags: ["홍수", "방주", "의인"],
    verses: [
      { ref: "창세기 6:9", text: "노아는 의인이요 당대에 완전한 자라..." },
      { ref: "히브리서 11:7", text: "믿음으로 노아는 아직 보이지 않는 일에 경고하심을 받아..." },
    ],
  },
  야곱: {
    name: "야곱",
    kind: "인물",
    desc: "이스라엘이라는 새 이름을 받은 족장으로, 열두 지파의 조상이 됩니다.",
    tags: ["족장", "이스라엘", "언약"],
    verses: [
      { ref: "창세기 32:28", text: "네 이름을 다시는 야곱이라 부를 것이 아니요 이스라엘이라 부를 것이니..." },
      { ref: "히브리서 11:21", text: "믿음으로 야곱은 죽을 때에..." },
    ],
  },
  요셉: {
    name: "요셉",
    kind: "인물",
    desc: "하나님의 섭리 속에서 애굽의 지도자가 되어 가족과 민족을 살린 인물입니다.",
    tags: ["꿈", "섭리", "애굽"],
    verses: [
      { ref: "창세기 50:20", text: "당신들은 나를 해하려 하였으나 하나님은 그것을 선으로 바꾸사..." },
      { ref: "사도행전 7:9", text: "여러 조상이 요셉을 시기하여 애굽에 팔았더니..." },
    ],
  },
  마리아: {
    name: "마리아",
    kind: "인물",
    desc: "예수님의 어머니로, 하나님의 말씀을 믿음으로 받아들인 순종의 인물입니다.",
    tags: ["예수", "순종", "은혜"],
    verses: [
      { ref: "누가복음 1:38", text: "주의 여종이오니 말씀대로 내게 이루어지이다" },
      { ref: "누가복음 2:19", text: "마리아는 이 모든 말을 마음에 새기어 생각하니라" },
    ],
  },
  베드로: {
    name: "베드로",
    kind: "인물",
    desc: "예수님의 제자이자 초대교회의 핵심 사도로, 고백과 회복의 이야기로 잘 알려져 있습니다.",
    tags: ["제자", "사도", "초대교회"],
    verses: [
      { ref: "마태복음 16:16", text: "주는 그리스도시요 살아 계신 하나님의 아들이시니이다" },
      { ref: "요한복음 21:17", text: "내 양을 먹이라" },
    ],
  },
  바울: {
    name: "바울",
    kind: "인물",
    desc: "복음을 이방 세계로 널리 전한 사도로, 신약 서신의 많은 부분을 기록했습니다.",
    tags: ["사도", "선교", "서신"],
    verses: [
      { ref: "사도행전 9:15", text: "이 사람은 내 이름을 이방인과 임금들과 이스라엘 자손들에게 전하기 위하여 택한 나의 그릇이라" },
      { ref: "디모데후서 4:7", text: "나는 선한 싸움을 싸우고 나의 달려갈 길을 마치고 믿음을 지켰으니" },
    ],
  },
  예루살렘: {
    name: "예루살렘",
    kind: "지명",
    desc: "성전과 왕권, 그리고 구속사의 중요한 사건들이 집중되는 중심 도시입니다.",
    tags: ["도시", "성전", "다윗성"],
    verses: [
      { ref: "시편 122:6", text: "예루살렘의 평안을 구하라" },
      { ref: "누가복음 24:47", text: "예루살렘에서 시작하여" },
    ],
  },
  베들레헴: {
    name: "베들레헴",
    kind: "지명",
    desc: "다윗의 고향이자 예수님께서 태어나신 마을로, 메시아 예언과 깊이 연결됩니다.",
    tags: ["도시", "다윗", "메시아"],
    verses: [
      { ref: "미가 5:2", text: "베들레헴 에브라다야... 네게서 이스라엘을 다스릴 자가 나올 것이라" },
      { ref: "마태복음 2:1", text: "헤롯 왕 때에 예수께서 유대 베들레헴에서 나시매" },
    ],
  },
  갈릴리: {
    name: "갈릴리",
    kind: "지명",
    desc: "예수님의 공생애가 활발히 펼쳐진 지역으로, 많은 제자들과 사역의 무대가 됩니다.",
    tags: ["지역", "예수", "사역"],
    verses: [
      { ref: "마태복음 4:23", text: "예수께서 온 갈릴리에 두루 다니사..." },
      { ref: "마가복음 1:39", text: "이에 온 갈릴리에 다니시며..." },
    ],
  },
  요단: {
    name: "요단",
    kind: "지명",
    desc: "이스라엘 역사에서 경계와 통과의 상징으로 자주 등장하는 강입니다.",
    tags: ["강", "세례", "약속의 땅"],
    verses: [
      { ref: "여호수아 3:17", text: "백성이 요단을 건너기에 마친지라" },
      { ref: "마태복음 3:13", text: "예수께서 갈릴리로부터 요단 강에 이르러..." },
    ],
  },
  가나안: {
    name: "가나안",
    kind: "지명",
    desc: "하나님이 아브라함과 그 후손에게 약속하신 땅입니다.",
    tags: ["약속의 땅", "언약", "땅"],
    verses: [
      { ref: "창세기 12:5", text: "마침내 가나안 땅에 들어갔더라" },
      { ref: "출애굽기 3:8", text: "아름답고 광대한 땅, 젖과 꿀이 흐르는 땅..." },
    ],
  },
  애굽: {
    name: "애굽",
    kind: "지명",
    desc: "이스라엘이 머물고 종살이했던 땅으로, 구원과 출애굽 이야기의 배경이 됩니다.",
    tags: ["나라", "출애굽", "종살이"],
    verses: [
      { ref: "출애굽기 20:2", text: "나는 너를 애굽 땅, 종 되었던 집에서 인도하여 낸 네 하나님 여호와니라" },
      { ref: "호세아 11:1", text: "내 아들을 애굽에서 불러냈거늘" },
    ],
  },
  바벨론: {
    name: "바벨론",
    kind: "지명",
    desc: "포로와 심판, 인간 교만의 상징으로 자주 등장하는 제국입니다.",
    tags: ["제국", "포로", "교만"],
    verses: [
      { ref: "열왕기하 25:11", text: "바벨론 왕의 시위대장 느부사라단이..." },
      { ref: "다니엘 1:2", text: "시날 땅으로 옮겨가게 하였다" },
    ],
  },
  에덴: {
    name: "에덴",
    kind: "지명",
    desc: "하나님이 사람을 두신 동산으로, 창조와 타락의 출발점이 되는 장소입니다.",
    tags: ["동산", "창조", "타락"],
    verses: [
      { ref: "창세기 2:8", text: "여호와 하나님이 동방의 에덴에 동산을 창설하시고..." },
      { ref: "에스겔 36:35", text: "이 황폐하던 땅이 에덴 동산 같이 되었고..." },
    ],
  },
};

const BASE_INFO_MAP: Record<string, InfoEntry> = {
  ...BIBLE_PLACE_INFO_MAP,
  ...CORE_INFO_MAP,
};

function inferInfoKind(tags: string[]): InfoEntry["kind"] {
  if (tags.some((tag) => ["지명", "도시", "지역", "나라", "강", "산", "동산", "광야"].includes(tag))) {
    return "지명";
  }

  if (tags.some((tag) => ["주제", "교리", "개념"].includes(tag))) {
    return "주제";
  }

  return "인물";
}

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function mergeInfoEntries(
  baseMap: Record<string, InfoEntry>,
  dbRows: Array<{
    name: string;
    description: string | null;
    tags: string[] | null;
    first_book_id: number | null;
    first_chapter: number | null;
  }>
) {
  const merged: Record<string, InfoEntry> = { ...baseMap };

  dbRows.forEach((row) => {
    const key = row.name.trim();
    if (!key) return;

    const existing = merged[key];
    const tags = row.tags ?? [];

    merged[key] = {
      name: existing?.name ?? key,
      kind: existing?.kind ?? inferInfoKind(tags),
      desc: row.description?.trim() || existing?.desc || `${key}에 대한 성경 정보입니다.`,
      tags: Array.from(new Set([...(existing?.tags ?? []), ...tags])),
      verses: existing?.verses ?? [],
      firstBookId: row.first_book_id ?? existing?.firstBookId,
      firstChapter: row.first_chapter ?? existing?.firstChapter,
    };
  });

  return merged;
}

function buildReaderHref(bookId: number, chapter: number, verse = 1) {
  return `/?book=${bookId}&chapter=${chapter}&verse=${verse}`;
}

function buildVerseKey(bookId: number, chapter: number, verse: number) {
  return `${bookId}:${chapter}:${verse}`;
}

function normalizeCrossReferenceTerm(term: string) {
  return term.replace(
    /(에게서|에게|에서|으로|까지|부터|처럼|하고|하며|께서|이라|이며|이요|은|는|이|가|을|를|의|에|와|과|도|로)$/u,
    ""
  );
}

function extractCrossReferenceTerms(text: string) {
  const rawTokens = text.match(/[가-힣A-Za-z]+/g) ?? [];
  const uniqueTokens = Array.from(
    new Set(
      rawTokens
        .map((token) => (/^[A-Za-z]+$/.test(token) ? token.toLowerCase() : normalizeCrossReferenceTerm(token)))
        .filter((token) => token.length >= (/^[a-z]+$/.test(token) ? 3 : 2))
    )
  );

  const prioritized = uniqueTokens
    .filter((token) => !COMMON_CROSS_REFERENCE_TERMS.has(token))
    .sort((left, right) => right.length - left.length);
  const secondary = uniqueTokens
    .filter((token) => COMMON_CROSS_REFERENCE_TERMS.has(token))
    .sort((left, right) => right.length - left.length);

  return (prioritized.length > 0 ? [...prioritized, ...secondary] : secondary).slice(0, 4);
}

function renderVerseText(
  text: string,
  keywords: string[],
  activeKeyword: string | null,
  onKeywordClick: (keyword: string) => void
): React.ReactNode[] {
  if (keywords.length === 0) return [text];

  const regex = new RegExp(`(${keywords.map(escapeRegex).join("|")})`, "g");
  const parts = text.split(regex);

  return parts.map((part, index) =>
    keywords.includes(part) ? (
      <span
        key={index}
        onMouseDown={(event) => {
          if (event.detail > 1) {
            event.preventDefault();
          }
        }}
        onClick={(event) => {
          event.stopPropagation();
        }}
        onDoubleClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          onKeywordClick(part);
        }}
        title="더블 클릭하면 팝업 보기"
        className={`cursor-pointer select-none font-semibold px-0.5 transition-colors ${
          part === activeKeyword ? "text-[#b45309]" : "text-[#d97706] hover:text-[#b45309]"
        }`}
      >
        {part}
      </span>
    ) : (
      part
    )
  );
}

type Props = {
  books: Book[];
  verses: Verse[];
  currentBook: Book | null;
  currentChapter: number;
  currentVerse: number;
  noteOpen: boolean;
  user: User | null;
};

export default function ReaderClient({
  books,
  verses,
  currentBook,
  currentChapter,
  currentVerse,
  noteOpen,
  user,
}: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [fontSize, setFontSize] = useState(18);
  const [bookmarkedIds, setBookmarkedIds] = useState<Set<number>>(new Set());
  const [note, setNote] = useState("");
  const [noteSaved, setNoteSaved] = useState(false);
  const [infoEntries, setInfoEntries] = useState<Record<string, InfoEntry>>(BASE_INFO_MAP);
  const [selectedKeyword, setSelectedKeyword] = useState<string | null>(null);
  const [crossReferenceState, setCrossReferenceState] = useState<{
    sourceKey: string;
    items: CrossReferenceItem[];
  }>({ sourceKey: "", items: [] });
  const verseRefs = useRef<Record<number, HTMLParagraphElement | null>>({});
  const currentBookId = currentBook?.id ?? null;
  const userId = user?.id ?? null;

  const oldTestament = books.filter((book) => book.testament === "old");
  const newTestament = books.filter((book) => book.testament === "new");
  const chapters = currentBook
    ? Array.from({ length: currentBook.chapter_count }, (_, index) => index + 1)
    : [];
  const chapterTextCorpus = verses.map((verse) => verse.text).join(" ");
  const infoKeywords = Object.keys(infoEntries)
    .filter((keyword) => !EXCLUDED_INFO_KEYWORDS.has(keyword))
    .filter((keyword) => chapterTextCorpus.includes(keyword))
    .sort((left, right) => right.length - left.length);
  const selectedVerseData = verses.find((item) => item.verse === currentVerse) ?? verses[0] ?? null;
  const selectedEntry =
    selectedKeyword && !EXCLUDED_INFO_KEYWORDS.has(selectedKeyword)
      ? infoEntries[selectedKeyword] ?? null
      : null;
  const selectedVerseKey =
    currentBookId && selectedVerseData
      ? buildVerseKey(currentBookId, currentChapter, selectedVerseData.verse)
      : "";
  const relatedVerses =
    crossReferenceState.sourceKey === selectedVerseKey ? crossReferenceState.items : [];
  const relatedVersesLoading = Boolean(selectedVerseKey) && crossReferenceState.sourceKey !== selectedVerseKey;

  const testamentLabel =
    currentBook?.testament === "old"
      ? "구약 성경"
      : currentBook?.testament === "new"
        ? "신약 성경"
        : "성경";

  function getBookName(bookId: number) {
    return books.find((book) => book.id === bookId)?.name ?? "";
  }

  const prevChapter =
    currentBook && currentChapter > 1
      ? buildReaderHref(currentBook.id, currentChapter - 1, 1)
      : null;
  const nextChapter =
    currentBook && currentChapter < currentBook.chapter_count
      ? buildReaderHref(currentBook.id, currentChapter + 1, 1)
      : null;

  function navigateTo(bookId: number, chapter: number, verse = 1) {
    startTransition(() => {
      const href = noteOpen
        ? `${buildReaderHref(bookId, chapter, verse)}&note=1`
        : buildReaderHref(bookId, chapter, verse);
      router.replace(href, { scroll: false });
    });
  }

  function toggleNotePanel(nextOpen: boolean) {
    if (!currentBookId) return;

    const href = nextOpen
      ? `${buildReaderHref(currentBookId, currentChapter, currentVerse)}&note=1`
      : buildReaderHref(currentBookId, currentChapter, currentVerse);

    startTransition(() => {
      router.replace(href, { scroll: false });
    });
  }

  useEffect(() => {
    if (!userId || !currentBookId) return;

    const supabase = createClient();
    void supabase.from("reading_progress").upsert(
      {
        user_id: userId,
        book_id: currentBookId,
        chapter: currentChapter,
        last_read_at: new Date().toISOString(),
      },
      { onConflict: "user_id,book_id,chapter" }
    );
  }, [userId, currentBookId, currentChapter]);

  useEffect(() => {
    if (!userId || !currentBookId || verses.length === 0) {
      return;
    }

    const supabase = createClient();
    const verseIds = verses.map((verse) => verse.id);

    void supabase
      .from("bookmarks")
      .select("verse_id")
      .in("verse_id", verseIds)
      .then(({ data }) => {
        if (data) {
          setBookmarkedIds(new Set(data.map((bookmark) => bookmark.verse_id)));
        }
      });

    void supabase
      .from("notes")
      .select("content")
      .eq("user_id", userId)
      .eq("book_id", currentBookId)
      .eq("chapter", currentChapter)
      .single()
      .then(({ data }) => setNote(data?.content ?? ""));
  }, [userId, currentBookId, currentChapter, verses]);

  useEffect(() => {
    const supabase = createClient();
    let cancelled = false;

    void supabase
      .from("characters")
      .select("name,description,tags,first_book_id,first_chapter")
      .limit(300)
      .then(({ data }) => {
        if (cancelled || !data) return;

        setInfoEntries((prev) =>
          mergeInfoEntries(
            prev,
            data as Array<{
              name: string;
              description: string | null;
              tags: string[] | null;
              first_book_id: number | null;
              first_chapter: number | null;
            }>
          )
        );
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const activeVerse = verseRefs.current[currentVerse];

    if (!activeVerse) return;

    activeVerse.scrollIntoView({
      behavior: currentVerse === verses[0]?.verse ? "auto" : "smooth",
      block: "center",
    });
  }, [currentBookId, currentChapter, currentVerse, verses]);

  useEffect(() => {
    if (!selectedEntry) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setSelectedKeyword(null);
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [selectedEntry]);

  useEffect(() => {
    if (!selectedVerseData || !currentBookId) return;

    const sourceKey = buildVerseKey(currentBookId, currentChapter, selectedVerseData.verse);
    const terms = extractCrossReferenceTerms(selectedVerseData.text);
    const supabase = createClient();
    let cancelled = false;

    async function loadCrossReferences() {
      if (terms.length === 0) {
        setCrossReferenceState({ sourceKey, items: [] });
        return;
      }

      const responses = await Promise.all(
        terms.map((term) =>
          supabase
            .from("verses")
            .select("book_id,chapter,verse,text")
            .ilike("text", `%${term}%`)
            .limit(12)
        )
      );

      if (cancelled) return;

      const rankedMap = new Map<
        string,
        CrossReferenceItem & { score: number; matchSet: Set<string> }
      >();

      responses.forEach(({ data }, index) => {
        const matchedTerm = terms[index];

        data?.forEach((item) => {
          if (!item.book_id) return;
          if (item.book_id === currentBookId && item.chapter === currentChapter) return;

          const key = buildVerseKey(item.book_id, item.chapter, item.verse);
          const existing = rankedMap.get(key);

          if (existing) {
            existing.score += 1;
            existing.matchSet.add(matchedTerm);
            return;
          }

          rankedMap.set(key, {
            bookId: item.book_id,
            chapter: item.chapter,
            verse: item.verse,
            text: item.text,
            matches: [],
            score: 1,
            matchSet: new Set([matchedTerm]),
          });
        });
      });

      const rankedItems = Array.from(rankedMap.values())
        .sort((left, right) => {
          const scoreDiff = right.score - left.score;
          if (scoreDiff !== 0) return scoreDiff;

          const sameBookDiff = Number(left.bookId === currentBookId) - Number(right.bookId === currentBookId);
          if (sameBookDiff !== 0) return sameBookDiff;

          if (left.bookId !== right.bookId) return left.bookId - right.bookId;
          if (left.chapter !== right.chapter) return left.chapter - right.chapter;
          return left.verse - right.verse;
        })
        .slice(0, 6)
        .map((item) => ({
          bookId: item.bookId,
          chapter: item.chapter,
          verse: item.verse,
          text: item.text,
          matches: Array.from(item.matchSet),
        }));

      setCrossReferenceState({
        sourceKey,
        items: rankedItems,
      });
    }

    void loadCrossReferences();

    return () => {
      cancelled = true;
    };
  }, [currentBookId, currentChapter, selectedVerseData]);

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
      return;
    }

    await supabase.from("bookmarks").insert({ user_id: user.id, verse_id: verseId });
    setBookmarkedIds((prev) => new Set(prev).add(verseId));
  }

  async function saveNote() {
    if (!user || !currentBook) return;

    const supabase = createClient();

    await supabase.from("notes").upsert(
      { user_id: user.id, book_id: currentBook.id, chapter: currentChapter, content: note },
      { onConflict: "user_id,book_id,chapter" }
    );

    setNoteSaved(true);
    setTimeout(() => setNoteSaved(false), 2000);
  }

  return (
    <div className="flex" style={{ height: "calc(100vh - 3.5rem)" }}>
      <aside
        className="hidden md:flex flex-col w-26 shrink-0 bg-[var(--surface-container-low)] border-r border-[var(--outline-variant)] overflow-y-auto py-6"
        style={{ scrollbarWidth: "thin" }}
      >
        <div className="px-3 mb-5">
          <h2 className="text-sm font-bold text-[var(--primary)] font-[var(--font-nanum-myeongjo)]">
            66권
          </h2>
          <p className="text-[10px] text-[var(--outline)] uppercase tracking-widest font-medium">
            책 선택
          </p>
        </div>
        <div className="space-y-5 px-2">
          {[{ title: "구약", items: oldTestament }, { title: "신약", items: newTestament }].map(
            (group) => (
              <section key={group.title}>
                <p className="px-2 mb-2 text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--outline)]">
                  {group.title}
                </p>
                <div className="space-y-2">
                  {group.items.map((book) => (
                    <button
                      key={book.id}
                      title={book.name}
                      onClick={() => navigateTo(book.id, 1, 1)}
                      className={`w-full text-left px-2 py-2 rounded-2xl transition-colors ${
                        book.id === currentBook?.id
                          ? "bg-[var(--primary)] text-white shadow-sm"
                          : "text-[var(--on-surface)] hover:bg-[var(--surface-container-high)]"
                      }`}
                    >
                      <p className="text-[15px] leading-tight font-semibold truncate">{book.name}</p>
                      <p
                        className={`mt-0.5 text-[10px] ${
                          book.id === currentBook?.id ? "text-white/75" : "text-[var(--outline)]"
                        }`}
                      >
                        {book.chapter_count}장
                      </p>
                    </button>
                  ))}
                </div>
              </section>
            )
          )}
        </div>
      </aside>

      <aside
        className="hidden md:flex flex-col w-[4.2rem] shrink-0 bg-[var(--surface-container-lowest)] border-r border-[var(--outline-variant)] overflow-y-auto py-6"
        style={{ scrollbarWidth: "thin" }}
      >
        <div className="px-2 mb-5">
          <h3 className="text-sm font-bold text-[var(--primary)]">장</h3>
          <p className="text-[10px] text-[var(--outline)] uppercase tracking-widest">
            {currentBook ? `${currentBook.chapter_count}개` : "-"}
          </p>
        </div>
        <div className="px-2 space-y-2">
          {chapters.map((chapter) => (
            <button
              key={chapter}
              onClick={() => currentBook && navigateTo(currentBook.id, chapter, 1)}
              className={`w-full rounded-2xl px-2 py-2 text-sm font-semibold transition-colors ${
                chapter === currentChapter
                  ? "bg-[var(--secondary-container)] text-[var(--on-secondary-container)]"
                  : "hover:bg-[var(--surface-container-high)] text-[var(--on-surface)]"
              }`}
            >
              {chapter}장
            </button>
          ))}
        </div>
      </aside>

      <aside
        className="hidden md:flex flex-col w-[4.2rem] shrink-0 bg-[var(--surface-container-low)] border-r border-[var(--outline-variant)] overflow-y-auto py-6"
        style={{ scrollbarWidth: "thin" }}
      >
        <div className="px-3 mb-5">
          <h3 className="text-sm font-bold text-[var(--primary)]">구절</h3>
          <p className="text-[10px] text-[var(--outline)] uppercase tracking-widest">
            {verses.length}개
          </p>
        </div>
        <div className="px-2 space-y-2">
          {verses.map((verse) => (
            <button
              key={verse.id}
              onClick={() => currentBook && navigateTo(currentBook.id, currentChapter, verse.verse)}
              className={`w-full rounded-2xl px-2 py-2 text-left transition-colors ${
                verse.verse === currentVerse
                  ? "bg-[var(--primary-container)] text-white"
                  : "hover:bg-[var(--surface-container-high)] text-[var(--on-surface)]"
              }`}
            >
              <p className="text-sm font-bold">{verse.verse}절</p>
              <p
                className={`text-[11px] truncate ${
                  verse.verse === currentVerse ? "text-white/75" : "text-[var(--outline)]"
                }`}
              >
                {verse.text}
              </p>
            </button>
          ))}
        </div>
      </aside>

      <main className="flex-1 min-w-0 overflow-y-auto" style={{ scrollbarWidth: "thin" }}>
        <div className="max-w-4xl mx-auto px-5 md:px-8 py-8 md:py-10">
          <section className="md:hidden mb-8 space-y-4">
            <div className="rounded-3xl bg-[var(--surface-container-low)] border border-[var(--outline-variant)] p-3">
              <div className="flex items-center justify-between gap-3 mb-2">
                <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-[var(--outline)]">
                  빠른 이동
                </p>
                <p className="text-[10px] text-[var(--outline)]">
                  성경목록 · 장 · 구절
                </p>
              </div>
              <div className="grid grid-cols-[minmax(0,2.2fr)_minmax(0,1fr)_minmax(0,1fr)] gap-2">
                <div className="relative min-w-0">
                  <select
                    aria-label="성경목록 선택"
                    value={currentBook ? String(currentBook.id) : ""}
                    onChange={(event) => navigateTo(Number(event.target.value), 1, 1)}
                    className="w-full min-w-0 appearance-none rounded-2xl border border-[var(--outline-variant)] bg-[var(--surface-container-lowest)] px-3 py-2.5 pr-8 text-[13px] font-semibold text-[var(--on-surface)] focus:outline-none focus:border-[var(--primary)]"
                  >
                    {books.map((book) => (
                      <option key={book.id} value={book.id}>
                        {book.name}
                      </option>
                    ))}
                  </select>
                  <span className="pointer-events-none material-symbols-outlined absolute right-2 top-1/2 -translate-y-1/2 text-[18px] text-[var(--outline)]">
                    arrow_drop_down
                  </span>
                </div>

                <div className="relative min-w-0">
                  <select
                    aria-label="장 선택"
                    value={String(currentChapter)}
                    onChange={(event) => currentBook && navigateTo(currentBook.id, Number(event.target.value), 1)}
                    className="w-full min-w-0 appearance-none rounded-2xl border border-[var(--outline-variant)] bg-[var(--surface-container-lowest)] px-3 py-2.5 pr-8 text-[13px] font-semibold text-[var(--on-surface)] focus:outline-none focus:border-[var(--primary)]"
                  >
                    {chapters.map((chapter) => (
                      <option key={chapter} value={chapter}>
                        {chapter}장
                      </option>
                    ))}
                  </select>
                  <span className="pointer-events-none material-symbols-outlined absolute right-2 top-1/2 -translate-y-1/2 text-[18px] text-[var(--outline)]">
                    arrow_drop_down
                  </span>
                </div>

                <div className="relative min-w-0">
                  <select
                    aria-label="구절 선택"
                    value={String(currentVerse)}
                    onChange={(event) =>
                      currentBook && navigateTo(currentBook.id, currentChapter, Number(event.target.value))
                    }
                    className="w-full min-w-0 appearance-none rounded-2xl border border-[var(--outline-variant)] bg-[var(--surface-container-lowest)] px-3 py-2.5 pr-8 text-[13px] font-semibold text-[var(--on-surface)] focus:outline-none focus:border-[var(--primary)]"
                  >
                    {verses.map((verse) => (
                      <option key={verse.id} value={verse.verse}>
                        {verse.verse}절
                      </option>
                    ))}
                  </select>
                  <span className="pointer-events-none material-symbols-outlined absolute right-2 top-1/2 -translate-y-1/2 text-[18px] text-[var(--outline)]">
                    arrow_drop_down
                  </span>
                </div>
              </div>
            </div>
          </section>

          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between mb-8">
            <div>
              <p className="text-[var(--secondary)] font-bold tracking-[0.2em] text-xs uppercase mb-2">
                {testamentLabel}
              </p>
              <h1
                className="text-4xl md:text-6xl font-bold text-[var(--primary)] leading-tight"
                style={{ fontFamily: "var(--font-nanum-myeongjo)" }}
              >
                {currentBook?.name} {currentChapter}장
              </h1>
              <p className="mt-3 text-sm text-[var(--outline)]">
                왼쪽에서 권, 장, 구절을 차례로 선택하면 본문이 바로 바뀝니다.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 md:justify-end">
              <button
                onClick={() => setFontSize((value) => Math.max(14, value - 2))}
                className="w-9 h-9 rounded-full border border-[var(--outline-variant)] flex items-center justify-center text-sm hover:bg-[var(--surface-container-high)]"
              >
                A-
              </button>
              <button
                onClick={() => setFontSize((value) => Math.min(28, value + 2))}
                className="w-9 h-9 rounded-full border border-[var(--outline-variant)] flex items-center justify-center text-sm hover:bg-[var(--surface-container-high)]"
              >
                A+
              </button>
              {isPending && (
                <span className="text-xs font-semibold text-[var(--outline)]">
                  본문 불러오는 중...
                </span>
              )}
            </div>
          </div>

          {selectedVerseData && (
            <section className="mb-8 p-5 md:p-6 rounded-3xl bg-[var(--surface-container-low)] border border-[var(--outline-variant)]">
              <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-[var(--secondary)] mb-3">
                선택한 구절
              </p>
              <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                <div className="flex-1">
                  <h2 className="text-2xl md:text-3xl font-bold text-[var(--primary)] font-[var(--font-nanum-myeongjo)]">
                    {currentBook?.name} {currentChapter}:{selectedVerseData.verse}
                  </h2>
                  <p
                    className="mt-4 leading-8 font-[var(--font-nanum-myeongjo)] text-[var(--on-surface)]"
                    style={{ fontSize: Math.max(18, fontSize) }}
                  >
                    {renderVerseText(selectedVerseData.text, infoKeywords, selectedKeyword, setSelectedKeyword)}
                  </p>
                </div>
                <div className="rounded-2xl bg-[var(--surface-container-high)] px-4 py-3 text-sm text-[var(--outline)] md:w-44">
                  <p className="font-semibold text-[var(--primary)] mb-1">현재 위치</p>
                  <p>{currentBook?.name}</p>
                  <p>
                    {currentChapter}장 {selectedVerseData.verse}절
                  </p>
                </div>
              </div>
            </section>
          )}

          {verses.length === 0 ? (
            <div className="text-center py-20 text-[var(--outline)]">
              <span className="material-symbols-outlined text-6xl block mb-4">menu_book</span>
              <p>성경 본문 데이터가 없습니다.</p>
            </div>
          ) : (
            <section className="rounded-3xl border border-[var(--outline-variant)] bg-[var(--surface-container-lowest)] p-5 md:p-6">
              <div className="flex items-center justify-between gap-4 mb-6">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-[var(--outline)] mb-1">
                    전체 본문
                  </p>
                  <h3 className="text-xl font-bold text-[var(--primary)] font-[var(--font-nanum-myeongjo)]">
                    {currentBook?.name} {currentChapter}장
                  </h3>
                </div>
                <div className="text-xs text-[var(--outline)]">{verses.length}개 구절</div>
              </div>
              <div className="space-y-2" style={{ fontSize }}>
                {verses.map((verse) => (
                  <p
                    key={verse.id}
                    ref={(node) => {
                      verseRefs.current[verse.verse] = node;
                    }}
                    onClick={() => currentBook && navigateTo(currentBook.id, currentChapter, verse.verse)}
                    className={`leading-9 group flex gap-3 items-start rounded-2xl px-3 py-2 transition-colors cursor-pointer ${
                      verse.verse === currentVerse
                        ? "bg-[var(--secondary-container)]/50 ring-1 ring-[var(--secondary)]/40"
                        : "hover:bg-[var(--surface-container-low)]"
                    }`}
                  >
                    <span className="text-[var(--secondary)] font-bold text-sm mt-1.5 w-7 shrink-0 text-right select-none">
                      {verse.verse}
                    </span>
                    <span className="font-[var(--font-nanum-myeongjo)] flex-1">
                      {renderVerseText(verse.text, infoKeywords, selectedKeyword, setSelectedKeyword)}
                    </span>
                    <button
                      onClick={(event) => {
                        event.stopPropagation();
                        void toggleBookmark(verse.id);
                      }}
                      className={`shrink-0 mt-1 transition-opacity w-7 h-7 flex items-center justify-center rounded-full hover:bg-[var(--surface-container-high)] ${
                        bookmarkedIds.has(verse.id) || verse.verse === currentVerse
                          ? "opacity-100 text-[var(--secondary)]"
                          : "opacity-0 group-hover:opacity-100 text-[var(--outline)]"
                      }`}
                      title="북마크"
                    >
                      <span className="material-symbols-outlined text-[18px]">
                        {bookmarkedIds.has(verse.id) ? "bookmark" : "bookmark_border"}
                      </span>
                    </button>
                  </p>
                ))}
              </div>
            </section>
          )}

          <div className="flex justify-between mt-12 pt-6 border-t border-[var(--outline-variant)]">
            {prevChapter ? (
              <Link
                href={prevChapter}
                className="flex items-center gap-1 px-4 py-2 rounded-full border border-[var(--outline-variant)] hover:bg-[var(--surface-container-high)] transition-colors text-sm"
              >
                <span className="material-symbols-outlined text-[18px]">chevron_left</span>
                {currentChapter - 1}장
              </Link>
            ) : (
              <div />
            )}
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

        <div
          className={`sticky bottom-0 left-0 w-full bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border-t border-[var(--outline-variant)] transition-all duration-300 ${
            noteOpen ? "translate-y-0" : "translate-y-full hidden"
          }`}
        >
          <div className="max-w-4xl mx-auto px-6 py-4">
            <div className="w-10 h-1.5 bg-[var(--surface-container-highest)] rounded-full mx-auto mb-4" />
            <div className="flex justify-between items-center mb-3">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[var(--secondary)] text-[20px]">
                  edit_note
                </span>
                <h3 className="font-bold text-[var(--primary)] text-sm">
                  오늘의 묵상 - {currentBook?.name} {currentChapter}장
                </h3>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => void saveNote()}
                  disabled={!user}
                  className="px-4 py-1.5 rounded-full bg-[var(--primary)] text-white text-sm font-semibold hover:opacity-90 disabled:opacity-40"
                >
                  {noteSaved ? "저장됨 ✓" : "저장"}
                </button>
                <button
                  onClick={() => toggleNotePanel(false)}
                  className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-[var(--surface-container-high)]"
                >
                  <span className="material-symbols-outlined text-[18px]">close</span>
                </button>
              </div>
            </div>
            {!user && (
              <p className="text-xs text-[var(--outline)] mb-2">
                <Link href="/auth/login" className="text-[var(--primary)] underline">
                  로그인
                </Link>{" "}
                후 저장 가능
              </p>
            )}
            <textarea
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="선택한 본문을 읽으며 떠오른 묵상을 기록하세요..."
              rows={4}
              className="w-full resize-none rounded-xl border border-[var(--outline-variant)] bg-[var(--surface-container-lowest)] px-4 py-3 text-sm leading-7 focus:outline-none focus:border-[var(--primary)] text-[var(--on-surface)]"
            />
          </div>
        </div>
      </main>

      <aside
        className="hidden xl:flex flex-col w-72 shrink-0 bg-[var(--surface-container-low)] border-l border-[var(--outline-variant)] overflow-y-auto p-8"
        style={{ scrollbarWidth: "thin" }}
      >
        <section>
          <h5 className="font-bold text-[var(--primary)] mb-3 font-[var(--font-nanum-myeongjo)]">
            관련 성경 구절 (관주)
          </h5>
          <p className="text-xs text-[var(--outline)] leading-relaxed mb-4">
            {selectedVerseData
              ? `${currentBook?.name} ${currentChapter}:${selectedVerseData.verse}을 기준으로 자동으로 관련 구절을 보여줍니다.`
              : "왼쪽에서 구절을 선택하면 관련 성경 구절이 여기에 표시됩니다."}
          </p>
          {relatedVersesLoading ? (
            <div className="p-4 rounded-2xl bg-[var(--surface-container-lowest)] text-sm text-[var(--outline)]">
              관련 성경 구절을 찾는 중입니다...
            </div>
          ) : relatedVerses.length > 0 ? (
            <div className="space-y-2">
              {relatedVerses.map((related) => (
                <button
                  key={buildVerseKey(related.bookId, related.chapter, related.verse)}
                  type="button"
                  onClick={() => navigateTo(related.bookId, related.chapter, related.verse)}
                  className="w-full text-left p-3 hover:bg-[var(--surface-container-high)] rounded-xl transition-colors cursor-pointer"
                >
                  <p className="text-xs font-bold text-[var(--primary)] mb-1">
                    {getBookName(related.bookId)} {related.chapter}:{related.verse}
                  </p>
                  <p className="text-[11px] text-[var(--outline)] italic line-clamp-3">
                    &ldquo;{related.text}&rdquo;
                  </p>
                  {related.matches.length > 0 && (
                    <p className="mt-2 text-[10px] text-[var(--secondary)]">
                      연관어: {related.matches.join(", ")}
                    </p>
                  )}
                </button>
              ))}
            </div>
          ) : (
            <div className="p-4 rounded-2xl bg-[var(--surface-container-lowest)] text-sm text-[var(--outline)] leading-relaxed">
              아직 이 구절과 연결된 관주를 충분히 찾지 못했어요. 다른 구절을 선택하면 새로 탐색합니다.
            </div>
          )}
        </section>
      </aside>

      {selectedEntry && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/35 px-4 py-6 backdrop-blur-[2px]"
          onClick={() => setSelectedKeyword(null)}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="info-popup-title"
            className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-[2rem] border border-amber-200 bg-[var(--surface-container-lowest)] p-5 shadow-2xl md:p-6"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 mb-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-[#b45309] mb-2">
                  추가 정보
                </p>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3
                    id="info-popup-title"
                    className="text-2xl font-bold text-[var(--primary)] font-[var(--font-nanum-myeongjo)]"
                  >
                    {selectedEntry.name}
                  </h3>
                  <span className="px-2.5 py-1 rounded-full bg-amber-50 text-[11px] font-bold text-[#b45309]">
                    {selectedEntry.kind}
                  </span>
                </div>
                {selectedEntry.firstBookId && selectedEntry.firstChapter && (
                  <p className="mt-2 text-sm text-[var(--outline)]">
                    첫 등장: {getBookName(selectedEntry.firstBookId)} {selectedEntry.firstChapter}장
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSelectedKeyword(null)}
                className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--outline)] hover:bg-[var(--surface-container-high)] transition-colors"
                aria-label="추가 정보 닫기"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>
            <p className="text-sm leading-7 text-[var(--on-surface)] mb-5">{selectedEntry.desc}</p>
            {selectedEntry.tags.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-5">
                {selectedEntry.tags.map((tag) => (
                  <span
                    key={tag}
                    className="px-3 py-1 rounded-full text-xs bg-amber-50 text-[var(--primary)] font-semibold"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
            {selectedEntry.verses.length > 0 && (
              <div>
                <h4 className="text-[10px] uppercase tracking-[0.2em] text-[var(--outline)] font-bold mb-3">
                  관련 본문
                </h4>
                <div className="space-y-2">
                  {selectedEntry.verses.map((verse) => (
                    <div
                      key={verse.ref}
                      className="p-3 rounded-2xl bg-amber-50/70 border border-amber-100"
                    >
                      <p className="text-xs font-bold text-[var(--primary)] mb-1">{verse.ref}</p>
                      <p className="text-xs text-[var(--outline)] italic">&ldquo;{verse.text}&rdquo;</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>
      )}

    </div>
  );
}
