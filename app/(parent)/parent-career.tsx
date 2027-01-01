import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, TextInput, View } from 'react-native';

import {
  AppText,
  EmptyState,
  FilterChip,
  PrimaryButton,
  ProgressBar,
  SecondaryButton,
  SectionHeader,
  StatusBadge,
} from '@/components/ui';
import { ParentPortalShell } from '@/features/parent/ParentPortalShell';
import { useParentPortalData } from '@/features/parent/useParentPortalData';
import { useAppLocale } from '@/hooks/useAppLocale';
import type { ParentDeadlineItem } from '@/services/consentApi';
import {
  masariColors,
  masariRadii,
  masariShadows,
  resolveSansFontFamily,
} from '@/styles/tokens';

const COMMUTE_OPTIONS = [15, 20, 30, 45, 60] as const;

export default function ParentCareerScreen(): React.JSX.Element {
  const { t } = useTranslation('common');
  const locale = useAppLocale();
  const portal = useParentPortalData();

  const st = portal.activeStudent?.student;
  const roadmap = st?.roadmap_summary;
  const deadlines = st?.upcoming_deadlines ?? [];
  const savedSettings = st?.guardian_settings;

  const [commuteChoice, setCommuteChoice] = useState<number | null>(null);
  const [workModeChoice, setWorkModeChoice] = useState<
    'any' | 'onsite_nearby' | 'hybrid_remote' | null
  >(null);
  const [emirateChoice, setEmirateChoice] = useState<string | null>(null);
  const [noteChoice, setNoteChoice] = useState<string | null>(null);

  const effectiveCommute =
    commuteChoice ?? savedSettings?.max_commute_minutes ?? 30;
  const effectiveWorkMode =
    workModeChoice ?? savedSettings?.work_mode_preference ?? 'any';
  const effectiveEmirate =
    emirateChoice ?? savedSettings?.preferred_emirate ?? st?.emirate ?? '';
  const effectiveNote =
    noteChoice ?? savedSettings?.career_guidance_note ?? '';

  const handleSaveCareerGuardrails = async () => {
    await portal.saveSettings({
      max_commute_minutes: effectiveCommute,
      work_mode_preference: effectiveWorkMode,
      preferred_emirate: effectiveEmirate,
      career_guidance_note: effectiveNote,
    });
  };

  const handleRecommendOpportunity = async (item: ParentDeadlineItem) => {
    await portal.addItem({
      kind: 'recommended_opportunity',
      title: item.title,
      subtitle: `${item.organization}${item.emirate ? ` · ${item.emirate}` : ''}`,
      note: locale.isRTL
        ? `موصى بها من ولي الأمر (الموعد النهائي ${item.deadline})`
        : `Recommended by Guardian (Deadline ${item.deadline})`,
      target_id: item.id,
    });
  };

  return (
    <ParentPortalShell
      activeScreen="career"
      title={
        locale.isRTL ? 'المسار والفرص المهنية' : 'Career Roadmap & Opportunities'
      }
      portal={portal}>
      {/* Active Career Roadmap Milestones */}
      {roadmap ? (
        <>
          <SectionHeader
            title={
              locale.isRTL
                ? 'خارطة الطريق المهنية النشطة'
                : 'Active 5-Step Career Roadmap'
            }
          />
          <View style={[styles.card, masariShadows.card]}>
            <View
              style={[styles.rowBetween, { flexDirection: locale.rowDirection }]}>
              <View style={styles.flexOne}>
                <AppText
                  variant="subtitle"
                  weight="700"
                  style={{ textAlign: locale.textAlignStart }}>
                  {roadmap.track_title}
                </AppText>
                <AppText
                  variant="caption"
                  muted
                  style={{ textAlign: locale.textAlignStart }}>
                  {locale.isRTL
                    ? `${roadmap.completed_steps} من ${roadmap.total_steps} مراحل مكتملة`
                    : `${roadmap.completed_steps} of ${roadmap.total_steps} milestones completed`}
                </AppText>
              </View>
              <StatusBadge
                tone={roadmap.replan_count > 0 ? 'violet' : 'primary'}
                icon="git-branch-outline"
                label={
                  locale.isRTL
                    ? `إعادة التخطيط التلقائي: ${roadmap.replan_count}/${roadmap.max_replans}`
                    : `Auto-Replans: ${roadmap.replan_count}/${roadmap.max_replans}`
                }
              />
            </View>
            <ProgressBar value={roadmap.progress_pct} tone="primary" />
            {roadmap.milestones.map((ms, idx) => (
              <View
                key={ms.id}
                style={[styles.itemRow, { flexDirection: locale.rowDirection }]}>
                <View
                  style={[
                    styles.stepCircle,
                    ms.done && styles.stepCircleDone,
                  ]}>
                  <AppText
                    variant="caption"
                    weight="700"
                    style={{
                      color: ms.done ? '#FFFFFF' : masariColors.textSecondary,
                    }}>
                    {idx + 1}
                  </AppText>
                </View>
                <View style={styles.flexOne}>
                  <AppText
                    variant="bodySmall"
                    weight="600"
                    style={{ textAlign: locale.textAlignStart }}>
                    {ms.title}
                  </AppText>
                  {ms.detail ? (
                    <AppText
                      variant="caption"
                      muted
                      style={{ textAlign: locale.textAlignStart }}>
                      {ms.detail}
                    </AppText>
                  ) : null}
                </View>
                <StatusBadge
                  tone={ms.done ? 'success' : 'neutral'}
                  label={
                    ms.done
                      ? locale.isRTL
                        ? 'مكتمل'
                        : 'Done'
                      : locale.isRTL
                        ? 'التالي'
                        : 'Next'
                  }
                />
              </View>
            ))}
          </View>
        </>
      ) : null}

      {/* Guardian Commute, Location & Work-Mode Guardrails */}
      <SectionHeader
        title={
          locale.isRTL
            ? 'ضوابط التنقل وتوجيهات المسار من ولي الأمر'
            : 'Guardian Commute & Opportunity Guardrails'
        }
      />
      <View style={[styles.card, masariShadows.card]}>
        <AppText
          variant="caption"
          weight="700"
          style={{ textAlign: locale.textAlignStart }}>
          {locale.isRTL
            ? 'الحد الأقصى لزمن التنقل اليومي المسموح'
            : 'Maximum Recommended One-Way Commute'}
        </AppText>
        <View style={[styles.chipsRow, { flexDirection: locale.rowDirection }]}>
          {COMMUTE_OPTIONS.map((mins) => (
            <FilterChip
              key={mins}
              label={locale.isRTL ? `${mins} دقيقة` : `${mins} min`}
              selected={effectiveCommute === mins}
              onPress={() => {
                if (portal.isMinorMode) setCommuteChoice(mins);
              }}
            />
          ))}
        </View>

        <AppText
          variant="caption"
          weight="700"
          style={{ textAlign: locale.textAlignStart }}>
          {locale.isRTL ? 'نمط التدريب المفضّل' : 'Preferred Training Format'}
        </AppText>
        <View style={[styles.chipsRow, { flexDirection: locale.rowDirection }]}>
          {(
            [
              ['any', locale.isRTL ? 'أي نمط آمن' : 'Any Safe Format'],
              [
                'onsite_nearby',
                locale.isRTL ? 'حضوري قريب' : 'Nearby On-Site',
              ],
              [
                'hybrid_remote',
                locale.isRTL ? 'هجين / عن بُعد' : 'Hybrid / Remote',
              ],
            ] as const
          ).map(([mode, label]) => (
            <FilterChip
              key={mode}
              label={label}
              selected={effectiveWorkMode === mode}
              onPress={() => {
                if (portal.isMinorMode) setWorkModeChoice(mode);
              }}
            />
          ))}
        </View>

        <TextInput
          value={effectiveEmirate}
          editable={portal.isMinorMode}
          onChangeText={setEmirateChoice}
          placeholder={
            locale.isRTL
              ? 'الإمارة أو المنطقة المفضلة (مثال: دبي، الشارقة، رأس الخيمة)'
              : 'Preferred UAE Emirate / area (e.g. Dubai, Sharjah, RAK)'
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
        <TextInput
          value={effectiveNote}
          editable={portal.isMinorMode}
          onChangeText={setNoteChoice}
          placeholder={
            locale.isRTL
              ? 'ملاحظة توجيهية للمسار المهني (مثال: نفضّل التدريب بعد ساعات المدرسة)'
              : 'Family guidance note (e.g. Prefer after-school STEM internships)'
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

        {portal.isMinorMode ? (
          <PrimaryButton
            compact
            icon="save-outline"
            loading={portal.busy}
            disabled={portal.busy}
            label={
              locale.isRTL
                ? 'حفظ ضوابط التنقل والمسار'
                : 'Save Commute & Career Guardrails'
            }
            onPress={() => {
              void handleSaveCareerGuardrails();
            }}
          />
        ) : (
          <StatusBadge
            tone="neutral"
            icon="eye-outline"
            label={
              locale.isRTL
                ? 'وضع 18+ للقراءة فقط'
                : '18+ Read-Only Monitoring Mode'
            }
          />
        )}
      </View>

      {/* Deadlines & Matched UAE Opportunities with Parent Recommend Action */}
      <SectionHeader title={t('parentPortal.deadlinesSection')} />
      <View style={[styles.card, masariShadows.card]}>
        {deadlines.length === 0 ? (
          <EmptyState
            icon="calendar-clear-outline"
            title={
              locale.isRTL
                ? 'لا توجد فرص أو مواعيد حالياً'
                : 'No tracked opportunities yet'
            }
            description={
              locale.isRTL
                ? 'تظهر هنا الفرص المحفوظة والفرص المطابقة لعمر الطالب.'
                : 'Saved and age-eligible matched UAE opportunities appear here.'
            }
          />
        ) : (
          deadlines.map((item) => {
            const withinGuardrail =
              typeof item.commute_minutes !== 'number' ||
              item.commute_minutes <= effectiveCommute;
            return (
              <View key={item.id} style={styles.oppCard}>
                <View
                  style={[
                    styles.rowBetween,
                    { flexDirection: locale.rowDirection },
                  ]}>
                  <View style={styles.flexOne}>
                    <AppText
                      variant="bodySmall"
                      weight="700"
                      style={{ textAlign: locale.textAlignStart }}>
                      {item.title}
                    </AppText>
                    <AppText
                      variant="caption"
                      muted
                      style={{ textAlign: locale.textAlignStart }}>
                      {item.organization}
                    </AppText>
                  </View>
                  <StatusBadge
                    tone={
                      typeof item.days_remaining === 'number' &&
                      item.days_remaining <= 14
                        ? 'error'
                        : 'warning'
                    }
                    icon="calendar-outline"
                    label={
                      typeof item.days_remaining === 'number'
                        ? `${item.deadline} (${item.days_remaining}d)`
                        : item.deadline
                    }
                  />
                </View>

                <View
                  style={[
                    styles.chipsRow,
                    { flexDirection: locale.rowDirection },
                  ]}>
                  {item.emirate ? (
                    <StatusBadge
                      tone="neutral"
                      icon="location-outline"
                      label={item.emirate}
                    />
                  ) : null}
                  {typeof item.commute_minutes === 'number' ? (
                    <StatusBadge
                      tone={withinGuardrail ? 'primary' : 'warning'}
                      icon="car-outline"
                      label={
                        locale.isRTL
                          ? `~${item.commute_minutes} دقيقة`
                          : `~${item.commute_minutes} min commute`
                      }
                    />
                  ) : null}
                  <StatusBadge
                    tone={item.age_eligible === false ? 'error' : 'success'}
                    icon="shield-checkmark-outline"
                    label={
                      typeof item.min_age === 'number'
                        ? locale.isRTL
                          ? `مناسب للعمر (${item.min_age}+)`
                          : `Age-Safe (${item.min_age}+)`
                        : locale.isRTL
                          ? 'مناسب للعمر'
                          : 'Age-Eligible'
                    }
                  />
                  <StatusBadge
                    tone={item.is_sample_data ? 'violet' : 'primary'}
                    label={
                      item.is_sample_data
                        ? locale.isRTL
                          ? 'بيانات تجريبية'
                          : 'Sample data'
                        : locale.isRTL
                          ? 'مصدر رسمي'
                          : 'Official'
                    }
                  />
                </View>

                {item.recommended_by_parent ? (
                  <StatusBadge
                    tone="success"
                    icon="heart"
                    label={
                      locale.isRTL
                        ? 'مرشّحة للطالب من ولي الأمر ✓'
                        : 'Recommended to Student by Guardian ✓'
                    }
                  />
                ) : portal.isMinorMode ? (
                  <SecondaryButton
                    compact
                    icon="heart-outline"
                    disabled={portal.busy}
                    label={
                      locale.isRTL
                        ? 'ترشيح هذه الفرصة للطالب'
                        : 'Recommend Opportunity to Student'
                    }
                    onPress={() => {
                      void handleRecommendOpportunity(item);
                    }}
                  />
                ) : null}
              </View>
            );
          })
        )}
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
  chipsRow: { flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  rowBetween: {
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  flexOne: { flex: 1, minWidth: 140, gap: 2 },
  itemRow: {
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: masariColors.surfaceSubtle,
  },
  stepCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: masariColors.surfaceSubtle,
    borderWidth: 1,
    borderColor: masariColors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepCircleDone: {
    backgroundColor: masariColors.success,
    borderColor: masariColors.success,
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
  oppCard: {
    backgroundColor: masariColors.surfaceSubtle,
    borderRadius: masariRadii.md,
    borderWidth: 1,
    borderColor: masariColors.border,
    padding: 12,
    gap: 8,
  },
});
