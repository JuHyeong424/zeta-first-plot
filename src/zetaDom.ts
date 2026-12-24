// 제타 화면 구조에 의존하는 코드는 모두 이 파일에 모은다.
// 제타가 화면을 바꾸면 여기만 고치면 된다.

export type TabName = '프롬프트' | '설정집' | '스타일' | '플러그인' | '에피소드' | '소개' | '설정';
export type FieldName = 'name' | 'longDescription' | 'characters.0.name' | 'characters.0.description' | 'message' | 'narrator' | 'shortDescription';
type Field = HTMLInputElement | HTMLTextAreaElement;

/** 발행에 꼭 필요한 다섯 가지 */
export type Requirement = 'characterName' | 'characterImage' | 'opening' | 'title' | 'cover';
/** relation은 필수는 아니지만 로드맵에 했는지 보여준다. */
export type Checks = Partial<Record<Requirement | 'relation', boolean>>;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function waitFor<T>(check: () => T, timeout = 4000): Promise<T> {
  const limit = Date.now() + timeout;
  while (!check() && Date.now() < limit) await wait(100);
  return check();
}

export function plotId(): string | null {
  return location.pathname.match(/\/plots\/([^/]+)\/edit/)?.[1] ?? null;
}

export function findField(name: FieldName): Field | null {
  return document.querySelector<Field>(`input[name="${name}"], textarea[name="${name}"]`);
}

/** 빈 지문 칸에는 제타가 별표 두 개를 미리 넣기도 해서, 별표만 있으면 빈 칸으로 본다. */
export function readField(name: FieldName): string {
  const value = findField(name)?.value ?? '';
  return /^\**$/.test(value.trim()) ? '' : value;
}

export function findTab(name: TabName): HTMLElement | null {
  const tabs = [...document.querySelectorAll<HTMLElement>('[role="tab"]')];
  // "설정"과 "설정집"을 구분해야 하므로 필수 표시(*)를 지우고 전체를 비교한다.
  return tabs.find((tab) => tab.textContent?.replace(/[*!\s]/g, '') === name) ?? null;
}

export async function openTab(name: TabName): Promise<boolean> {
  const tab = findTab(name);
  if (!tab) return false;
  if (tab.getAttribute('aria-selected') !== 'true') tab.click();
  return waitFor(() => findTab(name)?.getAttribute('aria-selected') === 'true');
}

function isOpen(name: TabName) {
  return findTab(name)?.getAttribute('aria-selected') === 'true';
}

/**
 * React가 관리하는 입력 칸은 value만 바꾸면 변경을 알아채지 못한다.
 * 브라우저 기본 setter로 값을 넣고 input 이벤트를 보내 직접 입력한 것처럼 알린다.
 */
export async function fillField(name: FieldName, value: string): Promise<boolean> {
  const field = await waitFor(() => findField(name));
  if (!field) return false;
  const proto = field instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  field.focus();
  Object.getOwnPropertyDescriptor(proto, 'value')!.set!.call(field, value);
  field.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: value }));
  field.dispatchEvent(new Event('change', { bubbles: true }));
  field.blur();
  await wait(200);
  return findField(name)?.value === value;
}

export function findUploadButton(label: '캐릭터 이미지' | '커버 이미지'): HTMLElement | null {
  return [...document.querySelectorAll('button')].find((button) => button.innerText.includes(label)) ?? null;
}

function hasImage(label: '캐릭터 이미지' | '커버 이미지'): boolean {
  const button = findUploadButton(label);
  if (button) return Number(button.innerText.match(/(\d+)\s*\/\s*\d+/)?.[1] ?? 0) > 0;
  // 최대 장수를 채워 추가 버튼이 사라진 경우
  return document.body.innerText.includes('이미지 편집');
}

/** 에피소드 입력 칸 뒤에 있는 버튼 중 마지막이 등록(↑) 버튼이다. */
export function findSendButton(): HTMLElement | null {
  const field = findField('message');
  for (let parent = field?.parentElement; field && parent && parent !== document.body; parent = parent.parentElement) {
    const after = [...parent.querySelectorAll('button')].filter(
      (button) => field.compareDocumentPosition(button) & Node.DOCUMENT_POSITION_FOLLOWING,
    );
    if (after.length > 0) return after[after.length - 1];
  }
  return null;
}

/** 글자가 들어 있는 버튼을 찾는다. */
export function findButton(text: string): HTMLElement | null {
  return [...document.querySelectorAll<HTMLElement>('button')].find((button) => button.innerText.includes(text) && button.offsetWidth > 0) ?? null;
}

/** 이름표 글자로 설정 하나를 감싼 상자를 찾는다. 작은 도움말(?) 버튼만 있는 안쪽 상자는 지나친다. */
export function findSetting(label: string): HTMLElement | null {
  const text = [...document.querySelectorAll<HTMLElement>('main *, body *')].find(
    (el) => el.childElementCount === 0 && el.textContent?.trim() === label && el.getClientRects().length > 0,
  );
  let box = text?.parentElement ?? null;
  const hasControl = (el: HTMLElement) => [...el.querySelectorAll<HTMLElement>('button, input')].some((control) => control.offsetWidth >= 36);
  while (box && !hasControl(box)) box = box.parentElement;
  return box && box !== document.body ? box : (text ?? null);
}

/** 내레이터 칸은 "고급 설정"이 접혀 있으면 화면에 없다. */
export async function revealField(name: FieldName): Promise<boolean> {
  if (name === 'narrator' && !findField(name)) {
    [...document.querySelectorAll('button')].find((button) => button.innerText.trim() === '고급 설정')?.click();
  }
  return Boolean(await waitFor(() => findField(name)));
}

export function findTestPlay(): HTMLElement | null {
  const candidates = [...document.querySelectorAll<HTMLElement>('button, [role="tab"]')];
  return candidates.find((el) => `${el.innerText} ${el.ariaLabel ?? ''}`.includes('테스트 플레이')) ?? null;
}

/** 지금 열린 탭에서 알 수 있는 것만 읽는다. 다른 탭의 칸은 화면에 없기 때문이다. */
/** 테스트 플레이 화면이 이미 열려 있는지 */
export const isTestPlaying = () => findTestPlay()?.getAttribute('aria-selected') === 'true';

export function readChecks(): Checks {
  if (isOpen('프롬프트') && findField('name')) {
    return {
      title: readField('name').trim() !== '',
      relation: readField('longDescription').trim() !== '',
      characterName: readField('characters.0.name').trim() !== '',
      characterImage: hasImage('캐릭터 이미지'),
    };
  }
  if (isOpen('에피소드') && findField('message')) {
    const count = document.body.innerText.match(/([\d,]+)\s*\/\s*1,500자/)?.[1];
    if (count === undefined) return {};
    // 제타의 글자 수에는 아직 등록하지 않은 입력 중인 글도 들어간다. 그만큼 빼야 등록된 장면만 센다.
    const draft = findField('message')?.value.length ?? 0;
    return { opening: Number(count.replace(/,/g, '')) - draft > 0 };
  }
  if (isOpen('소개') && document.querySelector('textarea[name="shortDescription"]')) {
    return { cover: hasImage('커버 이미지') };
  }
  return {};
}
