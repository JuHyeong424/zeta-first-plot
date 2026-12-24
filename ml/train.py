"""문제 문장 분류 모델을 학습해 확장이 읽을 JSON으로 저장한다.

사용법: pip install scikit-learn numpy && python ml/train.py
"""
import json
import re
from pathlib import Path

import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import StratifiedKFold, cross_val_score
from sklearn.pipeline import make_pipeline

HERE = Path(__file__).parent


def load(name):
    texts, labels, label = [], [], None
    for line in (HERE / name).read_text(encoding='utf-8').splitlines():
        line = line.strip()
        if not line or line.startswith('#'):
            continue
        if line.startswith('['):
            label = line[1:-1]
        else:
            texts.append(line)
            labels.append(label)
    return texts, labels


def grams(text):
    """글자 1~4개 묶음. src/classify.ts의 grams와 똑같이 나눠야 한다."""
    words = re.sub(r'[^가-힣a-z0-9ㄱ-ㅎ]+', ' ', text.lower()).split()
    padded = ' ' + ' '.join(words) + ' '
    return [padded[i:i + n] for n in (1, 2, 3, 4) for i in range(len(padded) - n + 1) if padded[i:i + n].strip()]


def build(c):
    return make_pipeline(
        TfidfVectorizer(analyzer=grams, sublinear_tf=True),
        LogisticRegression(C=c, max_iter=3000, class_weight='balanced'),
    )


if __name__ == '__main__':
    texts, labels = load('train.txt')
    test_texts, test_labels = load('test.txt')
    assert not set(texts) & set(test_texts), '확인용 문장이 학습 문장에 섞였다'

    # 설정은 학습 문장 안에서만 고른다. 확인용 문장은 마지막 비교에만 쓴다.
    folds = StratifiedKFold(5, shuffle=True, random_state=0)
    scores = {c: cross_val_score(build(c), texts, labels, cv=folds).mean().item() for c in (1, 3, 10, 30, 100)}
    best = max(scores, key=scores.get)
    print('교차 검증', {c: round(s, 3) for c, s in scores.items()}, '→', best)

    model = build(best).fit(texts, labels)
    vectorizer, classifier = model[0], model[1]
    vocabulary = sorted(vectorizer.vocabulary_, key=vectorizer.vocabulary_.get)
    # idf를 미리 곱하면 안 된다. 문장 길이로 나눌 때도 idf가 필요하다.
    weights = np.round(classifier.coef_ * 100).astype(int)
    out = {
        'labels': classifier.classes_.tolist(),
        'bias': np.round(classifier.intercept_, 3).tolist(),
        'idf': np.round(vectorizer.idf_, 2).tolist(),
        'grams': vocabulary,
        'weights': weights.T.tolist(),
    }
    path = HERE.parent / 'src' / 'model.json'
    path.write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    print('문장', len(texts), '글자 묶음', len(vocabulary), '크기', path.stat().st_size // 1024, 'KB')
