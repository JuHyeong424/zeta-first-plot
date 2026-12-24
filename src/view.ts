type Child = Node | string | null | false;
type Props = Record<string, unknown>;

/** 유저가 쓴 글이 HTML로 해석되지 않도록 innerHTML 대신 요소를 직접 만든다. */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, ...children: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key.startsWith('on')) el.addEventListener(key.slice(2), value as EventListener);
    else if (key in el) (el as unknown as Props)[key] = value;
    else el.setAttribute(key, String(value));
  }
  el.append(...children.filter((child): child is Node | string => Boolean(child)));
  return el;
}

export const button = (className: string, text: string, onclick: () => void) => h('button', { type: 'button', className, onclick }, text);
