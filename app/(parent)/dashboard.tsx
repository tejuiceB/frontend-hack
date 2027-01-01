import { Ionicons } from '@expo/vector-icons';
import { useRouter, type Href } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import {
  AppText,
  PrimaryButton,
  ProgressBar,
  SecondaryButton,
  SectionHeader,
  StatCard,
  StatusBadge,
} from '@/components/ui';
import { formatShortDate } from '@/features/parent/ParentDashboardSections';
import { ParentPortalShell } from '@/features/parent/ParentPortalShell';
import {
  PARENT_NAV_ITEMS,
  useParentPortalData,
} from '@/features/parent/useParentPortalData';
import { useAppLocale } from '@/hooks/useAppLocale';
import { masariColors, masariRadii, masariShadows } from '@/styles/tokens';

export default function ParentOverviewDashboardScreen(): React.JSX.Element {
  const { t } = useTranslation('common');
  const locale = useAppLocale();
  const router = useRouter();
  const portal = useParentPortalData();

  const activeStudent = portal.activeStudent;
  const st = activeStudent?.student;
  const readiness = st?.readiness_breakdown;
  const roadmap = st?.roadmap_summary;
  const tasks = st?.tasks ?? [];
  const doneCount = tasks.filter((item) => item.done).length;
  const deadlines = st?.upcoming_deadlines ?? [];
  const nearestDays = deadlines.reduce<number | null>((best, d) => {
    if (typeof d.days_remaining !== 'number' || d.days_remaining < 0) return best;
    return best === null ? d.days_remaining : Math.min(best, d.days_remaining);
  }, null);

  const passportSkills = st?.passport_skills ?? [];
  const aiVerifiedCount =
    readiness?.verified_skills_count ??
    passportSkills.filter((sk) => sk.reviewed_by_ai).length;
  const endorsementsCount = st?.guardian_endorsements?.length ?? 0;

  const approvals = st?.application_approvals ?? [];
  const pendingSignOffCount = approvals.filter(
    (a) =>
      a.status === 'DRAFT' &&
      a.parent_approval_required &&
      a.student_approved &&
      !a.parent_approved,
  ).length;
  const sentCount = approvals.filter((a) => a.status === 'SENT').length;
  const interviewCount = approvals.filter(
    (a) => a.last_reply?.type === 'interview',
  ).length;

  const profileCompletionPct =
    readiness?.profile_completion_pct ?? st?.profile_completion_pct ?? 100;
  const maxCommute = st?.guardian_settings?.max_commute_minutes ?? 30;
  const parentGoalsCount = st?.parent_goals?.length ?? 0;

  const careerChips = Array.from(
    new Set(
      [
        ...(st?.career_goal ? [st.career_goal] : []),
        ...(st?.preferred_roles ?? []),
        ...(st?.career_interests ?? []),
      ]
        .map((c) => c.trim())
        .filter(Boolean),
    ),
  ).slice(0, 4);

  const go = (route: string) => router.replace(route as Href);

  return (
    <ParentPortalShell
      activeScreen="overview"
      title={t('parentPortal.dashboardTitle')}
      portal={portal}>
      {/* 1. Student Identity, Career Track & Readiness Card */}
      <View style={[styles.card, masariShadows.card]}>
        <View style={[styles.rowBetween, { flexDirection: locale.rowDirection }]}>
          <View style={styles.flexOne}>
            <AppText
              variant="subtitle"
              weight="700"
              style={{ textAlign: locale.textAlignStart }}>
              {st?.full_name || activeStudent?.student_name}
              {typeof (st?.age ?? activeStudent?.student_age) === 'number'
                ? ` (${st?.age ?? activeStudent?.student_age})`
                : ''}
            </AppText>
            <AppText
              variant="caption"
              muted
              style={{ textAlign: locale.textAlignStart }}>
              {[
                st?.education_level?.replace(/_/g, ' '),
                st?.institution,
                st?.emirate,
              ]
                .filter(Boolean)
                .join(' · ')}
            </AppText>
          </View>
          <StatusBadge
            tone="success"
            icon="shield-checkmark-outline"
            label={t('parentPortal.statusApproved')}
          />
        </View>

        {careerChips.length > 0 ? (
          <View style={[styles.chipsRow, { flexDirection: locale.rowDirection }]}>
            {careerChips.map((chip, idx) => (
              <StatusBadge
                key={`${chip}-${idx}`}
                tone={idx === 0 ? 'primary' : 'neutral'}
                icon={idx === 0 ? 'compass-outline' : 'sparkles-outline'}
                label={chip}
              />
            ))}
          </View>
        ) : null}

        <View style={styles.progressSection}>
          <View style={[styles.rowBetween, { flexDirection: locale.rowDirection }]}>
            <AppText variant="caption" weight="700">
              {locale.isRTL
                ? 'جاهزية المسار المهني والملف'
                : 'Overall Career & Profile Readiness'}
            </AppText>
            <AppText variant="caption" weight="700" style={{ color: masariColors.primary }}>
              {roadmap ? `${roadmap.completed_steps}/${roadmap.total_steps}` : `${profileCompletionPct}%`}
            </AppText>
          </View>
          <ProgressBar
            value={roadmap ? roadmap.progress_pct : profileCompletionPct}
            tone="primary"
          />
        </View>

        <View style={[styles.chipsRow, { flexDirection: locale.rowDirection }]}>
          <StatusBadge
            tone={readiness?.cv_ready !== false ? 'success' : 'warning'}
            icon="document-text-outline"
            label={
              readiness?.cv_ready !== false
                ? locale.isRTL
                  ? 'سيرة آمنة جاهزة'
                  : 'Teen-Safe CV Ready'
                : locale.isRTL
                  ? 'السيرة قيد الإعداد'
                  : 'CV In Progress'
            }
          />
          <StatusBadge
            tone="primary"
            icon="car-outline"
            label={
              locale.isRTL
                ? `حد التنقل: ≤${maxCommute}د`
                : `Commute Guardrail: ≤${maxCommute}m`
            }
          />
          {st?.last_active_at ? (
            <StatusBadge
              tone="neutral"
              icon="time-outline"
              label={
                locale.isRTL
                  ? `نشط: ${formatShortDate(st.last_active_at).slice(0, 10)}`
                  : `Active: ${formatShortDate(st.last_active_at).slice(0, 10)}`
              }
            />
          ) : null}
        </View>
      </View>

      {/* 2. Clickable 6-KPI Summary Grid (Jumps straight to dedicated screens) */}
      <View style={[styles.statsRow, { flexDirection: locale.rowDirection }]}>
        <Pressable
          accessibilityRole="button"
          onPress={() => go('/(parent)/parent-learning')}
          style={styles.statCol}>
          <StatCard
            icon="checkmark-done-outline"
            label={locale.isRTL ? 'المهام والأهداف' : 'Tasks & Goals'}
            value={`${doneCount}/${tasks.length}`}
            tone="primary"
          />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => go('/(parent)/parent-career')}
          style={styles.statCol}>
          <StatCard
            icon="calendar-outline"
            label={locale.isRTL ? 'المواعيد والفرص' : 'Deadlines'}
            value={
              nearestDays !== null
                ? `${deadlines.length} (${nearestDays}d)`
                : String(deadlines.length)
            }
            tone="warning"
          />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => go('/(parent)/parent-applications')}
          style={styles.statCol}>
          <StatCard
            icon="mail-open-outline"
            label={locale.isRTL ? 'طلبات التقديم' : 'Applications'}
            value={
              pendingSignOffCount > 0
                ? `${pendingSignOffCount} pending / ${approvals.length}`
                : `${sentCount} sent / ${approvals.length}`
            }
            tone={pendingSignOffCount > 0 ? 'warning' : 'violet'}
          />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => go('/(parent)/parent-skills')}
          style={styles.statCol}>
          <StatCard
            icon="ribbon-outline"
            label={locale.isRTL ? 'جواز المهارات' : 'Skills & Endorsed'}
            value={`${aiVerifiedCount} AI · ${endorsementsCount} ★`}
            tone="primary"
          />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => go('/(parent)/parent-activity')}
          style={styles.statCol}>
          <StatCard
            icon="pulse-outline"
            label={locale.isRTL ? 'نشاط الذكاء' : 'AI Milestones'}
            value={String(st?.recent_activities?.length ?? 0)}
            tone="violet"
          />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => go('/(parent)/parent-controls')}
          style={styles.statCol}>
          <StatCard
            icon="shield-checkmark-outline"
            label={locale.isRTL ? 'حماية الخصوصية' : 'Privacy Guard'}
            value={locale.isRTL ? '0 بيانات خاصة' : 'Zero PII'}
            tone="primary"
          />
        </Pressable>
      </View>

      {/* 3. Priority Action Center (Only immediate items requiring parent attention) */}
      <SectionHeader
        title={
          locale.isRTL
            ? 'مركز الإجراءات السريعة لولي الأمر'
            : 'Priority Guardian Actions'
        }
      />
      <View style={[styles.card, masariShadows.card]}>
        {pendingSignOffCount > 0 ? (
          <View style={styles.priorityBoxWarning}>
            <View style={[styles.rowBetween, { flexDirection: locale.rowDirection }]}>
              <View style={styles.flexOne}>
                <AppText
                  variant="bodySmall"
                  weight="700"
                  style={{ textAlign: locale.textAlignStart }}>
                  {locale.isRTL
                    ? `${pendingSignOffCount} طلب تقديم بانتظار توقيعك`
                    : `${pendingSignOffCount} Application Draft Awaiting Your Sign-Off`}
                </AppText>
                <AppText
                  variant="caption"
                  muted
                  style={{ textAlign: locale.textAlignStart }}>
                  {locale.isRTL
                    ? 'افحص السيرة الذاتية المرفقة ورسالة التقديم لاعتماد الإرسال أو كتابة ملاحظة.'
                    : 'Review the 1-page teen-safe CV and cover letter to approve sending or send feedback.'}
                </AppText>
              </View>
              <PrimaryButton
                compact
                icon="checkmark-done-outline"
                label={locale.isRTL ? 'مراجعة الآن' : 'Review & Sign Off'}
                onPress={() => go('/(parent)/parent-applications')}
              />
            </View>
          </View>
        ) : null}

        {interviewCount > 0 ? (
          <View style={styles.priorityBoxSuccess}>
            <View style={[styles.rowBetween, { flexDirection: locale.rowDirection }]}>
              <View style={styles.flexOne}>
                <AppText
                  variant="bodySmall"
                  weight="700"
                  style={{ textAlign: locale.textAlignStart }}>
                  {locale.isRTL
                    ? `وردت ${interviewCount} دعوة مقابلة من جهة التدريب`
                    : `${interviewCount} Employer Interview Invitation Received`}
                </AppText>
                <AppText
                  variant="caption"
                  muted
                  style={{ textAlign: locale.textAlignStart }}>
                  {locale.isRTL
                    ? 'يمكنك الاطلاع على ملخص الدعوة أو تعيين هدف تدريب على المقابلة.'
                    : 'View the employer reply summary or assign an interview prep goal.'}
                </AppText>
              </View>
              <SecondaryButton
                compact
                icon="eye-outline"
                label={locale.isRTL ? 'عرض الرد' : 'View Reply'}
                onPress={() => go('/(parent)/parent-applications')}
              />
            </View>
          </View>
        ) : null}

        <View style={[styles.rowBetween, { flexDirection: locale.rowDirection }]}>
          <View style={styles.flexOne}>
            <AppText
              variant="bodySmall"
              weight="700"
              style={{ textAlign: locale.textAlignStart }}>
              {locale.isRTL
                ? `الأهداف الدراسية المعينة (${parentGoalsCount}) والفرص المتاحة (${deadlines.length})`
                : `Guardian Study Goals (${parentGoalsCount}) & Matched Opportunities (${deadlines.length})`}
            </AppText>
            <AppText
              variant="caption"
              muted
              style={{ textAlign: locale.textAlignStart }}>
              {locale.isRTL
                ? 'استخدم القائمة الجانبية لفتح كل شاشة بشكل مستقل ومنظّم.'
                : 'Use the sidebar or the workspace cards below to open each dedicated screen.'}
            </AppText>
          </View>
          <SecondaryButton
            compact
            icon="add-circle-outline"
            label={locale.isRTL ? 'تعيين هدف دراسي' : 'Assign Study Goal'}
            onPress={() => go('/(parent)/parent-learning')}
          />
        </View>
      </View>

      {/* 4. Dedicated Parent Workspace Screens Directory */}
      <SectionHeader
        title={
          locale.isRTL
            ? 'أقسام بوابة ولي الأمر'
            : 'Parent Portal Workspace Screens'
        }
      />
      <View style={[styles.modulesGrid, { flexDirection: locale.rowDirection }]}>
        {PARENT_NAV_ITEMS.filter((i) => i.key !== 'overview').map((mod) => (
          <Pressable
            key={mod.key}
            accessibilityRole="button"
            onPress={() => go(mod.route)}
            style={[styles.moduleCard, masariShadows.card]}>
            <View
              style={[styles.rowBetween, { flexDirection: locale.rowDirection }]}>
              <View style={styles.moduleIconWrap}>
                <Ionicons
                  name={mod.icon}
                  size={20}
                  color={masariColors.primary}
                />
              </View>
              {mod.key === 'applications' && pendingSignOffCount > 0 ? (
                <StatusBadge
                  tone="warning"
                  label={
                    locale.isRTL
                      ? `${pendingSignOffCount} بانتظارك`
                      : `${pendingSignOffCount} Pending`
                  }
                />
              ) : (
                <Ionicons
                  name={
                    locale.isRTL
                      ? 'chevron-back-outline'
                      : 'chevron-forward-outline'
                  }
                  size={18}
                  color={masariColors.textSecondary}
                />
              )}
            </View>
            <AppText
              variant="bodySmall"
              weight="700"
              style={{ textAlign: locale.textAlignStart }}>
              {locale.isRTL ? mod.titleAr : mod.titleEn}
            </AppText>
            <AppText
              variant="caption"
              muted
              style={{ textAlign: locale.textAlignStart }}>
              {locale.isRTL ? mod.descAr : mod.descEn}
            </AppText>
          </Pressable>
        ))}
      </View>
    </ParentPortalShell>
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
  progressSection: {
    gap: 6,
    paddingTop: 4,
  },
  chipsRow: { flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  rowBetween: {
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  flexOne: { flex: 1, minWidth: 150, gap: 2 },
  statsRow: { flexWrap: 'wrap', gap: 10 },
  statCol: { flexGrow: 1, flexBasis: 145, minWidth: 135 },
  priorityBoxWarning: {
    backgroundColor: '#FFF9EB',
    borderRadius: masariRadii.md,
    borderWidth: 1,
    borderColor: masariColors.warning,
    padding: 12,
  },
  priorityBoxSuccess: {
    backgroundColor: masariColors.softSage,
    borderRadius: masariRadii.md,
    borderWidth: 1,
    borderColor: masariColors.primary,
    padding: 12,
  },
  modulesGrid: {
    flexWrap: 'wrap',
    gap: 12,
  },
  moduleCard: {
    flexGrow: 1,
    flexBasis: 230,
    minWidth: 210,
    backgroundColor: masariColors.surface,
    borderRadius: masariRadii.lg,
    borderWidth: 1,
    borderColor: masariColors.border,
    padding: 14,
    gap: 8,
  },
  moduleIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: masariColors.softSage,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
