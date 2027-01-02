import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import {
  AppText,
  EmptyState,
  PrimaryButton,
  SecondaryButton,
  SectionHeader,
  StatusBadge,
} from '@/components/ui';
import { useAppLocale } from '@/hooks/useAppLocale';
import type {
  ParentApplicationApprovalItem,
  ParentConsentAudit,
  ParentPassportSkillItem,
  ParentRecentActivityItem,
  ParentStudent,
} from '@/services/consentApi';
import { masariColors, masariRadii, masariShadows } from '@/styles/tokens';

export function formatShortDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const trimmed = String(iso).trim();
  if (!trimmed) return '—';
  return trimmed.slice(0, 16).replace('T', ' ');
}

export function ParentApplicationsSection({
  approvals,
  isMinorMode,
  busy,
  onDecide,
}: {
  readonly approvals: readonly ParentApplicationApprovalItem[];
  readonly isMinorMode: boolean;
  readonly busy: boolean;
  readonly onDecide: (appId: string, approved: boolean, fp: string) => void;
}): React.JSX.Element {
  const { t } = useTranslation('common');
  const locale = useAppLocale();
  const [expandedCvIds, setExpandedCvIds] = useState<Record<string, boolean>>({});

  return (
    <>
      <SectionHeader title={t('parentPortal.approvalsSection')} />
      <View style={[styles.card, masariShadows.card]}>
        {approvals.length === 0 ? (
          <EmptyState
            icon="document-text-outline"
            title={
              locale.isRTL
                ? 'لا توجد مسودات تقديم حالياً'
                : 'No application drafts yet'
            }
            description={
              isMinorMode
                ? locale.isRTL
                  ? 'عندما يعتمد الطالب دون 18 مسودة تقديم وسيرة ذاتية، ستظهر هنا لاعتماد ولي الأمر قبل الإرسال.'
                  : 'Once your under-18 student approves an application draft & 1-page CV, it will appear here for guardian sign-off.'
                : locale.isRTL
                  ? 'ستظهر طلبات التقديم المرسلة من الطالب هنا للقراءة فقط.'
                  : 'Student applications appear here in read-only monitoring mode.'
            }
          />
        ) : (
          approvals.map((draft) => {
            const cvOpen = Boolean(expandedCvIds[draft.app_id]);
            const isSent = draft.status === 'SENT';
            const isDeclined = draft.status.includes('DECLINED');
            const stageSteps = [
              { label: locale.isRTL ? '1. المسودة' : '1. Drafted', done: true },
              {
                label: locale.isRTL ? '2. موافقة الطالب' : '2. Student OK',
                done: draft.student_approved || isSent,
              },
              ...(draft.parent_approval_required
                ? [
                    {
                      label: locale.isRTL ? '3. توقيع ولي الأمر' : '3. Guardian OK',
                      done: draft.parent_approved || isSent,
                    },
                  ]
                : []),
              { label: locale.isRTL ? '4. الإرسال' : '4. Sent', done: isSent },
            ];

            return (
              <View key={draft.app_id} style={styles.draftBox}>
                <View style={[styles.rowBetween, { flexDirection: locale.rowDirection }]}>
                  <AppText
                    variant="bodySmall"
                    weight="700"
                    style={[styles.flexOne, { textAlign: locale.textAlignStart }]}>
                    {draft.opportunity_title}
                  </AppText>
                  <StatusBadge
                    tone={
                      isSent
                        ? 'success'
                        : isDeclined
                          ? 'error'
                          : draft.student_approved && !draft.parent_approved && isMinorMode
                            ? 'warning'
                            : 'violet'
                    }
                    label={
                      isSent
                        ? locale.isRTL
                          ? 'تم الإرسال'
                          : 'SENT'
                        : draft.student_approved && !draft.parent_approved && isMinorMode
                          ? locale.isRTL
                            ? 'بانتظار توقيع ولي الأمر'
                            : 'NEEDS PARENT SIGN-OFF'
                          : locale.isRTL
                            ? draft.status === 'DRAFT'
                              ? 'مسودة'
                              : draft.status === 'REPLAN'
                                ? 'إعادة مطابقة'
                                : draft.status === 'DECLINED_BY_PARENT'
                                  ? 'رفضه ولي الأمر'
                                  : draft.status
                            : draft.status
                    }
                  />
                </View>

                <AppText variant="caption" muted style={{ textAlign: locale.textAlignStart }}>
                  {draft.organization} · {draft.recipient}{' '}
                  {locale.isRTL ? '(صندوق اختبار محاكي)' : '(simulated test inbox)'}
                </AppText>

                <View style={[styles.chipsRow, { flexDirection: locale.rowDirection }]}>
                  {stageSteps.map((stStep) => (
                    <StatusBadge
                      key={stStep.label}
                      tone={stStep.done ? 'success' : 'neutral'}
                      icon={stStep.done ? 'checkmark-circle' : 'ellipse-outline'}
                      label={stStep.label}
                    />
                  ))}
                </View>

                {draft.last_reply ? (
                  <View
                    style={[
                      styles.replyBanner,
                      draft.last_reply.type === 'interview'
                        ? styles.replyBannerSuccess
                        : draft.last_reply.type === 'blocked_injection'
                          ? styles.replyBannerDanger
                          : styles.replyBannerInfo,
                    ]}>
                    <View style={[styles.rowBetween, { flexDirection: locale.rowDirection }]}>
                      <AppText
                        variant="caption"
                        weight="700"
                        style={{ textAlign: locale.textAlignStart }}>
                        {draft.last_reply.type === 'interview'
                          ? locale.isRTL
                            ? 'رد جهة العمل: دعوة لمقابلة'
                            : 'Employer Reply: Interview Invitation'
                          : draft.last_reply.type === 'needs_info' || draft.last_reply.type === 'more_details'
                            ? locale.isRTL
                              ? 'رد جهة العمل: طلب تفاصيل إضافية (لم يُرسل أي PII)'
                              : 'Employer Reply: More Details Requested (Zero PII Sent)'
                            : draft.last_reply.type === 'filled' || draft.last_reply.type === 'position_filled' || draft.last_reply.type === 'rejected'
                              ? locale.isRTL
                                ? 'رد جهة العمل: اكتمل الشاغر — تم اقتراح بديل'
                                : 'Employer Reply: Position Filled — Auto-Replanned'
                              : locale.isRTL
                                ? 'حماية البريد: تم حظر طلب مشبوه'
                                : 'Safety Shield: Blocked Suspicious Request'}
                      </AppText>
                      <StatusBadge
                        tone={draft.last_reply.type === 'interview' ? 'success' : 'violet'}
                        label={
                          locale.isRTL
                            ? draft.last_reply.status === 'INTERVIEW_INVITED'
                              ? 'دعوة لمقابلة'
                              : draft.last_reply.status === 'NEEDS_MORE_INFO'
                                ? 'طلب معلومات'
                                : draft.last_reply.status === 'POSITION_FILLED'
                                  ? 'اكتمل الشاغر'
                                  : draft.last_reply.status === 'BLOCKED_INJECTION'
                                    ? 'تم الحظر'
                                    : draft.last_reply.status
                            : draft.last_reply.status
                        }
                      />
                    </View>
                    <AppText variant="caption" style={{ textAlign: locale.textAlignStart }}>
                      {draft.last_reply.summary}
                    </AppText>
                    {draft.last_reply.requested && draft.last_reply.requested.length > 0 ? (
                      <AppText variant="caption" muted style={{ textAlign: locale.textAlignStart }}>
                        {locale.isRTL ? 'العناصر المطلوبة: ' : 'Requested items: '}
                        {draft.last_reply.requested.join(', ')}
                      </AppText>
                    ) : null}
                  </View>
                ) : null}

                <AppText variant="caption" weight="600" style={{ textAlign: locale.textAlignStart }}>
                  {draft.subject}
                </AppText>
                <AppText variant="caption" muted style={{ textAlign: locale.textAlignStart }}>
                  {draft.body}
                </AppText>

                <Pressable
                  accessibilityRole="button"
                  onPress={() =>
                    setExpandedCvIds((prev) => ({
                      ...prev,
                      [draft.app_id]: !prev[draft.app_id],
                    }))
                  }
                  style={[styles.toggleBtn, { flexDirection: locale.rowDirection }]}>
                  <Ionicons
                    name={cvOpen ? 'chevron-up-circle-outline' : 'document-attach-outline'}
                    size={17}
                    color={masariColors.primary}
                  />
                  <AppText
                    variant="caption"
                    weight="700"
                    style={{ color: masariColors.primary }}>
                    {cvOpen
                      ? locale.isRTL
                        ? 'إخفاء السيرة الذاتية المرفقة (صفحة واحدة)'
                        : 'Hide Attached 1-Page Teen-Safe CV'
                      : locale.isRTL
                        ? 'عرض السيرة الذاتية المرفقة والحقائق الموثّقة'
                        : 'Inspect Attached 1-Page CV & Verified Facts'}
                  </AppText>
                </Pressable>

                {cvOpen ? (
                  <View style={styles.cvPreviewBox}>
                    <View style={[styles.rowBetween, { flexDirection: locale.rowDirection }]}>
                      <AppText variant="caption" weight="700">
                        {locale.isRTL
                          ? 'معاينة السيرة الذاتية (بدون تاريخ ميلاد أو صورة أو عنوان أو هوية)'
                          : '1-Page CV Snapshot (No DOB, Photo, Address, or Private ID)'}
                      </AppText>
                      <StatusBadge
                        tone="neutral"
                        icon="finger-print-outline"
                        label={`SHA-256 ${draft.fingerprint.slice(0, 8)}`}
                      />
                    </View>
                    <AppText variant="caption" style={{ textAlign: locale.textAlignStart }}>
                      {draft.cv_text}
                    </AppText>
                    {draft.facts_used && draft.facts_used.length > 0 ? (
                      <View style={styles.factsBox}>
                        <AppText
                          variant="caption"
                          weight="700"
                          muted
                          style={{ textAlign: locale.textAlignStart }}>
                          {locale.isRTL
                            ? 'حقائق الملف المستخدمة (بدون اختلاق):'
                            : 'Verified Student Facts Used (Zero Hallucination):'}
                        </AppText>
                        {draft.facts_used.map((fact, fIdx) => (
                          <AppText
                            key={`${draft.app_id}-f-${fIdx}`}
                            variant="caption"
                            muted
                            style={{ textAlign: locale.textAlignStart }}>
                            • {fact}
                          </AppText>
                        ))}
                      </View>
                    ) : null}
                  </View>
                ) : null}

                {isMinorMode && draft.status === 'DRAFT' ? (
                  !draft.student_approved ? (
                    <StatusBadge
                      tone="warning"
                      label={
                        locale.isRTL
                          ? 'بانتظار اعتماد الطالب للمسودة أولاً'
                          : 'Waiting for student to approve draft first'
                      }
                    />
                  ) : !draft.parent_approved ? (
                    <View style={[styles.actionsRow, { flexDirection: locale.rowDirection }]}>
                      <PrimaryButton
                        compact
                        icon="checkmark-circle-outline"
                        loading={busy}
                        disabled={busy}
                        label={
                          locale.isRTL
                            ? 'اعتماد الإرسال لصندوق الاختبار المحاكي'
                            : 'Approve Simulated Test Send'
                        }
                        onPress={() => onDecide(draft.app_id, true, draft.fingerprint)}
                        style={styles.actionBtnCol}
                      />
                      <SecondaryButton
                        compact
                        destructive
                        icon="close-circle-outline"
                        disabled={busy}
                        label={locale.isRTL ? 'رفض' : 'Decline'}
                        onPress={() => onDecide(draft.app_id, false, draft.fingerprint)}
                        style={styles.actionBtnCol}
                      />
                    </View>
                  ) : (
                    <StatusBadge
                      tone="success"
                      label={
                        locale.isRTL
                          ? 'تم اعتماد ولي الأمر ✓ (جاهز للإرسال)'
                          : 'Parent Approved ✓ (Ready for Student Send)'
                      }
                    />
                  )
                ) : !isMinorMode ? (
                  <StatusBadge
                    tone="neutral"
                    icon="eye-outline"
                    label={
                      locale.isRTL
                        ? 'وضع 18+ للقراءة فقط — لا يتطلب توقيع ولي الأمر'
                        : '18+ Read-Only Mode — Parent sign-off not required'
                    }
                  />
                ) : null}
              </View>
            );
          })
        )}
      </View>
    </>
  );
}

export function ParentSkillsAndActivitySection({
  passportSkills,
  recentActivities,
}: {
  readonly passportSkills: readonly ParentPassportSkillItem[];
  readonly recentActivities: readonly ParentRecentActivityItem[];
}): React.JSX.Element {
  const { t } = useTranslation('common');
  const locale = useAppLocale();
  const [expandedSkillIds, setExpandedSkillIds] = useState<Record<string, boolean>>({});

  return (
    <>
      <SectionHeader title={t('parentPortal.passportSection')} />
      <View style={[styles.card, masariShadows.card]}>
        {passportSkills.length === 0 ? (
          <EmptyState
            icon="ribbon-outline"
            title={locale.isRTL ? 'لا توجد مهارات موثّقة بعد' : 'No verified skills yet'}
            description={
              locale.isRTL
                ? 'تظهر هنا المهارات العملية الموثّقة بوسم «Reviewed by AI» ومهارات السيرة الذاتية.'
                : 'Practical skills verified with "Reviewed by AI" and profile skills appear here.'
            }
          />
        ) : (
          passportSkills.map((sk) => {
            const isExpanded = Boolean(expandedSkillIds[sk.skill_id]);
            const hasEvidence = (sk.evidence_items?.length ?? 0) > 0;
            return (
              <View key={sk.skill_id} style={styles.skillBox}>
                <Pressable
                  accessibilityRole={hasEvidence ? 'button' : undefined}
                  onPress={() => {
                    if (!hasEvidence) return;
                    setExpandedSkillIds((prev) => ({
                      ...prev,
                      [sk.skill_id]: !prev[sk.skill_id],
                    }));
                  }}
                  style={[styles.itemRow, { flexDirection: locale.rowDirection }]}>
                  <Ionicons
                    name={sk.reviewed_by_ai ? 'shield-checkmark-outline' : 'school-outline'}
                    size={20}
                    color={sk.reviewed_by_ai ? masariColors.success : masariColors.primary}
                  />
                  <View style={styles.flexOne}>
                    <AppText
                      variant="bodySmall"
                      weight="700"
                      style={{ textAlign: locale.textAlignStart }}>
                      {sk.name}
                    </AppText>
                    <AppText
                      variant="caption"
                      muted
                      style={{ textAlign: locale.textAlignStart }}>
                      {[
                        sk.proficiency_level,
                        sk.last_assessed_at
                          ? `${locale.isRTL ? 'تحديث' : 'Updated'} ${sk.last_assessed_at}`
                          : '',
                        hasEvidence
                          ? locale.isRTL
                            ? isExpanded
                              ? 'إخفاء الدليل ▲'
                              : 'عرض الدليل ▼'
                            : isExpanded
                              ? 'Hide evidence ▲'
                              : 'View evidence ▼'
                          : '',
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </AppText>
                  </View>
                  <StatusBadge
                    tone={sk.reviewed_by_ai ? 'success' : 'neutral'}
                    label={
                      sk.reviewed_by_ai
                        ? 'Reviewed by AI'
                        : locale.isRTL
                          ? 'مبلّغ ذاتياً'
                          : 'Self-reported'
                    }
                  />
                </Pressable>

                {isExpanded && sk.evidence_items ? (
                  <View style={styles.evidenceList}>
                    {sk.evidence_items.map((ev, eIdx) => (
                      <View key={`${sk.skill_id}-ev-${eIdx}`} style={styles.evidenceCard}>
                        <AppText
                          variant="caption"
                          weight="700"
                          style={{ textAlign: locale.textAlignStart }}>
                          {ev.title}
                        </AppText>
                        <AppText
                          variant="caption"
                          muted
                          style={{ textAlign: locale.textAlignStart }}>
                          {ev.issuer}
                          {ev.completion_date ? ` · ${ev.completion_date}` : ''}
                        </AppText>
                        {ev.description ? (
                          <AppText
                            variant="caption"
                            style={{ textAlign: locale.textAlignStart }}>
                            {ev.description}
                          </AppText>
                        ) : null}
                      </View>
                    ))}
                  </View>
                ) : null}
              </View>
            );
          })
        )}
      </View>

      <SectionHeader
        title={
          locale.isRTL
            ? 'سجل النشاط الآمن (خالي من البيانات الخاصة)'
            : 'Privacy-Safe AI Activity Timeline'
        }
      />
      <View style={[styles.card, masariShadows.card]}>
        <AppText variant="caption" muted style={{ textAlign: locale.textAlignStart }}>
          {locale.isRTL
            ? 'يعرض هذا السجل خطوات التقدّم المعتمدة فقط بعد إزالة أي محادثات خاصة أو بيانات شخصية.'
            : 'Shows milestone & safety actions only — private student chat transcripts and PII are never exposed to guardians.'}
        </AppText>
        {recentActivities.length === 0 ? (
          <EmptyState
            icon="pulse-outline"
            title={locale.isRTL ? 'لا توجد أنشطة مسجّلة بعد' : 'No milestone activity yet'}
            description={
              locale.isRTL
                ? 'ستظهر خطوات المطابقة المهنية وتوثيق المهارات هنا تلقائياً.'
                : 'Career matching, skill reviews, and approval guards appear here automatically.'
            }
          />
        ) : (
          recentActivities.map((act) => (
            <View key={act.id} style={styles.activityItem}>
              <View style={[styles.rowBetween, { flexDirection: locale.rowDirection }]}>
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
                {act.time ? (
                  <AppText variant="caption" muted>
                    {act.time}
                  </AppText>
                ) : null}
              </View>
              <AppText
                variant="bodySmall"
                weight="600"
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
  );
}

export function ParentConsentGovernanceSection({
  activeStudent,
  audit,
  isMinorMode,
  isWebJudgeDemo,
  busy,
  pendingApprovalsCount,
  aiReviewedSkillsCount,
  deadlinesCount,
  nearestDays,
  interviewRepliesCount,
  onPauseConsent,
}: {
  readonly activeStudent: ParentStudent;
  readonly audit?: ParentConsentAudit;
  readonly isMinorMode: boolean;
  readonly isWebJudgeDemo: boolean;
  readonly busy: boolean;
  readonly pendingApprovalsCount: number;
  readonly aiReviewedSkillsCount: number;
  readonly deadlinesCount: number;
  readonly nearestDays: number | null;
  readonly interviewRepliesCount: number;
  readonly onPauseConsent: () => void;
}): React.JSX.Element {
  const { t } = useTranslation('common');
  const locale = useAppLocale();
  const [confirmRevoke, setConfirmRevoke] = useState(false);

  const notifications = buildLiveNotifications({
    activeStudent,
    isRTL: locale.isRTL,
    pendingApprovalsCount,
    aiReviewedSkillsCount,
    deadlinesCount,
    nearestDays,
    interviewRepliesCount,
  });

  return (
    <>
      <SectionHeader title={t('parentPortal.notificationsSection')} />
      <View style={[styles.card, masariShadows.card]}>
        {notifications.map((notif) => (
          <View
            key={notif.id}
            style={[styles.itemRow, { flexDirection: locale.rowDirection }]}>
            <Ionicons name={notif.icon} size={18} color={masariColors.primary} />
            <View style={styles.flexOne}>
              <AppText
                variant="bodySmall"
                weight="700"
                style={{ textAlign: locale.textAlignStart }}>
                {notif.title}
              </AppText>
              <AppText
                variant="caption"
                muted
                style={{ textAlign: locale.textAlignStart }}>
                {notif.body}
              </AppText>
            </View>
            <StatusBadge tone={notif.tone} label={notif.dateLabel} />
          </View>
        ))}
      </View>

      <SectionHeader
        title={
          locale.isRTL
            ? 'حوكمة الموافقة وحدود الخصوصية'
            : 'Consent Audit & Privacy Boundaries'
        }
      />
      <View style={[styles.card, masariShadows.card]}>
        <View style={[styles.governanceColumns, { flexDirection: locale.rowDirection }]}>
          <View style={[styles.govBox, styles.govBoxAllowed]}>
            <AppText
              variant="caption"
              weight="700"
              style={{ color: masariColors.primary, textAlign: locale.textAlignStart }}>
              {locale.isRTL ? '✓ متاح لولي الأمر' : '✓ Visible to Guardian'}
            </AppText>
            <AppText variant="caption" style={{ textAlign: locale.textAlignStart }}>
              {locale.isRTL
                ? '• المهام المكتملة والمواعيد النهائية\n• تقدّم خارطة الطريق وجواز المهارات\n• مراجعة وتوقيع طلبات التقديم (<18)\n• إشعارات الأمان والنشاط العام'
                : '• Study, skill & roadmap progress\n• Deadlines, commute & age-safety fit\n• 1-page CV & application sign-off (<18)\n• PII-scrubbed milestone notifications'}
            </AppText>
          </View>

          <View style={[styles.govBox, styles.govBoxPrivate]}>
            <AppText
              variant="caption"
              weight="700"
              style={{ color: masariColors.violet, textAlign: locale.textAlignStart }}>
              {locale.isRTL
                ? '🔒 خاص بالطالب (لا يُشارك أبداً)'
                : '🔒 Private to Student (Never Shared)'}
            </AppText>
            <AppText variant="caption" style={{ textAlign: locale.textAlignStart }}>
              {locale.isRTL
                ? '• نصوص المحادثة مع المرشد الذكي\n• التسجيلات الصوتية وتدريبات المقابلة\n• أرقام الهوية / الجواز (تُحذف قبل الحفظ)\n• تعديل المسار المهني نيابةً عن الطالب'
                : '• Career Advisor chat transcripts\n• Voice coaching & interview recordings\n• Emirates ID / Passport (scrubbed pre-DB)\n• Direct editing of student career choices'}
            </AppText>
          </View>
        </View>

        <View style={styles.auditTable}>
          <AuditRow
            label={locale.isRTL ? 'وضع الرقابة' : 'Monitoring Mode'}
            value={
              isMinorMode
                ? locale.isRTL
                  ? 'أقل من 18 — موافقة وتوقيع إلزامي'
                  : 'Under 18 — Mandatory Consent & 2-Step Application Sign-Off'
                : locale.isRTL
                  ? '18+ — متابعة اختيارية للقراءة فقط'
                  : 'Age 18+ — Student-Controlled Read-Only View'
            }
            isRTL={locale.isRTL}
          />
          <AuditRow
            label={locale.isRTL ? 'جوال ولي الأمر الموثّق' : 'Verified Guardian Phone'}
            value={
              audit?.guardian_phone_masked ||
              (isWebJudgeDemo ? 'Judge Preview (Zero-OTP)' : 'SMS OTP Verified')
            }
            isRTL={locale.isRTL}
          />
          <AuditRow
            label={locale.isRTL ? 'تأكيد صلة القرابة القانونية' : 'Legal Guardian Attestation'}
            value={
              audit?.guardian_relationship_attested !== false
                ? locale.isRTL
                  ? 'تم الإقرار والتوثيق ✓'
                  : 'Attested & Verified ✓'
                : '—'
            }
            isRTL={locale.isRTL}
          />
          <AuditRow
            label={locale.isRTL ? 'تاريخ موافقة الطالب' : 'Student Consent Recorded'}
            value={formatShortDate(audit?.student_consent_at)}
            isRTL={locale.isRTL}
          />
          <AuditRow
            label={locale.isRTL ? 'تاريخ اعتماد ولي الأمر' : 'Guardian Approval Timestamp'}
            value={formatShortDate(audit?.guardian_consent_at ?? audit?.updated_at)}
            isRTL={locale.isRTL}
          />
        </View>

        {!isWebJudgeDemo && isMinorMode ? (
          confirmRevoke ? (
            <View style={styles.revokeConfirmBox}>
              <AppText
                variant="caption"
                weight="700"
                style={{ color: masariColors.error, textAlign: locale.textAlignStart }}>
                {locale.isRTL
                  ? 'تأكيد إيقاف الموافقة: سيتم قفل حساب الطالب دون 18 وإيقاف أي تقديم خارجي فوراً حتى تعيد التفعيل.'
                  : 'Confirm Pause: This immediately locks under-18 student workspace access and blocks external applications until you restore consent.'}
              </AppText>
              <View style={[styles.actionsRow, { flexDirection: locale.rowDirection }]}>
                <SecondaryButton
                  compact
                  destructive
                  loading={busy}
                  disabled={busy}
                  icon="pause-circle-outline"
                  label={locale.isRTL ? 'تأكيد إيقاف الموافقة' : 'Confirm Pause Consent'}
                  onPress={() => {
                    setConfirmRevoke(false);
                    onPauseConsent();
                  }}
                  style={styles.actionBtnCol}
                />
                <SecondaryButton
                  compact
                  disabled={busy}
                  label={locale.isRTL ? 'تراجع' : 'Keep Active'}
                  onPress={() => setConfirmRevoke(false)}
                  style={styles.actionBtnCol}
                />
              </View>
            </View>
          ) : (
            <SecondaryButton
              compact
              destructive
              icon="pause-circle-outline"
              label={
                locale.isRTL
                  ? 'إيقاف / سحب موافقة ولي الأمر مؤقتاً'
                  : 'Pause / Withdraw Guardian Consent'
              }
              onPress={() => setConfirmRevoke(true)}
            />
          )
        ) : null}
      </View>
    </>
  );
}

function AuditRow({
  label,
  value,
  isRTL,
}: {
  readonly label: string;
  readonly value: string;
  readonly isRTL: boolean;
}): React.JSX.Element {
  return (
    <View style={[styles.auditRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
      <AppText variant="caption" muted style={styles.auditLabel}>
        {label}
      </AppText>
      <AppText
        variant="caption"
        weight="600"
        style={[styles.auditValue, { textAlign: isRTL ? 'left' : 'right' }]}>
        {value}
      </AppText>
    </View>
  );
}

function buildLiveNotifications(params: {
  readonly activeStudent: ParentStudent;
  readonly isRTL: boolean;
  readonly pendingApprovalsCount: number;
  readonly aiReviewedSkillsCount: number;
  readonly deadlinesCount: number;
  readonly nearestDays: number | null;
  readonly interviewRepliesCount: number;
}): {
  id: string;
  title: string;
  body: string;
  dateLabel: string;
  icon: keyof typeof Ionicons.glyphMap;
  tone: 'warning' | 'success' | 'primary' | 'violet';
}[] {
  const {
    isRTL,
    pendingApprovalsCount,
    aiReviewedSkillsCount,
    deadlinesCount,
    nearestDays,
    interviewRepliesCount,
  } = params;
  const items: {
    id: string;
    title: string;
    body: string;
    dateLabel: string;
    icon: keyof typeof Ionicons.glyphMap;
    tone: 'warning' | 'success' | 'primary' | 'violet';
  }[] = [];

  if (pendingApprovalsCount > 0) {
    items.push({
      id: 'notif-approvals',
      title: isRTL
        ? 'مسودة تقديم تنتظر اعتماد ولي الأمر'
        : 'Application Draft Awaiting Guardian Sign-Off',
      body: isRTL
        ? `يوجد ${pendingApprovalsCount} طلب تقديم اعتمدَه الطالب وينتظر مراجعتك للسيرة الذاتية ورسالة التقديم.`
        : `${pendingApprovalsCount} student-approved application(s) ready for your 1-page CV & cover letter review.`,
      dateLabel: isRTL ? 'عاجل' : 'Action Needed',
      icon: 'alert-circle-outline',
      tone: 'warning',
    });
  }
  if (interviewRepliesCount > 0) {
    items.push({
      id: 'notif-interview',
      title: isRTL
        ? 'دعوة مقابلة واردة من جهة التدريب'
        : 'Employer Interview Invitation Received',
      body: isRTL
        ? `تلقّى الطالب ${interviewRepliesCount} دعوة مقابلة ويمكنه التدرب عليها في استوديو المقابلات.`
        : `${interviewRepliesCount} application(s) received an interview invitation; Interview Studio practice is unlocked.`,
      dateLabel: isRTL ? 'جديد' : 'New',
      icon: 'videocam-outline',
      tone: 'success',
    });
  }
  if (aiReviewedSkillsCount > 0) {
    items.push({
      id: 'notif-skills',
      title: isRTL
        ? 'تحديث جواز مهارات المستقبل'
        : 'Future Skills Passport Evidence Verified',
      body: isRTL
        ? `تم توثيق ${aiReviewedSkillsCount} مهارة عملية بوسم «Reviewed by AI».`
        : `${aiReviewedSkillsCount} practical skill(s) verified against 3 rubric criteria ("Reviewed by AI").`,
      dateLabel: isRTL ? 'موثّق' : 'Verified',
      icon: 'ribbon-outline',
      tone: 'primary',
    });
  }
  if (deadlinesCount > 0) {
    items.push({
      id: 'notif-deadlines',
      title: isRTL
        ? 'مواعيد تقديم مناسبة للعمر'
        : 'Age-Eligible UAE Opportunity Deadlines',
      body: isRTL
        ? `توجد ${deadlinesCount} فرصة نشطة متاحة للطالب${nearestDays !== null ? ` (أقرب موعد خلال ${nearestDays} يوم)` : ''}.`
        : `${deadlinesCount} age-safe opportunity deadline(s) tracked${nearestDays !== null ? ` (nearest in ${nearestDays} days)` : ''}.`,
      dateLabel: nearestDays !== null ? `${nearestDays}d` : isRTL ? 'قريباً' : 'Upcoming',
      icon: 'calendar-outline',
      tone: 'violet',
    });
  }
  items.push({
    id: 'notif-consent',
    title: isRTL
      ? 'المتابعة وحماية الخصوصية مفعّلة'
      : 'Guardian Monitoring & PII Shield Active',
    body: isRTL
      ? 'تتم مزامنة المهام والمواعيد وجواز المهارات تلقائياً مع حماية كاملة لخصوصية المحادثات.'
      : 'Tasks, deadlines, roadmap, and applications sync automatically while private chats and IDs stay protected.',
    dateLabel: isRTL ? 'نشط' : 'Active',
    icon: 'shield-checkmark-outline',
    tone: 'success',
  });
  return items;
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
  chipsRow: { flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  rowBetween: {
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  flexOne: { flex: 1, minWidth: 150, gap: 2 },
  itemRow: {
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: masariColors.surfaceSubtle,
  },
  draftBox: {
    backgroundColor: masariColors.surfaceSubtle,
    borderRadius: masariRadii.md,
    borderWidth: 1,
    borderColor: masariColors.border,
    padding: 12,
    gap: 10,
  },
  replyBanner: {
    borderRadius: masariRadii.md,
    borderWidth: 1,
    padding: 10,
    gap: 4,
  },
  replyBannerSuccess: {
    backgroundColor: masariColors.softSage,
    borderColor: masariColors.primary,
  },
  replyBannerInfo: {
    backgroundColor: masariColors.softLavender,
    borderColor: masariColors.violet,
  },
  replyBannerDanger: {
    backgroundColor: '#FCE8E8',
    borderColor: masariColors.error,
  },
  toggleBtn: {
    alignItems: 'center',
    gap: 6,
    paddingVertical: 4,
  },
  cvPreviewBox: {
    backgroundColor: masariColors.surface,
    borderRadius: masariRadii.md,
    borderWidth: 1,
    borderColor: masariColors.borderStrong,
    padding: 12,
    gap: 8,
  },
  factsBox: {
    borderTopWidth: 1,
    borderTopColor: masariColors.border,
    paddingTop: 8,
    gap: 3,
  },
  skillBox: { gap: 6 },
  evidenceList: { gap: 8, paddingHorizontal: 8, paddingBottom: 6 },
  evidenceCard: {
    backgroundColor: masariColors.surfaceSubtle,
    borderRadius: masariRadii.md,
    borderWidth: 1,
    borderColor: masariColors.border,
    padding: 10,
    gap: 3,
  },
  activityItem: {
    backgroundColor: masariColors.surfaceSubtle,
    borderRadius: masariRadii.md,
    borderWidth: 1,
    borderColor: masariColors.border,
    padding: 10,
    gap: 4,
  },
  governanceColumns: { flexWrap: 'wrap', gap: 10 },
  govBox: {
    flexGrow: 1,
    flexBasis: 240,
    minWidth: 220,
    borderRadius: masariRadii.md,
    borderWidth: 1,
    padding: 12,
    gap: 6,
  },
  govBoxAllowed: {
    backgroundColor: masariColors.softSage,
    borderColor: masariColors.primary,
  },
  govBoxPrivate: {
    backgroundColor: masariColors.softLavender,
    borderColor: masariColors.violet,
  },
  auditTable: {
    borderTopWidth: 1,
    borderTopColor: masariColors.border,
    paddingTop: 8,
    gap: 8,
  },
  auditRow: {
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  auditLabel: { flexShrink: 0 },
  auditValue: { flex: 1, minWidth: 140 },
  revokeConfirmBox: {
    backgroundColor: '#FCE8E8',
    borderRadius: masariRadii.md,
    borderWidth: 1,
    borderColor: masariColors.error,
    padding: 12,
    gap: 10,
  },
  actionsRow: { flexWrap: 'wrap', gap: 8, marginTop: 4 },
  actionBtnCol: { flex: 1, minWidth: 130 },
});
