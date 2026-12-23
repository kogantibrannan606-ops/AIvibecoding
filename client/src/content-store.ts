import { useEffect, useState } from "react";
import { api } from "./api";
import type {
LibraryEntry, OrigStage, ReviewerPreset, Simulator,
} from "@space/server/content/types";
import type { DeepStage } from "@space/server/content/types";
import type { P1Section } from "@space/server/content/types";

// P2 代码分包：原文/融合/纵深大内容存放在服务端，首屏 JS 不打入；
// 进入阶段页/方法论/工具/产品篇或首次搜索时按需拉取，模块级缓存只拉一次。

export interface OriginalBundle {
  stages: OrigStage[];
  aiCoding: LibraryEntry[];
  career: LibraryEntry[];
  ecosystem: LibraryEntry[];
  workflow: { title: string; summary: string; philosophy: string[]; checklists: { title: string; desc: string }[] };
  simulators: Simulator[];
  reviewer: ReviewerPreset[];
  blueprint: {
    headline: string; intro: string;
    library: { title: string; desc: string; stages: string }[];
    levels: { level: string; title: string; desc: string }[];
    tutorModes: { id: string; label: string; desc: string }[];
    tutorPrompts: string[];
  };
}
export interface DeepBundle { stages: Record<number, DeepStage>; reviewDate: string }
export interface P1Bundle { sections: P1Section[] }

type BundleKey = "original" | "deep" | "p1";
const cache = new Map<BundleKey, unknown>();
const inflight = new Map<BundleKey, Promise<unknown>>();

export function loadBundle<T>(key: BundleKey): Promise<T> {
  const hit = cache.get(key);
  if (hit) return Promise.resolve(hit as T);
  const pending = inflight.get(key);
  if (pending) return pending as Promise<T>;
  const promise = api.getContent({ key })
    .then((res) => {
      const parsed = JSON.parse(res.json) as T;
      cache.set(key, parsed);
      inflight.delete(key);
      return parsed;
    })
    .catch((err: unknown) => {
      inflight.delete(key);
      throw err;
    });
  inflight.set(key, promise);
  return promise;
}

export interface BundleState<T> {
  data: T | null;
  /** P3：加载失败显式报错并可重试，不再无限「正在加载」。 */
  error: boolean;
  loading: boolean;
  retry: () => void;
}

export function useBundleState<T>(key: BundleKey): BundleState<T> {
  const [data, setData] = useState<T | null>(() => (cache.get(key) as T | undefined) ?? null);
  const [error, setError] = useState(false);
  const [nonce, setNonce] = useState(0);
  useEffect(() => {
    if (data) return;
    let cancelled = false;
    setError(false);
    loadBundle<T>(key)
      .then((parsed) => { if (!cancelled) setData(parsed); })
      .catch(() => { if (!cancelled) setError(true); });
    return () => { cancelled = true; };
  }, [key, data, nonce]);
  return {
    data,
    error: !data && error,
    loading: !data && !error,
    retry: () => { setError(false); setNonce((n) => n + 1); },
  };
}

export function useBundle<T>(key: BundleKey): T | null {
  return useBundleState<T>(key).data;
}

export const useOriginal = () => useBundle<OriginalBundle>("original");
export const useOriginalState = () => useBundleState<OriginalBundle>("original");
