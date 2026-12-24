type Corner = 'bottom-right' | 'top-right' | 'bottom-left' | 'top-left';
const CORNERS: Corner[] = ['bottom-right', 'top-right', 'bottom-left', 'top-left'];
export const HOST_ID = 'zeta-first-plot';
const GAP = 16;
const PADDING = 8;
const MIN_WIDTH = 240;

/**
 * 화면을 어둡게 하고 대상만 밝게 남긴다.
 * 막은 클릭을 막지 않으므로 유저는 언제든 제타 화면을 직접 쓸 수 있다.
 */
export class Spotlight {
  private getTarget: (() => HTMLElement | null) | null = null;
  private frame = 0;
  /** 제타의 창이 대상 위에 열려 있는지 */
  dialogOpen = false;

  constructor(
    private readonly hole: HTMLElement,
    private readonly panel: HTMLElement,
  ) {}

  show(getTarget: () => HTMLElement | null) {
    this.getTarget = getTarget;
    const target = getTarget();
    if (target) scrollToTarget(target);
    if (!this.frame) this.track();
  }

  hide() {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.getTarget = null;
    this.hole.hidden = true;
    this.hole.classList.remove('filled');
    this.panel.dataset.corner = 'bottom-right';
    this.makeRoom(null);
  }

  // 스크롤, 창 크기, 제타의 다시 그리기로 위치가 바뀌므로 매 프레임 따라간다.
  private track = () => {
    this.frame = requestAnimationFrame(this.track);
    const target = this.getTarget?.();
    const rect = target?.getBoundingClientRect();
    const dialog = target ? findDialog(target) : null;
    this.makeRoom(dialog);
    const visible = target && rect && rect.width > 0 && !dialog && !isCovered(target, rect);
    this.hole.hidden = !visible;
    if (!visible) return;
    this.hole.style.transform = `translate(${rect.left - PADDING}px, ${rect.top - PADDING}px)`;
    this.hole.style.width = `${rect.width + PADDING * 2}px`;
    this.hole.style.height = `${rect.height + PADDING * 2}px`;
    this.avoid(rect);
  };

  /** 제타의 창이 열리면 창 옆 빈자리에 맞춰 패널을 줄인다. 자리가 없으면 창이 닫힐 때까지 숨긴다. */
  private makeRoom(dialog: HTMLElement | null) {
    this.dialogOpen = Boolean(dialog);
    const free = dialog ? document.documentElement.clientWidth - contentRight(dialog) - GAP - PADDING : Infinity;
    this.panel.style.maxWidth = dialog && free >= MIN_WIDTH ? `${free}px` : '';
    this.panel.style.visibility = free < MIN_WIDTH ? 'hidden' : '';
    if (dialog) this.panel.dataset.corner = 'bottom-right';
  }

  /** 패널이 대상을 가리면 가장 덜 가리는 모서리로 옮긴다. */
  private avoid(target: DOMRect) {
    const { offsetWidth: width, offsetHeight: height } = this.panel;
    const overlap = (corner: Corner) => {
      const left = corner.endsWith('right') ? innerWidth - width - GAP : GAP;
      const top = corner.startsWith('bottom') ? innerHeight - height - GAP : GAP;
      const x = Math.min(left + width, target.right) - Math.max(left, target.left);
      const y = Math.min(top + height, target.bottom) - Math.max(top, target.top);
      return Math.max(0, x) * Math.max(0, y);
    };
    const current = (this.panel.dataset.corner ?? 'bottom-right') as Corner;
    if (overlap(current) === 0) return;
    const best = CORNERS.reduce((a, b) => (overlap(b) < overlap(a) ? b : a));
    if (overlap(best) < overlap(current)) this.panel.dataset.corner = best;
  }
}

/**
 * 대상을 덮고 있는 제타의 창을 찾는다. 제타의 창에는 role이 없어서 화면 전체를 덮는 고정 요소인지로 판단한다.
 * 창이 열리면 대상이 화면 밖으로 밀리기도 하므로 대상의 위치 대신 화면 한가운데를 확인한다.
 */
function findDialog(target: HTMLElement): HTMLElement | null {
  const center = document.elementsFromPoint(innerWidth / 2, innerHeight / 2).find((el) => el.id !== HOST_ID);
  for (let el = center ?? null; el; el = el.parentElement) {
    if (el.contains(target)) return null;
    const { width, height } = el.getBoundingClientRect();
    if (getComputedStyle(el).position === 'fixed' && width >= innerWidth * 0.9 && height >= innerHeight * 0.9) return el as HTMLElement;
  }
  return null;
}

/** 배경을 뺀 창 내용의 오른쪽 끝 */
function contentRight(dialog: HTMLElement): number {
  let right = innerWidth / 2;
  let el = document.elementsFromPoint(innerWidth / 2, innerHeight / 2).find((item) => dialog.contains(item)) ?? null;
  for (; el && el !== dialog; el = el.parentElement) {
    const rect = el.getBoundingClientRect();
    if (rect.width < innerWidth * 0.9) right = Math.max(right, rect.right);
  }
  return right;
}

/** 작은 메뉴처럼 화면 전체를 덮지 않는 요소가 대상을 가리는지, 화면에 보이는 부분의 가운데로 확인한다. */
function isCovered(target: HTMLElement, rect: DOMRect): boolean {
  const middle = (from: number, to: number, limit: number) => (Math.max(0, from) + Math.min(limit, to)) / 2;
  if (rect.bottom <= 0 || rect.top >= innerHeight) return true;
  const top = document.elementFromPoint(middle(rect.left, rect.right, innerWidth), middle(rect.top, rect.bottom, innerHeight));
  if (!top || top.id === HOST_ID) return false;
  return !target.contains(top) && !top.contains(target);
}

function scrollToTarget(target: HTMLElement) {
  // 위쪽에 고정된 탭 메뉴에 가리지 않도록 여백을 두고 스크롤한다.
  const before = target.style.scrollMarginTop;
  target.style.scrollMarginTop = '180px';
  target.scrollIntoView({ block: 'start' });
  target.style.scrollMarginTop = before;
}
