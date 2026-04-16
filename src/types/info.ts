export type InfoVerseReference = {
  ref: string;
  text: string;
};

export type InfoKind = "인물" | "지명" | "주제" | "성경 정보";

export type InfoEntry = {
  name: string;
  kind: InfoKind;
  desc: string;
  tags: string[];
  verses: InfoVerseReference[];
  firstBookId?: number;
  firstChapter?: number;
};

export type StaticInfoSeed = {
  name: string;
  desc: string;
  tags: string[];
  verses?: InfoVerseReference[];
  firstBookId?: number;
  firstChapter?: number;
};
