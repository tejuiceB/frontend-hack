import { Redirect, Stack } from 'expo-router';
import { WorkspaceTour } from '@/features/home/WorkspaceTour';
import React, { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';

import { resolveRouteRedirect, useAuth } from '@/features';
import { AppText } from '@/components/ui';
import { consentApi } from '@/services/consentApi';
import { usePreferencesStore } from '@/store/usePreferencesStore';
import { useStudentWorkspaceStore } from '@/store/useStudentWorkspaceStore';

export default function ProtectedAppGroupLayout(): React.JSX.Element | null {
  const { status, session } = useAuth();
  const hasExplicitLanguageChoice = usePreferencesStore(
    (s) => s.hasExplicitLanguageChoice,
  );
  const bindUser = useStudentWorkspaceStore((s) => s.bindUser);
  const sessionUid = status === 'authenticated' ? (session?.uid ?? null) : null;

  useEffect(() => {
    bindUser(sessionUid);
  }, [bindUser, sessionUid]);

  const redirectTarget = resolveRouteRedirect({
    authStatus: status,
    zone: 'app_group',
    hasExplicitLanguageChoice,
    onboardingCompleted: session?.onboardingCompleted ?? false,
    photoStepCompleted: session?.photoStepCompleted ?? false,
  });
  const consent = useQuery({
    queryKey: ['student-consent-status', sessionUid],
    queryFn: consentApi.status,
    enabled: sessionUid !== null && redirectTarget === null,
    retry: false,
  });

  if (redirectTarget !== null) {
    return <Redirect href={redirectTarget} />;
  }
  if (sessionUid && consent.isPending) {
    return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
      <ActivityIndicator accessibilityLabel="Checking consent status" />
    </View>;
  }
  if (sessionUid && consent.isError) {
    return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <AppText accessibilityRole="alert">
        Unable to verify consent status. Check your connection and try again.
      </AppText>
      <AppText
        accessibilityRole="button"
        onPress={() => { void consent.refetch(); }}
        style={{ marginTop: 16, textDecorationLine: 'underline' }}>
        Retry
      </AppText>
    </View>;
  }
  if (sessionUid && consent.data && !consent.data.access_allowed) {
    return <Redirect href="/(parent)/student-consent" />;
  }

  return (
    <><Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" options={{ animation: 'none' }} />
      <Stack.Screen name="profile" options={{ animation: 'none' }} />
      <Stack.Screen name="photo" />
      <Stack.Screen name="assistant" />
    </Stack>{sessionUid && <WorkspaceTour key={sessionUid} owner={sessionUid} />}</>
  );
}
