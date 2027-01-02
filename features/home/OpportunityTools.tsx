import { useEffect, useState } from 'react';
import { AppState, Linking, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { AppText, FilterChip, SecondaryButton } from '@/components/ui';
import { useAppLocale } from '@/hooks/useAppLocale';
import { apiClient } from '@/services/apiClient';
import { homepageApi, isScholarshipOpportunity } from '@/services/homepageApi';
import { useStudentWorkspaceStore } from '@/store/useStudentWorkspaceStore';

import { profileRecommendationKey } from '@/services/profileEditing';
import { forEducation } from './educationFit';

export function OpportunityWatch() {
  const { isRTL } = useAppLocale();
  const owner = useStudentWorkspaceStore((s) => s.ownerUid);
  const level = useStudentWorkspaceStore(s => s.profile?.education_level);
  const [watch, setWatch] = useState(false);
  const [active, setActive] = useState(AppState.currentState === 'active');
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) =>
      setActive(state === 'active'),
    );
    return () => sub.remove();
  }, []);
  const result = useQuery({
    queryKey: ['watch-matches', owner],
    queryFn: () => homepageApi.listRecommendedOpportunities(5),
    enabled: !!owner && active && watch,
    refetchInterval: watch && active ? 60000 : false,
  });
  return (
    <View style={{ gap: 8 }}>
      <SecondaryButton
        label={
          watch
            ? isRTL
              ? 'إيقاف متابعة الفرص'
              : 'Stop watching matches'
            : isRTL
              ? 'متابعة آخر الفرص'
              : 'Watch latest matches'
        }
        onPress={() => setWatch(!watch)}
      />
      {watch && (
        <>
          <AppText>
            {isRTL
              ? 'تُحدّث فرصك كل دقيقة أثناء عرض هذه الشاشة.'
              : 'Your matched feed refreshes every minute while this screen is open.'}
          </AppText>
          {result.error && (
            <AppText accessibilityRole="alert">{result.error.message}</AppText>
          )}
          {forEducation(result.data?.results ?? [],level).filter((o) => !isScholarshipOpportunity(o)).map((o) => (
            <AppText key={o.id}>{o.title}</AppText>
          ))}
          {result.data && forEducation(result.data.results,level).filter((o) => !isScholarshipOpportunity(o)).length === 0 && (
            <AppText>
              {isRTL ? 'لا توجد مطابقات حالياً.' : 'No current matches.'}
            </AppText>
          )}
        </>
      )}
    </View>
  );
}

type Programme = {
  id: string;
  title: string;
  employer?: string;
  description?: string;
  status: string;
  verification_status?: string;
  source_retrieval_status?: string;
  source_url?: string;
  application_url?: string;
  deadline?: string;
};

function isOfficialNafisRecord(p: Programme): boolean {
  return /\bnafis\b|نافس/i.test(
    [p.title, p.employer, p.description, p.source_url].filter(Boolean).join(' '),
  );
}

export function NafisProgrammes({compact=false,search='',onSeeAll}:{compact?:boolean;search?:string;onSeeAll?:()=>void} = {}) {
  const { isRTL } = useAppLocale();
  const owner = useStudentWorkspaceStore((s) => s.ownerUid);
  const profileKey = useStudentWorkspaceStore(s => s.profile ? profileRecommendationKey({...s.profile}) : '');
  const result = useQuery({
    queryKey: ['nafis-programmes', owner, profileKey],
    queryFn: () =>
      apiClient.request<{ opportunities: Programme[] }>(
        '/api/v1/nafis-navigator/opportunities',
      ),
    enabled: !!owner,
  });
  const [linkError, setLinkError] = useState(false);
  const matches = result.data?.opportunities.filter(
    (p) =>
      ['active', 'recurring'].includes(p.status) &&
      p.verification_status === 'verified' &&
      p.source_retrieval_status === 'success' &&
      isOfficialNafisRecord(p) &&
      !/\bscholarship\b|منحة/i.test(p.title) &&
      p.title.toLowerCase().includes(search.trim().toLowerCase()),
  );
  return (
    <View style={{ gap: 8 }}>
      <AppText variant="subtitle" weight="700">
        {isRTL ? 'برامج نافس' : 'Nafis Programmes'}
      </AppText>
      {result.isPending && (
        <AppText>{isRTL ? 'جارٍ التحميل…' : 'Loading…'}</AppText>
      )}
      {result.error && (
        <>
          <AppText accessibilityRole="alert">{result.error.message}</AppText>
          <SecondaryButton
            label={isRTL ? 'إعادة المحاولة' : 'Retry'}
            onPress={() => void result.refetch()}
          />
        </>
      )}
      {matches?.length === 0 && (
        <AppText>
          {isRTL
            ? 'لا تتوفر برامج موثقة حالياً.'
            : 'No verified programmes are currently listed.'}
        </AppText>
      )}
      {linkError && <AppText accessibilityRole="alert">{isRTL?'تعذّر فتح الرابط الرسمي.':'Could not open the official application link.'}</AppText>}
      {compact && !!matches?.length && onSeeAll && <SecondaryButton compact label={isRTL?'عرض برامج نافس':'Browse Nafis programmes'} onPress={onSeeAll}/>}
      {(compact ? matches?.slice(0,1) : matches)?.map((p) => (
        <View key={p.id} style={{ gap: 4 }}>
          <AppText weight="700">{p.title}</AppText>
          <AppText>
            {p.status === 'active'
              ? isRTL
                ? 'نشط'
                : 'Active'
              : isRTL
                ? 'برنامج دوري، تحقق من مواعيد التقديم'
                : 'Recurring programme; check the application window'}
          </AppText>
          {p.source_url?.startsWith('https://') && <SecondaryButton compact label={isRTL?'عرض المصدر الرسمي':'View official source'} onPress={()=>void Linking.openURL(p.source_url!).catch(()=>setLinkError(true))}/>}
          {p.status === 'active' &&
            p.application_url?.startsWith('https://') && (
              <SecondaryButton
                label={
                  isRTL ? 'فتح طلب التقديم الرسمي' : 'Open official application'
                }
                onPress={() =>
                  void Linking.openURL(p.application_url!).catch(() => setLinkError(true))
                }
              />
            )}
        </View>
      ))}
    </View>
  );
}

const UAE_PRIVATE_SECTORS = [
  {
    id: 'banking',
    titleEn: '1. Banking, Finance & Insurance',
    titleAr: '1. المصارف والمالية والتأمين',
    summaryEn:
      'Private banks and financial institutions are among the largest private employers of UAE nationals with strong career progression.',
    summaryAr:
      'تُعد البنوك والمؤسسات المالية الخاصة من أكبر جهات توظيف المواطنين في القطاع الخاص مع مسارات ترقّي قوية.',
    rolesEn:
      'Relationship Manager, Compliance & Risk Analyst, Retail Branch Officer, Internal Auditor, Investment Associate',
    rolesAr:
      'مدير علاقات عملاء، محلل امتثال ومخاطر، موظف فرع تجزئة، مدقق داخلي، محلل استثمار',
    employers: [
      ['First Abu Dhabi Bank (FAB)', 'https://www.bankfab.com/en-ae/careers'],
      ['Mashreq', 'https://www.mashreq.com/en/uae/careers/'],
      ['Commercial Bank of Dubai (CBD)', 'https://www.cbd.ae/general/careers'],
      ['Zurich', 'https://www.zurich.ae/en/about-zurich/careers'],
      ['Standard Chartered', 'https://www.sc.com/en/careers/'],
    ],
  },
  {
    id: 'retail',
    titleEn: '2. Retail, Luxury & E-Commerce',
    titleAr: '2. التجزئة والسلع الفاخرة والتجارة الإلكترونية',
    summaryEn:
      'Large family conglomerates and international luxury houses actively recruit Emiratis for headquarters and high-end clienteling.',
    summaryAr:
      'تستقطب مجموعات التجزئة الكبرى ودور الأزياء العالمية الكوادر الإماراتية في المكاتب الرئيسية وتجربة العملاء.',
    rolesEn:
      'Luxury Fashion Consultant, Store Manager, Merchandising & Buying Coordinator, E-Commerce Operations, Brand Marketing Executive',
    rolesAr:
      'مستشار أزياء فاخرة، مدير متجر، منسق مشتريات وعرض تجاري، عمليات التجارة الإلكترونية، تنفيذي تسويق علامات تجارية',
    employers: [
      ['Al-Futtaim Group', 'https://www.alfuttaim.com/careers/'],
      ['Majid Al Futtaim', 'https://www.majidalfuttaim.com/en/careers'],
      ['Chalhoub Group', 'https://www.chalhoubgroup.com/careers/'],
      ['Apparel Group', 'https://apparelglobal.com/en/careers/'],
      ['Landmark Group', 'https://careers.landmarkgroup.com/'],
    ],
  },
  {
    id: 'tech',
    titleEn: '3. Technology, Telecom & AI',
    titleAr: '3. التكنولوجيا والاتصالات والذكاء الاصطناعي',
    summaryEn:
      'Driven by UAE digital transformation, private tech firms and system integrators heavily recruit Emirati graduates and specialists.',
    summaryAr:
      'توظف شركات التقنية والاتصالات وتكامل الأنظمة الكفاءات الإماراتية في تخصصات الذكاء الاصطناعي والسحابة والأمن السيبراني.',
    rolesEn:
      'Cybersecurity Analyst, Cloud Solutions Specialist, Data Analyst, IT Project Coordinator, AI / Automation Consultant',
    rolesAr:
      'محلل أمن سيبراني، أخصائي حلول سحابية، محلل بيانات، منسق مشاريع تقنية المعلومات، مستشار ذكاء اصطناعي وأتمتة',
    employers: [
      ['G42', 'https://www.g42.ai/careers'],
      ['e& (Etisalat)', 'https://www.eand.com/en/careers.html'],
      ['du', 'https://www.du.ae/about-us/careers'],
      ['Microsoft UAE', 'https://careers.microsoft.com/'],
      ['SAP', 'https://jobs.sap.com/'],
      ['Accenture', 'https://www.accenture.com/ae-en/careers'],
      ['NTT DATA', 'https://careers.services.global.ntt/global/en'],
    ],
  },
  {
    id: 'aviation',
    titleEn: '4. Aviation, Logistics & Supply Chain',
    titleAr: '4. الطيران والخدمات اللوجستية وسلاسل الإمداد',
    summaryEn:
      'Private aviation services, freight forwarders, and port operators offer steady, structured UAE career tracks.',
    summaryAr:
      'توفر شركات خدمات الطيران والشحن السريع وتشغيل الموانئ مسارات مهنية مستقرة ومنظمة.',
    rolesEn:
      'Supply Chain Coordinator, Logistics Operations Supervisor, Customer Experience Officer, Aviation Ground Operations, Procurement Specialist',
    rolesAr:
      'منسق سلاسل إمداد، مشرف عمليات لوجستية، مسؤول تجربة المتعاملين، عمليات الطيران الأرضية، أخصائي مشتريات',
    employers: [
      ['dnata', 'https://www.dnata.com/en/careers'],
      ['Aramex', 'https://www.aramex.com/ae/en/careers'],
      ['DHL', 'https://careers.dhl.com/'],
      ['DP World', 'https://www.dpworld.com/careers'],
      ['FedEx', 'https://careers.fedex.com/'],
    ],
  },
  {
    id: 'hospitality',
    titleEn: '5. Hospitality, Tourism & Real Estate',
    titleAr: '5. الضيافة والسياحة والعقارات',
    summaryEn:
      'Expansion in luxury tourism and property development creates continuous demand across corporate offices, sales, and hotel management.',
    summaryAr:
      'يتيح التوسع في السياحة الفاخرة والتطوير العقاري فرصاً مستمرة في المبيعات العقارية وإدارة الضيافة والفعاليات.',
    rolesEn:
      'Property Consultant, Guest Relations Supervisor, Hotel Operations Manager, Events & PR Coordinator, Facilities Coordinator',
    rolesAr:
      'مستشار عقاري، مشرف علاقات الضيوف، مدير عمليات فندقية، منسق فعاليات وعلاقات عامة، منسق مرافق',
    employers: [
      ['Emaar', 'https://www.emaar.com/en/careers/'],
      ['Aldar', 'https://www.aldar.com/en/careers'],
      ['Damac', 'https://careers.damacproperties.com/'],
      ['Rotana Hotels', 'https://www.rotanacareers.com/'],
      ['Marriott International', 'https://careers.marriott.com/'],
      ['Jumeirah Group', 'https://www.jumeirah.com/en/jumeirah-group/careers'],
    ],
  },
  {
    id: 'hr',
    titleEn: '6. Human Resources, Admin & Corporate Support',
    titleAr: '6. الموارد البشرية والإدارة والدعم المؤسسي',
    summaryEn:
      'Across every UAE private sector, medium-to-large companies (50+ employees) hire Emiratis for talent acquisition, operations, and MoHRE compliance.',
    summaryAr:
      'توظف شركات القطاع الخاص المتوسطة والكبيرة (50 موظفاً فأكثر) المواطنين في التوطين والموارد البشرية والعلاقات الحكومية والإدارة.',
    rolesEn:
      'Emiratisation Specialist, HR Business Partner, Government Relations Officer (PRO), Executive Assistant, Office Manager',
    rolesAr:
      'أخصائي توطين، شريك أعمال موارد بشرية، مسؤول علاقات حكومية (PRO)، مساعد تنفيذي، مدير مكتب',
    employers: [
      ['Nafis Private-Sector Portal', 'https://nafis.gov.ae/'],
      ['MoHRE Emiratisation Info', 'https://www.mohre.gov.ae/'],
    ],
  },
] as const;

export function PrivateSectorJobsDirectory({
  onBrowseExplore,
}: {
  readonly onBrowseExplore?: () => void;
} = {}) {
  const { isRTL, rowDirection, textAlignStart } = useAppLocale();
  const [selectedSector, setSelectedSector] = useState<string>('all');
  const [linkError, setLinkError] = useState(false);

  const visibleSectors =
    selectedSector === 'all'
      ? UAE_PRIVATE_SECTORS
      : UAE_PRIVATE_SECTORS.filter((s) => s.id === selectedSector);

  return (
    <View style={{ gap: 12 }}>
      <AppText variant="subtitle" weight="700" style={{ textAlign: textAlignStart }}>
        {isRTL
          ? 'قطاعات وجهات التوظيف في القطاع الخاص الإماراتي'
          : 'UAE Private-Sector Jobs & Major Employers'}
      </AppText>
      <AppText variant="caption" muted style={{ textAlign: textAlignStart }}>
        {isRTL
          ? 'اختر القطاع لاستعراض المسميات الوظيفية الشائعة وروابط التوظيف الرسمية لكبرى شركات القطاع الخاص.'
          : 'Select a sector to explore common roles and official career portals across leading UAE private employers.'}
      </AppText>

      <View style={{ flexDirection: rowDirection, flexWrap: 'wrap', gap: 6 }}>
        <FilterChip
          label={isRTL ? 'جميع القطاعات (6)' : 'All 6 Sectors'}
          selected={selectedSector === 'all'}
          onPress={() => setSelectedSector('all')}
        />
        {UAE_PRIVATE_SECTORS.map((sec) => (
          <FilterChip
            key={sec.id}
            label={(isRTL ? sec.titleAr : sec.titleEn).replace(/^\d+\.\s*/, '')}
            selected={selectedSector === sec.id}
            onPress={() => setSelectedSector(sec.id)}
          />
        ))}
      </View>

      {linkError ? (
        <AppText accessibilityRole="alert">
          {isRTL ? 'تعذّر فتح الرابط الرسمي.' : 'Could not open the official link.'}
        </AppText>
      ) : null}

      {visibleSectors.map((sec) => (
        <View
          key={sec.id}
          style={{
            gap: 6,
            paddingTop: 10,
            borderTopWidth: 1,
            borderTopColor: '#E2E8F0',
          }}>
          <AppText weight="700" style={{ textAlign: textAlignStart }}>
            {isRTL ? sec.titleAr : sec.titleEn}
          </AppText>
          <AppText variant="caption" muted style={{ textAlign: textAlignStart }}>
            {isRTL ? sec.summaryAr : sec.summaryEn}
          </AppText>
          <AppText variant="caption" style={{ textAlign: textAlignStart }}>
            <AppText variant="caption" weight="700">
              {isRTL ? 'الأدوار الشائعة: ' : 'Common Roles: '}
            </AppText>
            {isRTL ? sec.rolesAr : sec.rolesEn}
          </AppText>
          <View style={{ flexDirection: rowDirection, flexWrap: 'wrap', gap: 6, marginTop: 2 }}>
            {sec.employers.map(([empName, empUrl]) => (
              <SecondaryButton
                key={empName}
                compact
                icon="open-outline"
                label={empName}
                onPress={() =>
                  void Linking.openURL(empUrl).catch(() => setLinkError(true))
                }
              />
            ))}
          </View>
        </View>
      ))}

      {onBrowseExplore ? (
        <SecondaryButton
          compact
          icon="briefcase-outline"
          label={
            isRTL
              ? 'استعراض جميع وظائف القطاع الخاص في الاستكشاف'
              : 'Browse all Private-Sector Jobs in Explore'
          }
          onPress={onBrowseExplore}
        />
      ) : null}
    </View>
  );
}
