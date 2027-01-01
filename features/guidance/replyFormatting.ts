const MACHINE_API_URL_RE = /^https?:\/\/ec\.europa\.eu\/esco\/api\//i;

function friendlyLinkLabel(url: string, rawLabel?: string): string {
  const cleanedLabel = (rawLabel ?? '').trim();
  if (
    cleanedLabel &&
    !cleanedLabel.startsWith('http://') &&
    !cleanedLabel.startsWith('https://')
  ) {
    return cleanedLabel;
  }
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./i, '');
    if (host.includes('nafis.gov.ae')) return 'Official Nafis Portal (nafis.gov.ae)';
    if (host.includes('mohre.gov.ae')) return 'MOHRE Official Portal (mohre.gov.ae)';
    if (host.includes('icp.gov.ae')) return 'ICP Official Portal (icp.gov.ae)';
    if (host === 'u.ae' || host.endsWith('.u.ae')) return 'UAE Government Portal (u.ae)';
    if (host.includes('learn.microsoft.com')) return 'Microsoft Learn Module';
    const seg = parsed.pathname
      .split('/')
      .filter(Boolean)
      .pop()
      ?.replace(/[-_]+/g, ' ')
      .slice(0, 36);
    return seg ? `${host} · ${seg}` : host;
  } catch {
    return url;
  }
}

export function extractRealInlineLinks(
  rawLine: string,
): readonly { readonly label: string; readonly url: string }[] {
  const found: { label: string; url: string }[] = [];
  const seen = new Set<string>();

  const mdRe = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/gi;
  let match: RegExpExecArray | null;
  while ((match = mdRe.exec(rawLine)) !== null) {
    const label = match[1] ?? '';
    const url = (match[2] ?? '').replace(/[.,;:!?]+$/, '');
    if (!url || MACHINE_API_URL_RE.test(url) || seen.has(url)) continue;
    seen.add(url);
    found.push({ label: friendlyLinkLabel(url, label), url });
  }

  const strippedMd = rawLine.replace(mdRe, ' ');
  const bareRe = /https?:\/\/[^\s<>\])]+/gi;
  while ((match = bareRe.exec(strippedMd)) !== null) {
    const url = (match[0] ?? '').replace(/[.,;:!?]+$/, '');
    if (!url || MACHINE_API_URL_RE.test(url) || seen.has(url)) continue;
    seen.add(url);
    found.push({ label: friendlyLinkLabel(url), url });
  }

  return found;
}

export function replyLines(text: string) {
  return text
    .split(/\r?\n/)
    .map((raw) => raw.trim())
    .filter((line) => line.length > 0 && !/^[-*_]{3,}$/.test(line))
    .map((line) => {
      const links = extractRealInlineLinks(line);
      const heading = /^#{1,6}\s+/.test(line) || /^\*\*[^*]+\*\*:?$/.test(line);
      const bullet = /^[-*+]\s+/.test(line);
      const body = line
        .replace(/^#{1,6}\s+|^[-*+]\s+|^>\s?/, '')
        .replace(/\*\*(.+?)\*\*|__(.+?)__/g, (_, a, b) => a ?? b)
        .replace(/(?:^|(?<=\s))\*([^*\n]+?)\*(?=\s|[.,:;!?]|$)/g, '$1')
        .replace(/\[([^\]]+)\]\(https?:\/\/[^\s)]+\)/g, '$1')
        .replace(/https?:\/\/ec\.europa\.eu\/esco\/api\/[^\s<>\])]+/gi, '')
        .replace(/\s{2,}/g, ' ')
        .trim();
      return {
        heading,
        bullet,
        body,
        links,
        rtl: /^[^\p{L}]*\p{Script=Arabic}/u.test(body),
      };
    })
    .filter((item) => item.body.length > 0 || item.links.length > 0);
}
