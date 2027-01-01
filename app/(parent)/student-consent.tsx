import { Ionicons } from '@expo/vector-icons';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter, type Href } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Share,
  StyleSheet,
  Switch,
  TextInput,
  View,
} from 'react-native';

import {
  AppHeader,
  AppText,
  LoadingSkeleton,
  PrimaryButton,
  ScreenContainer,
  SecondaryButton,
  StatusBadge,
} from '@/components/ui';
import { useAuth } from '@/features';
import { useAppLocale } from '@/hooks/useAppLocale';
import { consentApi } from '@/services/consentApi';
import { masariColors, masariRadii, masariShadows } from '@/styles/tokens';

const copy = {
  en: {
    title: 'Student consent & age verification',
    intro: 'Your information is used to support your learning journey. Under-18 students require parent/guardian approval before entering.',
    ageLabel: 'Enter your age (13–100) to confirm guardian rules',
    ageError: 'Please enter a valid numeric age between 13 and 100.',
    consent: 'I agree to the student data and learning-service terms.',
    parentRequired: 'A parent or legal guardian must review and approve via SMS OTP before you can continue.',
    adultOptional: 'I am 18 or older and want to invite a parent to monitor my progress (read-only, optional).',
    accept: 'Save & Continue',
    invite: 'Save & Generate Invitation',
    code: 'Share this unique invitation code with your parent or legal guardian:',
    share: 'Share invitation code',
    waiting: 'Pending parent approval in Parent Portal',
    refresh: 'Refresh approval status',
    continue: 'Continue to my learning space',
    parentPortal: 'Open Parent Portal',
    signOut: 'Sign out / Switch account',
    error: 'Unable to load or save consent. Please check your selection and retry.',
  },
  ar: {
    title: 'موافقة الطالب والتحقق من العمر',
    intro: 'تُستخدم معلوماتك لدعم رحلتك التعليمية. يتطلب الطلاب دون 18 عامًا موافقة ولي الأمر قبل الدخول.',
    ageLabel: 'أدخل عمرك بالأرقام (13–100) لتحديد قواعد الموافقة',
    ageError: 'يرجى إدخال عمر صحيح بين 13 و 100.',
    consent: 'أوافق على شروط بيانات الطالب والخدمات التعليمية.',
    parentRequired: 'يجب على ولي الأمر مراجعة الطلب والموافقة عليه عبر رمز الرسالة النصية قبل المتابعة.',
    adultOptional: 'عمري 18 عامًا أو أكثر وأرغب في دعوة أحد الوالدين لمتابعة تقدمي (للقراءة فقط - اختياري).',
    accept: 'حفظ ومتابعة',
    invite: 'حفظ وإنشاء رمز الدعوة',
    code: 'شارك رمز الدعوة الفريد مع ولي أمرك:',
    share: 'مشاركة رمز الدعوة',
    waiting: 'بانتظار موافقة ولي الأمر في بوابة ولي الأمر',
    refresh: 'تحديث حالة الموافقة',
    continue: 'المتابعة إلى مساحة التعلم',
    parentPortal: 'فتح بوابة ولي الأمر',
    signOut: 'تسجيل الخروج / تبديل الحساب',
    error: 'تعذر تحميل الموافقة أو حفظها. يرجى التحقق والمحاولة مرة أخرى.',
  },
} as const;

export default function StudentConsentScreen(): React.JSX.Element {
  const { t } = useTranslation('common');
  const router = useRouter();
  const queryClient = useQueryClient();
  const { session, signOut } = useAuth();
  const locale = useAppLocale();
  const text = locale.isRTL ? copy.ar : copy.en;
  const queryKey = ['student-consent-status', session?.uid ?? ''];
  const status = useQuery({
    queryKey,
    queryFn: consentApi.status,
    enabled: !!session?.uid,
    retry: false,
  });
  const [accepted, setAccepted] = useState(false);
  const [manualAgeInput, setManualAgeInput] = useState('');
  const [adultMonitoringChoice, setAdultMonitoringChoice] = useState<boolean | null>(null);
  const [inviteCode, setInviteCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const storedAge = status.data?.student_age;
  const resolvedAgeInput = manualAgeInput;
  const parsedManualAge = Number.parseInt(resolvedAgeInput.trim(), 10);
  const effectiveAge =
    typeof storedAge === 'number'
      ? storedAge
      : Number.isFinite(parsedManualAge) && parsedManualAge >= 13 && parsedManualAge <= 120
        ? parsedManualAge
        : null;
  const isMinor = effectiveAge !== null && effectiveAge < 18;
  const adultMonitoring =
    adultMonitoringChoice ??
    status.data?.adult_monitoring_enabled ??
    false;

  async function saveConsent(): Promise<void> {
    if (!accepted && !status.data?.student_consent) {
      setError(text.error);
      return;
    }
    if (typeof storedAge !== 'number' && effectiveAge === null) {
      setError(text.ageError);
      return;
    }
    setBusy(true);
    setError('');
    try {
      const next = await consentApi.updateStudentConsent(
        true,
        typeof storedAge === 'number' ? undefined : effectiveAge ?? undefined,
      );
      queryClient.setQueryData(queryKey, next);
      const nextIsMinor =
        typeof next.student_age === 'number' && next.student_age < 18;
      if (nextIsMinor || adultMonitoring) {
        const invitation = await consentApi.createInvitation(adultMonitoring);
        setInviteCode(invitation.invite_code);
        await queryClient.invalidateQueries({ queryKey });
      } else {
        router.replace('/(app)');
      }
    } catch {
      setError(text.error);
    } finally {
      setBusy(false);
    }
  }

  async function createOrReplaceInvitation(): Promise<void> {
    setBusy(true);
    setError('');
    try {
      const invitation = await consentApi.createInvitation(adultMonitoring);
      setInviteCode(invitation.invite_code);
      await queryClient.invalidateQueries({ queryKey });
    } catch {
      setError(text.error);
    } finally {
      setBusy(false);
    }
  }

  if (status.isPending) {
    return (
      <ScreenContainer scrollable>
        <LoadingSkeleton rows={4} />
      </ScreenContainer>
    );
  }

  if (status.isError || !status.data) {
    return (
      <ScreenContainer scrollable edges={['top', 'bottom', 'left', 'right']} contentStyle={styles.container}>
        <AppHeader title={t('parentPortal.inviteTitle')} showBrandMark />
        <View style={styles.body}>
          <View style={[styles.card, masariShadows.card]}>
            <AppText accessibilityRole="alert" style={styles.error}>
              {text.error}
            </AppText>
            <PrimaryButton
              icon="refresh-outline"
              label={text.refresh}
              onPress={() => {
                void status.refetch();
              }}
            />
            <SecondaryButton
              destructive
              icon="log-out-outline"
              label={text.signOut}
              onPress={() => {
                void signOut();
              }}
            />
          </View>
        </View>
      </ScreenContainer>
    );
  }

  const needsAgeEntry = typeof storedAge !== 'number';

  return (
    <ScreenContainer scrollable edges={['top', 'bottom', 'left', 'right']} contentStyle={styles.container}>
      <AppHeader
        title={t('parentPortal.inviteTitle')}
        subtitle={text.title}
        showBrandMark
        rightAction={
          effectiveAge !== null ? (
            <StatusBadge
              tone={isMinor ? 'warning' : 'primary'}
              icon={isMinor ? 'shield-checkmark-outline' : 'eye-outline'}
              label={isMinor ? t('parentPortal.age15_17') : t('parentPortal.age18Plus')}
            />
          ) : undefined
        }
      />

      <View style={styles.body}>
        <View style={[styles.card, masariShadows.card]}>
          <AppText variant="bodySmall" muted style={{ textAlign: locale.textAlignStart }}>
            {text.intro}
          </AppText>

          {needsAgeEntry ? (
            <View style={styles.field}>
              <AppText variant="bodySmall" weight="700" style={{ textAlign: locale.textAlignStart }}>
                {text.ageLabel}
              </AppText>
              <TextInput
                value={resolvedAgeInput}
                onChangeText={(v) => setManualAgeInput(v.replace(/\D+/g, ''))}
                keyboardType="number-pad"
                maxLength={3}
                placeholder="17"
                placeholderTextColor={masariColors.textSecondary}
                accessibilityLabel={text.ageLabel}
                style={[styles.input, { textAlign: locale.textAlignStart }]}
              />
            </View>
          ) : null}

          <View style={[styles.row, { flexDirection: locale.rowDirection }]}>
            <Switch
              value={accepted || status.data.student_consent}
              onValueChange={setAccepted}
              disabled={status.data.student_consent && !needsAgeEntry}
            />
            <AppText variant="bodySmall" style={[styles.flex, { textAlign: locale.textAlignStart }]}>
              {text.consent}
            </AppText>
          </View>

          {effectiveAge !== null ? (
            isMinor ? (
              <View style={[styles.noticeBox, { flexDirection: locale.rowDirection }]}>
                <Ionicons name="shield-checkmark-outline" size={20} color={masariColors.primary} />
                <AppText variant="bodySmall" style={[styles.flex, { textAlign: locale.textAlignStart }]}>
                  {text.parentRequired}
                </AppText>
              </View>
            ) : (
              <View style={[styles.row, { flexDirection: locale.rowDirection }]}>
                <Switch value={adultMonitoring} onValueChange={setAdultMonitoringChoice} />
                <AppText variant="bodySmall" style={[styles.flex, { textAlign: locale.textAlignStart }]}>
                  {text.adultOptional}
                </AppText>
              </View>
            )
          ) : null}

          {error ? (
            <AppText variant="caption" accessibilityRole="alert" style={styles.error}>
              {error}
            </AppText>
          ) : null}

          {!status.data.student_consent || needsAgeEntry ? (
            <PrimaryButton
              icon="checkmark-circle-outline"
              loading={busy}
              disabled={busy}
              label={text.accept}
              onPress={() => {
                void saveConsent();
              }}
            />
          ) : null}

          {!needsAgeEntry && status.data.student_consent && (isMinor || adultMonitoring) && !inviteCode ? (
            <PrimaryButton
              icon="key-outline"
              loading={busy}
              disabled={busy}
              label={text.invite}
              onPress={() => {
                void createOrReplaceInvitation();
              }}
            />
          ) : null}
        </View>

        {inviteCode ? (
          <View style={[styles.card, masariShadows.card]}>
            <AppText variant="bodySmall" weight="700" style={{ textAlign: locale.textAlignStart }}>
              {t('parentPortal.inviteCodeLabel')}
            </AppText>
            <AppText variant="caption" muted style={{ textAlign: locale.textAlignStart }}>
              {text.code}
            </AppText>
            <View style={styles.codeBox}>
              <AppText variant="title" weight="700" style={styles.invite}>
                {inviteCode}
              </AppText>
            </View>
            <SecondaryButton
              icon="share-social-outline"
              label={text.share}
              onPress={() => {
                void Share.share({ message: `${text.code} ${inviteCode}` });
              }}
            />
            <PrimaryButton
              icon="people-outline"
              label={text.parentPortal}
              onPress={() =>
                router.push({
                  pathname: '/(parent)/auth',
                  params: { invite_code: inviteCode },
                } as unknown as Href)
              }
            />
          </View>
        ) : (
          <SecondaryButton
            icon="people-outline"
            label={text.parentPortal}
            onPress={() => router.push('/(parent)/auth' as Href)}
          />
        )}

        {!needsAgeEntry && isMinor && status.data.consent_status === 'pending' ? (
          <View style={[styles.card, masariShadows.card]}>
            <StatusBadge
              tone="warning"
              icon="time-outline"
              label={t('parentPortal.statusPending')}
            />
            <AppText variant="bodySmall" muted style={{ textAlign: locale.textAlignStart }}>
              {text.waiting}
            </AppText>
            {!status.data.access_allowed ? (
              <SecondaryButton
                icon="refresh-outline"
                loading={busy}
                disabled={busy}
                label={text.refresh}
                onPress={() => {
                  void status.refetch();
                }}
              />
            ) : null}
          </View>
        ) : null}

        {!needsAgeEntry && !isMinor && !status.data.access_allowed ? (
          <SecondaryButton
            icon="refresh-outline"
            loading={busy}
            disabled={busy}
            label={text.refresh}
            onPress={() => {
              void status.refetch();
            }}
          />
        ) : null}

        {!needsAgeEntry && status.data.access_allowed ? (
          <PrimaryButton
            icon="arrow-forward-circle-outline"
            label={text.continue}
            onPress={() => router.replace('/(app)')}
          />
        ) : null}

        <SecondaryButton
          destructive
          icon="log-out-outline"
          label={text.signOut}
          onPress={() => {
            void signOut();
          }}
        />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 0, paddingVertical: 0, maxWidth: '100%' },
  body: { padding: 20, gap: 14, maxWidth: 620, width: '100%', alignSelf: 'center', paddingBottom: 36 },
  card: {
    backgroundColor: masariColors.surface,
    borderRadius: masariRadii.lg,
    borderWidth: 1,
    borderColor: masariColors.border,
    padding: 16,
    gap: 12,
  },
  field: { gap: 6 },
  input: {
    minHeight: 46,
    borderWidth: 1,
    borderColor: masariColors.borderStrong,
    borderRadius: masariRadii.md,
    paddingHorizontal: 12,
    color: masariColors.textPrimary,
    backgroundColor: masariColors.surfaceSubtle,
  },
  noticeBox: {
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: masariColors.softSage,
    borderRadius: masariRadii.md,
    padding: 12,
  },
  codeBox: {
    backgroundColor: masariColors.softLavender,
    borderRadius: masariRadii.md,
    paddingVertical: 14,
    paddingHorizontal: 12,
  },
  row: { alignItems: 'center', gap: 12 },
  flex: { flex: 1 },
  error: { color: masariColors.error },
  invite: { letterSpacing: 2, textAlign: 'center', color: masariColors.violet },
});
