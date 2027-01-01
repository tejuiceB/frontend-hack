import { Ionicons } from '@expo/vector-icons';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Redirect, useLocalSearchParams, useRouter, type Href } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, StyleSheet, TextInput, View } from 'react-native';

import {
  AppHeader,
  AppText,
  FilterChip,
  PrimaryButton,
  ScreenContainer,
  SecondaryButton,
  StatusBadge,
} from '@/components/ui';
import { MasariBrandArtwork, useAuth } from '@/features';
import { useParentSessionStore } from '@/features/parent/parentSessionStore';
import { useAppLocale } from '@/hooks/useAppLocale';
import { consentApi } from '@/services/consentApi';
import {
  getExistingParentPhoneSession,
  signOutParentPhone,
  startParentPhoneVerification,
  type ParentPhoneChallenge,
} from '@/services/parentPhoneAuth';
import { masariColors, masariRadii, masariShadows, resolveSansFontFamily } from '@/styles/tokens';

export default function ParentAuthScreen(): React.JSX.Element {
  const { t } = useTranslation('common');
  const locale = useAppLocale();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { session } = useAuth();
  const params = useLocalSearchParams<{ invite_code?: string }>();

  const setAuthSession = useParentSessionStore((s) => s.setAuthSession);
  const setPendingClaim = useParentSessionStore((s) => s.setPendingClaim);
  const setStudents = useParentSessionStore((s) => s.setStudents);
  const clearParentSession = useParentSessionStore((s) => s.clearParentSession);

  const isWebJudgeDemo =
    Platform.OS === 'web' && session?.providerId === 'anonymous';

  const paramInviteCode =
    typeof params.invite_code === 'string' ? params.invite_code.trim() : '';
  const [editedInviteCode, setEditedInviteCode] = useState<string | null>(null);
  const inviteCode = editedInviteCode ?? paramInviteCode;
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('+971 ');
  const [otpInput, setOtpInput] = useState('');
  const [challenge, setChallenge] = useState<ParentPhoneChallenge | null>(null);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const challengeRef = useRef<ParentPhoneChallenge | null>(null);

  const existingPhoneQuery = useQuery({
    queryKey: ['parent-existing-phone-session'],
    queryFn: getExistingParentPhoneSession,
    enabled: !isWebJudgeDemo,
    refetchOnMount: 'always',
  });

  useEffect(() => () => challengeRef.current?.dispose(), []);

  if (isWebJudgeDemo) {
    return <Redirect href={'/(parent)/dashboard' as Href} />;
  }

  const completeAuthenticatedParentRouting = async (
    token: string,
    phoneForSession: string,
  ) => {
    const code = inviteCode.trim().toUpperCase();
    setAuthSession({
      idToken: token,
      parentName: fullName.trim(),
      parentEmail: email.trim(),
      parentPhone: phoneForSession,
      inviteCode: code,
    });

    if (code) {
      const claimed = await consentApi.claimInvitation(code, token);
      setPendingClaim({
        studentUid: claimed.student_uid,
        studentName: claimed.student_name,
        inviteCode: code,
        consentStatus: claimed.consent_status,
      });
      router.replace('/(parent)/consent' as Href);
      return;
    }

    const dashboard = await consentApi.parentStudents(token);
    setStudents(dashboard.students);
    const pending = dashboard.students.find(
      (st) => st.consent_status === 'pending',
    );
    if (pending) {
      setPendingClaim({
        studentUid: pending.student_uid,
        studentName: pending.student_name,
        inviteCode: '',
        consentStatus: pending.consent_status,
        studentAge: pending.student_age,
        adultMonitoringEnabled: pending.adult_monitoring_enabled,
      });
      router.replace('/(parent)/consent' as Href);
    } else {
      setPendingClaim(null);
      router.replace('/(parent)/dashboard' as Href);
    }
  };

  const handleContinueExistingPhone = async () => {
    setErrorMsg(null);
    setBusy(true);
    try {
      const refreshed = await getExistingParentPhoneSession();
      if (!refreshed) {
        await queryClient.invalidateQueries({
          queryKey: ['parent-existing-phone-session'],
        });
        return;
      }
      await completeAuthenticatedParentRouting(
        refreshed.idToken,
        refreshed.phoneNumber,
      );
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error && err.message
          ? err.message
          : locale.isRTL
            ? 'تعذّر فتح بوابة ولي الأمر.'
            : 'Could not continue with the verified phone session.',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSwitchPhone = async () => {
    setBusy(true);
    setErrorMsg(null);
    try {
      clearParentSession();
      await signOutParentPhone().catch(() => undefined);
      await queryClient.invalidateQueries({
        queryKey: ['parent-existing-phone-session'],
      });
    } finally {
      setBusy(false);
    }
  };

  const handleSendOtp = async (forceResend = false) => {
    setErrorMsg(null);
    if (!mobile.trim()) {
      setErrorMsg(
        locale.isRTL
          ? 'يرجى إدخال رقم الجوال بالصيغة الدولية (مثال: +971501234567).'
          : 'Enter your mobile number in international format (e.g. +971501234567).',
      );
      return;
    }
    setBusy(true);
    try {
      challengeRef.current?.dispose();
      const next = await startParentPhoneVerification(
        mobile.trim(),
        locale.isRTL ? 'ar' : 'en',
        {
          forceResend,
          onAutoVerified: (token, verifiedPhone) => {
            challengeRef.current = null;
            setChallenge(null);
            setBusy(true);
            void completeAuthenticatedParentRouting(token, verifiedPhone)
              .catch((err: unknown) => {
                setErrorMsg(
                  err instanceof Error && err.message
                    ? err.message
                    : 'Auto-verification completed, but invitation routing failed.',
                );
              })
              .finally(() => setBusy(false));
          },
        },
      );
      challengeRef.current = next;
      setMobile(next.normalizedPhone);
      setChallenge(next);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error && err.message
          ? err.message
          : locale.isRTL
            ? 'تعذّر إرسال رمز التحقق. تحقق من رقم الجوال وحاول مرة أخرى.'
            : 'Could not send verification code. Check your phone number and try again.',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!challenge) return;
    setErrorMsg(null);
    setBusy(true);
    try {
      const token = await challenge.confirmCode(otpInput.trim());
      challenge.dispose();
      challengeRef.current = null;
      setChallenge(null);
      await completeAuthenticatedParentRouting(token, mobile.trim());
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error && err.message
          ? err.message
          : locale.isRTL
            ? 'تعذّر التحقق من الرمز أو رمز الدعوة. يرجى المحاولة مرة أخرى.'
            : 'Could not verify the OTP or invitation code. Please try again.',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleBack = () => {
    challengeRef.current?.dispose();
    challengeRef.current = null;
    setChallenge(null);
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace(session?.uid ? '/(app)' : '/(auth)/login');
    }
  };

  return (
    <ScreenContainer scrollable edges={['top', 'bottom', 'left', 'right']} contentStyle={styles.container}>
      <AppHeader
        title={t('parentPortal.authTitle')}
        onBack={() => {
          void handleBack();
        }}
        backLabel={locale.isRTL ? 'رجوع' : 'Back'}
      />

      <View style={styles.body}>
        <View style={styles.hero}>
          <MasariBrandArtwork accessibilityLabel="TawteenPro Parent Portal" />
          <StatusBadge
            tone="violet"
            icon="shield-checkmark-outline"
            label={t('parentPortal.demoBadge')}
          />
          <AppText variant="bodySmall" muted style={styles.centerText}>
            {t('parentPortal.authSubtitle')}
          </AppText>
        </View>

        {!challenge ? (
          <View style={[styles.card, masariShadows.card]}>
            {existingPhoneQuery.data ? (
              <View style={styles.verifiedSessionBox}>
                <StatusBadge
                  tone="success"
                  icon="checkmark-circle-outline"
                  label={
                    locale.isRTL
                      ? `رقم موثّق: ${existingPhoneQuery.data.phoneNumber}`
                      : `Verified phone: ${existingPhoneQuery.data.phoneNumber}`
                  }
                />
                <PrimaryButton
                  icon="arrow-forward-outline"
                  loading={busy}
                  disabled={busy}
                  label={
                    inviteCode.trim()
                      ? locale.isRTL
                        ? 'متابعة وتفعيل رمز الدعوة'
                        : 'Claim Invitation & Continue'
                      : locale.isRTL
                        ? 'فتح لوحة متابعة ولي الأمر'
                        : 'Continue to Parent Dashboard'
                  }
                  onPress={() => {
                    void handleContinueExistingPhone();
                  }}
                />
                <SecondaryButton
                  compact
                  disabled={busy}
                  icon="swap-horizontal-outline"
                  label={
                    locale.isRTL
                      ? 'استخدام رقم جوال آخر'
                      : 'Use a Different Phone Number'
                  }
                  onPress={() => {
                    void handleSwitchPhone();
                  }}
                />
              </View>
            ) : null}
            <TextInput
              value={inviteCode}
              onChangeText={setEditedInviteCode}
              autoCapitalize="characters"
              placeholder={t('parentPortal.inviteCodeInput')}
              placeholderTextColor={masariColors.textSecondary}
              style={[
                styles.input,
                {
                  textAlign: locale.textAlignStart,
                  fontFamily: resolveSansFontFamily('600', locale.isRTL),
                },
              ]}
            />
            <TextInput
              value={fullName}
              onChangeText={setFullName}
              placeholder={t('parentPortal.parentName')}
              placeholderTextColor={masariColors.textSecondary}
              style={[
                styles.input,
                {
                  textAlign: locale.textAlignStart,
                  fontFamily: resolveSansFontFamily('400', locale.isRTL),
                },
              ]}
            />
            <TextInput
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              placeholder={t('parentPortal.parentEmail')}
              placeholderTextColor={masariColors.textSecondary}
              style={[
                styles.input,
                {
                  textAlign: locale.textAlignStart,
                  fontFamily: resolveSansFontFamily('400', locale.isRTL),
                },
              ]}
            />
            <View style={[styles.chipsRow, { flexDirection: locale.rowDirection }]}>
              <FilterChip
                label="🇦🇪 +971 (UAE)"
                selected={mobile.trim().startsWith('+971')}
                onPress={() => {
                  const rest = mobile.replace(/^\+\d{1,3}\s*/, '');
                  setMobile(`+971 ${rest}`);
                }}
              />
              <FilterChip
                label="🇮🇳 +91 (India)"
                selected={mobile.trim().startsWith('+91')}
                onPress={() => {
                  const rest = mobile.replace(/^\+\d{1,3}\s*/, '');
                  setMobile(`+91 ${rest}`);
                }}
              />
            </View>
            <TextInput
              value={mobile}
              onChangeText={setMobile}
              keyboardType="phone-pad"
              placeholder={t('parentPortal.parentMobile')}
              placeholderTextColor={masariColors.textSecondary}
              style={[
                styles.input,
                {
                  textAlign: locale.textAlignStart,
                  fontFamily: resolveSansFontFamily('400', locale.isRTL),
                },
              ]}
            />

            <AppText variant="caption" weight="700" style={{ textAlign: locale.textAlignStart }}>
              {t('parentPortal.otpChannel')}
            </AppText>
            <View style={[styles.chipsRow, { flexDirection: locale.rowDirection }]}>
              <FilterChip
                label={t('parentPortal.channelMobile')}
                selected
                onPress={() => undefined}
              />
            </View>

            {errorMsg ? (
              <AppText variant="caption" accessibilityRole="alert" style={{ color: masariColors.error }}>
                {errorMsg}
              </AppText>
            ) : null}

            <PrimaryButton
              icon="arrow-forward-circle-outline"
              loading={busy}
              disabled={busy || !mobile.trim()}
              label={t('parentPortal.registerBtn')}
              onPress={() => {
                void handleSendOtp();
              }}
            />
          </View>
        ) : (
          <View style={[styles.card, masariShadows.card]}>
            <View style={[styles.demoOtpBanner, { flexDirection: locale.rowDirection }]}>
              <Ionicons name="information-circle-outline" size={20} color={masariColors.violet} />
              <View style={{ flex: 1, gap: 2 }}>
                <AppText variant="bodySmall" weight="700" style={{ textAlign: locale.textAlignStart }}>
                  {t('parentPortal.otpTitle')}
                </AppText>
                <AppText variant="caption" muted style={{ textAlign: locale.textAlignStart }}>
                  {t('parentPortal.otpDemoHint')}
                </AppText>
                <AppText variant="bodySmall" weight="700" style={{ color: masariColors.violet }}>
                  {challenge.normalizedPhone}
                </AppText>
              </View>
            </View>

            <TextInput
              value={otpInput}
              onChangeText={setOtpInput}
              keyboardType="number-pad"
              maxLength={6}
              placeholder={t('parentPortal.otpInput')}
              placeholderTextColor={masariColors.textSecondary}
              style={[
                styles.input,
                {
                  textAlign: 'center',
                  fontFamily: resolveSansFontFamily('700', locale.isRTL),
                },
              ]}
            />

            {errorMsg ? (
              <AppText variant="caption" accessibilityRole="alert" style={{ color: masariColors.error }}>
                {errorMsg}
              </AppText>
            ) : null}

            <PrimaryButton
              icon="checkmark-circle-outline"
              loading={busy}
              disabled={busy || otpInput.trim().length !== 6}
              label={t('parentPortal.verifyOtpBtn')}
              onPress={() => {
                void handleVerifyOtp();
              }}
            />
            <SecondaryButton
              compact
              icon="refresh-outline"
              disabled={busy}
              label={locale.isRTL ? 'إعادة إرسال الرمز (SMS)' : 'Resend SMS verification code'}
              onPress={() => {
                void handleSendOtp(true);
              }}
            />
            <SecondaryButton
              compact
              icon="create-outline"
              disabled={busy}
              label={locale.isRTL ? 'تعديل رقم الجوال' : 'Change phone number'}
              onPress={() => {
                challengeRef.current?.dispose();
                challengeRef.current = null;
                setChallenge(null);
                setOtpInput('');
                setErrorMsg(null);
              }}
            />
          </View>
        )}

        <View
          nativeID="parent-phone-recaptcha"
          style={[styles.recaptcha, Platform.OS !== 'web' && styles.nativeRecaptcha]}
        />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 0, paddingVertical: 0, maxWidth: '100%' },
  body: { padding: 20, gap: 16, maxWidth: 520, width: '100%', alignSelf: 'center', paddingBottom: 36 },
  hero: { alignItems: 'center', gap: 10 },
  centerText: { textAlign: 'center' },
  card: {
    backgroundColor: masariColors.surface,
    borderRadius: masariRadii.lg,
    borderWidth: 1,
    borderColor: masariColors.border,
    padding: 16,
    gap: 12,
  },
  chipsRow: { flexWrap: 'wrap', gap: 8 },
  input: {
    minHeight: 46,
    padding: 12,
    borderRadius: masariRadii.md,
    borderWidth: 1,
    borderColor: masariColors.borderStrong,
    backgroundColor: masariColors.surfaceSubtle,
    color: masariColors.textPrimary,
  },
  demoOtpBanner: {
    gap: 10,
    backgroundColor: masariColors.softLavender,
    borderRadius: masariRadii.md,
    padding: 12,
    alignItems: 'flex-start',
  },
  verifiedSessionBox: {
    gap: 10,
    backgroundColor: masariColors.softSage,
    borderRadius: masariRadii.md,
    padding: 12,
  },
  recaptcha: { minHeight: 78 },
  nativeRecaptcha: { minHeight: 0 },
});
