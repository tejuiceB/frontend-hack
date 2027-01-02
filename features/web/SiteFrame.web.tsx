import React, { useRef, useState } from 'react';
import { Link, usePathname } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/features';
import { usePreferencesStore } from '@/store/usePreferencesStore';
import { screenLayout } from './screenDirectory';
import { AtlasMenu } from './AtlasMenu.web';
import { useDailyFeedRefresh } from './useDailyFeedRefresh.web';
import { useStudentWorkspaceStore } from '@/store/useStudentWorkspaceStore';
import './site.css';
import './workbench.css';
import './atlas.css';

export function SiteFrame({ children }: React.PropsWithChildren) {
  const { status, session, isSigningOut } = useAuth();
  const language = usePreferencesStore(s => s.appLanguage);
  const setLanguage = usePreferencesStore(s => s.setAppLanguage);
  const tab = useStudentWorkspaceStore(s => s.activeTab);
  const ar = language === 'ar', path = usePathname();
  const publicPage = ['/language', '/login', '/sample-lesson', '/team'].includes(path);
  const isParentWorkspace = path === '/dashboard' || path === '/consent' || path.startsWith('/parent-');
  const ready = ((!publicPage || path === '/team') && status === 'authenticated' && session?.onboardingCompleted && session.photoStepCompleted) || isParentWorkspace;
  const lastRefreshedAt = useDailyFeedRefresh(
    status === 'authenticated' && !isSigningOut && session?.onboardingCompleted && session.photoStepCompleted ? session.uid : null,
    ar ? 'تعذّر تحديث التوصيات. سنحاول مجددًا.' : 'Could not refresh recommendations. We will retry.',
  );
  const [expanded, setExpanded] = useState(false);
  const [resettingDemo, setResettingDemo] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const routeKey = `${path}:${tab}`;
  const [previousRoute, setPreviousRoute] = useState(routeKey);
  if (previousRoute !== routeKey) { setPreviousRoute(routeKey); setExpanded(false); }
  const handleResetDemo = async () => {
    if (resettingDemo || session?.providerId !== 'anonymous') return;
    setResettingDemo(true);
    try {
      const { apiClient } = await import('@/services/apiClient');
      await apiClient.request('/api/v1/parent/web-demo/reset', {
        method: 'POST',
        appLanguage: language,
      });
      if (typeof window !== 'undefined') {
        window.location.assign('/');
        return;
      }
    } finally {
      setResettingDemo(false);
    }
  };
  return <div data-layout={screenLayout(path, tab)} data-workspace={ready ? 'true' : undefined} className="ms-site atlas-site" dir={ar ? 'rtl' : 'ltr'} lang={language}>
    <a className="ms-skip" href="#ms-content">{ar ? 'انتقل إلى المحتوى' : 'Skip to content'}</a>
    <header className="atlas-topbar">
      <Link href="/" asChild><a className="ms-brand" aria-label={ar ? 'TawteenPro الرئيسية' : 'TawteenPro home'}><img className="atlas-brand-logo" src="/masari-logo.png" width={48} height={48} alt="" /><span>TawteenPro<small>{ar ? 'دليلك المهني' : 'Career Compass'}</small></span></a></Link>
      <span className="atlas-topbar-note">{ready && lastRefreshedAt !== null ? <>{ar ? 'آخر تحديث للتوصيات: ' : 'Recommendations refreshed: '}<time dateTime={new Date(lastRefreshedAt).toISOString()}>{new Date(lastRefreshedAt).toLocaleString(ar ? 'ar-AE' : 'en-AE', { dateStyle: 'medium', timeStyle: 'short' })}</time></> : ar ? 'مستقبلك يبدأ بخطوة.' : 'A direction. A skill. A next step.'}</span>
      <div className="atlas-topbar-actions">
        {session?.providerId === 'anonymous' && <>
          <span className="atlas-demo-pill"><i aria-hidden="true" />{ar ? 'عرض تجريبي: آمنة · 17 سنة' : 'Demo: Amna · Age 17'}</span>
          <Link href="/(parent)/portal" asChild>
            <a className="atlas-parent-pill" title={ar ? 'فتح بوابة موافقة ولي الأمر (دون 18)' : 'Open Under-18 Parent Consent & Approval Portal'}>
              <Ionicons name="shield-checkmark-outline" size={15} color="currentColor" aria-hidden />
              <span>{ar ? 'بوابة ولي الأمر' : 'Parent Portal'}</span>
            </a>
          </Link>
          <button
            type="button"
            className="atlas-reset-pill"
            disabled={resettingDemo}
            onClick={() => { void handleResetDemo(); }}
            title={ar ? 'مسح النشاط والبدء من جديد' : 'Clear demo activity and start fresh'}
          >
            <Ionicons name="refresh-outline" size={14} color="currentColor" aria-hidden />
            <span>
              {resettingDemo
                ? (ar ? 'جارٍ الضبط…' : 'Resetting…')
                : (ar ? 'إعادة ضبط العرض' : 'Reset demo')}
            </span>
          </button>
        </>}
        {ready ? <button ref={toggle} type="button" className="atlas-menu-toggle desk-action" aria-expanded={expanded} aria-controls="atlas-navigation" aria-label={ar ? 'التنقل' : 'Navigation'} onClick={() => setExpanded(!expanded)}><Ionicons aria-hidden name={expanded ? 'close-outline' : 'menu-outline'} size={22} color="currentColor" /><span className="atlas-action-label">{ar ? 'التنقل' : 'Navigation'}</span></button> : <Link href={path === '/sample-lesson' ? '/' : '../sample-lesson'} asChild><a>{ar ? 'استكشف TawteenPro' : 'Explore TawteenPro'}</a></Link>}
        <div className="atlas-lang-seg" role="group" aria-label={ar ? 'اللغة' : 'Language'}>
          <button
            type="button"
            className="ms-lang"
            lang="ar"
            aria-pressed={ar}
            onClick={() => {
              if (ar) return;
              void setLanguage('ar', { syncBackend: status === 'authenticated' }).then(() => {
                if (status === 'authenticated' && session?.uid) {
                  const ws = useStudentWorkspaceStore.getState();
                  if (typeof ws.refreshDashboard === 'function') {
                    void ws.refreshDashboard(session.uid, '');
                  }
                }
              });
            }}>
            العربية
          </button>
          <button
            type="button"
            className="ms-lang"
            lang="en"
            aria-pressed={!ar}
            onClick={() => {
              if (!ar) return;
              void setLanguage('en', { syncBackend: status === 'authenticated' }).then(() => {
                if (status === 'authenticated' && session?.uid) {
                  const ws = useStudentWorkspaceStore.getState();
                  if (typeof ws.refreshDashboard === 'function') {
                    void ws.refreshDashboard(session.uid, '');
                  }
                }
              });
            }}>
            English
          </button>
        </div>
      </div>
    </header>
    <div className="ms-body">
      {ready && <aside id="atlas-navigation" className="atlas-sidebar" data-expanded={expanded} onKeyDown={event => { if (event.key === 'Escape') { setExpanded(false); toggle.current?.focus(); } }}><AtlasMenu ar={ar} onNavigate={() => setExpanded(false)} /></aside>}
      <main id="ms-content" tabIndex={-1} className={'ms-content ' + (!publicPage ? 'ms-work' : '')}>{children}</main>
    </div>
  </div>;
}
