import React, { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import {
  AppText,
  FilterChip,
  SecondaryButton,
  SectionHeader,
  StatCard,
  StatusBadge,
} from '@/components/ui';
import { ParentApplicationsSection } from '@/features/parent/ParentDashboardSections';
import { ParentPortalShell } from '@/features/parent/ParentPortalShell';
import { useParentPortalData } from '@/features/parent/useParentPortalData';
import { useAppLocale } from '@/hooks/useAppLocale';
import {
  masariColors,
  masariRadii,
  masariShadows,
  resolveSansFontFamily,
} from '@/styles/tokens';

type AppFilter = 'all' | 'pending' | 'sent';

export default function ParentApplicationsScreen(): React.JSX.Element {
  const locale = useAppLocale();
  const portal = useParentPortalData();

  const [filter, setFilter] = useState<AppFilter>('all');
  const [selectedAppId, setSelectedAppId] = useState<string>('');
  const [feedbackNote, setFeedbackNote] = useState('');

  const st = portal.activeStudent?.student;
  const approvals = st?.application_approvals ?? [];
  const pendingCount = approvals.filter(
    (a) =>
      a.status === 'DRAFT' &&
      a.parent_approval_required &&
      a.student_approved &&
      !a.parent_approved,
  ).length;
  const sentCount = approvals.filter((a) => a.status === 'SENT').length;
  const replyCount = approvals.filter((a) => Boolean(a.last_reply)).length;

  const filteredApprovals = approvals.filter((a) => {
    if (filter === 'pending') {
      return (
        a.status === 'DRAFT' &&
        (!a.parent_approved || !a.student_approved)
      );
    }
    if (filter === 'sent') return a.status === 'SENT' || Boolean(a.last_reply);
    return true;
  });

  const targetApp =
    approvals.find((a) => a.app_id === selectedAppId) ?? approvals[0] ?? null;

  const handleSendRevisionNote = async () => {
    if (!targetApp || !feedbackNote.trim()) return;
    const ok = await portal.addItem({
      kind: 'application_note',
      title: targetApp.opportunity_title,
      subtitle: targetApp.organization,
      note: feedbackNote.trim(),
      target_id: targetApp.app_id,
    });
    if (ok) {
      setFeedbackNote('');
    }
  };

  return (
    <ParentPortalShell
      activeScreen="applications"
      title={
        locale.isRTL
          ? 'طلبات التقديم والسيرة الذاتية'
          : 'Applications & CV Approvals'
      }
      portal={portal}>
      {/* Application KPIs */}
      <View style={[styles.statsRow, { flexDirection: locale.rowDirection }]}>
        <View style={styles.statCol}>
          <StatCard
            icon="hourglass-outline"
            label={locale.isRTL ? 'بانتظار توقيعك' : 'Awaiting Sign-Off'}
            value={String(pendingCount)}
            tone={pendingCount > 0 ? 'warning' : 'primary'}
          />
        </View>
        <View style={styles.statCol}>
          <StatCard
            icon="paper-plane-outline"
            label={locale.isRTL ? 'الطلبات المرسلة' : 'Sent Applications'}
            value={String(sentCount)}
            tone="primary"
          />
        </View>
        <View style={styles.statCol}>
          <StatCard
            icon="chatbubbles-outline"
            label={locale.isRTL ? 'ردود جهات التدريب' : 'Employer Replies'}
            value={String(replyCount)}
            tone="violet"
          />
        </View>
      </View>

      {/* Filter Row */}
      <View style={[styles.chipsRow, { flexDirection: locale.rowDirection }]}>
        {(
          [
            ['all', locale.isRTL ? 'جميع الطلبات' : 'All Applications'],
            [
              'pending',
              locale.isRTL
                ? `قيد المراجعة (${pendingCount})`
                : `Drafts & Pending (${pendingCount})`,
            ],
            ['sent', locale.isRTL ? 'المرسلة والردود' : 'Sent & Employer Replies'],
          ] as const
        ).map(([key, label]) => (
          <FilterChip
            key={key}
            label={label}
            selected={filter === key}
            onPress={() => setFilter(key)}
          />
        ))}
      </View>

      {/* Full 2-Level Approval & CV Inspector */}
      <ParentApplicationsSection
        approvals={filteredApprovals}
        isMinorMode={portal.isMinorMode}
        busy={portal.busy}
        onDecide={(appId, ok, fp) => {
          void portal.decideApplication(appId, ok, fp);
        }}
      />

      {/* Guardian Application Revision / Guidance Note Composer */}
      {portal.isMinorMode && approvals.length > 0 ? (
        <>
          <SectionHeader
            title={
              locale.isRTL
                ? 'إرسال ملاحظة مراجعة للطالب حول السيرة أو الخطاب'
                : 'Send Revision Feedback on Student Draft'
            }
          />
          <View style={[styles.card, masariShadows.card]}>
            <View
              style={[styles.chipsRow, { flexDirection: locale.rowDirection }]}>
              {approvals.map((app) => (
                <FilterChip
                  key={app.app_id}
                  label={app.opportunity_title}
                  selected={(targetApp?.app_id ?? '') === app.app_id}
                  onPress={() => setSelectedAppId(app.app_id)}
                />
              ))}
            </View>
            <TextInput
              value={feedbackNote}
              onChangeText={setFeedbackNote}
              placeholder={
                locale.isRTL
                  ? 'اكتب ملاحظة بناءة للطالب قبل الإرسال (مثال: أضف مشروع الروبوتات في الفقرة الثانية)'
                  : 'Write feedback for your student (e.g. Highlight your robotics club project in paragraph 2)'
              }
              placeholderTextColor={masariColors.textSecondary}
              style={[
                styles.input,
                {
                  textAlign: locale.textAlignStart,
                  fontFamily: resolveSansFontFamily('400', locale.isRTL),
                },
              ]}
            />
            <SecondaryButton
              compact
              icon="chatbox-ellipses-outline"
              disabled={portal.busy || !feedbackNote.trim()}
              label={
                locale.isRTL
                  ? 'حفظ وإرسال الملاحظة إلى الطالب'
                  : 'Send Feedback Note to Student'
              }
              onPress={() => {
                void handleSendRevisionNote();
              }}
            />

            {targetApp?.parent_notes && targetApp.parent_notes.length > 0 ? (
              <View style={styles.notesList}>
                {targetApp.parent_notes.map((n) => (
                  <View key={n.item_id} style={styles.noteBox}>
                    <View
                      style={[
                        styles.rowBetween,
                        { flexDirection: locale.rowDirection },
                      ]}>
                      <AppText variant="caption" weight="700">
                        {n.title}
                      </AppText>
                      <StatusBadge
                        tone="violet"
                        label={locale.isRTL ? 'ملاحظة الوصي' : 'Guardian Note'}
                      />
                    </View>
                    <AppText
                      variant="caption"
                      style={{ textAlign: locale.textAlignStart }}>
                      {n.note}
                    </AppText>
                  </View>
                ))}
              </View>
            ) : null}
          </View>
        </>
      ) : null}
    </ParentPortalShell>
  );
}

const styles = StyleSheet.create({
  statsRow: { flexWrap: 'wrap', gap: 10 },
  statCol: { flexGrow: 1, flexBasis: 150, minWidth: 135 },
  chipsRow: { flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  rowBetween: {
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  card: {
    backgroundColor: masariColors.surface,
    borderRadius: masariRadii.lg,
    borderWidth: 1,
    borderColor: masariColors.border,
    padding: 16,
    gap: 12,
  },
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
  notesList: {
    borderTopWidth: 1,
    borderTopColor: masariColors.border,
    paddingTop: 10,
    gap: 8,
  },
  noteBox: {
    backgroundColor: masariColors.softLavender,
    borderRadius: masariRadii.md,
    padding: 10,
    gap: 4,
  },
});
