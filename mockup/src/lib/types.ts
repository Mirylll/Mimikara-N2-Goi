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
};
