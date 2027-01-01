import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Switch, TextInput, View } from 'react-native';

import {
  AppText,
  PrimaryButton,
  SecondaryButton,
  SectionHeader,
  StatusBadge,
} from '@/components/ui';
import { ParentConsentGovernanceSection } from '@/features/parent/ParentDashboardSections';
import { ParentPortalShell } from '@/features/parent/ParentPortalShell';
import { useParentPortalData } from '@/features/parent/useParentPortalData';
import { useAppLocale } from '@/hooks/useAppLocale';
import {
  masariColors,
  masariRadii,
  masariShadows,
  resolveSansFontFamily,
} from '@/styles/tokens';

export default function ParentControlsScreen(): React.JSX.Element {
  const { t } = useTranslation('common');
  const locale = useAppLocale();
  const portal = useParentPortalData();

  const st = portal.activeStudent?.student;
  const saved = st?.guardian_settings;

  const [nDeadlines, setNDeadlines] = useState<boolean | null>(null);
  const [nDrafts, setNDrafts] = useState<boolean | null>(null);
  const [nSkills, setNSkills] = useState<boolean | null>(null);
  const [nSafety, setNSafety] = useState<boolean | null>(null);
  const [newInviteCode, setNewInviteCode] = useState('');

  const effDeadlines = nDeadlines ?? saved?.notify_on_deadlines ?? true;
  const effDrafts = nDrafts ?? saved?.notify_on_application_drafts ?? true;
  const effSkills = nSkills ?? saved?.notify_on_skill_verifications ?? true;
  const effSafety = nSafety ?? saved?.notify_on_safety_blocks ?? true;

  const approvals = st?.application_approvals ?? [];
  const pendingCount = approvals.filter(
    (a) =>
      a.status === 'DRAFT' &&
      a.parent_approval_required &&
      a.student_approved &&
      !a.parent_approved,
  ).length;
  const interviewCount = approvals.filter(
    (a) => a.last_reply?.type === 'interview',
  ).length;
  const aiCount = (st?.passport_skills ?? []).filter(
    (sk) => sk.reviewed_by_ai,
  ).length;
  const deadlines = st?.upcoming_deadlines ?? [];
  const nearestDays = deadlines.reduce<number | null>((best, d) => {
    if (typeof d.days_remaining !== 'number' || d.days_remaining < 0) return best;
    return best === null ? d.days_remaining : Math.min(best, d.days_remaining);
  }, null);

  const handleSaveAlertPrefs = async () => {
    await portal.saveSettings({
      notify_on_deadlines: effDeadlines,
      notify_on_application_drafts: effDrafts,
      notify_on_skill_verifications: effSkills,
      notify_on_safety_blocks: effSafety,
    });
  };

  return (
    <ParentPortalShell
      activeScreen="controls"
      title={
        locale.isRTL
          ? 'صلاحيات وإعدادات ولي الأمر'
          : 'Guardian Controls & Access'
      }
      requireStudentAccess={false}
      portal={portal}>
      {/* Guardian Permissions & Notification Preferences */}
      {portal.activeStudent && portal.activeStudent.access_allowed ? (
        <>
          <SectionHeader
            title={
              locale.isRTL
                ? 'ضوابط الاعتماد وتفضيلات التنبيهات'
                : 'Approval Guardrails & Alert Preferences'
            }
          />
          <View style={[styles.card, masariShadows.card]}>
            <View
              style={[styles.prefRow, { flexDirection: locale.rowDirection }]}>
              <View style={styles.flexOne}>
                <AppText
                  variant="bodySmall"
                  weight="700"
                  style={{ textAlign: locale.textAlignStart }}>
                  {locale.isRTL
                    ? 'قفل الإرسال المزدوج لطلبات التقديم الخارجية'
                    : '2-Level Sign-Off Lock on External Applications'}
                </AppText>
                <AppText
                  variant="caption"
                  muted
                  style={{ textAlign: locale.textAlignStart }}>
                  {portal.isMinorMode
                    ? locale.isRTL
                      ? 'مفعّل إلزامياً للطلاب دون 18 سنة مع بصمة محتوى SHA-256.'
                      : 'Locked ON for students under 18 with SHA-256 content fingerprint protection.'
                    : locale.isRTL
                      ? 'غير مطلوب للطلاب 18+ (يدير الطالب البالغ طلباته بنفسه).'
                      : 'Off for 18+ adult students (adult monitoring is read-only).'}
                </AppText>
              </View>
              <StatusBadge
                tone={portal.isMinorMode ? 'warning' : 'neutral'}
                label={
                  portal.isMinorMode
                    ? locale.isRTL
                      ? 'إلزامي (<18)'
                      : 'Mandatory (<18)'
                    : locale.isRTL
                      ? 'قراءة فقط (18+)'
                      : 'Read-Only (18+)'
                }
              />
            </View>

            <ToggleRow
              title={
                locale.isRTL
                  ? 'تنبيهات مواعيد إغلاق الفرص والتدريب'
                  : 'Opportunity & Internship Deadline Alerts'
              }
              subtitle={
                locale.isRTL
                  ? 'إشعار قبل إغلاق مواعيد التقديم المحفوظة والمطابقة.'
                  : 'Alert before saved and matched UAE opportunity deadlines close.'
              }
              value={effDeadlines}
              onChange={setNDeadlines}
              isRTL={locale.isRTL}
            />
            <ToggleRow
              title={
                locale.isRTL
                  ? 'تنبيهات مسودات التقديم الجاهزة للتوقيع'
                  : 'Application Sign-Off & Employer Reply Alerts'
              }
              subtitle={
                locale.isRTL
                  ? 'إشعار فوري عند اعتماد الطالب لمسودة أو ورود رد من جهة التدريب.'
                  : 'Notify when a student approves a draft or receives an employer reply.'
              }
              value={effDrafts}
              onChange={setNDrafts}
              isRTL={locale.isRTL}
            />
            <ToggleRow
              title={
                locale.isRTL
                  ? 'تحديثات جواز مهارات المستقبل'
                  : 'Future Skills Passport Verification Alerts'
              }
              subtitle={
                locale.isRTL
                  ? 'إشعار عند اجتياز الطالب مهمة مهارية بتقييم الذكاء الاصطناعي.'
                  : 'Notify when practical skills earn a "Reviewed by AI" verification.'
              }
              value={effSkills}
              onChange={setNSkills}
              isRTL={locale.isRTL}
            />
            <ToggleRow
              title={
                locale.isRTL
                  ? 'تنبيهات درع الخصوصية وحواجز الأمان'
                  : 'Safety & Anti-Phishing Shield Alerts'
              }
              subtitle={
                locale.isRTL
                  ? 'إشعار عند حظر أي طلب بيانات خاصة في رسائل خارجية.'
                  : 'Notify whenever the safety engine blocks suspicious external requests.'
              }
              value={effSafety}
              onChange={setNSafety}
              isRTL={locale.isRTL}
            />

            <PrimaryButton
              compact
              icon="save-outline"
              loading={portal.busy}
              disabled={portal.busy}
              label={
                locale.isRTL
                  ? 'حفظ إعدادات التنبيهات'
                  : 'Save Notification & Control Settings'
              }
              onPress={() => {
                void handleSaveAlertPrefs();
              }}
            />
          </View>

          <ParentConsentGovernanceSection
            activeStudent={portal.activeStudent}
            audit={portal.activeStudent.consent_audit}
            isMinorMode={portal.isMinorMode}
            isWebJudgeDemo={portal.isWebJudgeDemo}
            busy={portal.busy}
            pendingApprovalsCount={pendingCount}
            aiReviewedSkillsCount={aiCount}
            deadlinesCount={deadlines.length}
            nearestDays={nearestDays}
            interviewRepliesCount={interviewCount}
            onPauseConsent={() => {
              void portal.pauseOrRestoreConsent(false);
            }}
          />
        </>
      ) : null}

      {/* Link Another Student Invitation Code */}
      {!portal.isWebJudgeDemo ? (
        <>
          <SectionHeader
            title={
              locale.isRTL
                ? 'ربط حساب طالب إضافي برمز الدعوة'
                : 'Link Another Student Account'
            }
          />
          <View style={[styles.card, masariShadows.card]}>
            <TextInput
              value={newInviteCode}
              onChangeText={setNewInviteCode}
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
            <PrimaryButton
              compact
              icon="person-add-outline"
              loading={portal.busy}
              disabled={portal.busy || !newInviteCode.trim()}
              label={
                locale.isRTL
                  ? 'تفعيل رمز الدعوة وربط الطالب'
                  : 'Claim Invitation Code & Link Student'
              }
              onPress={() => {
                void portal.claimAnotherStudent(newInviteCode).then((ok) => {
                  if (ok) setNewInviteCode('');
                });
              }}
            />
          </View>
        </>
      ) : null}

      {/* Session Exit & Device Phone Unlink */}
      <SectionHeader
        title={locale.isRTL ? 'إدارة الجلسة' : 'Session & Account Switching'}
      />
      <View style={[styles.card, masariShadows.card]}>
        <SecondaryButton
          icon="arrow-back-outline"
          label={
            portal.isWebJudgeDemo
              ? locale.isRTL
                ? 'العودة إلى مساحة الطالب'
                : 'Back to Student Workspace'
              : t('parentPortal.signOutParent')
          }
          onPress={portal.exitParentPortal}
        />
        {!portal.isWebJudgeDemo ? (
          <SecondaryButton
            compact
            destructive
            icon="log-out-outline"
            label={
              locale.isRTL
                ? 'إلغاء ربط رقم الجوال من هذا الجهاز'
                : 'Sign Out Parent Phone from Device'
            }
            onPress={() => {
              void portal.fullPhoneSignOut();
            }}
          />
        ) : null}
      </View>
    </ParentPortalShell>
  );
}

function ToggleRow({
  title,
  subtitle,
  value,
  onChange,
  isRTL,
}: {
  readonly title: string;
  readonly subtitle: string;
  readonly value: boolean;
  readonly onChange: (val: boolean) => void;
  readonly isRTL: boolean;
}): React.JSX.Element {
  return (
    <View
      style={[
        styles.prefRow,
        { flexDirection: isRTL ? 'row-reverse' : 'row' },
      ]}>
      <View style={styles.flexOne}>
        <AppText
          variant="bodySmall"
          weight="600"
          style={{ textAlign: isRTL ? 'right' : 'left' }}>
          {title}
        </AppText>
        <AppText
          variant="caption"
          muted
          style={{ textAlign: isRTL ? 'right' : 'left' }}>
          {subtitle}
        </AppText>
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{
          false: masariColors.borderStrong,
          true: masariColors.primary,
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: masariColors.surface,
    borderRadius: masariRadii.lg,
    borderWidth: 1,
    borderColor: masariColors.border,
    padding: 16,
    gap: 12,
  },
  prefRow: {
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: masariColors.surfaceSubtle,
  },
  flexOne: { flex: 1, minWidth: 170, gap: 2 },
  input: {
    minHeight: 45,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: masariRadii.md,
    borderWidth: 1,
    borderColor: masariColors.borderStrong,
    backgroundColor: masariColors.surfaceSubtle,
    color: masariColors.textPrimary,
  },
});
