import React from 'react';
import { Stack, usePathname } from 'expo-router';
import { AppProviders } from '@/components/common';
import { useAuth } from '@/features';
import { usePreferencesStore } from '@/store/usePreferencesStore';
import { SiteFrame } from '@/features/web/SiteFrame.web';

function BrowserRoutes() {
  const { status, signInWithGoogle: startGuest, isSigningIn, actionError, retryInitialization } = useAuth();
  const publicLesson = usePathname() === '/sample-lesson';
  const hydrated = usePreferencesStore(s => s.hydrated);
  const ar = usePreferencesStore(s => s.appLanguage === 'ar');
  React.useEffect(() => {
    if (typeof document !== 'undefined' && !document.getElementById('tp-lovable-fonts')) {
      const link = document.createElement('link');
      link.id = 'tp-lovable-fonts';
      link.rel = 'stylesheet';
      link.href = 'https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600;9..144,700&family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&family=Manrope:wght@400;500;600;700;800&family=Noto+Naskh+Arabic:wght@500;600;700&display=swap';
      document.head.appendChild(link);
    }
  }, []);
  React.useEffect(() => {
    if (hydrated && !publicLesson && status === 'unauthenticated' && !isSigningIn && !actionError) void startGuest();
  }, [hydrated, publicLesson, status, isSigningIn, actionError, startGuest]);
  return <SiteFrame>{hydrated && (publicLesson || status === 'authenticated')
    ? <Stack screenOptions={{headerShown:false,animation:'none'}} />
    : status === 'init_error' || (actionError && !isSigningIn) ? <section className="ms-loading" role="alert"><p>{ar ? 'تعذّر فتح مساحة الطالب التجريبية.' : 'The live student demo could not be opened.'}</p><button className="desk-action" onClick={() => void (status === 'init_error' ? retryInitialization() : startGuest())}>{ar ? 'حاول مجدداً' : 'Try again'}</button></section>
    : <div className="ms-loading" role="status">{ar ? 'جارٍ فتح مساحة الطالب…' : 'Opening your student workspace…'}</div>}</SiteFrame>;
}
export default function BrowserLayout() { return <AppProviders><BrowserRoutes /></AppProviders>; }
