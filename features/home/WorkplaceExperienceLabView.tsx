import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import {
  AppText,
  FilterChip,
  PrimaryButton,
  ProgressBar,
  SecondaryButton,
  SectionHeader,
  StatCard,
  StatusBadge,
} from '@/components/ui';
import { useAppLocale } from '@/hooks/useAppLocale';
import {
  workspaceAgentApi,
  type WorkplaceEvaluationResult,
  type WorkplaceScenario,
} from '@/services/workspaceAgentApi';
import { useStudentWorkspaceStore } from '@/store/useStudentWorkspaceStore';
import {
  masariColors,
  masariRadii,
  masariShadows,
  resolveSansFontFamily,
} from '@/styles/tokens';
import type { Action, ActivityState } from './careerActivities';

const TRACKS = [
  {
    id: 'software_ai',
    en: 'Software & AI',
    ar: 'البرمجيات والذكاء الاصطناعي',
    icon: 'code-slash-outline' as const,
  },
  {
    id: 'cybersecurity',
    en: 'Cybersecurity & SOC',
    ar: 'الأمن السيبراني',
    icon: 'shield-checkmark-outline' as const,
  },
  {
    id: 'healthcare',
    en: 'Healthcare Data',
    ar: 'البيانات الصحية',
    icon: 'medkit-outline' as const,
  },
  {
    id: 'finance_ops',
    en: 'Finance & Operations',
    ar: 'المالية والتشغيل',
    icon: 'trending-up-outline' as const,
  },
] as const;

const DIFFICULTIES = [
  { id: 'entry', en: 'Intern Day 1', ar: 'متدرب مبتدئ' },
  { id: 'intermediate', en: 'Team Handover', ar: 'تسليم مناوبة' },
  { id: 'stretch', en: 'High-Stakes Client', ar: 'موقف عميل حرج' },
] as const;

function buildInitialScenario(trackId: string, isRTL: boolean): WorkplaceScenario {
  if (trackId === 'cybersecurity') {
    return isRTL
      ? {
          scenario_id: 'init-cyber-ar',
          title: 'تنبيه رابط مشبوه في قسم المالية قبل نهاية المناوبة بـ 15 دقيقة',
          track_label: 'الأمن السيبراني والاستجابة للحوادث',
          sender_name: 'خالد المنصوري',
          sender_role: 'قائد فريق مركز العمليات الأمنية (SOC)',
          channel: 'Microsoft Teams · #soc-triage',
          urgency: 'Critical',
          situation_brief:
            'تبقّى 15 دقيقة على نهاية تدريبك، ووصلت رسالة من منسق المالية حول بريد عاجل من نطاق مشابه لبوابة الرواتب يطلب تسجيل الدخول خلال 10 دقائق.',
          incoming_message:
            '«مرحباً! وصلني بريد من uae-payrolI-portal.net يقول إن دفعة الموردين ستُلغى خلال 10 دقائق إذا لم أسجّل الدخول الآن. هل أفتح الرابط سريعاً للتحقق؟»',
          skill_focus: 'Incident Triage & Stakeholder Escalation',
          rubric: [
            'توجيه الموظف فوراً بعدم النقر أو إدخال أي بيانات دخول',
            'توثيق النطاق المزيف ووقت الرسالة في تذكرة حادثة رسمية',
            'تسليم التذكرة والسياق بوضوح للمحلل المناوب قبل المغادرة',
          ],
          options: [
            {
              id: 'opt-1',
              label:
                'اطلب منه عدم النقر فوراً، وعزل الرسالة وفتح تذكرة بالمؤشرات، وتسليم المتابعة رسمياً للمناوبة القادمة',
              impact_summary:
                'يحتوي خطر التصيّد فوراً ويضمن استمرارية المعالجة دون فجوات.',
              trust_delta: '+95% ثقة وأمان تشغيلي',
              is_optimal: true,
            },
            {
              id: 'opt-2',
              label: 'افتح الرابط من جهازك الشخصي في العمل لاختبار الموقع أولاً',
              impact_summary:
                'يعرّض جهاز الشركة ورموز الجلسة لخطر الاختراق المباشر.',
              trust_delta: '-60% مخالفة أمنية',
              is_optimal: false,
            },
            {
              id: 'opt-3',
              label: 'أخبره بتجاهل الرسالة فقط واخرج عند انتهاء وقتك دون فتح تذكرة',
              impact_summary:
                'يحمي موظفاً واحداً لكنه يترك بقية قسم المالية عرضة لنفس الحملة.',
              trust_delta: '-25% نقص في التسليم',
              is_optimal: false,
            },
            {
              id: 'opt-4',
              label: 'أرسل تحذيراً جماعياً لكل موظفي الشركة قبل إبلاغ قائد فريق SOC',
              impact_summary:
                'يسبب ذعراً غير منظم ويتجاوز بروتوكول التصعيد المعتمد.',
              trust_delta: '+10% نية جيدة / تنفيذ خاطئ',
              is_optimal: false,
            },
          ],
        }
      : {
          scenario_id: 'init-cyber-en',
          title: 'Suspicious Payroll Link Reported 15 Minutes Before Shift End',
          track_label: 'Cybersecurity & SOC Operations',
          sender_name: 'Khalid Al Mansoori',
          sender_role: 'SOC Team Lead · Dubai Digital Operations',
          channel: 'Microsoft Teams · #soc-triage',
          urgency: 'Critical',
          situation_brief:
            'Your internship shift ends in 15 minutes when a finance coordinator messages you about an urgent password-reset email from a look-alike domain.',
          incoming_message:
            '"Hi! An email from uae-payrolI-portal.net says our vendor batch expires in 10 minutes unless I sign in right now. Should I log in quickly to check?"',
          skill_focus: 'Incident Triage & Stakeholder Escalation',
          rubric: [
            'Instruct the colleague immediately not to click or enter credentials',
            'Log the spoofed domain, sender, and timestamp in an incident ticket',
            'Hand over ticket ownership and next steps cleanly to the incoming analyst',
          ],
          options: [
            {
              id: 'opt-1',
              label:
                'Tell them not to click, quarantine/report the email, log a SOC ticket, and brief the incoming shift analyst',
              impact_summary:
                'Contains the phishing threat immediately and ensures seamless shift continuity.',
              trust_delta: '+95% Security & Team Trust',
              is_optimal: true,
            },
            {
              id: 'opt-2',
              label: 'Open the link on your own corporate laptop first to test if it is real',
              impact_summary:
                'Exposes your workstation and session tokens to credential theft.',
              trust_delta: '-60% Security Violation',
              is_optimal: false,
            },
            {
              id: 'opt-3',
              label: 'Tell them to delete it and clock out on time without logging a ticket',
              impact_summary:
                'Prevents one click but leaves the rest of Finance exposed to the campaign.',
              trust_delta: '-25% Incomplete Handover',
              is_optimal: false,
            },
            {
              id: 'opt-4',
              label: 'Blast an unverified company-wide panic email before checking with your SOC lead',
              impact_summary:
                'Creates confusion and bypasses standard incident response escalation.',
              trust_delta: '+10% Good Intent / Poor Process',
              is_optimal: false,
            },
          ],
        };
  }

  return isRTL
    ? {
        scenario_id: 'init-sw-ar',
        title: 'اكتشاف خلل في البحث العربي قبل ساعتين من عرض العميل في دبي',
        track_label: 'هندسة البرمجيات والذكاء الاصطناعي',
        sender_name: 'سارة الهاشمي',
        sender_role: 'مديرة المنتج · فريق الحلول الرقمية',
        channel: 'Microsoft Teams · #product-release',
        urgency: 'High',
        situation_brief:
          'أثناء فحص النسخة التجريبية قبل عرض عميل الساعة 4 عصراً، لاحظت أن البحث بالعربية يعيد نتائج فارغة عند وجود مسافة في نهاية الكلمة، وتنتهي مناوبتك خلال 20 دقيقة.',
        incoming_message:
          '«مرحباً! سنعرض لوحة البيانات ثنائية اللغة أمام العميل الساعة 4 عصراً. هل بيئة العرض جاهزة 100% أم هناك أي ملاحظة يجب أن أعرفها قبل الاجتماع؟»',
        skill_focus: 'Technical Handover & Transparent Risk Communication',
        rubric: [
          'توضيح الخلل وخطوات إعادة إنتاجه بشفافية وبدون إخفاء',
          'اقتراح إصلاح مختبر منخفض المخاطر أو مسار عرض بديل آمن دون تجاوز المراجعة',
          'تحديد المسؤول التالي وتسليم الحالة كتابياً قبل انتهاء المناوبة',
        ],
        options: [
          {
            id: 'opt-1',
            label:
              'اشرح الخلل بدقة الآن، وافتح طلب دمج (PR) مختبر لإزالة المسافات مع توثيق بديل آمن للعرض وتحديد الزميل المستلم',
            impact_summary:
              'يحمي نجاح اجتماع العميل ويحترم معايير مراجعة الكود والتسليم المهني.',
            trust_delta: '+95% موثوقية هندسية عالية',
            is_optimal: true,
          },
          {
            id: 'opt-2',
            label: 'لا تذكر شيئاً على أمل ألا يكتب العميل مسافة إضافية أثناء العرض المباشر',
            impact_summary: 'مخاطرة عالية بحدوث خطأ محرج أمام العميل يمكن تفاديه بسهولة.',
            trust_delta: '-55% إخفاء مخاطر',
            is_optimal: false,
          },
          {
            id: 'opt-3',
            label: 'ادفع تعديلاً سريعاً مباشرة إلى الخادم الرئيسي دون مراجعة أو إبلاغ الفريق',
            impact_summary: 'قد يتسبب في تعطل كامل لبيئة العرض قبل دقائق من الاجتماع.',
            trust_delta: '-45% نشر غير آمن',
            is_optimal: false,
          },
          {
            id: 'opt-4',
            label: 'اطلب من مديرة المنتج إلغاء اجتماع العميل بالكامل بسبب هذه المسافة',
            impact_summary: 'تصعيد مبالغ فيه لمشكلة محدودة لها حل بديل واضح.',
            trust_delta: '-15% تقدير غير متوازن',
            is_optimal: false,
          },
        ],
      }
    : {
        scenario_id: 'init-sw-en',
        title: 'Arabic Search Edge-Case Spotted 2 Hours Before Dubai Client Demo',
        track_label: 'Software & AI Engineering',
        sender_name: 'Sara Al Hashimi',
        sender_role: 'Product Manager · UAE Digital Solutions',
        channel: 'Microsoft Teams · #product-release',
        urgency: 'High',
        situation_brief:
          'While testing staging before a 4:00 PM Dubai client showcase, you discover Arabic queries with a trailing space return zero rows—and your shift ends in 20 minutes.',
        incoming_message:
          '"Hey! We present the bilingual analytics dashboard to the client at 4 PM today. Is staging 100% ready, or is there anything I should know before joining the call?"',
        skill_focus: 'Technical Handover & Transparent Risk Communication',
        rubric: [
          'Communicate exact reproduction steps and impact honestly',
          'Provide a safe demo workaround + reviewed fix rather than unreviewed prod changes',
          'Name the incoming owner and handover status clearly before signing off',
        ],
        options: [
          {
            id: 'opt-1',
            label:
              'Flag the exact repro steps now, submit a tested `.trim()` PR, share a safe demo workaround, and hand over ownership',
            impact_summary:
              'Protects the live client showcase while respecting QA review and shift handover.',
            trust_delta: '+95% Engineering & PM Trust',
            is_optimal: true,
          },
          {
            id: 'opt-2',
            label: 'Stay silent and hope nobody types a trailing space during the client call',
            impact_summary:
              'High risk of an avoidable failure live in front of the client.',
            trust_delta: '-55% Hidden Risk',
            is_optimal: false,
          },
          {
            id: 'opt-3',
            label: 'Deploy an unreviewed hotfix straight to production right before leaving',
            impact_summary:
              'Could break the live environment minutes before the presentation.',
            trust_delta: '-45% Release Safety Breach',
            is_optimal: false,
          },
          {
            id: 'opt-4',
            label: 'Tell the PM to cancel the entire client meeting over the whitespace bug',
            impact_summary:
              'Over-escalates a contained edge case that has a simple workaround.',
            trust_delta: '-15% Poor Prioritization',
            is_optimal: false,
          },
        ],
      };
}

export function WorkplaceExperienceLabView({
  state,
  locked,
  onDispatch,
}: {
  readonly state: ActivityState;
  readonly locked: boolean;
  readonly onDispatch: (action: Action) => void;
}): React.JSX.Element {
  const { isRTL, rowDirection, textAlignStart } = useAppLocale();
  const profile = useStudentWorkspaceStore((s) => s.profile);
  const c = (en: string, ar: string) => (isRTL ? ar : en);

  const defaultTrack = useMemo(() => {
    const goal = (
      profile?.preferred_roles?.[0] ??
      profile?.career_interests?.[0] ??
      ''
    ).toLowerCase();
    if (goal.includes('cyber') || goal.includes('sec')) return 'cybersecurity';
    if (goal.includes('health') || goal.includes('med') || goal.includes('bio'))
      return 'healthcare';
    if (goal.includes('fin') || goal.includes('bank') || goal.includes('bus'))
      return 'finance_ops';
    return 'software_ai';
  }, [profile?.career_interests, profile?.preferred_roles]);

  const [selectedTrack, setSelectedTrack] = useState<string>(defaultTrack);
  const [difficulty, setDifficulty] = useState<string>('intermediate');
  const [customScenario, setCustomScenario] =
    useState<WorkplaceScenario | null>(null);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [writtenReply, setWrittenReply] = useState('');
  const [generating, setGenerating] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [evaluation, setEvaluation] =
    useState<WorkplaceEvaluationResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [simsCompleted, setSimsCompleted] = useState(0);

  const scenario = useMemo(
    () => customScenario ?? buildInitialScenario(selectedTrack, isRTL),
    [customScenario, isRTL, selectedTrack],
  );

  const chosenOption =
    scenario.options.find((o) => o.id === selectedOptionId) ?? null;

  const handleSelectTrack = (trackId: string) => {
    setSelectedTrack(trackId);
    setCustomScenario(null);
    setSelectedOptionId(null);
    setWrittenReply('');
    setEvaluation(null);
    setErrorMsg(null);
  };

  const handleGenerateAiScenario = async () => {
    setGenerating(true);
    setErrorMsg(null);
    try {
      const trackMeta = TRACKS.find((t) => t.id === selectedTrack);
      const trackName = trackMeta
        ? c(trackMeta.en, trackMeta.ar)
        : profile?.preferred_roles?.[0] ?? 'Software & AI Engineering';
      const generated = await workspaceAgentApi.generateScenario({
        track: trackName,
        difficulty,
      });
      setCustomScenario(generated);
      setSelectedOptionId(null);
      setWrittenReply('');
      setEvaluation(null);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error && err.message
          ? err.message
          : c(
              'Could not generate a new AI scenario right now. Try again.',
              'تعذّر توليد موقف ذكي جديد حالياً. حاول مرة أخرى.',
            ),
      );
    } finally {
      setGenerating(false);
    }
  };

  const handleChooseOption = (optId: string) => {
    setSelectedOptionId(optId);
    const opt = scenario.options.find((o) => o.id === optId);
    if (opt) {
      onDispatch({
        type: 'awardEnergy',
        activityId: `workplace-sim:${scenario.scenario_id}`,
        kind: 'lesson',
        titleEn: scenario.title,
        titleAr: scenario.title,
        energyAmount: 1,
      });
    }
  };

  const handleEvaluateWithAiManager = async () => {
    if (!chosenOption && !writtenReply.trim()) return;
    setEvaluating(true);
    setErrorMsg(null);
    try {
      const res = await workspaceAgentApi.evaluateResponse({
        scenario_title: scenario.title,
        incoming_message: scenario.incoming_message,
        skill_focus: scenario.skill_focus,
        selected_option_label: chosenOption?.label ?? '',
        selected_option_optimal: Boolean(chosenOption?.is_optimal),
        written_response: writtenReply.trim(),
      });
      setEvaluation(res);
      if (!res.safety_blocked) {
        setSimsCompleted((n) => n + 1);
        onDispatch({
          type: 'awardEnergy',
          activityId: `workplace-eval:${scenario.scenario_id}`,
          kind: 'lesson',
          titleEn: `AI Review: ${scenario.title}`,
          titleAr: `تقييم الذكاء: ${scenario.title}`,
          energyAmount: res.readiness_score >= 75 ? 2 : 1,
        });
      }
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error && err.message
          ? err.message
          : c(
              'AI Manager evaluation could not complete. Please retry.',
              'تعذّر إكمال تقييم المدير الذكي. أعد المحاولة.',
            ),
      );
    } finally {
      setEvaluating(false);
    }
  };

  return (
    <View style={styles.root}>
      {/* Top KPI Stats */}
      <View style={[styles.statsRow, { flexDirection: rowDirection }]}>
        <View style={styles.statCol}>
          <StatCard
            icon="flash-outline"
            label={c('Play Energy', 'طاقة اللعب')}
            value={`${state.playEnergy} ⚡`}
            tone="primary"
          />
        </View>
        <View style={styles.statCol}>
          <StatCard
            icon="briefcase-outline"
            label={c('AI Sims Reviewed', 'محاكاة مقيّمة')}
            value={String(simsCompleted)}
            tone="violet"
          />
        </View>
        <View style={styles.statCol}>
          <StatCard
            icon="ribbon-outline"
            label={c('Last Score', 'آخر تقييم')}
            value={evaluation ? `${evaluation.readiness_score}%` : '—'}
            tone={
              evaluation && evaluation.readiness_score >= 75
                ? 'primary'
                : 'warning'
            }
          />
        </View>
      </View>

      {/* AI Simulation Controls: Industry Track + Difficulty + Generate Button */}
      <View style={[styles.card, masariShadows.card]}>
        <View style={[styles.rowBetween, { flexDirection: rowDirection }]}>
          <View style={styles.flexOne}>
            <AppText
              variant="subtitle"
              weight="700"
              style={{ textAlign: textAlignStart }}>
              {c(
                'AI UAE Workplace Simulator',
                'محاكي بيئة العمل الإماراتية بالذكاء الاصطناعي',
              )}
            </AppText>
            <AppText
              variant="caption"
              muted
              style={{ textAlign: textAlignStart }}>
              {c(
                'Practise real shift handovers, escalations & team communication with instant AI Manager coaching.',
                'تدرّب على مواقف العمل الحقيقية وتسليم المناوبات مع تقييم فوري من المدير الذكي.',
              )}
            </AppText>
          </View>
          <StatusBadge
            tone="violet"
            icon="sparkles-outline"
            label={c('Live AI Agent', 'وكيل ذكي مباشر')}
          />
        </View>

        <View style={[styles.chipsRow, { flexDirection: rowDirection }]}>
          {TRACKS.map((tr) => (
            <FilterChip
              key={tr.id}
              label={c(tr.en, tr.ar)}
              selected={selectedTrack === tr.id}
              onPress={() => handleSelectTrack(tr.id)}
            />
          ))}
        </View>

        <View style={[styles.rowBetween, { flexDirection: rowDirection }]}>
          <View style={[styles.chipsRow, { flexDirection: rowDirection }]}>
            {DIFFICULTIES.map((d) => (
              <FilterChip
                key={d.id}
                label={c(d.en, d.ar)}
                selected={difficulty === d.id}
                onPress={() => setDifficulty(d.id)}
              />
            ))}
          </View>
          <PrimaryButton
            compact
            icon="sparkles-outline"
            loading={generating}
            disabled={generating || locked}
            label={c('New AI Scenario', 'موقف ذكي جديد')}
            onPress={() => {
              void handleGenerateAiScenario();
            }}
          />
        </View>
      </View>

      {errorMsg ? (
        <View style={styles.errorBanner}>
          <AppText
            variant="caption"
            accessibilityRole="alert"
            style={{ color: masariColors.error, textAlign: textAlignStart }}>
            {errorMsg}
          </AppText>
        </View>
      ) : null}

      {/* Realistic Incoming Workplace Message Card */}
      <View style={[styles.card, masariShadows.card]}>
        <View style={[styles.rowBetween, { flexDirection: rowDirection }]}>
          <StatusBadge
            tone="primary"
            icon="layers-outline"
            label={scenario.track_label}
          />
          <StatusBadge
            tone={
              scenario.urgency === 'Critical'
                ? 'error'
                : scenario.urgency === 'High'
                  ? 'warning'
                  : 'neutral'
            }
            icon="time-outline"
            label={`${c('Priority', 'الأولوية')}: ${
              isRTL
                ? scenario.urgency === 'Critical'
                  ? 'حرجة'
                  : scenario.urgency === 'High'
                    ? 'عالية'
                    : 'عادية'
                : scenario.urgency
            }`}
          />
        </View>

        <AppText
          variant="subtitle"
          weight="700"
          style={{ textAlign: textAlignStart }}>
          {scenario.title}
        </AppText>

        <AppText
          variant="bodySmall"
          muted
          style={{ textAlign: textAlignStart }}>
          {scenario.situation_brief}
        </AppText>

        {/* Simulated Slack / Teams / Workplace Inbox Message */}
        <View style={styles.inboxCard}>
          <View style={[styles.senderHeader, { flexDirection: rowDirection }]}>
            <View style={styles.senderAvatar}>
              <Ionicons
                name="person-outline"
                size={17}
                color={masariColors.primary}
              />
            </View>
            <View style={styles.flexOne}>
              <AppText
                variant="bodySmall"
                weight="700"
                style={{ textAlign: textAlignStart }}>
                {scenario.sender_name}
              </AppText>
              <AppText
                variant="caption"
                muted
                style={{ textAlign: textAlignStart }}>
                {scenario.sender_role} · {scenario.channel}
              </AppText>
            </View>
          </View>
          <AppText
            variant="bodySmall"
            style={[styles.incomingQuote, { textAlign: textAlignStart }]}>
            {scenario.incoming_message}
          </AppText>
        </View>

        {/* 3-Criteria Evaluation Rubric */}
        <View style={styles.rubricBox}>
          <AppText
            variant="caption"
            weight="700"
            style={{ color: masariColors.primary, textAlign: textAlignStart }}>
            {c(
              `Target Skill: ${scenario.skill_focus} — 3-Point Workplace Rubric`,
              `المهارة المستهدفة: ${scenario.skill_focus} — معايير التقييم الثلاثة`,
            )}
          </AppText>
          {scenario.rubric.map((item, idx) => (
            <AppText
              key={`${scenario.scenario_id}-r-${idx}`}
              variant="caption"
              style={{ textAlign: textAlignStart }}>
              {idx + 1}. {item}
            </AppText>
          ))}
        </View>
      </View>

      {/* Step 1: 4 Nuanced Tactical Choices */}
      <SectionHeader
        title={c(
          'Step 1 · Choose Your Tactical Action',
          'الخطوة 1 · اختر الإجراء المهني الأنسب',
        )}
      />
      <View style={styles.optionsList}>
        {scenario.options.map((opt, idx) => {
          const isSelected = selectedOptionId === opt.id;
          return (
            <Pressable
              key={opt.id}
              accessibilityRole="radio"
              accessibilityState={{ checked: isSelected }}
              disabled={locked}
              onPress={() => handleChooseOption(opt.id)}
              style={[
                styles.optionCard,
                masariShadows.card,
                isSelected &&
                  (opt.is_optimal
                    ? styles.optionSelectedGood
                    : styles.optionSelectedWarn),
              ]}>
              <View style={[styles.optionRow, { flexDirection: rowDirection }]}>
                <View
                  style={[
                    styles.optionLetter,
                    isSelected && {
                      backgroundColor: opt.is_optimal
                        ? masariColors.success
                        : masariColors.warning,
                    },
                  ]}>
                  <AppText
                    variant="caption"
                    weight="700"
                    style={{
                      color: isSelected ? '#FFFFFF' : masariColors.textPrimary,
                    }}>
                    {String.fromCharCode(65 + idx)}
                  </AppText>
                </View>
                <AppText
                  variant="bodySmall"
                  weight={isSelected ? '700' : '500'}
                  style={[styles.flexOne, { textAlign: textAlignStart }]}>
                  {opt.label}
                </AppText>
              </View>

              {isSelected ? (
                <View style={styles.optionFeedback}>
                  <View
                    style={[
                      styles.rowBetween,
                      { flexDirection: rowDirection },
                    ]}>
                    <StatusBadge
                      tone={opt.is_optimal ? 'success' : 'warning'}
                      icon={
                        opt.is_optimal
                          ? 'checkmark-circle-outline'
                          : 'alert-circle-outline'
                      }
                      label={
                        opt.is_optimal
                          ? c('Strong Workplace Judgment', 'قرار مهني صائب')
                          : c('Risk / Process Gap', 'ثغرة في الإجراء')
                      }
                    />
                    <StatusBadge tone="violet" label={opt.trust_delta} />
                  </View>
                  <AppText
                    variant="caption"
                    style={{ textAlign: textAlignStart }}>
                    {opt.impact_summary}
                  </AppText>
                </View>
              ) : null}
            </Pressable>
          );
        })}
      </View>

      {/* Step 2: Written Handover / Stakeholder Reply Evaluated by AI Manager */}
      <SectionHeader
        title={c(
          'Step 2 · Draft Your Message & Get AI Manager Review',
          'الخطوة 2 · اكتب رسالتك واحصل على تقييم المدير الذكي',
        )}
      />
      <View style={[styles.card, masariShadows.card]}>
        <AppText
          variant="caption"
          muted
          style={{ textAlign: textAlignStart }}>
          {c(
            'Write a 2–4 sentence reply to your team lead covering status, risk mitigation, and handover owner. Score 75%+ to earn "Reviewed by AI" Skills Passport evidence!',
            'اكتب رداً مهنياً من 2–4 جمل يوضح الحالة الحالية وإدارة المخاطر والمسؤول التالي. احصل على 75%+ لتوثيق المهارة في جواز المهارات!',
          )}
        </AppText>
        <TextInput
          value={writtenReply}
          onChangeText={setWrittenReply}
          multiline
          maxLength={1200}
          placeholder={c(
            `Reply to ${scenario.sender_name}: state what you checked, the safe next action, and who owns the handover...`,
            `اكتب ردك إلى ${scenario.sender_name}: وضّح ما تحققت منه والإجراء الآمن ومن سيستلم المتابعة...`,
          )}
          placeholderTextColor={masariColors.textSecondary}
          style={[
            styles.replyInput,
            {
              textAlign: textAlignStart,
              fontFamily: resolveSansFontFamily('400', isRTL),
            },
          ]}
        />
        <View style={[styles.actionsRow, { flexDirection: rowDirection }]}>
          <PrimaryButton
            icon="sparkles-outline"
            loading={evaluating}
            disabled={
              evaluating || (!chosenOption && writtenReply.trim().length < 5)
            }
            label={c(
              'Evaluate with AI Manager',
              'تقييم الرد مع المدير الذكي',
            )}
            onPress={() => {
              void handleEvaluateWithAiManager();
            }}
            style={styles.flexOne}
          />
          <SecondaryButton
            compact
            icon="refresh-outline"
            disabled={generating || evaluating}
            label={c('Next AI Scenario', 'موقف جديد')}
            onPress={() => {
              void handleGenerateAiScenario();
            }}
          />
        </View>
      </View>

      {/* AI Manager Scorecard & Model Reply */}
      {evaluation ? (
        <View style={[styles.evalCard, masariShadows.card]}>
          <View style={[styles.rowBetween, { flexDirection: rowDirection }]}>
            <View style={styles.flexOne}>
              <AppText
                variant="subtitle"
                weight="700"
                style={{ textAlign: textAlignStart }}>
                {c('AI Manager Scorecard', 'بطاقة تقييم المدير الذكي')}
              </AppText>
              <AppText
                variant="caption"
                muted
                style={{ textAlign: textAlignStart }}>
                {evaluation.manager_feedback}
              </AppText>
            </View>
            <StatusBadge
              tone={
                evaluation.readiness_score >= 85
                  ? 'success'
                  : evaluation.readiness_score >= 72
                    ? 'primary'
                    : 'warning'
              }
              icon="analytics-outline"
              label={`${evaluation.readiness_score}/100`}
            />
          </View>

          <ProgressBar
            value={evaluation.readiness_score}
            tone={evaluation.readiness_score >= 75 ? 'success' : 'violet'}
          />

          {evaluation.passport_updated ? (
            <View
              style={[styles.passportToast, { flexDirection: rowDirection }]}>
              <Ionicons
                name="shield-checkmark"
                size={19}
                color={masariColors.success}
              />
              <AppText
                variant="caption"
                weight="700"
                style={[
                  styles.flexOne,
                  { color: masariColors.primary, textAlign: textAlignStart },
                ]}>
                {c(
                  `Verified! "${scenario.skill_focus}" added to your Future Skills Passport (Reviewed by AI).`,
                  `تم التوثيق! أُضيفت مهارة «${scenario.skill_focus}» إلى جواز مهارات المستقبل (Reviewed by AI).`,
                )}
              </AppText>
            </View>
          ) : null}

          {evaluation.criteria.map((cr, idx) => (
            <View
              key={`cr-${idx}`}
              style={[styles.criterionRow, { flexDirection: rowDirection }]}>
              <Ionicons
                name={cr.met ? 'checkmark-circle' : 'alert-circle-outline'}
                size={18}
                color={cr.met ? masariColors.success : masariColors.warning}
              />
              <View style={styles.flexOne}>
                <AppText
                  variant="caption"
                  weight="700"
                  style={{ textAlign: textAlignStart }}>
                  {cr.label}
                </AppText>
                <AppText
                  variant="caption"
                  muted
                  style={{ textAlign: textAlignStart }}>
                  {cr.note}
                </AppText>
              </View>
            </View>
          ))}

          {evaluation.improvement_tip ? (
            <View style={styles.tipBox}>
              <AppText
                variant="caption"
                weight="700"
                style={{
                  color: masariColors.violet,
                  textAlign: textAlignStart,
                }}>
                {c('Coaching Tip', 'نصيحة تطويرية')}
              </AppText>
              <AppText
                variant="caption"
                style={{ textAlign: textAlignStart }}>
                {evaluation.improvement_tip}
              </AppText>
            </View>
          ) : null}

          {evaluation.model_reply ? (
            <View style={styles.modelReplyBox}>
              <AppText
                variant="caption"
                weight="700"
                style={{
                  color: masariColors.primary,
                  textAlign: textAlignStart,
                }}>
                {c(
                  'Exemplar UAE Workplace Reply',
                  'نموذج رد مهني احترافي يُحتذى به',
                )}
              </AppText>
              <AppText
                variant="caption"
                selectable
                style={{ textAlign: textAlignStart }}>
                {evaluation.model_reply}
              </AppText>
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: 14 },
  statsRow: { flexWrap: 'wrap', gap: 10 },
  statCol: { flexGrow: 1, flexBasis: 130, minWidth: 110 },
  card: {
    backgroundColor: masariColors.surface,
    borderRadius: masariRadii.lg,
    borderWidth: 1,
    borderColor: masariColors.border,
    padding: 16,
    gap: 12,
  },
  rowBetween: {
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  chipsRow: { flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  actionsRow: { flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  flexOne: { flex: 1, minWidth: 150, gap: 2 },
  errorBanner: {
    backgroundColor: '#FCE8E8',
    borderRadius: masariRadii.md,
    borderWidth: 1,
    borderColor: masariColors.error,
    padding: 12,
  },
  inboxCard: {
    backgroundColor: masariColors.surfaceSubtle,
    borderRadius: masariRadii.md,
    borderWidth: 1,
    borderColor: masariColors.borderStrong,
    padding: 12,
    gap: 8,
  },
  senderHeader: { alignItems: 'center', gap: 10 },
  senderAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: masariColors.softSage,
    alignItems: 'center',
    justifyContent: 'center',
  },
  incomingQuote: {
    color: masariColors.textPrimary,
    lineHeight: 21,
  },
  rubricBox: {
    backgroundColor: masariColors.softSage,
    borderRadius: masariRadii.md,
    padding: 12,
    gap: 4,
  },
  optionsList: { gap: 10 },
  optionCard: {
    backgroundColor: masariColors.surface,
    borderRadius: masariRadii.lg,
    borderWidth: 1,
    borderColor: masariColors.border,
    padding: 14,
    gap: 10,
  },
  optionSelectedGood: {
    borderColor: masariColors.success,
    borderWidth: 1.5,
  },
  optionSelectedWarn: {
    borderColor: masariColors.warning,
    borderWidth: 1.5,
  },
  optionRow: { alignItems: 'flex-start', gap: 10 },
  optionLetter: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: masariColors.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  optionFeedback: {
    borderTopWidth: 1,
    borderTopColor: masariColors.border,
    paddingTop: 8,
    gap: 6,
  },
  replyInput: {
    minHeight: 96,
    padding: 12,
    borderRadius: masariRadii.md,
    borderWidth: 1,
    borderColor: masariColors.borderStrong,
    backgroundColor: masariColors.surfaceSubtle,
    color: masariColors.textPrimary,
    textAlignVertical: 'top',
  },
  evalCard: {
    backgroundColor: masariColors.surface,
    borderRadius: masariRadii.lg,
    borderWidth: 1.5,
    borderColor: masariColors.primary,
    padding: 16,
    gap: 12,
  },
  passportToast: {
    alignItems: 'center',
    gap: 8,
    backgroundColor: masariColors.softSage,
    borderRadius: masariRadii.md,
    padding: 10,
  },
  criterionRow: {
    alignItems: 'flex-start',
    gap: 8,
    paddingVertical: 4,
  },
  tipBox: {
    backgroundColor: masariColors.softLavender,
    borderRadius: masariRadii.md,
    padding: 10,
    gap: 3,
  },
  modelReplyBox: {
    backgroundColor: masariColors.surfaceSubtle,
    borderRadius: masariRadii.md,
    borderWidth: 1,
    borderColor: masariColors.border,
    padding: 10,
    gap: 4,
  },
});
