import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Linking, StyleSheet, TextInput, View } from 'react-native';

import {
  AppHeader,
  AppText,
  EmptyState,
  PrimaryButton,
  ScreenContainer,
  SecondaryButton,
  SectionHeader,
  StatusBadge,
} from '@/components/ui';
import { applicationLinkFor } from '@/features/home/opportunityFeed';
import { OpportunityWatch } from '@/features/home/OpportunityTools';
import { apiClient } from '@/services/apiClient';
import { homepageApi } from '@/services/homepageApi';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAppLocale } from '@/hooks/useAppLocale';
import { useStudentWorkspaceStore } from '@/store/useStudentWorkspaceStore';
import { masariColors, masariRadii, masariShadows } from '@/styles/tokens';

type ApprovalDraftRecord = {
  app_id: string;
  opportunity_id: string;
  opportunity_title: string;
  organization: string;
  recipient: string;
  subject: string;
  body: string;
  cv_text: string;
  fingerprint: string;
  status: string;
  student_approved: boolean;
  parent_approved: boolean;
  parent_approval_required: boolean;
  last_reply_classification: string | null;
  replanned_opportunity_id: string | null;
  updated_at: string;
};

type MatchResponse = {
  listing_id: string | null;
  opportunity: { id: string; title: string; organization: string } | null;
  reason: string;
};

function translateDraftStatus(status: string, isRTL: boolean): string {
  if (!isRTL) return status;
  switch (status) {
    case 'DRAFT':
      return 'مسودة';
    case 'SENT':
      return 'تم الإرسال';
    case 'REPLAN':
      return 'إعادة مطابقة';
    case 'DECLINED_BY_PARENT':
      return 'رفضه ولي الأمر';
    default:
      return status;
  }
}

function ApprovalLockWorkspace({
  owner,
  autoMatch,
  targetCareer,
}: {
  owner: string;
  autoMatch?: boolean;
  targetCareer?: string;
}) {
  const locale = useAppLocale();
  const router = useRouter();
  const qc = useQueryClient();
  const autoMatchedKeyRef = React.useRef('');
  const [editingDraftId, setEditingDraftId] = React.useState('');
  const [editBody, setEditBody] = React.useState('');
  const [replyTextByDraft, setReplyTextByDraft] = React.useState<Record<string, string>>({});
  const [notice, setNotice] = React.useState('');
  const [offerInterview, setOfferInterview] = React.useState(false);
  const [requestedInfoItems, setRequestedInfoItems] = React.useState<readonly string[]>([]);
  const [nextChoices, setNextChoices] = React.useState<readonly string[]>([]);

  const draftsQuery = useQuery({
    queryKey: ['approval-lock-drafts', owner],
    queryFn: () =>
      apiClient.request<{ drafts: readonly ApprovalDraftRecord[] }>(
        '/api/v1/applications/approval-drafts',
      ),
    enabled: !!owner,
  });

  const refreshAll = async () => {
    await qc.invalidateQueries({ queryKey: ['approval-lock-drafts', owner] });
    await qc.invalidateQueries({ queryKey: ['agent-activity-panel', owner] });
  };

  const generateDraft = useMutation({
    mutationFn: async (careerOverride?: string) => {
      const match = await apiClient.request<
        MatchResponse,
        { max_commute_minutes: number; target_career?: string }
      >('/api/v1/applications/match', {
        method: 'POST',
        body: {
          max_commute_minutes: 30,
          ...(careerOverride ? { target_career: careerOverride } : {}),
        },
      });
      if (!match.listing_id) {
        throw new Error(
          match.reason ||
            (locale.isRTL
              ? 'لا توجد فرص تدريب جديدة مطابقة ضمن حد التنقل 30 دقيقة.'
              : 'No new eligible internships remain within the 30-minute commute limit.'),
        );
      }
      return apiClient.request<
        ApprovalDraftRecord,
        { opportunity_id: string }
      >('/api/v1/applications/approval-drafts', {
        method: 'POST',
        appLanguage: locale.language,
        body: { opportunity_id: match.listing_id },
      });
    },
    onSuccess: async (res) => {
      setNotice(
        locale.isRTL
          ? `تم تجهيز مسودة التقديم لـ ${res.opportunity_title}`
          : `Created 1-page CV + email draft for ${res.opportunity_title}`,
      );
      await refreshAll();
    },
    onError: (err) => setNotice(err.message),
  });

  React.useEffect(() => {
    const matchKey = `${owner}:${autoMatch ? '1' : '0'}:${targetCareer ?? ''}`;
    if (
      autoMatch &&
      owner &&
      autoMatchedKeyRef.current !== matchKey &&
      !draftsQuery.isPending &&
      !generateDraft.isPending
    ) {
      autoMatchedKeyRef.current = matchKey;
      generateDraft.mutate(targetCareer);
    }
  }, [autoMatch, targetCareer, owner, draftsQuery.isPending, generateDraft]);

  const saveEdit = useMutation({
    mutationFn: ({ appId, body }: { appId: string; body: string }) =>
      apiClient.request<ApprovalDraftRecord, { body: string }>(
        `/api/v1/applications/approval-drafts/${encodeURIComponent(appId)}`,
        { method: 'PATCH', body: { body } },
      ),
    onSuccess: async () => {
      setEditingDraftId('');
      setNotice(
        locale.isRTL
          ? 'تم تحديث المسودة وإعادة ضبط الموافقات السابقة تلقائياً.'
          : 'Draft updated — previous student & parent approvals were safely reset.',
      );
      await refreshAll();
    },
    onError: (err) => setNotice(err.message),
  });

  const approveStudent = useMutation({
    mutationFn: ({ appId, fp }: { appId: string; fp: string }) =>
      apiClient.request<ApprovalDraftRecord, { seen_fingerprint: string }>(
        `/api/v1/applications/approval-drafts/${encodeURIComponent(appId)}/approve-student`,
        { method: 'POST', body: { seen_fingerprint: fp } },
      ),
    onSuccess: async (res) => {
      setNotice(
        res.parent_approval_required && !res.parent_approved
          ? locale.isRTL
            ? 'تم اعتماد الطالب. بانتظار اعتماد ولي الأمر في بوابة ولي الأمر.'
            : 'Student approved! Now waiting for parent approval in the Parent Portal.'
          : locale.isRTL
            ? 'تم اعتماد الطالب — جاهز للإرسال إلى صندوق الاختبار المحاكي (بدون إرسال بريد خارجي).'
            : 'Student approved — ready to send to the simulated test inbox (no external email sent).',
      );
      await refreshAll();
    },
    onError: (err) => setNotice(err.message),
  });

  const sendDraft = useMutation({
    mutationFn: (appId: string) =>
      apiClient.request<ApprovalDraftRecord>(
        `/api/v1/applications/approval-drafts/${encodeURIComponent(appId)}/send`,
        { method: 'POST' },
      ),
    onSuccess: async () => {
      setNotice(
        locale.isRTL
          ? 'تم التسليم إلى صندوق الاختبار المحاكي داخل المنصة (لا يُرسل بريد خارجي).'
          : 'Delivered to internal simulated test inbox (no external email sent).',
      );
      await refreshAll();
    },
    onError: (err) => setNotice(err.message),
  });

  const processReply = useMutation({
    mutationFn: ({ appId, reply_text }: { appId: string; reply_text: string }) =>
      apiClient.request<
        {
          classification: {
            type: string;
            status: string;
            offer_interview_practice?: boolean;
            requested?: readonly string[];
            prompt_injection_detected?: boolean;
            summary: string;
          };
          replanned_match?: { listing_id?: string | null; opportunity?: { title?: string } | null } | null;
          new_draft?: ApprovalDraftRecord | null;
          replan_limit_reached?: boolean;
          next_step_choices?: readonly string[];
        },
        { email_text: string }
      >(
        `/api/v1/applications/approval-drafts/${encodeURIComponent(appId)}/employer-reply`,
        {
          method: 'POST',
          appLanguage: locale.language,
          body: { email_text: reply_text },
        },
      ),
    onSuccess: async (res) => {
      const replanTitle =
        res.new_draft?.opportunity_title ||
        res.replanned_match?.opportunity?.title;
      const replanNote = replanTitle
        ? locale.isRTL
          ? ` — تم تجهيز مسودة بديلة تلقائياً: ${replanTitle}`
          : ` — Auto-replanned next draft: ${replanTitle}`
        : '';
      setNotice(`${res.classification.summary}${replanNote}`);
      setOfferInterview(res.classification.type === 'interview');
      setRequestedInfoItems(
        res.classification.type === 'needs_info'
          ? (res.classification.requested ?? [])
          : [],
      );
      setNextChoices(
        res.replan_limit_reached ? (res.next_step_choices ?? []) : [],
      );
      await refreshAll();
    },
    onError: (err) => setNotice(err.message),
  });

  const drafts = draftsQuery.data?.drafts ?? [];

  return (
    <View style={[styles.card, masariShadows.card]}>
      <View style={[styles.rowBetween, { flexDirection: locale.rowDirection }]}>
        <AppText variant="subtitle" weight="700" style={styles.flexOne}>
          {locale.isRTL
            ? 'وكيل التقديم الموثق وقفل الموافقة الثنائي'
            : 'AI Application Agent & 2-Level Approval Lock'}
        </AppText>
        <StatusBadge tone="violet" label={locale.isRTL ? 'آمن' : '2-Lock'} />
      </View>
      <AppText variant="caption" muted style={{ textAlign: locale.textAlignStart }}>
        {locale.isRTL
          ? 'يطابق فرصة تدريب مناسبة للعمر (ضمن تنقل 30 دقيقة)، ويجهز سيرة ذاتية من صفحة واحدة ورسالة بريد إلكتروني، ويتطلب موافقة الطالب وولي الأمر (لمن هم دون 18) قبل الإرسال إلى صندوق الاختبار المحاكي.'
          : 'Finds an age-eligible internship (within a 30-min commute), prepares a 1-page teen-safe CV + 90–140 word email, and enforces student + under-18 parent approval before delivering to the simulated test inbox.'}
      </AppText>
      <PrimaryButton
        icon="sparkles-outline"
        loading={generateDraft.isPending}
        label={
          locale.isRTL
            ? 'اعثر على تدريبي العملي وجهّز المسودة'
            : 'Find My Internship & Create Draft'
        }
        onPress={() => generateDraft.mutate(targetCareer)}
      />
      {notice ? (
        <AppText variant="caption" weight="600" style={{ color: masariColors.primary }}>
          {notice}
        </AppText>
      ) : null}
      {offerInterview ? (
        <PrimaryButton
          icon="mic-outline"
          label={
            locale.isRTL
              ? 'التدرب على المقابلة في استوديو المقابلات'
              : 'Practice Interview in Interview Studio'
          }
          onPress={() => router.push('/(app)/interviews')}
        />
      ) : null}
      {requestedInfoItems.length > 0 ? (
        <View style={styles.draftItem}>
          <AppText variant="caption" weight="700">
            {locale.isRTL
              ? 'التفاصيل المطلوبة (لم يتم إرسال أي بيانات خاصة تلقائياً):'
              : 'Requested details (no private student data was sent):'}
          </AppText>
          {requestedInfoItems.map((req, idx) => (
            <AppText key={idx} variant="caption">
              • {req}
            </AppText>
          ))}
        </View>
      ) : null}
      {nextChoices.length > 0 ? (
        <View style={styles.draftItem}>
          <AppText variant="caption" weight="700">
            {locale.isRTL
              ? 'اختر الخطوة التالية بعد 3 محاولات مطابقة:'
              : 'Choose your next step (after 3 auto-replans):'}
          </AppText>
          {nextChoices.map((choice, idx) => (
            <SecondaryButton
              key={idx}
              compact
              label={choice}
              onPress={() => {
                if (idx === 1) router.push('/(app)/guidance');
                else if (idx === 2) router.push('/(app)/skills-passport');
                else generateDraft.mutate();
              }}
            />
          ))}
        </View>
      ) : null}

      {drafts.map((d) => (
        <View key={d.app_id} style={styles.draftItem}>
          <View style={[styles.rowBetween, { flexDirection: locale.rowDirection }]}>
            <AppText variant="bodySmall" weight="700" style={styles.flexOne}>
              {d.opportunity_title}
            </AppText>
            <StatusBadge
              tone={
                d.status === 'SENT'
                  ? 'success'
                  : d.status === 'REPLAN'
                    ? 'warning'
                    : d.status === 'DECLINED_BY_PARENT'
                      ? 'error'
                      : 'primary'
              }
              label={translateDraftStatus(d.status, locale.isRTL)}
            />
          </View>
          <AppText variant="caption" muted>
            {d.organization} · {d.recipient}{' '}
            {locale.isRTL ? '(صندوق اختبار محاكي)' : '(simulated test inbox)'}
          </AppText>
          <AppText variant="caption" weight="600">
            {d.subject}
          </AppText>

          {editingDraftId === d.app_id ? (
            <>
              <TextInput
                value={editBody}
                onChangeText={setEditBody}
                multiline
                style={styles.draftInput}
              />
              <SecondaryButton
                compact
                label={locale.isRTL ? 'حفظ المسودة (إعادة ضبط الموافقة)' : 'Save Draft (Resets Approvals)'}
                onPress={() => saveEdit.mutate({ appId: d.app_id, body: editBody })}
              />
            </>
          ) : (
            <AppText variant="caption">{d.body}</AppText>
          )}

          <View style={[styles.rowBetween, { flexDirection: locale.rowDirection }]}>
            <StatusBadge
              tone={d.student_approved ? 'success' : 'neutral'}
              label={
                d.student_approved
                  ? locale.isRTL
                    ? 'موافقة الطالب ✓'
                    : 'Student ✓'
                  : locale.isRTL
                    ? 'بانتظار موافقة الطالب'
                    : 'Student Pending'
              }
            />
            {d.parent_approval_required ? (
              <StatusBadge
                tone={d.parent_approved ? 'success' : 'warning'}
                label={
                  d.parent_approved
                    ? locale.isRTL
                      ? 'موافقة ولي الأمر ✓'
                      : 'Parent ✓'
                    : locale.isRTL
                      ? 'يتطلب موافقة ولي الأمر'
                      : 'Parent Portal Required'
                }
              />
            ) : (
              <StatusBadge
                tone="primary"
                label={locale.isRTL ? 'موافقة ذاتية 18+' : '18+ Self-Approval'}
              />
            )}
          </View>

          {d.status === 'DRAFT' ? (
            <View style={{ gap: 8 }}>
              <SecondaryButton
                compact
                icon="create-outline"
                label={
                  editingDraftId === d.app_id
                    ? locale.isRTL
                      ? 'إلغاء التعديل'
                      : 'Cancel Edit'
                    : locale.isRTL
                      ? 'تعديل مسودة الرسالة'
                      : 'Edit Email Draft'
                }
                onPress={() => {
                  setEditingDraftId(editingDraftId === d.app_id ? '' : d.app_id);
                  setEditBody(d.body);
                }}
              />
              {!d.student_approved ? (
                <SecondaryButton
                  compact
                  icon="checkmark-circle-outline"
                  label={locale.isRTL ? 'اعتماد المسودة كطالب' : 'Approve Current Draft (Student)'}
                  onPress={() =>
                    approveStudent.mutate({ appId: d.app_id, fp: d.fingerprint })
                  }
                />
              ) : d.parent_approval_required && !d.parent_approved ? (
                <SecondaryButton
                  compact
                  icon="shield-checkmark-outline"
                  label={
                    locale.isRTL
                      ? 'فتح بوابة ولي الأمر للاعتماد'
                      : 'Open Parent Portal to Approve'
                  }
                  onPress={() => router.push('/(parent)/portal')}
                />
              ) : null}
              <PrimaryButton
                icon="paper-plane-outline"
                loading={sendDraft.isPending}
                disabled={
                  !d.student_approved ||
                  (d.parent_approval_required && !d.parent_approved)
                }
                label={
                  locale.isRTL
                    ? 'إرسال إلى صندوق الاختبار المحاكي (بدون بريد خارجي)'
                    : 'Send to Simulated Test Inbox (No External Email Sent)'
                }
                onPress={() => sendDraft.mutate(d.app_id)}
              />
            </View>
          ) : null}

          {d.status === 'SENT' || d.status === 'REPLAN' ? (
            <View style={{ gap: 6, marginTop: 4 }}>
              <TextInput
                value={replyTextByDraft[d.app_id] ?? ''}
                onChangeText={(txt) =>
                  setReplyTextByDraft((prev) => ({ ...prev, [d.app_id]: txt }))
                }
                placeholder={
                  locale.isRTL
                    ? 'الصق رد جهة العمل لتصنيفه وإعادة التخطيط...'
                    : 'Paste employer reply (e.g. "Position filled") to classify & auto-replan...'
                }
                placeholderTextColor={masariColors.textSecondary}
                style={styles.replyInput}
              />
              <SecondaryButton
                compact
                icon="refresh-circle-outline"
                disabled={!(replyTextByDraft[d.app_id] ?? '').trim()}
                label={locale.isRTL ? 'تحليل رد جهة العمل' : 'Classify Employer Reply & Replan'}
                onPress={() =>
                  processReply.mutate({
                    appId: d.app_id,
                    reply_text: replyTextByDraft[d.app_id] ?? '',
                  })
                }
              />
            </View>
          ) : null}
        </View>
      ))}
    </View>
  );
}

const stages = [
  ['saved', 'Saved', 'محفوظ'],
  ['preparing', 'Preparing', 'قيد التحضير'],
  ['submitted', 'Submitted', 'تم التقديم'],
  ['under_review', 'Under review', 'قيد المراجعة'],
  ['accepted', 'Accepted', 'مقبول'],
  ['declined', 'Declined', 'مرفوض'],
  ['withdrawn', 'Withdrawn', 'مسحوب'],
] as const;

export default function ApplicationTrackerScreen(): React.JSX.Element {
  const { t } = useTranslation('common');
  const locale = useAppLocale();
  const router = useRouter();
  const params = useLocalSearchParams<{ autoMatch?: string; career?: string }>();
  const owner = useStudentWorkspaceStore((s) => s.ownerUid);
  const client = useQueryClient();
  const key = ['tracked-applications', owner];
  const records = useQuery({
    queryKey: key,
    queryFn: () => homepageApi.listOpportunityApplications(),
    enabled: !!owner,
  });
  const applications = records.data ?? [];
  const [editing, setEditing] = React.useState('');
  const save = useMutation({
    mutationFn: ({
      id,
      status,
      create,
    }: {
      id: string;
      status: string;
      create?: boolean;
    }) =>
      apiClient.request(
        '/api/v1/opportunities/applications' +
          (create ? '' : `/${encodeURIComponent(id)}`),
        {
          method: create ? 'POST' : 'PATCH',
          body: create ? { opportunity_id: id, status } : { status },
        },
      ),
    onSuccess: async () => {
      setEditing('');
      await client.invalidateQueries({ queryKey: key });
      const data = client.getQueryData<typeof applications>(key);
      if (data && useStudentWorkspaceStore.getState().ownerUid === owner)
        useStudentWorkspaceStore.setState({ applications: data });
    },
  });
  const savedOpportunities = useStudentWorkspaceStore(
    (s) => s.savedOpportunities,
  );
  const openExploreDestination = useStudentWorkspaceStore(
    (s) => s.openExploreDestination,
  );

  const hasAny = applications.length > 0 || savedOpportunities.length > 0;

  return (
    <ScreenContainer
      scrollable
      edges={['top', 'bottom', 'left', 'right']}
      contentStyle={styles.container}
    >
      <AppHeader
        title={t('mustaqbali.applications.title')}
        onBack={() =>
          router.canGoBack() ? router.back() : router.replace('/(app)')
        }
        backLabel={t('profile.backToHome')}
      />

      <View style={styles.body}>
        <AppText
          variant="bodySmall"
          muted
          style={{ textAlign: locale.textAlignStart }}
        >
          {t('mustaqbali.applications.subtitle')}
        </AppText>

        <OpportunityWatch />
        {owner ? (
          <ApprovalLockWorkspace
            owner={owner}
            autoMatch={params.autoMatch === '1'}
            targetCareer={params.career}
          />
        ) : null}
        {(save.error || records.error) && (
          <AppText accessibilityRole="alert">
            {(save.error || records.error)?.message}
          </AppText>
        )}
        {records.isPending ? (
          <AppText>
            {locale.isRTL ? 'جارٍ التحميل…' : 'Loading applications…'}
          </AppText>
        ) : !hasAny ? (
          <EmptyState
            icon="clipboard-outline"
            title={t('mustaqbali.applications.emptyTitle')}
            description={t('mustaqbali.applications.emptyBody')}
            actionLabel={t('home.exploreAllAction')}
            onAction={() => {
              openExploreDestination({ savedOnly: false });
              router.replace('/(app)');
            }}
          />
        ) : (
          <>
            {applications.length > 0 ? (
              <View style={styles.section}>
                <SectionHeader
                  title={t('mustaqbali.applications.appliedSection')}
                />
                {applications.map((app) => (
                  <View
                    key={app.application_id}
                    style={[styles.card, masariShadows.card]}
                  >
                    <View
                      style={[
                        styles.rowBetween,
                        { flexDirection: locale.rowDirection },
                      ]}
                    >
                      <AppText
                        variant="subtitle"
                        weight="700"
                        style={[
                          styles.flexOne,
                          { textAlign: locale.textAlignStart },
                        ]}
                      >
                        {app.opportunity_title || app.opportunity_id}
                      </AppText>
                      <StatusBadge
                        tone="primary"
                        label={
                          stages.find((s) => s[0] === app.status)?.[
                            locale.isRTL ? 2 : 1
                          ] ?? app.status
                        }
                      />
                    </View>
                    <SecondaryButton
                      compact
                      label={locale.isRTL ? 'تغيير المرحلة' : 'Change stage'}
                      onPress={() =>
                        setEditing(
                          editing === app.application_id
                            ? ''
                            : app.application_id,
                        )
                      }
                    />
                    {editing === app.application_id &&
                      stages
                        .filter((s) => s[0] !== app.status)
                        .map((s) => (
                          <SecondaryButton
                            key={s[0]}
                            compact
                            disabled={save.isPending}
                            label={s[locale.isRTL ? 2 : 1]}
                            onPress={() =>
                              save.mutate({
                                id: app.application_id,
                                status: s[0],
                              })
                            }
                          />
                        ))}
                    <AppText
                      variant="caption"
                      muted
                      style={{ textAlign: locale.textAlignStart }}
                    >
                      {[
                        app.organization,
                        app.updated_at
                          ? new Date(app.updated_at).toLocaleDateString(
                              locale.localeTag,
                            )
                          : '',
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </AppText>
                  </View>
                ))}
              </View>
            ) : null}

            {savedOpportunities.length > 0 ? (
              <View style={styles.section}>
                <SectionHeader
                  title={t('mustaqbali.applications.savedSection')}
                />
                {savedOpportunities.map((rec) => {
                  const opp = rec.opportunity;
                  const link = applicationLinkFor(opp);
                  return (
                    <View
                      key={rec.opportunity_id}
                      style={[styles.card, masariShadows.card]}
                    >
                      <View
                        style={[
                          styles.rowBetween,
                          { flexDirection: locale.rowDirection },
                        ]}
                      >
                        <AppText
                          variant="subtitle"
                          weight="700"
                          style={[
                            styles.flexOne,
                            { textAlign: locale.textAlignStart },
                          ]}
                        >
                          {opp.title}
                        </AppText>
                        <StatusBadge
                          tone="violet"
                          label={t('home.filterSaved')}
                        />
                      </View>
                      <AppText
                        variant="caption"
                        muted
                        style={{ textAlign: locale.textAlignStart }}
                      >
                        {[
                          opp.organization || opp.employer || opp.provider,
                          opp.location || opp.emirate,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </AppText>
                      {!applications.some(
                        (a) => a.opportunity_id === rec.opportunity_id,
                      ) && (
                        <SecondaryButton
                          compact
                          disabled={save.isPending || records.isError}
                          label={
                            locale.isRTL
                              ? 'بدء تتبع الطلب'
                              : 'Start tracking application'
                          }
                          onPress={() =>
                            save.mutate({
                              id: rec.opportunity_id,
                              status: 'preparing',
                              create: true,
                            })
                          }
                        />
                      )}
                      {link ? (
                        <SecondaryButton
                          compact
                          icon="open-outline"
                          label={t('mustaqbali.applications.openOfficial')}
                          onPress={() => {
                            void Linking.openURL(link);
                          }}
                        />
                      ) : null}
                    </View>
                  );
                })}
              </View>
            ) : null}
          </>
        )}
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 0, paddingVertical: 0, maxWidth: '100%' },
  body: {
    padding: 20,
    gap: 18,
    maxWidth: 720,
    width: '100%',
    alignSelf: 'center',
  },
  section: { gap: 10 },
  card: {
    backgroundColor: masariColors.surface,
    borderRadius: masariRadii.lg,
    borderWidth: 1,
    borderColor: masariColors.border,
    padding: 16,
    gap: 8,
  },
  draftItem: {
    borderWidth: 1,
    borderColor: masariColors.border,
    borderRadius: masariRadii.md,
    backgroundColor: masariColors.surfaceSubtle,
    padding: 12,
    gap: 6,
    marginTop: 6,
  },
  draftInput: {
    minHeight: 84,
    borderWidth: 1,
    borderColor: masariColors.borderStrong,
    borderRadius: masariRadii.md,
    backgroundColor: masariColors.background,
    padding: 10,
    color: masariColors.textPrimary,
    textAlignVertical: 'top',
  },
  replyInput: {
    minHeight: 54,
    borderWidth: 1,
    borderColor: masariColors.borderStrong,
    borderRadius: masariRadii.md,
    backgroundColor: masariColors.background,
    padding: 10,
    color: masariColors.textPrimary,
    textAlignVertical: 'top',
  },
  rowBetween: { flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  flexOne: { flex: 1, minWidth: 160 },
});
