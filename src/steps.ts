import { findSendButton, findSetting, findTestPlay, findUploadButton, isTestPlaying } from './zetaDom';
import type { Checks, FieldName, Requirement, TabName } from './zetaDom';

export interface Question {
  field: FieldName;
  label: string;
  placeholder: string;
  maxLength?: number;
  multiline?: boolean;
  /** 제타에 넣기 전 형식을 맞춘다. */
  format?: (answer: string) => string;
}

interface CardBase {
  step: number;
  tab: TabName;
  title: string;
  description: string;
}

/** 답을 쓰면 제타의 칸을 채워 주는 카드 */
export interface AskCard extends CardBase {
  kind: 'ask';
  questions: Question[];
  optional?: boolean;
}

/** 유저가 제타 화면에서 직접 해야 하는 일을 짚어 주는 카드 */
export interface DoCard extends CardBase {
  kind: 'do';
  target: () => HTMLElement | null;
  requirement?: Requirement;
  confirms?: string[];
}

export type Card = AskCard | DoCard;

export const STEP_TITLES = [
  '누가 나오나요?',
  '나와는 어떤 사이인가요?',
  '어떤 장면에서 시작하나요?',
  '제목과 표지는요?',
  '확인하고 플레이해 볼까요?',
];

export const STEP_REQUIREMENTS: (keyof Checks)[][] = [['characterName', 'characterImage'], ['relation'], ['opening'], ['title', 'cover'], []];

/** 지문은 별표로 감싸야 대사와 구분된다. */
export const asNarration = (text: string) => `*${text.trim().replace(/^\*+|\*+$/g, '')}*`;

export const CARDS: Card[] = [
  {
    kind: 'ask',
    step: 0,
    tab: '프롬프트',
    title: '누가 나오나요?',
    description: '이야기를 함께할 인물 한 명만 떠올려 보세요.',
    questions: [
      { field: 'characters.0.name', label: '이름', placeholder: '예) 수현', maxLength: 10 },
      {
        field: 'characters.0.description',
        label: '어떤 사람인가요?',
        placeholder: '성격, 말투, 버릇 중 하나만 적어도 충분해요',
        multiline: true,
      },
    ],
  },
  {
    kind: 'do',
    step: 0,
    tab: '프롬프트',
    title: '얼굴을 보여 주세요',
    description: '밝게 보이는 칸을 눌러 캐릭터 이미지를 올려요. 실제 사람 사진은 쓸 수 없어요.',
    target: () => findUploadButton('캐릭터 이미지'),
    requirement: 'characterImage',
  },
  {
    kind: 'ask',
    step: 1,
    tab: '프롬프트',
    title: '나와는 어떤 사이인가요?',
    description: '관계와 지금 상황을 한두 문장으로 적어요. 나는 "유저"라고 쓰면 돼요.',
    optional: true,
    questions: [
      {
        field: 'longDescription',
        label: '관계와 상황',
        placeholder: '예) 유저와 수현은 10년 지기 소꿉친구다.',
        multiline: true,
      },
    ],
  },
  {
    kind: 'ask',
    step: 2,
    tab: '에피소드',
    title: '어떤 장면에서 시작하나요?',
    description: '플레이하면 가장 먼저 보이는 장면이에요. 언제, 어디서, 무슨 일이 벌어졌나요?',
    questions: [
      {
        field: 'message',
        label: '첫 장면',
        placeholder: '예) 비가 쏟아지는 옥상, 수현이 우산 없이 서 있다.',
        multiline: true,
        format: asNarration,
      },
    ],
  },
  {
    kind: 'do',
    step: 2,
    tab: '에피소드',
    title: '화살표를 눌러 등록해 주세요',
    description: '장면을 입력 칸에 넣어 뒀어요. 밝게 보이는 ↑ 버튼을 눌러야 저장돼요.',
    target: findSendButton,
    requirement: 'opening',
  },
  {
    kind: 'ask',
    step: 3,
    tab: '프롬프트',
    title: '제목을 지어 주세요',
    description: '나중에 바꿀 수 있으니 가볍게 정해도 돼요.',
    questions: [{ field: 'name', label: '제목', placeholder: '예) 비 오는 옥상의 약속', maxLength: 20 }],
  },
  {
    kind: 'do',
    step: 3,
    tab: '소개',
    title: '표지를 골라 주세요',
    description: '다른 사람에게 가장 먼저 보이는 그림이에요. 캐릭터 이미지를 다시 써도 괜찮아요.',
    target: () => findUploadButton('커버 이미지'),
    requirement: 'cover',
  },
  {
    kind: 'do',
    step: 4,
    tab: '설정',
    title: '공개해도 괜찮을까요?',
    description: '한 번 공개하면 비공개로 되돌릴 수 없어요. 혼자 즐기고 싶다면 밝게 보이는 스위치를 꺼 주세요.',
    target: () => findSetting('다른 유저들에게 공개'),
    confirms: ['이미지에 실제 얼굴, 연락처, 계정 이름이 없어요', '공개 여부를 확인했어요'],
  },
  {
    kind: 'do',
    step: 4,
    tab: '설정',
    title: '내 이야기를 플레이해 보세요',
    description: '밝게 보이는 테스트 플레이를 누르면 발행하지 않고도 대화해 볼 수 있어요.',
    // 플레이를 시작하면 대화가 보이도록 막을 걷는다.
    target: () => (isTestPlaying() ? null : findTestPlay()),
  },
];

/** 꼭 하지 않아도 되는 설정. 제타의 탭 이름 대신 하고 싶은 일로 묶는다. */
export type ExtraCard = (Omit<AskCard, 'step'> | Omit<DoCard, 'step'>) & {
  /** 제타 화면에 나오는 이름 */
  label: string;
};

export interface ExtraGroup {
  title: string;
  cards: ExtraCard[];
}

const setting = (tab: TabName, label: string, title: string, description: string): ExtraCard => ({
  kind: 'do',
  label,
  tab,
  title,
  description,
  target: () => findSetting(label),
});

const PLUGIN_NOTE = ' 플러그인은 지금 koji, luca 모델에서만 나와요.';

export const EXTRA_GROUPS: ExtraGroup[] = [
  {
    title: '글의 분위기',
    cards: [
      {
        kind: 'ask',
        label: '내레이터',
        tab: '프롬프트',
        title: '이야기를 어떻게 들려줄까요?',
        description: '내레이터는 대사 사이의 상황을 설명하는 목소리예요. 다른 사람에게는 보이지 않아요.',
        optional: true,
        questions: [{ field: 'narrator', label: '내레이터', placeholder: '예) 소리와 냄새를 자세히 묘사한다.', multiline: true }],
      },
      setting('스타일', '분위기', '장르를 골라 주세요', '로맨스, 판타지, 호러처럼 어울리는 분위기를 2개까지 고를 수 있어요.'),
      setting('스타일', '시점', '누구의 눈으로 볼까요?', '1인칭은 "나는", 2인칭은 "너는", 3인칭은 "그는"으로 이야기해요.'),
      setting('스타일', '응답 길이', '답변은 얼마나 길까요?', '빠르게 주고받고 싶으면 짧게, 소설처럼 읽고 싶으면 길게 골라 주세요.'),
    ],
  },
  {
    title: '플레이 방식',
    cards: [
      setting('스타일', '유저 턴에 선택지 제공', '선택지를 보여줄까요?', '켜면 다음 행동을 골라서 진행할 수 있어요. 직접 쓰기 어려운 사람에게 좋아요.'),
      setting('스타일', '난이도', '얼마나 어렵게 할까요?', '어려울수록 캐릭터가 유저의 뜻대로 쉽게 움직이지 않아요.'),
      setting('스타일', '전개 속도', '이야기를 얼마나 빨리 진행할까요?', '사건이 바로 터지길 원하면 빠르게, 천천히 쌓고 싶으면 느리게 골라 주세요.'),
      setting('플러그인', '주사위 이벤트', '운에 맡겨 볼까요?', `중요한 순간에 주사위를 굴려서 성공할지 실패할지 정해요.${PLUGIN_NOTE}`),
      setting('플러그인', '퀘스트', '목표를 만들어 줄까요?', `이야기에 맞춰 할 일이 생기고, 해내면 완료로 바뀌어요.${PLUGIN_NOTE}`),
    ],
  },
  {
    title: '볼거리와 들을 거리',
    cards: [
      setting('플러그인', 'BGM', '배경음악을 깔아 볼까요?', `음악을 고르고 어떤 상황에서 틀지 정해요.${PLUGIN_NOTE}`),
      setting('플러그인', '달력·시계', '이야기 속 시간을 보여줄까요?', `날짜와 시간이 화면 위에 계속 떠 있어요.${PLUGIN_NOTE}`),
    ],
  },
  {
    title: '다른 사람에게 알리기',
    cards: [
      {
        kind: 'ask',
        label: '짧은 소개',
        tab: '소개',
        title: '한 줄로 소개해 주세요',
        description: '제목 아래에 보이는 짧은 글이에요.',
        optional: true,
        questions: [{ field: 'shortDescription', label: '짧은 소개', placeholder: '예) 화가 나면 조용해지는 소꿉친구', maxLength: 40, multiline: true }],
      },
      setting('소개', '해시태그', '해시태그를 달아 주세요', '비슷한 이야기를 찾는 사람에게 더 잘 보여요. 10개까지 달 수 있어요.'),
    ],
  },
];

export const EXTRAS = EXTRA_GROUPS.flatMap((group) => group.cards);
