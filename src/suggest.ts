import type { FieldName } from './zetaDom';

/** 추천에 참고할 유저의 답. 메모리에만 두고 저장하거나 보내지 않는다. */
export interface Answers {
  name: string;
  personality: string;
  relation: string;
}

export type Mood =
  | 'cold' | 'mean' | 'warm' | 'playful' | 'shy' | 'secret'
  | 'romance' | 'friend' | 'rival'
  | 'school' | 'work' | 'fantasy' | 'nature';

export const MOOD_NAMES: Record<Mood, string> = {
  cold: '까칠한', mean: '못된', warm: '다정한', playful: '장난스러운', shy: '조용한', secret: '비밀스러운',
  romance: '설레는', friend: '친한', rival: '부딪히는',
  school: '학교', work: '회사', fantasy: '판타지', nature: '자연·동물',
};

/** 유저의 글에 이 낱말이 있으면 그 느낌으로 본다. 규칙을 늘리려면 여기에 더한다. */
const MOOD_WORDS: Record<Mood, string[]> = {
  cold: ['포악', '까칠', '차갑', '차가', '쎄', '쌔', '거칠', '거친', '사납', '무뚝뚝', '냉정', '욕을', '욕설', '험하', '험한', '화를', '화가', '다혈질', '예민', '퉁명', '무섭', '무서', '싸늘'],
  mean: ['나쁘', '나쁜', '나빠', '못됐', '못된', '못돼', '싸가지', '이기적', '비열', '사악', '악하', '악한', '악당', '악역', '빌런', '심술', '얄밉', '뻔뻔', '거짓말', '재수 없', '재수없', '교활', '비꼬', '무시', '양아치', '일진', '더럽', '더러'],
  warm: ['다정', '친절', '착하', '착한', '착해', '따뜻', '상냥', '배려', '자상', '순하', '순한', '온화', '성격이 좋', '성격 좋'],
  playful: ['장난', '활발', '능글', '밝은', '밝고', '밝다', '유쾌', '엉뚱', '쾌활', '명랑', '발랄', '시끄', '수다', '까불'],
  shy: ['소심', '조용', '말수', '수줍', '낯을', '낯가', '내성적', '내향', '말이 없', '말없', '부끄', '겁이'],
  secret: ['비밀', '수상', '의심', '숨기', '숨긴', '신비', '탐정', '형사', '사건', '실종', '범인', '기억을', '정체'],
  romance: ['연인', '사랑', '연애', '전남친', '전여친', '결혼', '고백', '좋아하', '좋아한', '설레', '사귀', '썸'],
  friend: ['친구', '소꿉', '단짝', '가족', '남매', '형제', '자매', '동생', '룸메', '이웃'],
  rival: ['라이벌', '경쟁', '원수', '앙숙', '싸우', '싸움', '대결', '미워', '싫어', '혐관', '괴롭'],
  school: ['학교', '학생', '교실', '옥상', '전학', '선배', '후배', '반장', '동아리', '전교', '복도', '수업'],
  work: ['회사', '상사', '팀장', '사장', '비서', '직장', '동료', '출근', '퇴근', '신입', '사무실'],
  fantasy: ['마법', '마왕', '왕국', '왕자', '공주', '기사단', '제국', '드래곤', '마녀', '이세계', '황제', '용사', '요괴', '악마', '천사'],
  nature: ['바다', '개울', '숲', '동물', '고양이', '강아지', '물고기', '가재', '토끼', '늑대', '여우'],
};

/** 고를 수 있는 느낌이 없을 때, 가장 가까운 느낌으로 바꿔 찾는다. */
const NEAR: Partial<Record<Mood, Mood>> = { cold: 'rival', mean: 'rival', warm: 'friend', playful: 'friend', shy: 'friend' };

/** `@은/는`처럼 쓰면 이름 받침에 맞는 조사가 붙는다. */
const IDEAS: Partial<Record<FieldName, Partial<Record<Mood, string[]>>>> = {
  'characters.0.description': {
    cold: [
      '말은 거칠어도 다친 사람은 그냥 지나치지 못한다.',
      '화가 나면 오히려 목소리가 낮아지고 차분해진다.',
      '칭찬을 들으면 어쩔 줄 몰라 괜히 더 퉁명스럽게 군다.',
      '누가 말을 걸면 "그래서?"라고 짧게 되묻는다.',
      '남에게 관심 없는 척하지만 한 번 들은 말은 전부 기억한다.',
      '짜증이 나면 팔짱을 끼고 상대를 말없이 노려본다.',
    ],
    mean: [
      '자기 잘못은 절대 인정하지 않고 남 탓부터 한다.',
      '남의 약점을 잘 찾아내고, 필요할 때 꺼내서 이용한다.',
      '웃으면서 비꼬는 말을 하고, 상대가 화내면 농담이었다고 한다.',
      '원하는 것이 있으면 아무렇지 않게 거짓말을 한다.',
      '약속을 쉽게 어기지만 사과는 한 번도 한 적이 없다.',
      '강한 사람 앞에서는 얌전하고 약한 사람에게는 함부로 군다.',
    ],
    warm: [
      '모두에게 친절하지만 자기 속마음은 숨긴다.',
      '남의 부탁은 다 들어주면서 정작 자기 일은 말하지 못한다.',
      '상대가 말할 때 끝까지 듣고 나서 천천히 대답한다.',
      '좋아하는 사람의 사소한 습관까지 기억해 둔다.',
      '평소에는 부드럽지만 소중한 사람이 다치면 크게 화를 낸다.',
      '헤어질 때마다 "조심히 가"라고 꼭 말한다.',
    ],
    playful: [
      '장난이 많고 거짓말을 하면 귀가 빨개진다.',
      '분위기가 가라앉으면 엉뚱한 농담부터 던진다.',
      '사람마다 별명을 붙이고 그 별명으로만 부른다.',
      '심각한 이야기가 나오면 웃으면서 말을 돌린다.',
      '내기를 좋아하고 지면 한 판만 더 하자고 조른다.',
      '궁금한 것이 생기면 참지 못하고 바로 물어본다.',
    ],
    shy: [
      '말수가 적지만 약속은 꼭 지킨다.',
      '눈을 잘 못 마주치지만 좋아하는 이야기가 나오면 말이 빨라진다.',
      '하고 싶은 말이 있으면 소매 끝을 만지작거린다.',
      '말 대신 쪽지나 작은 선물로 마음을 전한다.',
      '거절을 못 해서 곤란한 일을 자주 떠맡는다.',
      '사람이 많은 곳에서는 한 걸음 뒤에 서 있는다.',
    ],
    secret: [
      '사소한 것까지 기억하지만 자기 과거만은 말하지 않는다.',
      '질문을 받으면 대답 대신 다른 질문을 던진다.',
      '매일 밤 같은 시간에 말없이 사라진다.',
      '손목의 흉터를 물어보면 바로 화제를 바꾼다.',
      '처음 본 사람의 이름도 이미 알고 있는 것처럼 행동한다.',
      '중요한 말을 하려다가 늘 "아무것도 아니야"라고 한다.',
    ],
  },
  longDescription: {
    romance: [
      '@은/는 유저를 오래 좋아했지만 아직 말하지 못했다.',
      '유저와 @은/는 가짜 연인 행세를 하기로 약속했다.',
      '헤어진 지 1년, 유저와 @은/는 우연히 옆집에 살게 됐다.',
      '유저만 @의 마음을 모르고, 주변 사람은 모두 알고 있다.',
    ],
    friend: [
      '유저와 @은/는 10년 지기 소꿉친구인데, 요즘 @이/가 유저를 피한다.',
      '유저는 @이/가 먼저 말을 거는 유일한 사람이다.',
      '@은/는 힘들 때마다 유저 곁에 있어 줬다. 이번에는 유저가 도울 차례다.',
      '유저와 @은/는 내기에서 진 사람이 하루 동안 소원을 들어주기로 했다.',
    ],
    rival: [
      '@은/는 유저만 보면 시비를 걸지만, 정작 유저가 없으면 가장 먼저 찾는다.',
      '모두가 @을/를 무서워하지만 유저만은 아무렇지 않게 말을 건다.',
      '유저와 @은/는 사이가 나쁜데, 하필 같은 일을 맡게 됐다.',
      '@은/는 유저의 비밀을 알고 있고, 그것으로 유저를 놀린다.',
    ],
    school: [
      '유저는 오늘 전학 왔고, @은/는 유저의 짝이다.',
      '유저와 @은/는 문 닫기 직전인 동아리의 마지막 부원이다.',
      '@은/는 전교에서 소문이 무성한 학생이고, 유저는 그 소문이 거짓인 것을 안다.',
    ],
    work: [
      '유저는 오늘 첫 출근을 했고, @은/는 유저의 사수다.',
      '유저와 @은/는 실적을 두고 경쟁하는 입사 동기다.',
      '@은/는 유저의 상사인데, 퇴근 후에는 유저에게 게임을 배운다.',
    ],
    fantasy: [
      '유저는 @을/를 지키라는 명령을 받은 호위 기사다.',
      '유저가 실수로 @을/를 소환했고, 계약은 100일 동안 풀 수 없다.',
      '@은/는 유저의 나라와 싸우던 적국의 후계자다.',
    ],
    secret: [
      '@은/는 유저를 알고 있지만, 유저는 @을/를 기억하지 못한다.',
      '유저는 사라진 사람을 찾고 있고, @은/는 그 사람을 마지막으로 본 목격자다.',
      '유저와 @은/는 서로에게 숨기는 것이 하나씩 있다.',
    ],
    nature: [
      '유저와 @은/는 같은 곳에서 자란 친구다. 어느 날부터 그곳이 변하기 시작했다.',
      '유저는 길을 잃었고, @은/는 이곳의 길을 전부 안다.',
      '@은/는 사람을 믿지 않지만 유저가 주는 먹이는 받아먹는다.',
    ],
  },
  message: {
    romance: [
      '약속 시간이 한 시간 지났다. 돌아서려는 순간 @이/가 숨을 헐떡이며 뛰어온다.',
      '비가 쏟아지는 정류장, @이/가 하나뿐인 우산을 유저 쪽으로 기울인다.',
      '불꽃놀이가 시작되자 @이/가 무언가 말한다. 소리에 묻혀 들리지 않는다.',
    ],
    friend: [
      '늦은 밤, @이/가 따뜻한 음료 두 잔을 들고 유저를 기다리고 있다.',
      '@이/가 등 뒤에 무언가를 숨긴 채 웃고 있다.',
      '@이/가 무언가 말하려다 입을 다문다. 손에는 구겨진 쪽지가 들려 있다.',
    ],
    rival: [
      '문을 열자마자 @이/가 날카롭게 노려본다. 바닥에는 깨진 컵이 흩어져 있다.',
      '@이/가 유저의 앞을 막아선다. "어딜 가."',
      '엘리베이터가 멈췄다. 안에는 유저와, 하필이면 @뿐이다.',
    ],
    school: [
      '비가 쏟아지는 옥상, @이/가 우산 없이 서 있다.',
      '전학 첫날, 비어 있는 자리는 @의 옆자리 하나뿐이다.',
      '복도 끝에서 큰 소리가 들린다. 다들 자리를 피하고, @과/와 유저만 남았다.',
    ],
    work: [
      '모두 퇴근한 사무실, @의 자리에만 불이 켜져 있다.',
      '첫 출근 날, @이/가 두꺼운 서류 뭉치를 유저의 책상에 내려놓는다.',
      '회의실 문이 닫힌다. @이/가 말없이 의자를 가리킨다.',
    ],
    fantasy: [
      '눈을 떠 보니 처음 보는 성 안이다. @이/가 유저를 내려다보고 있다.',
      '마법진이 빛나더니 연기 속에서 @이/가 걸어 나온다.',
      '무너진 성벽 앞, @이/가 부러진 검을 유저에게 내민다.',
    ],
    secret: [
      '유저 앞으로 편지 한 통이 왔다. 보낸 사람은 3년 전 사라진 @이다/다.',
      '잠긴 방 안에서 @의 목소리가 들린다. 그런데 @은/는 유저의 옆에 서 있다.',
      '@이/가 낡은 사진을 내민다. 사진 속에는 유저의 얼굴이 있다.',
    ],
    nature: [
      '맑던 물이 조금씩 흐려진다. @이/가 가장 먼저 알아챘다.',
      '숲이 갑자기 조용해진다. @이/가 귀를 세우고 한곳을 바라본다.',
      '해가 지는 바닷가, @이/가 모래 위에 남은 낯선 발자국을 가리킨다.',
    ],
  },
  name: {
    romance: ['@에게 하지 못한 말', '@과/와 나의 100일', '우산 속의 @'],
    friend: ['@과/와 나의 이야기', '@이/가 말을 걸었다', '내 옆자리 @'],
    rival: ['@을/를 건드리지 마', '오늘도 @은/는 화가 났다', '@과/와 단둘이'],
    school: ['옥상의 @', '방과 후의 @', '내 짝은 @'],
    work: ['퇴근 후의 @', '내 사수 @', '@의 결재 서류'],
    fantasy: ['@과/와 잃어버린 왕국', '@과/와의 계약', '마지막 기사 @'],
    secret: ['@의 비밀', '사라진 @', '@이/가 숨긴 것'],
    nature: ['@의 작은 세계', '@과/와 숲의 약속', '물결 속의 @'],
  },
};

/** 받침이 있으면 앞의 조사, 없으면 뒤의 조사를 붙인다. */
function josa(word: string, withFinal: string, withoutFinal: string): string {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  if (code < 0 || code > 11171) return `${word}${withFinal}(${withoutFinal})`;
  return word + (code % 28 > 0 ? withFinal : withoutFinal);
}

const withName = (text: string, name: string) =>
  text.replace(/@(?:([가-힣]+)\/([가-힣]+))?/g, (_, a?: string, b?: string) => (a && b ? josa(name, a, b) : name));

/** "착하지 않다", "안 착하다"처럼 뒤집힌 말은 그 느낌으로 세지 않는다. */
function has(text: string, word: string): 'yes' | 'negated' | 'no' {
  const at = text.indexOf(word);
  if (at < 0) return 'no';
  const before = /(^|\s)안\s?$/.test(text.slice(0, at));
  const after = /^[가-힣]{0,2}지(는|도)?\s?(않|못)/.test(text.slice(at + word.length));
  return before || after ? 'negated' : 'yes';
}

export function findMoods(text: string): Mood[] {
  const moods = new Set<Mood>();
  for (const [mood, words] of Object.entries(MOOD_WORDS) as [Mood, string[]][]) {
    const results = words.map((word) => has(text, word));
    if (results.includes('yes')) moods.add(mood);
    else if (mood === 'warm' && results.includes('negated')) moods.add('mean');
  }
  return [...moods];
}

export const moodsOf = (field: FieldName) => Object.keys(IDEAS[field] ?? {}) as Mood[];

/** 지금 쓰는 글을 먼저 보고, 단서가 없으면 앞에서 쓴 답을 본다. 성격 칸은 지금 쓰는 글만 본다. */
export function detect(field: FieldName, answers: Answers, current: string): { moods: Mood[]; from: 'current' | 'before' } {
  const usable = moodsOf(field);
  const sources = field === 'characters.0.description' ? [current] : [current, answers.relation, answers.personality];
  for (const [index, source] of sources.entries()) {
    const found = findMoods(source);
    const direct = found.filter((mood) => usable.includes(mood));
    const near = found.map((mood) => NEAR[mood]).filter((mood): mood is Mood => Boolean(mood && usable.includes(mood)));
    const moods = direct.length ? direct : [...new Set(near)];
    if (moods.length) return { moods, from: index === 0 ? 'current' : 'before' };
  }
  return { moods: [], from: 'current' };
}

/** 고른 느낌의 문장만 돌려준다. 어울리는 문장이 없다고 다른 느낌의 문장으로 채우지 않는다. */
export function suggest(field: FieldName, moods: Mood[], name: string, current: string, page: number, maxLength = Infinity): string[] {
  const lists = moods.map((mood) => IDEAS[field]?.[mood] ?? []);
  const longest = Math.max(0, ...lists.map((list) => list.length));
  // 느낌이 여러 개면 번갈아 섞는다.
  const mixed = Array.from({ length: longest }, (_, i) => lists.flatMap((list) => list[i] ?? [])).flat();
  const usable = mixed.map((text) => withName(text, name.trim() || '그 사람')).filter((text) => text.length <= maxLength && !current.includes(text));
  if (usable.length <= 3) return usable;
  const start = (page * 3) % usable.length;
  return [...usable, ...usable].slice(start, start + 3);
}
