import { Ionicons } from '@expo/vector-icons';
import { Redirect, useRouter, type Href } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, StyleSheet, Switch, View } from 'react-native';

import {
  AppHeader,
  AppText,
  FilterChip,
  PrimaryButton,
  ScreenContainer,
  SecondaryButton,
  StatusBadge,
} from '@/components/ui';
import { useAuth } from '@/features';
import {
  useParentSessionStore,
  type PendingParentClaim,
} from '@/features/parent/parentSessionStore';
import { useAppLocale } from '@/hooks/useAppLocale';
import { consentApi } from '@/services/consentApi';
import { signOutParentPhone } from '@/services/parentPhoneAuth';
import { masariColors, masariRadii, masariShadows } from '@/styles/tokens';

const WEB_JUDGE_DEMO_CLAIM: PendingParentClaim = {
  studentUid: 'demo-amna',
  studentName: 'Amna Al Mansoori',
  studentAge: 17,
  adultMonitoringEnabled: true,
  consentStatus: 'pending',
  inviteCode: 'DEMO-JUDGE-PREVIEW',
};

export default function ParentConsentScreen(): React.JSX.Element {
  const { t } = useTranslation('common');
  const locale = useAppLocale();
  const router = useRouter();
  const { session } = useAuth();
  const isWebJudgeDemo =
    Platform.OS === 'web' && session?.providerId === 'anonymous';

  const idToken = useParentSessionStore((s) => s.idToken);
  const pendingClaim = useParentSessionStore((s) => s.pendingClaim);
  const setPendingClaim = useParentSessionStore((s) => s.setPendingClaim);
  const setStudents = useParentSessionStore((s) => s.setStudents);
  const clearParentSession = useParentSessionStore((s) => s.clearParentSession);

  const [relationshipRole, setRelationshipRole] = useState<'mother' | 'father' | 'guardian'>('guardian');
  const [relationshipAttested, setRelationshipAttested] = useState(true);
  const [declinedDone, setDeclinedDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const activeClaim = pendingClaim ?? (isWebJudgeDemo ? WEB_JUDGE_DEMO_CLAIM : null);

  if ((!idToken && !isWebJudgeDemo) || !activeClaim) {
    return <Redirect href={'/(parent)/auth' as Href} />;
  }

  const isAdult =
    typeof activeClaim.studentAge === 'number' && activeClaim.studentAge >= 18;
  const adultBlocked =
    isAdult && activeClaim.adultMonitoringEnabled === false;

  const handleDecision = async (approved: boolean) => {
    if (approved && !relationshipAttested) {
      setErrorMsg(
        locale.isRTL
          ? 'يرجى تأكيد صلة القرابة القانونية للموافقة.'
          : 'Please confirm that you are the student’s parent or legal guardian.',
      );
      return;
    }
    if (isWebJudgeDemo && !idToken) {
      if (approved) {
        router.replace('/(parent)/dashboard' as Href);
      } else {
        setDeclinedDone(true);
      }
      return;
    }
    if (!idToken) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      await consentApi.decide(
        activeClaim.studentUid,
        approved,
        relationshipAttested,
        idToken,
      );
      const refreshed = await consentApi.parentStudents(idToken);
      setStudents(refreshed.students);
      if (approved) {
        setPendingClaim(null);
        router.replace('/(parent)/dashboard' as Href);
      } else {
        setDeclinedDone(true);
      }
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error && err.message
          ? err.message
          : locale.isRTL
            ? 'تعذّر حفظ القرار. يرجى المحاولة مرة أخرى.'
            : 'Could not save your consent decision. Please try again.',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    if (isWebJudgeDemo && !idToken) {
      router.replace('/(parent)/dashboard' as Href);
      return;
    }
    await signOutParentPhone().catch(() => undefined);
    clearParentSession();
    router.replace('/(auth)/login');
  };

  return (
    <ScreenContainer scrollable edges={['top', 'bottom', 'left', 'right']} contentStyle={styles.container}>
      <AppHeader
        title={t('parentPortal.consentTitle')}
        onBack={() =>
          router.replace(
            (isWebJudgeDemo && !idToken
              ? '/(parent)/dashboard'
              : '/(parent)/auth') as Href,
          )
        }
        backLabel={locale.isRTL ? 'رجوع' : 'Back'}
      />

      <View style={styles.body}>
        <View style={[styles.card, masariShadows.card]}>
          <View style={[styles.rowBetween, { flexDirection: locale.rowDirection }]}>
            <AppText variant="subtitle" weight="700" style={styles.flexOne}>
              {activeClaim.studentName}
            </AppText>
            <StatusBadge
              tone={isAdult ? 'violet' : 'primary'}
              label={
                isAdult
                  ? t('parentPortal.age18Plus')
                  : t('parentPortal.age15_17')
              }
            />
          </View>

          {activeClaim.inviteCode ? (
            <AppText variant="bodySmall" muted style={{ textAlign: locale.textAlignStart }}>
              {t('parentPortal.inviteCodeLabel')}: {activeClaim.inviteCode}
            </AppText>
          ) : null}

          <View style={[styles.noticeBox, { flexDirection: locale.rowDirection }]}>
            <Ionicons name="eye-outline" size={20} color={masariColors.primary} />
            <AppText variant="bodySmall" style={{ flex: 1, textAlign: locale.textAlignStart }}>
              {t('parentPortal.consentReadOnlyNotice')}
            </AppText>
          </View>

          <AppText variant="caption" weight="700" style={{ textAlign: locale.textAlignStart }}>
            {t('parentPortal.relationship')}
          </AppText>
          <View style={[styles.chipsRow, { flexDirection: locale.rowDirection }]}>
            <FilterChip
              label={t('parentPortal.relMother')}
              selected={relationshipRole === 'mother'}
              onPress={() => setRelationshipRole('mother')}
            />
            <FilterChip
              label={t('parentPortal.relFather')}
              selected={relationshipRole === 'father'}
              onPress={() => setRelationshipRole('father')}
            />
            <FilterChip
              label={t('parentPortal.relGuardian')}
              selected={relationshipRole === 'guardian'}
              onPress={() => setRelationshipRole('guardian')}
            />
          </View>

          <View style={[styles.attestRow, { flexDirection: locale.rowDirection }]}>
            <Switch
              value={relationshipAttested}
              onValueChange={setRelationshipAttested}
            />
            <AppText variant="caption" style={{ flex: 1, textAlign: locale.textAlignStart }}>
              {locale.isRTL
                ? 'أقر بأنني ولي أمر هذا الطالب أو وصيه القانوني ومخوّل باتخاذ هذا القرار.'
                : 'I confirm that I am this student’s parent or legal guardian and authorized to make this decision.'}
            </AppText>
          </View>

          {errorMsg ? (
            <AppText variant="caption" accessibilityRole="alert" style={{ color: masariColors.error }}>
              {errorMsg}
            </AppText>
          ) : null}

          {adultBlocked ? (
            <View style={styles.declinedBox}>
              <AppText variant="bodySmall" weight="600" style={{ color: masariColors.error }}>
                {t('parentPortal.adultToggleDesc')}
              </AppText>
            </View>
          ) : declinedDone || activeClaim.consentStatus === 'declined' ? (
            <View style={styles.declinedBox}>
              <AppText variant="bodySmall" weight="600" style={{ color: masariColors.error }}>
                {t('parentPortal.declinedNotice')}
              </AppText>
            </View>
          ) : (
            <View style={styles.actions}>
              <PrimaryButton
                icon="checkmark-circle-outline"
                loading={busy}
                disabled={busy || !relationshipAttested}
                label={t('parentPortal.approveBtn')}
                onPress={() => {
                  void handleDecision(true);
                }}
              />
              <SecondaryButton
                destructive
                icon="close-circle-outline"
                disabled={busy}
                label={t('parentPortal.declineBtn')}
                onPress={() => {
                  void handleDecision(false);
                }}
              />
            </View>
          )}

          <SecondaryButton
            compact
            icon="log-out-outline"
            label={t('parentPortal.signOutParent')}
            onPress={() => {
              void handleSignOut();
            }}
          />
        </View>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 0, paddingVertical: 0, maxWidth: '100%' },
  body: { padding: 20, gap: 16, maxWidth: 560, width: '100%', alignSelf: 'center', paddingBottom: 36 },
  flexOne: { flex: 1, minWidth: 140 },
  card: {
    backgroundColor: masariColors.surface,
    borderRadius: masariRadii.lg,
    borderWidth: 1,
    borderColor: masariColors.border,
    padding: 18,
    gap: 14,
  },
  rowBetween: {
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  chipsRow: {
    flexWrap: 'wrap',
    gap: 8,
  },
  attestRow: {
    alignItems: 'center',
    gap: 10,
  },
  noticeBox: {
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: masariColors.softSage,
    borderRadius: masariRadii.md,
    padding: 12,
  },
  declinedBox: {
    backgroundColor: masariColors.errorBg,
    borderWidth: 1,
    borderColor: masariColors.errorBorder,
    borderRadius: masariRadii.md,
    padding: 12,
  },
  actions: {
    gap: 10,
  },
});
