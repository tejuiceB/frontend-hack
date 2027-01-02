import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import {
  AppText,
  EmptyState,
  FilterChip,
  SectionHeader,
  StatusBadge,
} from '@/components/ui';
import { ParentPortalShell } from '@/features/parent/ParentPortalShell';
import { useParentPortalData } from '@/features/parent/useParentPortalData';
import { useAppLocale } from '@/hooks/useAppLocale';
import { masariColors, masariRadii, masariShadows } from '@/styles/tokens';

type ActivityFilter = 'all' | 'alerts' | 'milestones' | 'safety';

export default function ParentActivityScreen(): React.JSX.Element {
  const { t } = useTranslation('common');
  const locale = useAppLocale();
  const portal = useParentPortalData();
  const [filter, setFilter] = useState<ActivityFilter>('all');

  const st = portal.activeStudent?.student;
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

  const alerts: {
    id: string;
    title: string;
    body: string;
    badge: string;
    tone: 'warning' | 'success' | 'primary' | 'violet';
    icon: keyof typeof Ionicons.glyphMap;
  }[] = [];

  if (pendingCount > 0) {
    alerts.push({
      id: 'al-signoff',
      title: locale.isRTL
        ? 'طلب تقديم ينتظر اعتمادك'
        : 'Application Awaiting Your Sign-Off',
      body: locale.isRTL
        ? `اعتمد الطالب ${pendingCount} مسودة تقديم وسيرة ذاتية وتنتظر قرارك.`
        : `${pendingCount} student-approved draft(s) require your review in Applications & CV.`,
      badge: locale.isRTL ? 'إجراء مطلوب' : 'Action Needed',
      tone: 'warning',
      icon: 'alert-circle-outline',
    });
  }
  if (interviewCount > 0) {
    alerts.push({
      id: 'al-interview',
      title: locale.isRTL
        ? 'دعوة مقابلة من جهة التدريب'
        : 'Employer Interview Invitation',
      body: locale.isRTL
        ? `وردت ${interviewCount} دعوة مقابلة ويمكن للطالب التدرب عليها الآن.`
        : `${interviewCount} application(s) received an interview invitation.`,
      badge: locale.isRTL ? 'جديد' : 'New',
      tone: 'success',
      icon: 'videocam-outline',
    });
  }
  if (aiCount > 0) {
    alerts.push({
      id: 'al-skills',
      title: locale.isRTL
        ? 'توثيق مهارة عملية بالذكاء الاصطناعي'
        : 'AI-Reviewed Practical Skill Recorded',
      body: locale.isRTL
        ? `تم توثيق ${aiCount} مهارة عملية بنجاح في جواز مهارات المستقبل.`
        : `${aiCount} skill(s) verified against 3 rubric criteria ("Reviewed by AI").`,
      badge: locale.isRTL ? 'موثّق' : 'Verified',
      tone: 'primary',
      icon: 'ribbon-outline',
    });
  }
  if (deadlines.length > 0) {
    alerts.push({
      id: 'al-deadlines',
      title: locale.isRTL
        ? 'مواعيد التقديم على الفرص المناسبة للعمر'
        : 'Tracked Age-Safe Opportunity Deadlines',
      body: locale.isRTL
        ? `${deadlines.length} فرصة نشطة متابعة${nearestDays !== null ? ` (أقرب موعد خلال ${nearestDays} يوم)` : ''}.`
        : `${deadlines.length} opportunity deadline(s) active${nearestDays !== null ? ` (nearest in ${nearestDays} days)` : ''}.`,
      badge:
        nearestDays !== null
          ? locale.isRTL
            ? `${nearestDays} يوم`
            : `${nearestDays}d`
          : locale.isRTL
            ? 'نشط'
            : 'Active',
      tone: 'violet',
      icon: 'calendar-outline',
    });
  }
  alerts.push({
    id: 'al-shield',
    title: locale.isRTL
      ? 'درع الخصوصية وحذف الهويات نشط'
      : 'Pre-Storage PII & Private-ID Scrubbing Active',
    body: locale.isRTL
      ? 'تُحذف أرقام الهوية الإماراتية والجوازات قبل الحفظ وتبقى المحادثات خاصة بالطالب.'
      : 'Emirates IDs and passport numbers are scrubbed prior to storage; private advisor chats remain hidden.',
    badge: locale.isRTL ? 'محمي' : 'Protected',
    tone: 'success',
    icon: 'shield-checkmark-outline',
  });

  const activities = (st?.recent_activities ?? []).filter((act) => {
    if (filter === 'safety') {
      return (
        act.status === 'blocked' ||
        act.agent.toLowerCase().includes('safety') ||
        act.agent.toLowerCase().includes('approvallock')
      );
    }
    return true;
  });

  return (
    <ParentPortalShell
      activeScreen="activity"
      title={
        locale.isRTL
          ? 'نشاط الذكاء الاصطناعي والتنبيهات'
          : 'AI Activity & Guardian Alerts'
      }
      portal={portal}>
      {/* Filter Chips */}
      <View style={[styles.chipsRow, { flexDirection: locale.rowDirection }]}>
        {(
          [
            ['all', locale.isRTL ? 'كل السجلات' : 'All Logs & Alerts'],
            ['alerts', locale.isRTL ? 'التنبيهات المهمة' : 'Important Alerts'],
            ['milestones', locale.isRTL ? 'خطوات الذكاء' : 'AI Milestones'],
            [
              'safety',
              locale.isRTL ? 'الأمان والاعتمادات' : 'Safety & Approval Locks',
            ],
          ] as const
        ).map(([k, label]) => (
          <FilterChip
            key={k}
            label={label}
            selected={filter === k}
            onPress={() => setFilter(k)}
          />
        ))}
      </View>

      {filter === 'all' || filter === 'alerts' ? (
        <>
          <SectionHeader title={t('parentPortal.notificationsSection')} />
          <View style={[styles.card, masariShadows.card]}>
            {alerts.map((al) => (
              <View
                key={al.id}
                style={[
                  styles.itemRow,
                  { flexDirection: locale.rowDirection },
                ]}>
                <Ionicons
                  name={al.icon}
                  size={20}
                  color={masariColors.primary}
                />
                <View style={styles.flexOne}>
                  <AppText
                    variant="bodySmall"
                    weight="700"
                    style={{ textAlign: locale.textAlignStart }}>
                    {al.title}
                  </AppText>
                  <AppText
                    variant="caption"
                    muted
                    style={{ textAlign: locale.textAlignStart }}>
                    {al.body}
                  </AppText>
                </View>
                <StatusBadge tone={al.tone} label={al.badge} />
              </View>
            ))}
          </View>
        </>
      ) : null}

      {filter !== 'alerts' ? (
        <>
          <SectionHeader
            title={
              locale.isRTL
                ? 'سجل إجراءات الوكلاء الذكيين (خالي من البيانات الشخصية)'
                : 'Privacy-Safe AI Agent Execution Timeline'
            }
          />
          <View style={[styles.card, masariShadows.card]}>
            <AppText
              variant="caption"
              muted
              style={{ textAlign: locale.textAlignStart }}>
              {locale.isRTL
                ? 'يعرض هذا السجل إجراءات المطابقة والمراجعة وحواجز الأمان فقط دون كشف المحادثات الخاصة للطالب.'
                : 'Displays sanitized agent milestones, rubric verifications, and safety/fingerprint guards without exposing student chat messages.'}
            </AppText>

            {activities.length === 0 ? (
              <EmptyState
                icon="pulse-outline"
                title={
                  locale.isRTL
                    ? 'لا توجد سجلات مطابقة لهذا الفلتر'
                    : 'No events match this filter'
                }
                description={
                  locale.isRTL
                    ? 'اختر «كل السجلات» لعرض كامل النشاط.'
                    : 'Switch back to All Logs & Alerts to inspect all milestone events.'
                }
              />
            ) : (
              activities.map((act) => (
                <View key={act.id} style={styles.activityCard}>
                  <View
                    style={[
                      styles.rowBetween,
                      { flexDirection: locale.rowDirection },
                    ]}>
                    <StatusBadge
                      tone={
                        act.status === 'blocked'
                          ? 'warning'
                          : act.status === 'failed'
                            ? 'error'
                            : 'violet'
                      }
                      icon="hardware-chip-outline"
                      label={act.agent}
                    />
                    <View
                      style={[
                        styles.chipsRow,
                        { flexDirection: locale.rowDirection },
                      ]}>
                      <StatusBadge
                        tone={
                          act.status === 'blocked'
                            ? 'warning'
                            : act.status === 'completed'
                              ? 'success'
                              : 'neutral'
                        }
                        label={
                          locale.isRTL
                            ? act.status === 'completed'
                              ? 'مكتمل'
                              : act.status === 'blocked'
                                ? 'محظور'
                                : act.status === 'failed'
                                  ? 'فشل'
                                  : 'قيد التنفيذ'
                            : act.status.toUpperCase()
                        }
                      />
                      {act.time ? (
                        <AppText variant="caption" muted>
                          {act.time}
                        </AppText>
                      ) : null}
                    </View>
                  </View>
                  <AppText
                    variant="bodySmall"
                    weight="700"
                    style={{ textAlign: locale.textAlignStart }}>
                    {act.action}
                  </AppText>
                  <AppText
                    variant="caption"
                    muted
                    style={{ textAlign: locale.textAlignStart }}>
                    {act.reason}
                  </AppText>
                </View>
              ))
            )}
          </View>
        </>
      ) : null}
    </ParentPortalShell>
  );
}

const styles = StyleSheet.create({
  chipsRow: { flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  rowBetween: {
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  flexOne: { flex: 1, minWidth: 140, gap: 2 },
  card: {
    backgroundColor: masariColors.surface,
    borderRadius: masariRadii.lg,
    borderWidth: 1,
    borderColor: masariColors.border,
    padding: 16,
    gap: 12,
  },
  itemRow: {
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: masariColors.surfaceSubtle,
  },
  activityCard: {
    backgroundColor: masariColors.surfaceSubtle,
    borderRadius: masariRadii.md,
    borderWidth: 1,
    borderColor: masariColors.border,
    padding: 12,
    gap: 6,
  },
});
