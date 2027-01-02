import type { VerifiedOpportunityItem } from '@/services/homepageApi';

export function applicationLinkFor(item: VerifiedOpportunityItem | null): string | null {
  return item?.lifecycle_status === 'active' && item.application_url && /^https:\/\//i.test(item.application_url)
    ? item.application_url : null;
}

const categories = {
  competition: /hackathon|mlh_event|competition|مسابقة|هاكاثون/,
  internship: /internship|تدريب عملي/,
  scholarship: /scholarship|financial_aid|assistantship|منحة/,
  graduate: /graduate|برنامج خريجين/,
  job: /job|employment|وظيفة/,
  training: /training|apprenticeship|تلمذة/,
  research: /research|university/,
  events: /conference|career_fair/,
  community: /volunteer|entrepreneur/,
};
export function exploreKind(item: VerifiedOpportunityItem): string {
  const kind = [item.category, item.record_type].filter(Boolean).join(' ').toLowerCase();
  return Object.entries(categories).find(([, pattern]) => pattern.test(kind))?.[0] ?? (kind || 'other');
}

export function formatOpportunityCategoryLabel(
  item: VerifiedOpportunityItem,
  isRTL = false,
): string {
  const kind = exploreKind(item);
  if (kind === 'job') return isRTL ? 'وظيفة قطاع خاص' : 'Private-Sector Job';
  if (kind === 'graduate') return isRTL ? 'برنامج خريجين' : 'Graduate Programme';
  if (kind === 'internship') {
    return item.sample
      ? isRTL
        ? 'تدريب عملي (بيانات تجريبية)'
        : 'Internship (Sample data)'
      : isRTL
        ? 'تدريب عملي'
        : 'Internship';
  }
  if (kind === 'training') return isRTL ? 'تدريب وتلمذة مهنية' : 'Training & Apprenticeship';
  if (kind === 'competition') return isRTL ? 'مسابقة مهنية' : 'Competition';
  const raw = (item.category || item.record_type || '').replace(/_/g, ' ').trim();
  if (!raw) return isRTL ? 'فرصة مهنية' : 'Career Opportunity';
  return raw;
}

export function deduplicateOpportunities<T extends VerifiedOpportunityItem>(
  items: readonly T[],
): T[] {
  const seenIds = new Set<string>();
  const seenKeys = new Set<string>();
  const out: T[] = [];
  const norm = (s: string | undefined) =>
    (s ?? '')
      .toLowerCase()
      .replace(/[^a-z0-9\u0600-\u06ff]+/g, ' ')
      .trim();
  for (const item of items) {
    if (!item?.id || seenIds.has(item.id)) continue;
    const tKey = norm(item.title);
    const oKey = norm(item.organization || item.employer || item.provider);
    const combo = `${tKey}|${oKey}`;
    if (tKey && (seenKeys.has(combo) || seenKeys.has(tKey))) continue;
    seenIds.add(item.id);
    if (tKey) {
      seenKeys.add(combo);
      seenKeys.add(tKey);
    }
    out.push(item);
  }
  return out;
}
// Surface the strongest match in each category first; retain the server's ranking within each category.
export function diverseExplore(items: readonly VerifiedOpportunityItem[]): VerifiedOpportunityItem[] {
  const seen = new Set<string>(), first: VerifiedOpportunityItem[] = [], rest: VerifiedOpportunityItem[] = [];
  for(const item of items){const kind=exploreKind(item); (seen.has(kind)?rest:first).push(item); seen.add(kind);}
  return [...first,...rest];
}
export const extraExploreFilters = [
  ['nafis','Nafis programmes','برامج نافس'], ['training','Training & apprenticeships','التدريب والتلمذة'],
  ['research','Research & university','البحث والفرص الجامعية'], ['events','Fairs & conferences','المعارض والمؤتمرات'],
  ['community','Volunteering & entrepreneurship','التطوع وريادة الأعمال'],
] as const;

export interface HomeOpportunityFeed {
  readonly items: readonly VerifiedOpportunityItem[];
}

export function selectHomeOpportunityFeed(
  recommendations: readonly VerifiedOpportunityItem[],
): HomeOpportunityFeed {
  return {
    items: recommendations.slice(0, 5),
  };
}
