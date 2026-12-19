export const LinkKind = {
  Internal: 'internal',
  External: 'external',
  Ignore: 'ignore'
};

const HTTP_PROTOCOLS = new Set(['http:', 'https:']);

export function classifyLink(href, baseUrl, allowedOrigins = []) {
  if (!href) {
    return { kind: LinkKind.Ignore, url: null };
  }

  let target;
  let base;
  try {
    base = new URL(baseUrl);
    target = new URL(href, base);
  } catch {
    return { kind: LinkKind.Ignore, url: null };
  }

  if (!HTTP_PROTOCOLS.has(target.protocol)) {
    return { kind: LinkKind.Ignore, url: null };
  }

  if (target.origin === base.origin || allowedOrigins.includes(target.origin)) {
    return { kind: LinkKind.Internal, url: target.href };
  }

  return { kind: LinkKind.External, url: target.href };
}
