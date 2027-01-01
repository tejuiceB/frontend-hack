import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import {
  AppText,
  EmptyState,
  FilterChip,
  PrimaryButton,
  SectionHeader,
  StatCard,
  StatusBadge,
} from '@/components/ui';
import { ParentPortalShell } from '@/features/parent/ParentPortalShell';
import { useParentPortalData } from '@/features/parent/useParentPortalData';
import { useAppLocale } from '@/hooks/useAppLocale';
import {
  masariColors,
  masariRadii,
  masariShadows,
  resolveSansFontFamily,
} from '@/styles/tokens';

type SkillFilter = 'all' | 'ai' | 'guardian' | 'self';

export default function ParentSkillsScreen(): React.JSX.Element {
  const { t } = useTranslation('common');
  const locale = useAppLocale();
  const portal = useParentPortalData();

  const [filter, setFilter] = useState<SkillFilter>('all');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [endorseTitle, setEndorseTitle] = useState('');
  const [endorseNote, setEndorseNote] = useState('');

  const st = portal.activeStudent?.student;
  const passportSkills = st?.passport_skills ?? [];
  const endorsements = st?.guardian_endorsements ?? [];
  const aiCount = passportSkills.filter((s) => s.reviewed_by_ai).length;
  const selfCount = passportSkills.length - aiCount;

  const traitPresets = locale.isRTL
    ? [
        'الالتزام بالمواعيد وإدارة الوقت',
        'التواصل المهني ثنائي اللغة (العربية والإنجليزية)',
        'حل المشكلات والمبادرة الذاتية',
        'التعاون والعمل الجماعي في المشاريع',
      ]
    : [
        'Reliability & Time Management',
        'Bilingual Communication (AR/EN)',
        'Independent Problem Solving',
        'Teamwork & Project Commitment',
      ];

  const handleAddEndorsement = async () => {
    if (!endorseTitle.trim()) return;
    const slug = endorseTitle
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9\u0600-\u06ff]+/g, '-')
      .slice(0, 40);
    const ok = await portal.addItem({
      kind: 'skill_endorsement',
      title: endorseTitle.trim(),
      subtitle: locale.isRTL
        ? 'تزكية سلوكية ومهنية · معتمدة من ولي الأمر'
        : 'Workplace Readiness · Guardian Endorsed',
      note: endorseNote.trim(),
      target_id: `endorse-${slug || Date.now()}`,
    });
    if (ok) {
      setEndorseTitle('');
      setEndorseNote('');
    }
  };

  const visiblePassportSkills = passportSkills.filter((sk) => {
    if (filter === 'ai') return sk.reviewed_by_ai;
    if (filter === 'self') return !sk.reviewed_by_ai;
    if (filter === 'guardian') return false;
    return true;
  });

  const showGuardianEndorsements = filter === 'all' || filter === 'guardian';

  return (
    <ParentPortalShell
      activeScreen="skills"
      title={
        locale.isRTL
          ? 'جواز المهارات والتزكيات'
          : 'Skills Passport & Endorsements'
      }
      portal={portal}>
      {/* KPI Row */}
      <View style={[styles.statsRow, { flexDirection: locale.rowDirection }]}>
        <View style={styles.statCol}>
          <StatCard
            icon="shield-checkmark-outline"
            label={locale.isRTL ? 'موثّقة بالذكاء الاصطناعي' : 'Reviewed by AI'}
            value={String(aiCount)}
            tone="primary"
          />
        </View>
        <View style={styles.statCol}>
          <StatCard
            icon="ribbon-outline"
            label={locale.isRTL ? 'تزكيات ولي الأمر' : 'Guardian Endorsed'}
            value={String(endorsements.length)}
            tone="warning"
          />
        </View>
        <View style={styles.statCol}>
          <StatCard
            icon="school-outline"
            label={locale.isRTL ? 'مهارات الملف الذاتي' : 'Self-Reported'}
            value={String(selfCount)}
            tone="violet"
          />
        </View>
      </View>

      {/* Add Guardian Endorsement Card */}
      <SectionHeader
        title={
          locale.isRTL
            ? 'إضافة تزكية مهارية أو انضباطية للطالب'
            : 'Add Guardian Workplace-Readiness Endorsement'
        }
      />
      <View style={[styles.card, masariShadows.card]}>
        {portal.isMinorMode ? (
          <>
            <AppText
              variant="caption"
              muted
              style={{ textAlign: locale.textAlignStart }}>
              {locale.isRTL
                ? 'يمكنك تزكية المهارات السلوكية والالتزام العملي التي تلاحظها على الطالب بوسم مستقل (Guardian Endorsed).'
                : 'Endorse observed character and work-readiness habits with a transparent "Guardian Endorsed" badge (kept distinct from AI rubric evaluations).'}
            </AppText>
            <View
              style={[styles.chipsRow, { flexDirection: locale.rowDirection }]}>
              {traitPresets.map((preset) => (
                <FilterChip
                  key={preset}
                  label={preset}
                  selected={endorseTitle === preset}
                  onPress={() => setEndorseTitle(preset)}
                />
              ))}
            </View>
            <TextInput
              value={endorseTitle}
              onChangeText={setEndorseTitle}
              placeholder={
                locale.isRTL
                  ? 'اسم المهارة أو السلوك المهني'
                  : 'Skill or work-habit title'
              }
              placeholderTextColor={masariColors.textSecondary}
              style={[
                styles.input,
                {
                  textAlign: locale.textAlignStart,
                  fontFamily: resolveSansFontFamily('500', locale.isRTL),
                },
              ]}
            />
            <TextInput
              value={endorseNote}
              onChangeText={setEndorseNote}
              placeholder={
                locale.isRTL
                  ? 'مثال تطبيقي مختصر يدعم التزكية (اختياري)'
                  : 'Short real-world observation note (optional)'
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
            <PrimaryButton
              compact
              icon="ribbon-outline"
              loading={portal.busy}
              disabled={portal.busy || !endorseTitle.trim()}
              label={
                locale.isRTL
                  ? 'إضافة التزكية إلى ملف الطالب'
                  : 'Record Guardian Endorsement'
              }
              onPress={() => {
                void handleAddEndorsement();
              }}
            />
          </>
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

      {/* Filter Tabs */}
      <View style={[styles.chipsRow, { flexDirection: locale.rowDirection }]}>
        {(
          [
            ['all', locale.isRTL ? 'الكل' : 'All Skills'],
            ['ai', 'Reviewed by AI'],
            [
              'guardian',
              locale.isRTL ? 'تزكية ولي الأمر' : 'Guardian Endorsed',
            ],
            ['self', locale.isRTL ? 'مبلّغ ذاتياً' : 'Self-Reported'],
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

      {/* Guardian Endorsements List */}
      {showGuardianEndorsements && endorsements.length > 0 ? (
        <>
          <SectionHeader
            title={
              locale.isRTL
                ? 'تزكيات ولي الأمر المسجّلة'
                : 'Guardian-Endorsed Readiness Traits'
            }
          />
          <View style={[styles.card, masariShadows.card]}>
            {endorsements.map((end) => (
              <View key={end.item_id} style={styles.endorseCard}>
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
                      {end.title}
                    </AppText>
                    <AppText
                      variant="caption"
                      muted
                      style={{ textAlign: locale.textAlignStart }}>
                      {end.subtitle}
                    </AppText>
                  </View>
                  <View
                    style={[
                      styles.chipsRow,
                      { flexDirection: locale.rowDirection },
                    ]}>
                    <StatusBadge
                      tone="violet"
                      icon="ribbon-outline"
                      label={
                        locale.isRTL ? 'تزكية الوصي' : 'Guardian Endorsed'
                      }
                    />
                    {portal.isMinorMode ? (
                      <Pressable
                        accessibilityRole="button"
                        disabled={portal.busy}
                        onPress={() => {
                          void portal.patchItem(end.item_id, { delete: true });
                        }}>
                        <Ionicons
                          name="trash-outline"
                          size={17}
                          color={masariColors.error}
                        />
                      </Pressable>
                    ) : null}
                  </View>
                </View>
                {end.note ? (
                  <AppText
                    variant="caption"
                    style={{ textAlign: locale.textAlignStart }}>
                    {end.note}
                  </AppText>
                ) : null}
              </View>
            ))}
          </View>
        </>
      ) : null}

      {/* Future Skills Passport Skills & Expandable AI Rubric Evidence */}
      {filter !== 'guardian' ? (
        <>
          <SectionHeader title={t('parentPortal.passportSection')} />
          <View style={[styles.card, masariShadows.card]}>
            {visiblePassportSkills.length === 0 ? (
              <EmptyState
                icon="ribbon-outline"
                title={
                  locale.isRTL
                    ? 'لا توجد مهارات ضمن هذا الفلتر'
                    : 'No skills in this category yet'
                }
                description={
                  locale.isRTL
                    ? 'عندما يُكمل الطالب مهام عملية أو يحدّث سيرته، تظهر المهارات هنا.'
                    : 'Skills appear here as the student completes 3-criteria AI tasks or updates their profile.'
                }
              />
            ) : (
              visiblePassportSkills.map((sk) => {
                const isExpanded = Boolean(expandedIds[sk.skill_id]);
                const hasEvidence = (sk.evidence_items?.length ?? 0) > 0;
                return (
                  <View key={sk.skill_id} style={styles.skillBlock}>
                    <Pressable
                      accessibilityRole={hasEvidence ? 'button' : undefined}
                      onPress={() => {
                        if (!hasEvidence) return;
                        setExpandedIds((prev) => ({
                          ...prev,
                          [sk.skill_id]: !prev[sk.skill_id],
                        }));
                      }}
                      style={[
                        styles.itemRow,
                        { flexDirection: locale.rowDirection },
                      ]}>
                      <Ionicons
                        name={
                          sk.reviewed_by_ai
                            ? 'shield-checkmark-outline'
                            : 'school-outline'
                        }
                        size={20}
                        color={
                          sk.reviewed_by_ai
                            ? masariColors.success
                            : masariColors.primary
                        }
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
                              ? isExpanded
                                ? locale.isRTL
                                  ? 'إخفاء الدليل ▲'
                                  : 'Hide evidence ▲'
                                : locale.isRTL
                                  ? 'عرض الدليل ▼'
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
                        {sk.evidence_items.map((ev, idx) => (
                          <View
                            key={`${sk.skill_id}-e-${idx}`}
                            style={styles.evidenceBox}>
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
                              {ev.completion_date
                                ? ` · ${ev.completion_date}`
                                : ''}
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
  flexOne: { flex: 1, minWidth: 140, gap: 2 },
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
  endorseCard: {
    backgroundColor: masariColors.softLavender,
    borderRadius: masariRadii.md,
    borderWidth: 1,
    borderColor: masariColors.border,
    padding: 12,
    gap: 6,
  },
  skillBlock: { gap: 6 },
  itemRow: {
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: masariColors.surfaceSubtle,
  },
  evidenceList: { gap: 8, paddingHorizontal: 8, paddingBottom: 6 },
  evidenceBox: {
    backgroundColor: masariColors.surfaceSubtle,
    borderRadius: masariRadii.md,
    borderWidth: 1,
    borderColor: masariColors.border,
    padding: 10,
    gap: 3,
  },
});
