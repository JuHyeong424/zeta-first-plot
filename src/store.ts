import type { Checks } from './zetaDom';

export interface Progress {
  mode: 'ask' | 'roadmap' | 'guide' | 'browse' | 'done' | 'extras' | 'extra' | 'troubles' | 'fixes' | 'fix' | 'verify';
  card: number;
  extra: number;
  trouble: number;
  fix: number;
  /** 지금 문제에서 이미 고쳐 본 곳 */
  fixed: number[];
  checks: Checks;
  startedAt: number | null;
  finishedAt: number | null;
}

export const EMPTY: Progress = { mode: 'ask', card: 0, extra: 0, trouble: 0, fix: 0, fixed: [], checks: {}, startedAt: null, finishedAt: null };

const plotKey = (plotId: string) => `plot:${plotId}`;

// 작성한 글은 저장하지 않는다. 어디까지 했는지만 이 브라우저에 남긴다.
export async function loadProgress(plotId: string): Promise<Progress | null> {
  const key = plotKey(plotId);
  return ((await chrome.storage.local.get(key))[key] as Progress | undefined) ?? null;
}

export async function saveProgress(plotId: string, progress: Progress) {
  await chrome.storage.local.set({ [plotKey(plotId)]: progress });
}

export async function isExperienced(): Promise<boolean> {
  return Boolean((await chrome.storage.local.get('experienced')).experienced);
}

export async function setExperienced() {
  await chrome.storage.local.set({ experienced: true });
}
