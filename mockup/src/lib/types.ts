export type Example = {
  ja: string;
  kana: string;
  vi: string;
};

export type Sense = {
  label: string;
  note: string;
  examples: Example[];
};

export type Expand = {
  type: string;
  label: string;
  content: string;
};

export type Word = {
  no: string;
  kana: string;
  kanji: string;
  headingMeaning: string;
  meaning: string;
  senses: Sense[];
  expand: Expand[];
};

export type Unit = {
  no: string;
  nameVi: string;
  nameJa: string;
  start: string;
  end: string;
  words: Word[];
};

export type RoadmapItem = {
  no: string;
  name: string;
  nameVi: string;
  nameJa: string;
  start: string;
  end: string;
  scope: string;
  /** Tổng số từ của bài (chỉ có ở các bài đã soạn dữ liệu). */
  words?: number;
};

/** Dạng mảng gọn của một doc trong `static/data/search-index.json`. */
export type SearchDocTuple = [
  unitNo: string,
  no: string,
  kanji: string,
  kana: string,
  meaning: string,
  headingMeaning: string,
  searchVi: string,
  searchJa: string,
];

/** Một tài liệu tìm kiếm đã giải mã (chỉ chứa dữ liệu cần cho tìm kiếm). */
export type SearchDoc = {
  id: string;
  unitNo: string;
  no: string;
  kanji: string;
  kana: string;
  meaning: string;
  headingMeaning: string;
  searchVi: string;
  searchJa: string;
};
