import type { Box } from './board-drag';

const SELECTED = 'sel';

export type RawPick = {
  tag: string;
  name: string;
  line: number;
  file: string | undefined;
  component: string | undefined;
  rect: { x: number; y: number; width: number; height: number };
  styles: Record<string, string>;
  ownText: boolean;
  parentWidth: number;
  classes: string;
};

export const itemEl = (doc: Document, id: string): HTMLElement | null => doc.querySelector<HTMLElement>(`[data-id="${id}"]`);

const hasOwnText = (el: Element): boolean => [...el.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.textContent!.trim() !== '');

const stylesOf = (el: Element): Record<string, string> => {
  const computed = el.ownerDocument.defaultView!.getComputedStyle(el);

  return Object.fromEntries(Array.from({ length: computed.length }, (_, i) => computed[i]).map((name) => [name, computed.getPropertyValue(name)]));
};

export function mark(doc: Document, el: Element | null) {
  doc.querySelector(`.${SELECTED}`)?.classList.remove(SELECTED);
  el?.classList.add(SELECTED);
}

export function place(doc: Document, id: string, box: Box) {
  Object.assign(itemEl(doc, id)?.style ?? {}, { left: `${box.x}px`, top: `${box.y}px`, width: `${box.w}px`, height: `${box.h}px` });
}

export function rawPick(el: HTMLElement): RawPick {
  const item = el.closest<HTMLElement>('.item');
  const box = el.getBoundingClientRect();
  const tag = el.tagName.toLowerCase();

  return {
    tag,
    name: el.dataset.name || item?.dataset.c || tag,
    line: Number(el.dataset.line || item?.dataset.line || 1),
    file: item?.dataset.file,
    component: item?.dataset.c,
    rect: { x: box.x, y: box.y, width: box.width, height: box.height },
    styles: stylesOf(el),
    ownText: hasOwnText(el),
    parentWidth: el.parentElement?.getBoundingClientRect().width ?? box.width,
    classes: el.getAttribute('class')?.replace(SELECTED, '').trim() ?? ''
  };
}

export function editText(el: HTMLElement, done: () => void): boolean {
  if (!hasOwnText(el)) {
    return false;
  }

  el.contentEditable = 'true';
  el.focus();
  el.ownerDocument.getSelection()?.selectAllChildren(el);
  const escape = (e: KeyboardEvent) => e.key === 'Escape' && el.blur();
  el.addEventListener('keydown', escape);
  el.addEventListener(
    'blur',
    () => {
      el.removeEventListener('keydown', escape);
      el.removeAttribute('contenteditable');
      done();
    },
    { once: true }
  );

  return true;
}
