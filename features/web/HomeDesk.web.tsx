import React from 'react';
import { Link } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/features';
import { useAppLocale } from '@/hooks/useAppLocale';
import { useStudentWorkspaceStore } from '@/store/useStudentWorkspaceStore';
import { learningApi } from '@/services/learningApi';
import { forEducation } from '@/features/home/educationFit';
import {
  deduplicateOpportunities,
  exploreKind,
  formatOpportunityCategoryLabel,
} from '@/features/home/opportunityFeed';
import {
  isOpportunityVerified,
  isSampleOpportunity,
  isScholarshipOpportunity,
} from '@/services/homepageApi';
import { overviewRoute } from '@/features/learning/lessonNavigation';

import { CompassRings } from './CompassRings.web';
import { useNavigatorMatches } from './useNavigatorMatches.web';
import { mergeMatches } from './navigatorMatches';

export function HomeDesk() {
  const { isRTL: ar } = useAppLocale();
  const { session } = useAuth();
  const state = useStudentWorkspaceStore();
  const owned = state.ownerUid === session?.uid;
  const profile = owned ? state.profile : null;
  const navigator = useNavigatorMatches(owned ? session?.uid : undefined, profile);
  const feed = owned
    ? forEducation(state.recommendedOpportunities, profile?.education_level).filter(
        (i) => !isScholarshipOpportunity(i),
      )
    : [];
  const navClean = navigator.items.filter((i) => !isScholarshipOpportunity(i));
  const privateJobs = feed.filter((i) => exploreKind(i) === 'job');
  const opportunities = deduplicateOpportunities(
    mergeMatches(
      privateJobs.slice(0, 2),
      feed.slice(0, 1),
      navClean.filter((i) => i.nafis).slice(0, 1),
      feed,
      navClean,
    ),
  ).slice(0, 3);
  const journeys = useQuery({ queryKey: ['study-journeys', session?.uid ?? ''], queryFn: learningApi.list, enabled: !!session?.uid });
  const current = journeys.data?.journeys.find(item => !item.course_progress?.is_complete);
  const c = (en: string, arabic: string) => ar ? arabic : en;
  const goal = profile?.preferred_roles?.[0] || profile?.career_interests?.[0];
  const refresh = () => { void navigator.query.refetch(); if (session?.uid) void state.refreshDashboard(session.uid, c('Unable to refresh. Try again.', 'تعذّر التحديث. حاول مجددًا.')); };
  const count = current?.course_progress;
  const progress = count?.total_lessons ? Math.round(count.completed_lessons / count.total_lessons * 100) : 0;
  return <div className="atlas-dashboard">
    <section className="atlas-hero-exec">
      <CompassRings className="atlas-hero-rings" />
      <div style={{ position: 'relative', zIndex: 1 }}>
        <p className="atlas-hero-kicker"><i aria-hidden="true" />{c('Executive overview', 'نظرة عامة')}</p>
        <h2>{c('Welcome back', 'مرحباً بعودتك')}{profile?.full_name ? `, ${profile.full_name.split(/\s+/)[0]}` : ''}.</h2>
        <p className="atlas-hero-lead">{goal ? c(`Here is where your career plan in ${goal} stands today, and the UAE private-sector employers that fit you best.`, `هنا ترين أين وصلت خطتك المهنية في ${goal} اليوم، وأنسب جهات العمل في القطاع الخاص الإماراتي لكِ.`) : c('Discover UAE private-sector career tracks that fit you, and build the verified skills to get there.', 'اكتشفي مسارات القطاع الخاص الإماراتي التي تناسبك، وطوّري المهارات الموثّقة للوصول إليها.')}</p>
        <div className="atlas-hero-ctas">
          <Link href={{ pathname: '/(app)', params: { tab: 'explore' } }} asChild><a className="atlas-cta-gold">{c('Explore private-sector jobs', 'استكشف وظائف القطاع الخاص')}<Ionicons name={ar ? 'arrow-back' : 'arrow-forward'} size={16} color="currentColor" aria-hidden /></a></Link>
          <Link href="/(app)/guidance" asChild><a className="atlas-cta-ghost">{c('Talk to career advisor', 'تحدّث مع المستشار المهني')}</a></Link>
          <Link href={'/team' as any} asChild><a className="atlas-cta-ghost">{c('Meet the team', 'تعرّف على الفريق')}</a></Link>
        </div>
      </div>
      <div className="atlas-hero-next">
        <small><Ionicons name="sparkles-outline" size={14} color="#EAD2A4" aria-hidden />{c('Recommended next step', 'الخطوة المقترحة التالية')}</small>
        <strong>{current ? current.career_goal : c('Explore verified UAE private-sector roles', 'استكشف وظائف القطاع الخاص الموثّقة')}</strong>
        <span>{current ? c(`${count?.completed_lessons ?? 0} of ${count?.total_lessons ?? 0} lessons completed`, `${count?.completed_lessons ?? 0} من ${count?.total_lessons ?? 0} دروس مكتملة`) : c('6 priority MoHRE & Nafis sectors ready to browse', '6 قطاعات ذات أولوية جاهزة للتصفّح')}</span>
      </div>
    </section>
    <div className="atlas-dashboard-grid"><div className="atlas-main-column">
      <section className="atlas-learning-next"><div className="atlas-section-heading"><h2>{c('Keep your momentum', 'واصل تقدّمك')}</h2><Link href={{ pathname: '/(app)', params: { tab: 'learning' } }} asChild><a>{c('My learning', 'تعلّمي')}</a></Link></div>
        {journeys.isPending ? <p role="status">{c('Loading your learning plan…', 'جارٍ تحميل خطتك…')}</p> : journeys.isError ? <div role="alert"><p>{c('Your learning plan could not be loaded.', 'تعذّر تحميل خطتك.')}</p><button className="desk-action" onClick={() => void journeys.refetch()}>{c('Try again', 'حاول مجددًا')}</button></div> : current ? <div className="atlas-course-next"><span className="atlas-course-icon"><Ionicons name="book-outline" size={32} aria-hidden color="currentColor" /></span><div><h3>{current.career_goal}</h3><p>{c(`${count?.completed_lessons ?? 0} of ${count?.total_lessons ?? 0} lessons completed`, `${count?.completed_lessons ?? 0} من ${count?.total_lessons ?? 0} دروس مكتملة`)}</p><progress max={100} value={progress} aria-label={c('Course progress', 'تقدّم الدورة')} /></div><Link href={overviewRoute(current.journey_id)} asChild><a className="desk-action solid">{c('Continue learning', 'تابع التعلّم')}</a></Link></div> : <div className="atlas-empty"><h3>{c('A little learning, every week.', 'قليل من التعلّم، كل أسبوع.')}</h3><p>{c('Build a plan around a skill you want to develop.', 'أنشئ خطة حول مهارة ترغب في تطويرها.')}</p><Link href="/(app)/learning-journey" asChild><a className="desk-action">{c('Create my first plan', 'أنشئ خطتي الأولى')}</a></Link></div>}
      </section>
      <section className="atlas-opportunities"><div className="atlas-section-heading"><h2>{c('Top private-sector & verified matches', 'أفضل فرص القطاع الخاص الموثّقة')}</h2><Link href={{ pathname: '/(app)', params: { tab: 'explore' } }} asChild><a>{c('Explore all', 'استكشف الكل')}</a></Link></div>
        {(state.loadingRecommendations || navigator.query.isFetching) && !opportunities.length ? <p role="status">{c('Finding your matches…', 'جارٍ تحميل الفرص…')}</p> : !opportunities.length && (state.recError || navigator.query.error) ? <div role="alert"><p>{state.recError || navigator.query.error?.message}</p><button className="desk-action" onClick={refresh}>{c('Try again', 'حاول مجددًا')}</button></div> : !opportunities.length ? <p className="atlas-empty">{c('Your personalised matches will appear here. Explore opportunities to find your next move.', 'ستظهر الفرص المخصّصة هنا. استكشف الفرص لتحديد خطوتك القادمة.')}</p> : opportunities.map(item => <Link key={item.id} href={{ pathname: '/(app)', params: { tab: 'explore' } }} asChild><a className="atlas-opportunity-row"><span className="atlas-company-mark" aria-hidden="true">{(item.organization || item.provider || 'M').slice(0, 2).toUpperCase()}</span><div><h3>{item.title}</h3><p>{item.organization || item.provider || item.employer} <span>{item.location || item.emirate || 'UAE'}</span></p></div>{isSampleOpportunity(item) ? <span className="atlas-pill-sample">{c('Sample data', 'بيانات تجريبية')}</span> : isOpportunityVerified(item) ? <span className="atlas-pill-verified">✓ {c('Verified', 'موثّق')}</span> : null}<span className="desk-badge">{formatOpportunityCategoryLabel(item, ar)}</span></a></Link>)}
      </section>
      <section className="atlas-practice"><img className="atlas-practice-mascot" src="/masari-companion.png" width={112} height={112} alt="" loading="lazy" /><div><h2>{c('Be ready for the conversation.', 'استعد للمحادثة القادمة.')}</h2><p>{c('Practise an interview or work through a real workplace scenario.', 'تدرّب على مقابلة أو تعامل مع موقف من بيئة العمل.')}</p></div><div className="atlas-inline-actions"><Link href="/(app)/interviews" asChild><a className="desk-action">{c('Interview studio', 'استوديو المقابلات')}</a></Link><Link href="/(app)/workplace-lab" asChild><a className="desk-action">{c('Workplace lab', 'مختبر بيئة العمل')}</a></Link></div></section>
    </div><aside className="atlas-context-column" aria-label={c('Your workspace activity', 'نشاط مساحتك')}>
      <section className="atlas-snapshot"><h2>{c('At a glance', 'لمحة سريعة')}</h2><Link href={{ pathname: '/(app)', params: { tab: 'explore' } }} asChild><a onClick={() => state.setExploreSavedOnly(true)}><span>{c('Saved opportunities', 'الفرص المحفوظة')}</span><strong>{owned ? state.savedIds.length : '—'}</strong></a></Link><Link href="/(app)/applications" asChild><a><span>{c('Applications & 2-Lock', 'طلبات التقديم وقفل الموافقة')}</span><strong>{owned ? state.applications.length : '—'}</strong></a></Link><Link href="/(app)/skills-passport" asChild><a><span>{c('Skills passport & AI task', 'جواز المهارات والمهمة العملية')}</span><Ionicons name="open-outline" size={18} aria-hidden color="currentColor" /></a></Link><Link href="/(app)/activity-panel" asChild><a><span>{c('Agent activity panel', 'لوحة نشاط الوكلاء')}</span><Ionicons name="pulse-outline" size={18} aria-hidden color="currentColor" /></a></Link><Link href="/(parent)/portal" asChild><a><span>{c('Parent portal preview', 'معاينة بوابة ولي الأمر')}</span><Ionicons name="shield-checkmark-outline" size={18} aria-hidden color="currentColor" /></a></Link><Link href="/(app)/nafis" asChild><a><span>{c('Private-sector jobs & Nafis', 'وظائف القطاع الخاص ونافس')}</span><Ionicons name="briefcase-outline" size={18} aria-hidden color="currentColor" /></a></Link><Link href="/(app)/career-branding" asChild><a><span>{c('CV export (PDF & DOCX)', 'تصدير السيرة (PDF و DOCX)')}</span><Ionicons name="document-text-outline" size={18} aria-hidden color="currentColor" /></a></Link></section>
      <section className="atlas-activity"><h2>{c('Latest activity', 'آخر النشاطات')}</h2>{owned && state.applications.length ? <ul>{state.applications.slice(0, 3).map(item => <li key={item.application_id}><strong>{item.opportunity_title || item.organization}</strong><span>{item.status.replaceAll('_', ' ')}</span></li>)}</ul> : <p>{c('Your applications and career activity will appear here as you get started.', 'ستظهر طلباتك ونشاطاتك المهنية هنا عندما تبدأ.')}</p>}<Link href="/(app)/progress" asChild><a>{c('View my progress', 'عرض تقدّمي')}</a></Link></section>
      <button className="desk-action atlas-refresh" type="button" disabled={state.refreshingDashboard} onClick={refresh}>{state.refreshingDashboard ? c('Refreshing…', 'جارٍ التحديث…') : c('Refresh workspace', 'تحديث المساحة')}</button>
    </aside></div>
  </div>;
}
