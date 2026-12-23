// 大内容类型（原文/融合/纵深）：数据本体存同目录 JSON，由 getContent action
// 按需分发，首屏 JS 不打入；此处仅类型，客户端 type-only 引用。
export interface OrigCode { title: string; language: string; code: string; explanation: string }
export interface OrigSection {
  id: string; title: string; summary: string; metaphor?: string;
  content: string; codeExamples?: OrigCode[]; keyTakeaways: string[];
}
export interface OrigChecklist { id: string; title: string; description: string; category: string }
// 原文测验只保留题干/选项（客户端只用计数）；答案与解析在 quiz-answers.json，不随 getContent 下发。
export interface OrigQuiz { id: string; question: string; options: string[] }
export interface OrigStage {
  id: number; title: string; subtitle: string; summary?: string;
  recommendedDuration: string; metaphorTitle: string; metaphorDesc: string;
  badgeColor: string; iconName: string;
  overview: string; sections: OrigSection[]; checklists: OrigChecklist[];
  quizzes: OrigQuiz[]; projectTarget: string;
}
export type JsonValue = string | number | boolean | null | JsonValue[] | { [k: string]: JsonValue };
export interface LibraryEntry { key: string; title: string; value: JsonValue }
export interface SimulatorScenario { title: string; prompt: string; spec: string[]; vibe: string[]; steps: string[] }
export interface Simulator { id: string; title: string; stage: string; intro: string; scenarios: SimulatorScenario[] }
export interface ReviewerPreset { title: string; language: string; bugCategory: string; kind: string; code: string }

export interface DeepCode { title: string; lang: string; code: string; note: string }
export interface DeepSection {
  no: string;
  title: string;
  level: "必备" | "常用" | "进阶" | "选修";
  body: string;
  codes: DeepCode[];
  pitfalls: string[];
  practice: string;
  itemIds: string[];
  origSecIds: string[];
  volatile?: string;
}
export interface DeepStage {
  stageNo: number;
  thesis: string;
  duration: string;
  durationNote: string;
  flow: string[];
  sections: DeepSection[];
  checklist: string[];
  selfTest: [string, string][];
}

export type P1Layer = "常青" | "演进" | "易变" | "产品";
export interface P1Section {
  id: string;
  title: string;
  level: "必备" | "常用" | "进阶" | "选修";
  layer: P1Layer;
  reviewed: string;
  nextReview: string;
  stage?: number;
  afterNo?: string;
  productAfter?: "knowledge" | "forms" | "scenarios";
  placeLabel: string;
  keywords: string;
  summary: string;
  body: string;
  points: string[];
  pitfalls: string[];
  practice: string;
  acceptance: string;
  itemIds: string[];
}
