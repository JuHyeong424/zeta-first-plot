import { classify } from './classify';
import { findButton, findField, findSetting } from './zetaDom';
import type { FieldName, TabName } from './zetaDom';

/** 고쳐 볼 곳 하나 */
export interface Fix {
  /** 제타 화면에 나오는 이름 */
  label: string;
  tab: TabName;
  target: () => HTMLElement | null;
  how: string;
  /** 글을 쓰는 칸이면 비어 있는지 확인해 먼저 권한다. */
  field?: FieldName;
}

export interface Trouble {
  /** ml/train.txt의 분류 이름과 같다. */
  id: string;
  title: string;
  /** 유저가 쓴 글에 이 낱말이 있으면 이 문제로 본다. */
  words: string[];
  /** 효과가 바로 보이는 곳부터 적는다. */
  fixes: Fix[];
}

const field = (name: FieldName, label: string, tab: TabName, how: string): Fix => ({ label, tab, how, field: name, target: () => findField(name) });
const style = (label: string, how: string): Fix => ({ label, tab: '스타일', how, target: () => findSetting(label) });
const press = (label: string, tab: TabName, text: string, how: string): Fix => ({ label, tab, how, target: () => findButton(text) });

const character = (how: string) => field('characters.0.description', '캐릭터 설명', '프롬프트', how);
const plot = (how: string) => field('longDescription', '플롯 설명', '프롬프트', how);
const narrator = (how: string) => field('narrator', '내레이터', '프롬프트', how);
const example = (how: string) => press('상황 예시', '프롬프트', '상황 예시 추가', how);
const lore = (how: string) => press('설정집', '설정집', '설정집 연결', how);

export const TROUBLE_GROUPS: { title: string; troubles: Trouble[] }[] = [
  {
    title: '캐릭터가 이상해요',
    troubles: [
      {
        id: 'tone',
        title: '말투가 자꾸 바뀌어요',
        words: ['말투', '존댓말', '반말', '사투리', '어투', '말버릇'],
        fixes: [
          character('"말투가 세다"보다 실제로 하는 말을 적어 보세요. 예) 반말만 쓰고 "됐거든"을 자주 말한다.'),
          example('캐릭터가 이 말투로 대답하는 짧은 대화를 하나 넣어 보세요. 성격과 말투를 보여주는 자리예요.'),
        ],
      },
      {
        id: 'character',
        title: '성격이 내 생각과 달라요',
        words: ['성격', '캐붕', '캐릭터가 이상', '너무 착', '너무 친절', '안 어울', '달라'],
        fixes: [
          character('"나쁘다", "착하다" 대신 어떤 때 무엇을 하는지 적어 보세요. 예) 자기 잘못을 들키면 남 탓부터 한다.'),
          example('성격이 드러나는 장면을 대화로 하나 보여 주세요.'),
          style('난이도', '유저에게 너무 쉽게 맞춰 준다면 한 단계 올려 보세요.'),
        ],
      },
      {
        id: 'easy',
        title: '너무 쉽게 넘어와요',
        words: ['쉽게', '쉬워', '금방', '바로 좋아', '넘어와', '밀당', '긴장감'],
        fixes: [
          style('난이도', '한 단계 올려 보세요. 어려울수록 캐릭터가 유저의 뜻대로 움직이지 않아요.'),
          character('마음을 열지 않는 이유를 적어 보세요. 예) 예전에 배신당해서 사람을 쉽게 믿지 않는다.'),
        ],
      },
      {
        id: 'memory',
        title: '설정이나 있었던 일을 잊어요',
        words: ['잊', '까먹', '기억', '설정을', '세계관', '착장', '옷'],
        fixes: [
          plot('꼭 지켜야 하는 관계와 사실만 짧게 남겨 주세요. 중요한 내용은 앞쪽에 적어 보세요.'),
          lore('가끔 나오는 인물, 장소, 규칙은 설정집으로 옮겨 보세요. 정한 낱말이 나올 때만 AI에게 전달돼요.'),
        ],
      },
    ],
  },
  {
    title: '글이 아쉬워요',
    troubles: [
      {
        id: 'length',
        title: '답변이 너무 길거나 짧아요',
        words: ['길어', '길다', '긴데', '짧', '분량', '길이'],
        fixes: [style('응답 길이', '"자동" 대신 원하는 길이를 직접 골라 보세요.')],
      },
      {
        id: 'dialogue',
        title: '설명만 많고 대사가 적어요',
        words: ['대사', '설명만', '지문', '묘사', '서술'],
        fixes: [
          style('표현 방식', '대사를 늘리고 싶으면 "대화 더하기", 움직임을 늘리고 싶으면 "행동 더하기"를 골라 보세요.'),
          narrator('줄이거나 늘리고 싶은 묘사를 적어 보세요. 예) 풍경 묘사는 한 문장만 쓴다.'),
        ],
      },
      {
        id: 'mood',
        title: '분위기가 안 살아요',
        words: ['분위기', '장르', '무섭', '설레', '밋밋', '느낌'],
        fixes: [
          style('분위기', '원하는 장르를 골라 보세요. 2개까지 고를 수 있어요.'),
          narrator('어떤 것을 자세히 보여줄지 적어 보세요. 예) 작은 소리와 그림자를 자세히 묘사한다.'),
        ],
      },
      {
        id: 'viewpoint',
        title: '시점이 헷갈려요',
        words: ['시점', '1인칭', '2인칭', '3인칭', '현재형', '과거형', '시제'],
        fixes: [
          style('시점', '누구의 눈으로 이야기할지 골라 보세요.'),
          style('시제', '"했다"로 쓸지 "한다"로 쓸지 골라 보세요.'),
        ],
      },
    ],
  },
  {
    title: '이야기가 안 굴러가요',
    troubles: [
      {
        id: 'pace',
        title: '이야기가 너무 느리거나 빨라요',
        words: ['느려', '느리', '빨라', '빠르', '전개', '지루', '진도', '반복', '제자리'],
        fixes: [
          style('전개 속도', '답답하면 "빠른", 급하면 "느린"을 골라 보세요.'),
          plot('곧 벌어질 일을 하나 적어 보세요. 예) 사흘 뒤 두 사람은 대회에 함께 나가야 한다.'),
        ],
      },
      {
        id: 'start',
        title: '시작하면 할 말이 없어요',
        words: ['할 말', '뭐라고', '시작', '첫 장면', '첫 대사', '어색', '막막'],
        fixes: [
          field('message', '에피소드', '에피소드', '장면 끝을 질문이나 사건으로 바꿔 보세요. 예) 캐릭터가 문을 막고 "어디 가?"라고 묻는다.'),
          style('유저 턴에 선택지 제공', '켜면 다음 행동을 골라서 진행할 수 있어요.'),
        ],
      },
      {
        id: 'control',
        title: '내 행동을 마음대로 써요',
        words: ['내 행동', '내 대사', '유저 행동', '유저 대사', '마음대로', '멋대로', '사칭', '대신 말'],
        fixes: [narrator('하지 말아야 할 일을 적어 보세요. 예) 유저의 대사와 행동은 쓰지 않고 유저의 차례를 기다린다.')],
      },
    ],
  },
  {
    title: '사람들이 안 봐요',
    troubles: [
      {
        id: 'audience',
        title: '플레이하는 사람이 적어요',
        words: ['조회', '인기', '안 봐', '안 와', '사람이', '노출', '홍보', '아무도'],
        fixes: [
          field('name', '제목', '프롬프트', '누가 나오고 무슨 일이 있는지 보이게 바꿔 보세요. 예) 오늘도 수현은 화가 났다'),
          field('shortDescription', '짧은 소개', '소개', '줄거리 요약보다 궁금해지는 한 문장을 적어 보세요.'),
          { label: '해시태그', tab: '소개', how: '장르, 관계, 성격처럼 사람들이 찾을 만한 말을 넣어 보세요.', target: () => findSetting('해시태그') },
        ],
      },
    ],
  },
];

export const TROUBLES = TROUBLE_GROUPS.flatMap((group) => group.troubles);

/** 낱말 규칙: 유저가 쓴 글과 낱말이 많이 겹치는 문제부터 돌려준다. */
export function findByWords(text: string): Trouble[] {
  const count = (trouble: Trouble) => trouble.words.filter((word) => text.includes(word)).length;
  return TROUBLES.filter((trouble) => count(trouble) > 0).sort((a, b) => count(b) - count(a));
}

/** 분류 모델: 가능성이 높은 문제부터 돌려준다. 고칠 곳과 상관없는 말이면 비워서 돌려준다. */
export function findByModel(text: string): Trouble[] {
  const guesses = classify(text);
  if (guesses[0].label === 'none') return [];
  return guesses.filter(({ probability }) => probability >= 0.08).flatMap(({ label }) => TROUBLES.find(({ id }) => id === label) ?? []);
}

/** 규칙이 찾은 문제를 앞에 두고, 남은 자리를 모델이 찾은 문제로 채운다. */
export function findTroubles(text: string): Trouble[] {
  // 한두 글자로는 짐작할 수 없으므로 모델에 묻지 않는다.
  return [...new Set([...findByWords(text).slice(0, 2), ...(text.length >= 4 ? findByModel(text) : [])])];
}
