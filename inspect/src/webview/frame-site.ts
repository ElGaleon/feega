type Experiment = { oopif: boolean; panelHost: string };

const LOOPBACK_PAIR: Record<string, string> = { '127.0.0.1': 'localhost', localhost: '127.0.0.1' };

export function framesBase(preview: string, { oopif, panelHost }: Experiment): string {
  if (!oopif || !URL.canParse(preview) || !(panelHost in LOOPBACK_PAIR)) {
    return preview;
  }
  const url = new URL(preview);
  if (!(url.hostname in LOOPBACK_PAIR)) {
    return preview;
  }
  url.hostname = LOOPBACK_PAIR[panelHost];

  return url.href;
}
