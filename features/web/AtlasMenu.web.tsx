import React, { useState } from 'react';
import { Link, useLocalSearchParams, usePathname } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useStudentWorkspaceStore } from '@/store/useStudentWorkspaceStore';
import { sectionNames, tools } from './screenDirectory';

const destinations = [
  ['home', 'Overview', 'نظرة عامة', 'grid-outline'],
  ['explore', 'Discover opportunities', 'اكتشف الفرص', 'compass-outline'],
  ['learning', 'My learning', 'تعلّمي', 'book-outline'],
  ['profile', 'My profile', 'ملفي الشخصي', 'person-outline'],
] as const;

const parentPrimaryLinks = [
  ['/dashboard', '/(parent)/dashboard', 'Overview', 'نظرة عامة', 'grid-outline'],
  ['/parent-learning', '/(parent)/parent-learning', 'Learning & Study Plan', 'التعلّم وخطة الدراسة', 'book-outline'],
  ['/parent-career', '/(parent)/parent-career', 'Career & Opportunities', 'المسار والفرص المهنية', 'compass-outline'],
  ['/parent-applications', '/(parent)/parent-applications', 'Applications & CV', 'طلبات التقديم والسيرة', 'document-text-outline'],
] as const;

const parentToolSections = [
  {
    en: 'Skills & AI Insights',
    ar: 'المهارات ونشاط الذكاء',
    rows: [
      ['/parent-skills', '/(parent)/parent-skills', 'Skills & Endorsements', 'جواز المهارات والتزكيات'],
      ['/parent-activity', '/(parent)/parent-activity', 'AI Activity & Alerts', 'نشاط الذكاء والتنبيهات'],
    ],
  },
  {
    en: 'Controls & Governance',
    ar: 'الصلاحيات والموافقة',
    rows: [
      ['/parent-controls', '/(parent)/parent-controls', 'Guardian Controls', 'صلاحيات وإعدادات الوصي'],
      ['/consent', '/(parent)/consent', 'Consent Agreement', 'وثيقة الموافقة القانونية'],
      ['/team', '/team', 'Meet the team', 'تعرّف على الفريق'],
    ],
  },
] as const;

export function AtlasMenu({ ar, onNavigate }: { ar: boolean; onNavigate: () => void }) {
  const path = usePathname();
  const params = useLocalSearchParams<{ tab?: string }>();
  const activeTab = useStudentWorkspaceStore(s => s.activeTab);
  const [filter, setFilter] = useState('');
  const isParentPortal = path === '/dashboard' || path === '/consent' || path.startsWith('/parent-');

  if (isParentPortal) {
    const query = filter.trim().toLocaleLowerCase();
    return <>
      <nav className="atlas-primary-nav" aria-label={ar ? 'تنقل بوابة ولي الأمر' : 'Parent portal navigation'}>
        {parentPrimaryLinks.map(([webPath, href, en, label, icon]) => (
          <Link key={webPath} href={href as any} asChild>
            <a aria-current={path === webPath ? 'page' : undefined} onClick={onNavigate}>
              <Ionicons name={icon} size={20} aria-hidden color="currentColor" />
              {ar ? label : en}
            </a>
          </Link>
        ))}
      </nav>
      <label className="atlas-tool-search">
        <Ionicons name="search-outline" size={18} aria-hidden color="currentColor" />
        <input
          type="search"
          aria-label={ar ? 'ابحث في بوابة ولي الأمر' : 'Search parent portal'}
          placeholder={ar ? 'ابحث في بوابة ولي الأمر' : 'Search parent portal'}
          value={filter}
          onChange={event => setFilter(event.target.value)}
        />
      </label>
      <nav className="atlas-tools" aria-label={ar ? 'أقسام ولي الأمر' : 'Guardian sections'}>
        {parentToolSections.map(sec => {
          const rows = sec.rows.filter(([, , en, label]) =>
            !query || en.toLocaleLowerCase().includes(query) || label.toLocaleLowerCase().includes(query),
          );
          return rows.length > 0 && (
            <section key={sec.en}>
              <h2>{ar ? sec.ar : sec.en}</h2>
              {rows.map(([webPath, href, en, label]) => (
                <Link key={webPath} href={href as any} asChild>
                  <a aria-current={path === webPath ? 'page' : undefined} onClick={onNavigate}>
                    {ar ? label : en}
                  </a>
                </Link>
              ))}
            </section>
          );
        })}
      </nav>
      <div className="atlas-advisor">
        <Ionicons name="school-outline" size={24} aria-hidden color="currentColor" />
        <strong>{ar ? 'مساحة الطالب' : 'Student Workspace'}</strong>
        <p>{ar ? 'انتقل للعودة إلى واجهة الطالب الرئيسية.' : 'Switch back to the student career & learning workspace.'}</p>
        <Link href="/(app)" asChild>
          <a onClick={onNavigate}>{ar ? 'العودة إلى مساحة الطالب' : 'Back to Student Workspace'}</a>
        </Link>
      </div>
    </>;
  }

  const active = path === '/' ? params.tab ?? activeTab : path === '/profile' ? 'profile' : null;
  const matching = tools.filter(tool => tool.slice(1, 3).some(label => label.toLocaleLowerCase().includes(filter.trim().toLocaleLowerCase())));
  return <>
    <nav className="atlas-primary-nav" aria-label={ar ? 'التنقل الرئيسي' : 'Main navigation'}>
      {destinations.map(([tab, en, label, icon]) => <Link key={tab} href={{ pathname: '/(app)', params: { tab } }} asChild><a aria-current={active === tab ? 'page' : undefined} onClick={onNavigate}><Ionicons name={icon} size={20} aria-hidden color="currentColor" />{ar ? label : en}</a></Link>)}
    </nav>
    <label className="atlas-tool-search"><Ionicons name="search-outline" size={18} aria-hidden color="currentColor" /><input type="search" aria-label={ar ? 'ابحث عن أداة' : 'Find a tool'} placeholder={ar ? 'ابحث عن أداة' : 'Find a tool'} value={filter} onChange={event => setFilter(event.target.value)} /></label>
    <nav className="atlas-tools" aria-label={ar ? 'أدوات المساحة' : 'Workspace tools'}>
      {(Object.keys(sectionNames) as (keyof typeof sectionNames)[]).map(section => {
        const rows = matching.filter(row => row[3] === section);
        return rows.length > 0 && <section key={section}><h2>{sectionNames[section][ar ? 1 : 0]}</h2>{rows.map(([slug, en, label]) => <Link key={slug} href={(slug === 'team' ? '/team' : `/(app)/${slug}`) as any} asChild><a aria-current={path === `/${slug}` ? 'page' : undefined} onClick={onNavigate}>{ar ? label : en}</a></Link>)}</section>;
      })}
      {!matching.length && <p role="status">{ar ? 'لا توجد أدوات مطابقة.' : 'No matching tools.'}</p>}
      <section><h2>{ar ? 'ولي الأمر' : 'Guardian'}</h2><Link href="/(parent)/portal" asChild><a onClick={onNavigate}>{ar ? 'بوابة ولي الأمر' : 'Parent portal'}</a></Link></section>
    </nav>
    <div className="atlas-advisor"><Ionicons name="chatbubbles-outline" size={24} aria-hidden color="currentColor" /><strong>{ar ? 'لنخطّط لخطوتك القادمة' : 'Find your next step'}</strong><p>{ar ? 'ناقش أفكارك مع مستشارك المهني.' : 'Talk through your ideas with your career advisor.'}</p><Link href="/(app)/guidance" asChild><a onClick={onNavigate}>{ar ? 'افتح المستشار' : 'Open career advisor'}</a></Link></div>
  </>;
}
