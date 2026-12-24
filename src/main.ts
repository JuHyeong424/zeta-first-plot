import css from './panel.css';
import { HOST_ID, Spotlight } from './spotlight';
import { CARDS, EXTRA_GROUPS, EXTRAS, STEP_REQUIREMENTS, STEP_TITLES } from './steps';
import type { AskCard, DoCard, Question } from './steps';
import { EMPTY, isExperienced, loadProgress, saveProgress, setExperienced } from './store';
import type { Progress } from './store';
import { detect, MOOD_NAMES, moodsOf, suggest } from './suggest';
import type { Answers, Mood } from './suggest';
import { findTroubles, TROUBLE_GROUPS, TROUBLES } from './troubles';
import type { Fix, Trouble } from './troubles';
import { button, h } from './view';
import { fillField, findField, findTab, findTestPlay, isTestPlaying, openTab, plotId, readChecks, readField, revealField, waitFor } from './zetaDom';
import type { FieldName, Requirement, TabName } from './zetaDom';

const hole = h('div', { className: 'hole', hidden: true });
const panel = h('section', { className: 'panel', role: 'region', 'aria-label': '첫 플롯 길잡이' });
panel.dataset.corner = 'bottom-right';
const pill = button('pill', '', () => resume());
const host = h('div', { id: HOST_ID });
host.style.cssText = 'position:fixed;inset:0 auto auto 0;z-index:2147483647';
host.attachShadow({ mode: 'open' }).append(h('style', {}, css), hole, panel, pill);

// 길잡이에 쓰는 글자가 제타의 단축키로 전달되지 않게 한다.
for (const type of ['keydown', 'keyup', 'keypress'] as const) host.addEventListener(type, (event) => event.stopPropagation());
panel.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !event.isComposing) update({ mode: 'browse' });
});

const spotlight = new Spotlight(hole, panel);
let currentPlot: string | null = null;
let progress: Progress = EMPTY;
/** 화면을 새로 그릴 때마다 바뀐다. 늦게 끝난 이전 작업이 새 화면을 건드리지 않게 한다. */
let renderId = 0;
let onTick: (() => void) | null = null;
let answers: Answers = { name: '', personality: '', relation: '' };

/** 카드가 어디에서 열렸는지에 따라 위아래 메뉴와 다음 행동이 달라진다. */
interface Nav {
  top: HTMLElement;
  foot: HTMLElement;
  next: (skip?: number) => void;
  nextLabel?: string;
}

function update(patch: Partial<Progress>) {
  progress = { ...progress, ...patch };
  if (currentPlot) void saveProgress(currentPlot, progress);
  void render();
}

const goTo = (card: number) => update(card < CARDS.length ? { mode: 'guide', card } : { mode: 'done' });
const inProgress = () => Boolean(progress.startedAt && !progress.finishedAt);
const resume = () => update({ mode: inProgress() ? 'guide' : 'roadmap' });
const countDone = () => (Object.keys(REQUIREMENT_NAMES) as Requirement[]).filter((key) => progress.checks[key]).length;
const isFinished = () => Boolean(progress.finishedAt) && countDone() === 5;
const isStepDone = (step: number) =>
  step === STEP_TITLES.length - 1 ? isFinished() : STEP_REQUIREMENTS[step].every((key) => progress.checks[key]);
/** 고칠 내용이 있을 때만 문제 고치기를 보여준다. */
const hasContent = () => Object.values(progress.checks).some(Boolean) || answers.personality !== '';

function show(...children: (Node | null)[]) {
  panel.replaceChildren(...children.filter((child): child is Node => child !== null));
  const focusTarget = panel.querySelector<HTMLElement>('input[type="text"], textarea') ?? panel.querySelector<HTMLElement>('h2');
  focusTarget?.focus({ preventScroll: true });
}

const heading = (text: string) => h('h2', { tabIndex: -1 }, text);

async function render() {
  const id = ++renderId;
  onTick = null;
  spotlight.hide();
  panel.hidden = progress.mode === 'browse';
  pill.hidden = !panel.hidden;
  if (progress.mode === 'browse') {
    pill.textContent = inProgress() ? `이어서 하기 · 필수 ${countDone()}/5` : '첫 플롯 길잡이';
    return;
  }
  if (progress.mode === 'ask') return renderAsk();
  if (progress.mode === 'roadmap') return renderRoadmap();
  if (progress.mode === 'done') return renderDone(id);
  if (progress.mode === 'extras') return renderExtras();
  if (progress.mode === 'troubles') return renderTroubles();
  if (progress.mode === 'fixes') return renderFixes();
  if (progress.mode === 'fix') return renderFix(id);
  if (progress.mode === 'verify') return renderVerify();

  const isExtra = progress.mode === 'extra';
  const card = isExtra ? EXTRAS[progress.extra] : CARDS[progress.card];
  const nav = isExtra ? extraNav() : stepNav(CARDS[progress.card].step);
  const opened = await openTab(card.tab);
  if (id !== renderId) return;
  refreshChecks();
  if (!opened) return renderMissing(card.tab);
  if (card.kind === 'ask') await renderQuestions(card, id, nav);
  else renderDo(card, nav);
}

function renderAsk() {
  show(
    heading('플롯을 처음 만들어 보나요?'),
    h('p', {}, '처음이라면 하나씩 물어보면서 같이 만들어 드려요.'),
    h(
      'div',
      { className: 'actions' },
      button('sub', '만들어 봤어요', () => {
        void setExperienced();
        update({ mode: 'browse' });
      }),
      button('main', '처음이에요', () => update({ mode: 'roadmap' })),
    ),
  );
}

function renderRoadmap() {
  const start = (card: number) => update({ mode: 'guide', card, startedAt: progress.startedAt ?? Date.now() });
  show(
    heading(isFinished() ? '첫 플롯을 완성했어요' : '5단계면 첫 플롯이 완성돼요'),
    h(
      'ol',
      { className: 'roadmap' },
      ...STEP_TITLES.map((title, step) =>
        h(
          'li',
          { className: isStepDone(step) ? 'done' : '' },
          h(
            'button',
            { type: 'button', onclick: () => start(CARDS.findIndex((card) => card.step === step)) },
            h('span', { className: 'num' }, isStepDone(step) ? '✓' : String(step + 1)),
            title,
            step === 1 && !isStepDone(step) && h('small', {}, '안 해도 돼요'),
          ),
        ),
      ),
    ),
    h('p', {}, '나머지 설정은 안 해도 플레이할 수 있어요. 원하면 언제든 골라서 해보세요.'),
    h('div', { className: 'actions wide' }, button('sub', '세부 설정 고르기', () => update({ mode: 'extras' })), hasContent() && button('sub', '문제 고치기', () => update({ mode: 'troubles' }))),
    h(
      'div',
      { className: 'actions' },
      button('sub', '닫기', () => update({ mode: 'browse' })),
      isFinished()
        ? button('main', '플레이해 보기', () => start(CARDS.length - 1))
        : button('main', progress.startedAt ? '이어서 하기' : '시작하기', () => start(progress.card)),
    ),
  );
}

const browseLink = () => button('link', '이 화면 직접 둘러보기', () => update({ mode: 'browse' }));

function stepNav(step: number): Nav {
  const back = button('link', '이전', () => goTo(progress.card - 1));
  back.style.visibility = progress.card === 0 ? 'hidden' : 'visible';
  return {
    top: h('div', { className: 'top' }, h('span', {}, `${step + 1}/5단계`), button('link', '전체 단계 보기', () => update({ mode: 'roadmap' }))),
    foot: h('div', { className: 'foot' }, back, browseLink()),
    next: (skip = 0) => goTo(progress.card + 1 + skip),
  };
}

function extraNav(): Nav {
  const toList = () => update({ mode: 'extras' });
  return {
    top: h('div', { className: 'top' }, h('span', {}, '세부 설정'), button('link', '목록 보기', toList)),
    foot: h('div', { className: 'foot' }, h('span'), browseLink()),
    next: toList,
    nextLabel: '목록으로',
  };
}

/** 제목 아래에 작은 설명이 붙은 목록 버튼 */
function item(title: string, note: string, onclick: () => void) {
  const el = button('', title, onclick);
  if (note) el.append(h('small', {}, note));
  return el;
}

/** 접었다 펴는 묶음. name이 같으면 브라우저가 한 번에 하나만 열어 둔다. */
const folder = (title: string, open: boolean, items: HTMLElement[]) =>
  h('details', { name: 'folder', open }, h('summary', {}, title), h('div', { className: 'examples list' }, ...items));

const troubleItem = (trouble: Trouble) => item(trouble.title, '', () => update({ mode: 'fixes', trouble: TROUBLES.indexOf(trouble), fixed: [] }));

/** 문제를 짧게 쓰거나 목록에서 고르면 고쳐 볼 곳을 알려준다. 쓴 글은 저장하지 않는다. */
function renderTroubles() {
  const input = h('input', { type: 'text', id: 'q-trouble', placeholder: '예) 말투가 자꾸 바뀌어요', autocomplete: 'off' });
  const result = h('div', { role: 'status' });
  const groups = TROUBLE_GROUPS.map((group) => folder(group.title, false, group.troubles.map(troubleItem)));
  input.addEventListener('input', () => {
    const text = input.value.trim();
    const found = findTroubles(text);
    if (!text) return result.replaceChildren();
    if (!found.length) return result.replaceChildren(h('p', { className: 'basis' }, '어떤 문제인지 잘 모르겠어요. 조금 더 쓰거나 아래에서 골라 주세요.'));
    result.replaceChildren(h('p', { className: 'basis' }, '혹시 이 문제인가요?'), h('div', { className: 'examples list' }, ...found.slice(0, 3).map(troubleItem)));
  });
  show(
    heading('어떤 점이 아쉬웠나요?'),
    h('p', {}, '플레이하면서 느낀 문제를 적거나 골라 주세요. 어디를 고치면 좋을지 알려드려요.'),
    h('div', { className: 'question' }, h('label', { htmlFor: input.id }, '아쉬운 점'), input, result),
    ...groups,
    h(
      'div',
      { className: 'actions' },
      button('sub', '닫기', () => update({ mode: 'browse' })),
      button('main', '전체 단계 보기', () => update({ mode: 'roadmap' })),
    ),
  );
}

/** 프롬프트 탭에서 읽어 둔 내용으로만 판단한다. 읽지 못한 칸은 비었다고 말하지 않는다. */
function isEmptyField(fix: Fix): boolean {
  const known: Partial<Record<FieldName, string>> = { 'characters.0.description': answers.personality, longDescription: answers.relation };
  return Boolean(fix.field && known[fix.field] === '');
}

/** 비어 있는 칸이 있으면 먼저 권한다. */
const fixesOf = (trouble: Trouble) => [...trouble.fixes].sort((a, b) => Number(isEmptyField(b)) - Number(isEmptyField(a)));

function renderFixes() {
  const trouble = TROUBLES[progress.trouble];
  const isFixed = (fix: Fix) => progress.fixed.includes(trouble.fixes.indexOf(fix));
  const allFixed = trouble.fixes.every(isFixed);
  show(
    h('div', { className: 'top' }, h('span', {}, '문제 고치기'), button('link', '다른 문제 고르기', () => update({ mode: 'troubles' }))),
    heading(trouble.title),
    h('p', {}, allFixed ? '알려드린 곳을 모두 고쳐 봤어요. 그래도 아쉽다면 다른 문제일 수 있어요.' : '하나를 고치고 플레이해 본 다음, 그래도 아쉬우면 다음 것을 고쳐 보세요.'),
    h(
      'div',
      { className: 'examples list' },
      ...fixesOf(trouble).map((fix, index) =>
        item(`${index + 1}. ${fix.label}`, isFixed(fix) ? '✓ 고쳐 봤어요' : isEmptyField(fix) ? '지금 비어 있어요' : `${fix.tab} 탭`, () =>
          update({ mode: 'fix', fix: trouble.fixes.indexOf(fix) }),
        ),
      ),
    ),
    h('div', { className: 'actions' }, button('sub', '닫기', () => update({ mode: 'browse' })), button('main', '플레이로 확인', () => update({ mode: 'verify' }))),
  );
}

async function renderFix(id: number) {
  const fix = TROUBLES[progress.trouble].fixes[progress.fix];
  const opened = await openTab(fix.tab);
  if (id !== renderId) return;
  if (fix.field && opened) await revealField(fix.field);
  else if (opened) await waitFor(fix.target);
  if (id !== renderId) return;
  if (!opened || !fix.target()) return renderMissing(fix.tab);
  const notice = h('div', { className: 'notice', hidden: true, role: 'alert' }, '제타 창이 아직 열려 있어요. 다 썼으면 창 위쪽의 확인을 눌러 저장해 주세요.');
  const finish = () => {
    // 창을 닫지 않으면 쓴 내용이 저장되지 않는다. 확장이 대신 누르지 않고 알려준다.
    if (spotlight.dialogOpen) return void (notice.hidden = false);
    update({ mode: 'verify', fixed: [...new Set([...progress.fixed, progress.fix])] });
  };
  onTick = () => {
    if (!spotlight.dialogOpen) notice.hidden = true;
  };
  show(
    h('div', { className: 'top' }, h('span', {}, TROUBLES[progress.trouble].title), button('link', '고칠 곳 보기', () => update({ mode: 'fixes' }))),
    heading(`${fix.label} 고치기`),
    h('p', {}, fix.how),
    notice,
    h('div', { className: 'actions' }, button('main', '고쳤어요', finish)),
    h('div', { className: 'foot' }, h('span'), browseLink()),
  );
  spotlight.show(fix.target);
}

/** 고친 뒤 실제로 나아졌는지 유저가 플레이로 확인하게 한다. */
function renderVerify() {
  const { fixes, title } = TROUBLES[progress.trouble];
  const next = fixesOf(TROUBLES[progress.trouble]).find((fix) => !progress.fixed.includes(fixes.indexOf(fix)));
  show(
    h('div', { className: 'top' }, h('span', {}, title), button('link', '고칠 곳 보기', () => update({ mode: 'fixes' }))),
    heading('플레이해서 확인해 보세요'),
    h('p', {}, '테스트 플레이에서 같은 상황을 만들어 보세요. 이미 대화하던 중이면 새로하기를 눌러 처음부터 비교해 주세요.'),
    h(
      'div',
      { className: 'actions' },
      button('sub', '아직 그래요', () => update(next ? { mode: 'fix', fix: fixes.indexOf(next) } : { mode: 'fixes' })),
      button('main', '해결됐어요', () => update({ mode: 'browse', fixed: [] })),
    ),
    h('div', { className: 'foot' }, h('span'), browseLink()),
  );
  spotlight.show(() => (isTestPlaying() ? null : findTestPlay()));
}

function renderExtras() {
  show(
    heading('무엇을 더 꾸며 볼까요?'),
    h('p', {}, '전부 안 해도 돼요. 궁금한 것만 골라 보세요.'),
    ...EXTRA_GROUPS.map((group) =>
      folder(
        group.title,
        group.cards.includes(EXTRAS[progress.extra]),
        group.cards.map((card) => item(card.title, card.label, () => update({ mode: 'extra', extra: EXTRAS.indexOf(card) }))),
      ),
    ),
    h(
      'div',
      { className: 'actions' },
      button('sub', '닫기', () => update({ mode: 'browse' })),
      button('main', '전체 단계 보기', () => update({ mode: 'roadmap' })),
    ),
  );
}

async function renderQuestions(card: Omit<AskCard, 'step'>, id: number, nav: Nav) {
  const found = await revealField(card.questions[0].field);
  if (id !== renderId) return;
  if (!found) return renderMissing(card.tab);

  // 제타 화면의 내용이 기준이다. 이미 적힌 글을 불러와서 보여준다.
  const items = card.questions.map((question) => {
    const loaded = readField(question.field);
    const input = question.multiline ? h('textarea') : h('input', { type: 'text' });
    Object.assign(input, { id: `q-${question.field}`, value: loaded, placeholder: question.placeholder, autocomplete: 'off' });
    if (question.maxLength) input.maxLength = question.maxLength;
    input.addEventListener('focus', () => spotlight.show(() => findField(question.field)));
    return { question, input, loaded };
  });
  const notice = h('div', { className: 'notice', hidden: true, role: 'alert' });

  const submit = async (overwrite = false) => {
    next.disabled = true;
    const changed = items.filter(({ input, loaded }) => input.value.trim() !== '' && input.value !== loaded);
    const conflict = changed.find(({ question, loaded }) => readField(question.field) !== loaded);
    if (conflict && !overwrite) {
      next.disabled = false;
      notice.hidden = false;
      notice.replaceChildren(
        `제타의 "${conflict.question.label}" 칸이 그사이 바뀌었어요. 어느 쪽을 쓸까요?`,
        h('div', { className: 'actions' }, button('sub', '제타 내용', () => void render()), button('main', '방금 쓴 답', () => void submit(true))),
      );
      return;
    }
    for (const { question, input } of changed) {
      const value = question.format ? question.format(input.value) : input.value;
      spotlight.show(() => findField(question.field));
      const filled = await fillField(question.field, value);
      if (id !== renderId) return;
      if (!filled) {
        next.disabled = false;
        return showFillError(notice, question, value, nav);
      }
      hole.classList.remove('filled');
      void hole.offsetWidth; // 같은 애니메이션을 다시 재생하려면 한 번 다시 그려야 한다.
      hole.classList.add('filled');
      await new Promise((resolve) => setTimeout(resolve, 700));
      if (id !== renderId) return;
    }
    refreshChecks();
    // 새로 쓴 장면이 없고 이미 등록된 장면이 있으면 등록 안내는 건너뛴다.
    const skipSend = card.questions[0].field === 'message' && changed.length === 0 && progress.checks.opening;
    nav.next(skipSend ? 1 : 0);
  };

  const next = button('main', '', () => void submit());
  const label = () => {
    const empty = items.every(({ input }) => input.value.trim() === '');
    next.textContent = empty ? (card.optional ? '건너뛰기' : '나중에 쓸게요') : nav.nextLabel ? '적용하기' : '다음';
  };
  items.forEach(({ input }) => input.addEventListener('input', label));
  label();

  show(
    nav.top,
    heading(card.title),
    h('p', {}, card.description),
    ...items.map(({ question, input }) =>
      h('div', { className: 'question' }, h('label', { htmlFor: input.id }, question.label), input, ideas(question, input)),
    ),
    notice,
    h('div', { className: 'actions' }, next),
    nav.foot,
  );
  items.forEach(({ input }) =>
    input.addEventListener('keydown', (event) => {
      const { key, isComposing } = event as KeyboardEvent;
      if (key === 'Enter' && !isComposing && input instanceof HTMLInputElement && !next.disabled) void submit();
    }),
  );
  spotlight.show(() => findField(card.questions[0].field));
}

/** 유저가 쓴 글의 느낌을 찾아 그 느낌의 문장만 추천한다. 잘못 찾았으면 유저가 느낌을 바꿀 수 있다. */
function ideas(question: Question, input: HTMLInputElement | HTMLTextAreaElement) {
  const moods = moodsOf(question.field);
  if (!moods.length) return null;
  let page = 0;
  let picked = '';
  let chosen: Mood[] | null = null;
  const basis = h('p', { className: 'basis', role: 'status' });
  const chips = moods.map((mood) =>
    button('chip', MOOD_NAMES[mood], () => {
      chosen = [mood];
      page = 0;
      draw();
    }),
  );
  const list = h('div', { className: 'examples' });
  const more = button('link', '다른 추천 보기', () => {
    page++;
    draw();
  });
  const box = h('div', { hidden: true }, basis, h('div', { className: 'chips' }, ...chips), list, more);

  const draw = () => {
    const nameInput = panel.querySelector<HTMLInputElement>('[id="q-characters.0.name"]');
    const name = nameInput?.value || answers.name;
    const found = detect(question.field, answers, input.value);
    const active = chosen ?? found.moods;
    const names = active.map((mood) => `"${MOOD_NAMES[mood]}"`).join(', ');
    if (chosen) basis.textContent = `${names} 느낌으로 골랐어요.`;
    else if (active.length) basis.textContent = `${found.from === 'current' ? '쓴 글' : '앞에서 쓴 답'}에서 ${names} 느낌을 찾았어요. 다르면 바꿔 주세요.`;
    else basis.textContent = '어떤 느낌에 가까운가요?';
    chips.forEach((chip, index) => (chip.ariaPressed = String(active.includes(moods[index]))));

    const texts = suggest(question.field, active, name, input.value, page, question.maxLength);
    more.hidden = texts.length < 3;
    list.replaceChildren(
      ...texts.map((text) =>
        button('', text, () => {
          const current = input.value.trim();
          // 직접 쓴 글은 지우지 않고 뒤에 잇는다. 방금 고른 추천은 새 추천으로 바꾼다.
          if (!question.multiline || !current) input.value = text;
          else input.value = `${(picked && current.endsWith(picked) ? current.slice(0, -picked.length) : current).trimEnd()} ${text}`.trim();
          picked = text;
          chosen = active; // 추천 문장에 든 낱말 때문에 느낌이 바뀌지 않게 한다.
          input.dispatchEvent(new Event('input'));
          input.focus();
        }),
      ),
    );
  };

  const toggle = button('link', '추천 문장 보기', () => {
    box.hidden = !box.hidden;
    toggle.ariaExpanded = String(!box.hidden);
    if (!box.hidden) draw();
  });
  toggle.ariaExpanded = 'false';

  let timer = 0;
  input.addEventListener('input', (event) => {
    // 유저가 직접 글을 바꾸면 느낌을 다시 찾는다.
    if (event.isTrusted) chosen = null;
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      page = 0;
      if (!box.hidden) draw();
    }, 400);
  });
  return h('div', {}, toggle, box);
}

function showFillError(notice: HTMLElement, question: Question, value: string, nav: Nav) {
  const copy = button('main', '답 복사하기', async () => {
    try {
      await navigator.clipboard.writeText(value);
      copy.textContent = '복사했어요';
    } catch {
      copy.textContent = '복사하지 못했어요';
    }
  });
  notice.hidden = false;
  notice.replaceChildren(
    `"${question.label}" 칸을 채우지 못했어요. 답을 복사해서 밝은 칸에 붙여 넣어 주세요.`,
    h('div', { className: 'actions' }, copy, button('sub', '다음으로', () => nav.next())),
  );
}

function renderDo(card: Omit<DoCard, 'step'>, nav: Nav) {
  // 등록하지 않은 장면은 새로고침하면 사라지므로 쓰는 단계로 돌려보낸다.
  if (card.requirement === 'opening' && !progress.checks.opening && !readField('message')) return goTo(progress.card - 1);

  // 이미 등록한 장면이 있어도, 새로 쓴 글이 입력 칸에 남아 있으면 아직 등록하지 않은 것이다.
  const isUnsent = () => card.requirement === 'opening' && readField('message') !== '';
  const isDone = () => (card.requirement ? Boolean(progress.checks[card.requirement]) && !isUnsent() : true);
  const status = h('div', { className: 'status', role: 'status' });
  const boxes = (card.confirms ?? []).map(() => h('input', { type: 'checkbox', onchange: () => refresh() }));
  const next = button('main', '', () => nav.next());

  const refresh = () => {
    const done = isDone();
    status.hidden = !card.requirement;
    status.classList.toggle('done', done);
    const text = done ? '✓ 완료했어요' : '아직 안 했어요';
    if (status.textContent !== text) status.textContent = text;
    next.textContent = nav.nextLabel ?? (progress.card === CARDS.length - 1 ? '다 했어요' : done ? '다음' : '나중에 할게요');
    next.disabled = boxes.some((box) => !box.checked);
  };

  show(
    nav.top,
    heading(card.title),
    h('p', {}, card.description),
    status,
    ...(card.confirms ?? []).map((text, index) => h('label', { className: 'confirm' }, boxes[index], text)),
    h('div', { className: 'actions' }, next),
    nav.foot,
  );
  refresh();
  onTick = refresh;
  spotlight.show(card.target);
}

const REQUIREMENT_NAMES: Record<Requirement, string> = {
  characterName: '캐릭터 이름',
  characterImage: '캐릭터 이미지',
  opening: '첫 장면',
  title: '제목',
  cover: '표지',
};

/** 다른 탭의 내용은 열어 봐야 알 수 있으므로, 완성됐다고 말하기 전에 필수 탭을 모두 확인한다. */
async function verifyAll(id: number): Promise<boolean> {
  const required: [TabName, FieldName][] = [['에피소드', 'message'], ['소개', 'shortDescription'], ['프롬프트', 'name']];
  for (const [tab, field] of required) {
    await openTab(tab);
    await waitFor(() => findField(field));
    if (id !== renderId) return false;
    refreshChecks();
  }
  return true;
}

async function renderDone(id: number) {
  show(heading('빠진 것이 없는지 확인하고 있어요'));
  if (!(await verifyAll(id))) return;
  const missing = (Object.keys(REQUIREMENT_NAMES) as Requirement[]).filter((key) => !progress.checks[key]);

  if (missing.length) {
    return show(
      heading('거의 다 왔어요'),
      h('p', {}, '발행하려면 아래 항목이 더 필요해요. 누르면 바로 이동해요.'),
      h('div', { className: 'examples list' }, ...missing.map((key) => button('', REQUIREMENT_NAMES[key], () => goTo(cardOf(key))))),
      h('div', { className: 'actions' }, button('sub', '닫기', () => update({ mode: 'browse' }))),
    );
  }

  progress = { ...progress, finishedAt: progress.finishedAt ?? Date.now() };
  if (currentPlot) void saveProgress(currentPlot, progress);
  const minutes = progress.startedAt ? Math.max(1, Math.round((progress.finishedAt! - progress.startedAt) / 60000)) : 0;
  show(
    heading('첫 플롯이 완성됐어요'),
    h('p', {}, `${minutes > 0 && minutes < 180 ? `${minutes}분 만에 만들었어요. ` : ''}마음에 들면 위쪽의 발행을 눌러 주세요. 이미 발행한 플롯이면 버튼 이름이 수정이에요. 플레이해 보고 아쉬운 점이 있으면 고칠 곳을 찾아드려요.`),
    h('div', { className: 'actions wide' }, button('sub', '문제 고치기', () => update({ mode: 'troubles' }))),
    h(
      'div',
      { className: 'actions' },
      button('sub', '닫기', () => update({ mode: 'browse' })),
      button('main', '세부 설정 고르기', () => update({ mode: 'extras' })),
    ),
  );
}

/** 필수 항목을 채우는 카드. 첫 장면은 글을 쓰는 카드부터 시작한다. */
function cardOf(key: Requirement): number {
  const field: Partial<Record<Requirement, FieldName>> = { characterName: 'characters.0.name', title: 'name', opening: 'message' };
  return CARDS.findIndex((card) => (card.kind === 'do' ? card.requirement === key : card.questions.some((question) => question.field === field[key])));
}

function renderMissing(tab: string) {
  show(
    heading('제타 화면을 읽지 못했어요'),
    h('p', {}, `${tab} 탭의 칸을 찾지 못했어요. 제타 화면이 바뀌었을 수 있어요. 지금까지 쓴 내용은 그대로 있어요.`),
    h(
      'div',
      { className: 'actions' },
      button('sub', '닫기', () => update({ mode: 'browse' })),
      button('main', '다시 시도', () => void render()),
    ),
  );
}

/** 추천에 쓸 답을 프롬프트 탭이 열려 있을 때 기억해 둔다. */
function remember() {
  if (!findField('characters.0.name')) return;
  answers = {
    name: readField('characters.0.name'),
    personality: readField('characters.0.description'),
    relation: readField('longDescription'),
  };
}

function refreshChecks() {
  remember();
  const checks = { ...progress.checks, ...readChecks() };
  if (JSON.stringify(checks) === JSON.stringify(progress.checks)) return;
  progress = { ...progress, checks };
  if (currentPlot) void saveProgress(currentPlot, progress);
  if (progress.mode === 'roadmap') void render();
  if (progress.mode === 'browse' && inProgress()) pill.textContent = `이어서 하기 · 필수 ${countDone()}/5`;
}

async function enter(id: string) {
  const [saved, experienced] = await Promise.all([loadProgress(id), isExperienced()]);
  await waitFor(() => findField('name'), 3000);
  if (plotId() !== id) return;
  const started = Object.values(readChecks()).some(Boolean);
  answers = { name: '', personality: '', relation: '' };
  remember();
  progress = saved ? { ...EMPTY, ...saved } : { ...EMPTY, mode: experienced || started ? 'browse' : 'ask' };
  document.documentElement.append(host);
  void render();
}

// 제타는 새로고침 없이 화면을 바꾸므로 주소와 화면을 주기적으로 확인한다.
setInterval(() => {
  const id = findTab('프롬프트') ? plotId() : null;
  if (id !== currentPlot) {
    currentPlot = id;
    renderId++;
    onTick = null;
    spotlight.hide();
    host.remove();
    if (id) void enter(id);
    return;
  }
  if (!id || !host.isConnected) return;
  refreshChecks();
  onTick?.();
  // 테스트 플레이는 오른쪽에서 열리므로 대화를 가리지 않게 왼쪽으로 비킨다.
  if (hole.hidden && !spotlight.dialogOpen) panel.dataset.corner = isTestPlaying() ? 'bottom-left' : 'bottom-right';
}, 500);
