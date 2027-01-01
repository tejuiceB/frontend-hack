import { Redirect, useLocalSearchParams, type Href } from 'expo-router';
import React from 'react';
import { Platform } from 'react-native';

import { useAuth } from '@/features';
import { useParentSessionStore } from '@/features/parent/parentSessionStore';

export default function ParentPortalEntryRedirect(): React.JSX.Element {
  const params = useLocalSearchParams<{ invite_code?: string }>();
  const { session } = useAuth();
  const idToken = useParentSessionStore((s) => s.idToken);

  const isWebJudgeDemo =
    Platform.OS === 'web' && session?.providerId === 'anonymous';

  if (isWebJudgeDemo) {
    return <Redirect href={'/(parent)/dashboard' as Href} />;
  }

  const inviteCode =
    typeof params.invite_code === 'string' ? params.invite_code.trim() : '';

  if (idToken && !inviteCode) {
    return <Redirect href={'/(parent)/dashboard' as Href} />;
  }

  if (inviteCode) {
    return (
      <Redirect
        href={
          {
            pathname: '/(parent)/auth',
            params: { invite_code: inviteCode },
          } as unknown as Href
        }
      />
    );
  }

  return <Redirect href={'/(parent)/auth' as Href} />;
}
