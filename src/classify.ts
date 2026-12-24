import model from './model.json';

// ml/train.py로 학습한 결과를 읽어 계산만 한다. 유저의 글은 이 브라우저 밖으로 나가지 않는다.
const index = new Map(model.grams.map((gram, i) => [gram, i]));

/** ml/train.py의 grams와 똑같이 나눠야 한다. */
function grams(text: string): string[] {
  const words = text.toLowerCase().replace(/[^가-힣a-z0-9ㄱ-ㅎ]+/g, ' ').trim();
  const padded = ` ${words} `;
  const result: string[] = [];
  for (const n of [1, 2, 3, 4]) {
    for (let i = 0; i + n <= padded.length; i++) {
      const gram = padded.slice(i, i + n);
      if (gram.trim()) result.push(gram);
    }
  }
  return result;
}

export interface Guess {
  label: string;
  /** 0~1. 모든 분류의 합은 1이다. */
  probability: number;
}

/** 확률이 높은 순서로 돌려준다. */
export function classify(text: string): Guess[] {
  const counts = new Map<number, number>();
  for (const gram of grams(text)) {
    const i = index.get(gram);
    if (i !== undefined) counts.set(i, (counts.get(i) ?? 0) + 1);
  }
  const features = [...counts].map(([i, count]) => [i, (1 + Math.log(count)) * model.idf[i]] as const);
  const norm = Math.hypot(...features.map(([, value]) => value)) || 1;
  const scores = model.labels.map((_, k) => model.bias[k] + features.reduce((sum, [i, value]) => sum + (value / norm) * (model.weights[i][k] / 100), 0));
  const top = Math.max(...scores);
  const powers = scores.map((score) => Math.exp(score - top));
  const total = powers.reduce((a, b) => a + b, 0);
  return model.labels.map((label, k) => ({ label, probability: powers[k] / total })).sort((a, b) => b.probability - a.probability);
}
