// 搜索的原文/融合/纵深/资料库索引：大内容在服务端，首次搜索时按需拉取并缓存，
// 首屏 JS 不打入。App 在用户开始搜索时调用 searchExtras。
// P3：与条目搜索共用分词/同义词（data.searchTerms），不再只做整句子串匹配。
// P0 治理：相关性打分排序（scoreTextMatch，强命中门槛过滤同义词噪声），
// 每层返回总命中数，截断时界面明示「显示前 N / 共 M」，不再静默截断。
import { loadBundle, type DeepBundle, type OriginalBundle, type P1Bundle } from "./content-store";
import { SEARCH_MATCH_THRESHOLD, scoreTextMatch, searchTerms } from "./data";
import type { P1Section } from "@space/server/content/types";

export interface SearchExtras {
  sections: { stageNo: number; secId: string; title: string; summary: string }[];
  library: { view: "method" | "tools"; key: string; title: string }[];
  deep: { stageNo: number; no: string; title: string }[];
  p1: P1Section[];
  /** 各层总命中（截断前），界面据此提示还有更多 */
  totals: { sections: number; library: number; deep: number; p1: number };
}

const EMPTY: SearchExtras = {
  sections: [], library: [], deep: [], p1: [],
  totals: { sections: 0, library: 0, deep: 0, p1: 0 },
};

export async function searchExtras(query: string): Promise<SearchExtras> {
  const [original, deepBundle, p1Bundle] = await Promise.all([
    loadBundle<OriginalBundle>("original"),
    loadBundle<DeepBundle>("deep"),
    loadBundle<P1Bundle>("p1"),
  ]);
  const terms = searchTerms(query);
  if (!terms.phrase) return EMPTY;
  const score = (title: string, hay: string) =>
    scoreTextMatch(hay.toLowerCase(), title.toLowerCase(), terms);
  const ranked = <T,>(rows: { row: T; score: number }[], limit: number) => {
    const hits = rows
      .filter((x) => x.score >= SEARCH_MATCH_THRESHOLD)
      .sort((a, b) => b.score - a.score);
    return { shown: hits.slice(0, limit).map((x) => x.row), total: hits.length };
  };

  const sections = ranked(original.stages.flatMap((st) => st.sections.map((sec) => ({
    row: { stageNo: st.id, secId: sec.id, title: sec.title, summary: sec.summary },
    score: score(sec.title,
      `${sec.title} ${sec.summary} ${sec.content} ${(sec.codeExamples ?? []).map((c) => `${c.title} ${c.code}`).join(" ")}`),
  }))), 24);
  const deep = ranked(Object.values(deepBundle.stages).flatMap((d) => d.sections.map((sec) => ({
    row: { stageNo: d.stageNo, no: sec.no, title: sec.title },
    score: score(sec.title,
      `${sec.no} ${sec.title} ${sec.body} ${sec.practice} ${sec.pitfalls.join(" ")} ${sec.codes.map((c) => `${c.title} ${c.code}`).join(" ")}`),
  }))), 24);
  const library = ranked([
    ...original.aiCoding.map((e) => ({ view: "method" as const, key: e.key, title: e.title, hay: JSON.stringify(e.value) })),
    // 内容精简：职业矩阵原文与一人公司主线弱，不再进搜索索引（方法论页亦已移除该区块）
    ...original.ecosystem.map((e) => ({ view: "tools" as const, key: e.key, title: e.title, hay: JSON.stringify(e.value) })),
  ].map((e) => ({
    row: { view: e.view, key: e.key, title: e.title },
    score: score(e.title, `${e.title} ${e.hay}`),
  })), 16);
  const p1 = ranked(p1Bundle.sections.map((sec) => ({
    row: sec,
    score: score(sec.title,
      `${sec.title} ${sec.keywords} ${sec.summary} ${sec.body} ${sec.points.join(" ")} ${sec.pitfalls.join(" ")} ${sec.practice} ${sec.acceptance}`),
  })), 24);

  return {
    sections: sections.shown,
    deep: deep.shown,
    library: library.shown,
    p1: p1.shown,
    totals: {
      sections: sections.total, deep: deep.total,
      library: library.total, p1: p1.total,
    },
  };
}
