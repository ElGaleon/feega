const SEEN_FOR_MS = 1600;

export function pointerLook() {
  let x = $state(0);
  let y = $state(0);
  let at = $state(0);

  if (typeof window !== 'undefined') {
    window.addEventListener(
      'pointermove',
      (event) => {
        x = event.clientX;
        y = event.clientY;
        at = Date.now();
      },
      { passive: true }
    );
  }

  return {
    get x() {
      return x;
    },
    get y() {
      return y;
    },
    get at() {
      return at;
    },
    seenFor: SEEN_FOR_MS
  };
}

export const pointer = pointerLook();
