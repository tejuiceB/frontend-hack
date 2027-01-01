import { Ionicons } from '@expo/vector-icons';
import { randomUUID } from 'expo-crypto';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import {
  AppText,
  EmptyState,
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
  type WorkspaceSprintPlan,
  type WorkspaceTaskCoaching,
} from '@/services/workspaceAgentApi';
import { useStudentWorkspaceStore } from '@/store/useStudentWorkspaceStore';
import { masariColors, masariRadii, masariShadows } from '@/styles/tokens';
import {
  computeAchievementBadges,
  DEFAULT_OFFICE_STATE,
  OFFICE_CATALOG,
  type Action,
  type ActivityState,
  type OfficeSlot,
  type TaskCategory,
} from './careerActivities';

export interface VirtualWorkplaceViewProps {
  readonly state: ActivityState;
  readonly locked: boolean;
  readonly onDispatch: (action: Action) => void;
}

type WorkplaceSection = 'office' | 'copilot' | 'tasks' | 'customize' | 'profile';

const TASK_CATEGORIES: readonly {
  readonly key: TaskCategory;
  readonly labelEn: string;
  readonly labelAr: string;
}[] = [
  { key: 'learning', labelEn: 'Learning', labelAr: 'التعلم' },
  { key: 'practice', labelEn: 'Practice', labelAr: 'التدريب' },
  { key: 'interview', labelEn: 'Interview Prep', labelAr: 'تحضير المقابلات' },
  { key: 'workplace', labelEn: 'Workplace', labelAr: 'بيئة العمل' },
];

const OFFICE_SLOTS: readonly {
  readonly key: OfficeSlot;
  readonly labelEn: string;
  readonly labelAr: string;
}[] = [
  { key: 'theme', labelEn: 'Themes', labelAr: 'السمات' },
  { key: 'desk', labelEn: 'Desks', labelAr: 'المكاتب' },
  { key: 'chair', labelEn: 'Chairs', labelAr: 'الكراسي' },
  { key: 'monitor', labelEn: 'Monitors', labelAr: 'الشاشات' },
  { key: 'lamp', labelEn: 'Lamps', labelAr: 'الإضاءة' },
  { key: 'plant', labelEn: 'Plants', labelAr: 'النباتات' },
  { key: 'decor', labelEn: 'Decor', labelAr: 'الديكور' },
];

export function VirtualWorkplaceView({
  state,
  locked,
  onDispatch,
}: VirtualWorkplaceViewProps): React.JSX.Element {
  const { isRTL, rowDirection, textAlignStart } = useAppLocale();
  const router = useRouter();
  const c = (en: string, ar: string) => (isRTL ? ar : en);

  const [section, setSection] = useState<WorkplaceSection>('office');
  const [selectedSlot, setSelectedSlot] = useState<OfficeSlot>('theme');
  const [draft, setDraft] = useState('');
  const [taskCategory, setTaskCategory] = useState<TaskCategory>('workplace');
  const [filterCategory, setFilterCategory] = useState<'all' | TaskCategory>('all');
  const [energyBanner, setEnergyBanner] = useState<string | null>(null);

  const profile = useStudentWorkspaceStore((s) => s.profile);
  const careerTarget =
    profile?.preferred_roles?.[0] ??
    profile?.career_interests?.[0] ??
    c('UAE Early-Career Track', 'المسار المهني الإماراتي');

  const [sprintFocus, setSprintFocus] = useState('');
  const [sprintLoading, setSprintLoading] = useState(false);
  const [sprintPlan, setSprintPlan] = useState<WorkspaceSprintPlan | null>(null);
  const [addedSprintIdxs, setAddedSprintIdxs] = useState<Record<number, boolean>>({});
  const [coachingByTaskId, setCoachingByTaskId] = useState<
    Record<string, WorkspaceTaskCoaching>
  >({});
  const [coachingLoadingId, setCoachingLoadingId] = useState<string | null>(null);
  const [agentError, setAgentError] = useState<string | null>(null);

  const findItem = (id: string) => OFFICE_CATALOG.find((item) => item.id === id);
  const equippedTheme = findItem(state.office.equippedBySlot.theme) ?? OFFICE_CATALOG[0]!;
  const equippedDesk = findItem(state.office.equippedBySlot.desk);
  const equippedChair = findItem(state.office.equippedBySlot.chair);
  const equippedMonitor = findItem(state.office.equippedBySlot.monitor);
  const equippedLamp = findItem(state.office.equippedBySlot.lamp);
  const equippedPlant = findItem(state.office.equippedBySlot.plant);
  const equippedDecor = findItem(state.office.equippedBySlot.decor);

  const totalUnlockable = OFFICE_CATALOG.filter(
    (i) => !DEFAULT_OFFICE_STATE.ownedItemIds.includes(i.id),
  ).length;
  const ownedCustomCount = state.office.ownedItemIds.filter(
    (id) => !DEFAULT_OFFICE_STATE.ownedItemIds.includes(id),
  ).length;
  const customizationProgress =
    totalUnlockable > 0 ? ownedCustomCount / totalUnlockable : 1;

  const completedTasks = state.tasks.filter((t) => t.done).length;
  const pendingTasks = state.tasks.length - completedTasks;
  const badges = useMemo(() => computeAchievementBadges(state), [state]);
  const earnedBadges = badges.filter((b) => b.earned);
  const careerLevel = Math.floor(state.xp / 120) + 1;

  const visibleTasks = state.tasks.filter((t) =>
    filterCategory === 'all' ? true : (t.category ?? 'workplace') === filterCategory,
  );

  const slotItems = OFFICE_CATALOG.filter((item) => item.slot === selectedSlot);

  const handleAddTask = () => {
    const clean = draft.trim();
    if (!clean || locked) return;
    onDispatch({
      type: 'add',
      id: randomUUID(),
      title: clean,
      category: taskCategory,
    });
    setDraft('');
  };

  const handleToggleTask = (taskId: string, wasDone: boolean) => {
    onDispatch({ type: 'toggle', id: taskId });
    if (!wasDone && !state.awardedActivityIds.includes(`task:${taskId}`)) {
      setEnergyBanner(
        c(
          'Task completed! +1 Play Energy & +10 XP awarded.',
          'تم إنجاز المهمة! حصلت على +1 طاقة لعب و+10 خبرة.',
        ),
      );
    }
  };

  const handleGenerateSprint = async () => {
    setSprintLoading(true);
    setAgentError(null);
    try {
      const plan = await workspaceAgentApi.planSprint({
        track: careerTarget,
        focus_note: sprintFocus.trim(),
      });
      setSprintPlan(plan);
      setAddedSprintIdxs({});
      onDispatch({
        type: 'awardEnergy',
        activityId: `ai-sprint:${plan.sprint_title.slice(0, 32)}`,
        kind: 'lesson',
        titleEn: plan.sprint_title,
        titleAr: plan.sprint_title,
        energyAmount: 1,
      });
    } catch (err: unknown) {
      setAgentError(
        err instanceof Error && err.message
          ? err.message
          : c(
              'AI Co-Pilot could not plan the sprint right now. Please retry.',
              'تعذّر على المساعد الذكي إعداد خطة الأسبوع حالياً. حاول مجدداً.',
            ),
      );
    } finally {
      setSprintLoading(false);
    }
  };

  const handleAddSprintTask = (
    idx: number,
    title: string,
    category: TaskCategory,
  ) => {
    if (addedSprintIdxs[idx]) return;
    onDispatch({
      type: 'add',
      id: randomUUID(),
      title,
      category,
    });
    setAddedSprintIdxs((prev) => ({ ...prev, [idx]: true }));
  };

  const handleAddAllSprintTasks = () => {
    if (!sprintPlan) return;
    const nextAdded: Record<number, boolean> = { ...addedSprintIdxs };
    sprintPlan.tasks.forEach((item, idx) => {
      if (!nextAdded[idx]) {
        onDispatch({
          type: 'add',
          id: randomUUID(),
          title: item.title,
          category: item.category,
        });
        nextAdded[idx] = true;
      }
    });
    setAddedSprintIdxs(nextAdded);
    setEnergyBanner(
      c(
        'Added AI Weekly Sprint tasks to your Task Board!',
        'تمت إضافة مهام الأسبوع الذكية إلى لوحة مهامك!',
      ),
    );
  };

  const handleCoachTask = async (
    taskId: string,
    title: string,
    category: string,
  ) => {
    if (coachingByTaskId[taskId]) {
      setCoachingByTaskId((prev) => {
        const copy = { ...prev };
        delete copy[taskId];
        return copy;
      });
      return;
    }
    setCoachingLoadingId(taskId);
    setAgentError(null);
    try {
      const coaching = await workspaceAgentApi.coachTask({
        task_title: title,
        task_category: category,
        track: careerTarget,
      });
      setCoachingByTaskId((prev) => ({ ...prev, [taskId]: coaching }));
    } catch (err: unknown) {
      setAgentError(
        err instanceof Error && err.message
          ? err.message
          : c(
              'AI Co-Pilot could not break down this task right now.',
              'تعذّر تحليل المهمة حالياً.',
            ),
      );
    } finally {
      setCoachingLoadingId(null);
    }
  };

  return (
    <View style={styles.root}>
      {/* Top Wallet & Office Bar */}
      <View style={[styles.topStatsRow, { flexDirection: rowDirection }]}>
        <View style={styles.flexOne}>
          <StatCard
            label={c('TawteenPro Coins', 'عملات TawteenPro')}
            value={String(state.coins)}
            icon="cash-outline"
            tone="violet"
          />
        </View>
        <View style={styles.flexOne}>
          <StatCard
            label={c('Play Energy', 'طاقة اللعب')}
            value={String(state.playEnergy)}
            icon="flash-outline"
            tone="primary"
          />
        </View>
        <View style={styles.flexOne}>
          <StatCard
            label={c('Career Lv', 'المستوى')}
            value={`Lv ${careerLevel}`}
            icon="ribbon-outline"
            tone="primary"
          />
        </View>
      </View>

      {/* Section Switcher */}
      <View style={[styles.tabRow, { flexDirection: rowDirection }]}>
        {(
          [
            ['office', c('My Office', 'مكتبي')],
            ['copilot', c('AI Co-Pilot ✨', 'المساعد الذكي ✨')],
            ['tasks', c('Task Board', 'لوحة المهام')],
            ['customize', c('Customize', 'التخصيص')],
            ['profile', c('Career', 'إنجازاتي')],
          ] as const
        ).map(([key, label]) => (
          <FilterChip
            key={key}
            label={label}
            selected={section === key}
            onPress={() => setSection(key)}
          />
        ))}
      </View>

      {agentError ? (
        <View style={styles.errorToast}>
          <AppText
            variant="caption"
            accessibilityRole="alert"
            style={{ color: masariColors.error, textAlign: textAlignStart }}>
            {agentError}
          </AppText>
        </View>
      ) : null}

      {section === 'office' ? (
        <View style={styles.sectionBody}>
          <SectionHeader title={c('My Virtual Office', 'مكتبي الافتراضي')} />
          <AppText variant="bodySmall" muted>
            {c(`Theme: ${equippedTheme.nameEn}`, `السمة: ${equippedTheme.nameAr}`)}
          </AppText>

          {/* Interactive Layered Office Stage */}
          <View
            style={[
              styles.officeStage,
              { backgroundColor: equippedTheme.accentColor },
            ]}>
            <View style={[styles.officeWallRow, { flexDirection: rowDirection }]}>
              <View style={styles.wallBadge}>
                <Ionicons
                  name={equippedTheme.icon as keyof typeof Ionicons.glyphMap}
                  size={16}
                  color={masariColors.primary}
                />
                <AppText variant="caption" weight="700" style={{ color: masariColors.primary }}>
                  {c(equippedTheme.nameEn, equippedTheme.nameAr)}
                </AppText>
              </View>
              {equippedDecor && equippedDecor.id !== 'decor-none' ? (
                <View style={styles.decorFrame}>
                  <Ionicons name="ribbon" size={16} color={masariColors.violet} />
                  <AppText variant="caption" weight="600">
                    {c(equippedDecor.nameEn, equippedDecor.nameAr)}
                  </AppText>
                </View>
              ) : null}
            </View>

            <View style={styles.deskAssembly}>
              <View style={styles.deskTopItems}>
                {equippedLamp && equippedLamp.id !== 'lamp-none' ? (
                  <View style={styles.deskProp}>
                    <Ionicons name="bulb" size={22} color="#D97706" />
                  </View>
                ) : null}
                <View style={styles.monitorProp}>
                  <Ionicons
                    name={
                      (equippedMonitor?.icon as keyof typeof Ionicons.glyphMap) ??
                      'laptop-outline'
                    }
                    size={36}
                    color={equippedMonitor?.accentColor ?? masariColors.textPrimary}
                  />
                </View>
                {equippedPlant && equippedPlant.id !== 'plant-none' ? (
                  <View style={styles.deskProp}>
                    <Ionicons name="leaf" size={22} color="#15803D" />
                  </View>
                ) : null}
              </View>

              <View
                style={[
                  styles.deskSurface,
                  { backgroundColor: equippedDesk?.accentColor ?? '#D6B89C' },
                ]}
              />

              <View style={styles.chairPill}>
                <Ionicons
                  name="accessibility-outline"
                  size={18}
                  color={equippedChair?.accentColor ?? masariColors.textSecondary}
                />
                <AppText variant="caption" weight="600">
                  {equippedChair ? c(equippedChair.nameEn, equippedChair.nameAr) : ''}
                </AppText>
              </View>
            </View>
          </View>

          <View style={styles.card}>
            <View style={[styles.rowBetween, { flexDirection: rowDirection }]}>
              <AppText variant="bodySmall" weight="700">
                {c('Office Customization Progress', 'تقدم تخصيص المكتب')}
              </AppText>
              <StatusBadge
                label={`${ownedCustomCount}/${totalUnlockable}`}
                tone="primary"
              />
            </View>
            <ProgressBar value={customizationProgress * 100} tone="primary" />
            <View style={[styles.actionsRow, { flexDirection: rowDirection }]}>
              <PrimaryButton
                compact
                label={c('Customize Desk', 'تخصيص المكتب')}
                icon="color-wand-outline"
                onPress={() => setSection('customize')}
                style={styles.flexOne}
              />
              <SecondaryButton
                compact
                label={c('Earn Coins in Game Zone', 'اكسب عملات من الألعاب')}
                icon="trophy-outline"
                onPress={() => router.push('/(app)/rewards')}
                style={styles.flexOne}
              />
            </View>
          </View>

          <View style={styles.card}>
            <View style={[styles.rowBetween, { flexDirection: rowDirection }]}>
              <View style={styles.flexOne}>
                <AppText variant="subtitle" weight="700">
                  {c('AI Workspace Co-Pilot', 'المساعد الذكي للمكتب')}
                </AppText>
                <AppText variant="caption" muted>
                  {c(
                    `Generate a personalized 4-task weekly sprint for ${careerTarget} & get step-by-step AI task coaching.`,
                    `أنشئ خطة مهام أسبوعية ذكية لمسار ${careerTarget} واحصل على توجيه عملي خطوة بخطوة.`,
                  )}
                </AppText>
              </View>
              <StatusBadge
                tone="violet"
                icon="sparkles-outline"
                label={c('AI Agent', 'وكيل ذكي')}
              />
            </View>
            <View style={[styles.actionsRow, { flexDirection: rowDirection }]}>
              <PrimaryButton
                compact
                icon="sparkles-outline"
                label={c('Plan AI Weekly Sprint', 'تخطيط سباق الأسبوع الذكي')}
                onPress={() => setSection('copilot')}
                style={styles.flexOne}
              />
              <SecondaryButton
                compact
                icon="briefcase-outline"
                label={c('AI Workplace Lab', 'مختبر بيئة العمل')}
                onPress={() => router.push('/(app)/workplace-lab')}
                style={styles.flexOne}
              />
            </View>
          </View>
        </View>
      ) : null}

      {section === 'copilot' ? (
        <View style={styles.sectionBody}>
          <SectionHeader
            title={c(
              'AI Virtual Workspace Co-Pilot',
              'المساعد الذكي لمساحة العمل والمهام',
            )}
          />
          <View style={styles.card}>
            <View style={[styles.rowBetween, { flexDirection: rowDirection }]}>
              <StatusBadge
                tone="primary"
                icon="compass-outline"
                label={careerTarget}
              />
              <StatusBadge
                tone="violet"
                icon="sparkles-outline"
                label={c('Gemini Workspace Agent', 'وكيل المكتب الذكي')}
              />
            </View>
            <AppText
              variant="bodySmall"
              muted
              style={{ textAlign: textAlignStart }}>
              {c(
                'Tell your AI Workspace Agent what you want to achieve this week (or leave blank for an auto-tailored sprint across Learning, Practice, Interview Prep, and Workplace readiness).',
                'أخبر وكيل المكتب الذكي بهدفك لهذا الأسبوع (أو اتركه فارغاً لبناء خطة متوازنة تشمل التعلّم والتدريب والمقابلات وبيئة العمل).',
              )}
            </AppText>
            <TextInput
              value={sprintFocus}
              onChangeText={setSprintFocus}
              maxLength={240}
              placeholder={c(
                'Optional focus (e.g. Prepare for Dubai tech internship interviews)',
                'تركيز اختياري (مثال: الاستعداد لمقابلات التدريب التقني في دبي)',
              )}
              placeholderTextColor={masariColors.textSecondary}
              style={[styles.input, { textAlign: textAlignStart }]}
            />
            <PrimaryButton
              icon="sparkles-outline"
              loading={sprintLoading}
              disabled={sprintLoading || locked}
              label={c(
                'Generate 4-Task AI Sprint',
                'توليد خطة الأسبوع الذكية (4 مهام)',
              )}
              onPress={() => {
                void handleGenerateSprint();
              }}
            />
          </View>

          {sprintPlan ? (
            <View style={[styles.card, styles.equippedCard]}>
              <View style={[styles.rowBetween, { flexDirection: rowDirection }]}>
                <AppText
                  variant="subtitle"
                  weight="700"
                  style={[styles.flexOne, { textAlign: textAlignStart }]}>
                  {sprintPlan.sprint_title}
                </AppText>
                <PrimaryButton
                  compact
                  icon="add-circle-outline"
                  label={c('Add All to Board', 'إضافة الكل للوحة')}
                  onPress={handleAddAllSprintTasks}
                />
              </View>
              <AppText
                variant="bodySmall"
                style={{ textAlign: textAlignStart }}>
                {sprintPlan.standup_summary}
              </AppText>
              <View style={styles.coachTipBox}>
                <AppText
                  variant="caption"
                  weight="700"
                  style={{
                    color: masariColors.violet,
                    textAlign: textAlignStart,
                  }}>
                  {c('AI Standup Priority Tip', 'نصيحة الأولوية اليومية')}
                </AppText>
                <AppText
                  variant="caption"
                  style={{ textAlign: textAlignStart }}>
                  {sprintPlan.priority_tip}
                </AppText>
              </View>

              {sprintPlan.tasks.map((stItem, idx) => {
                const catMeta = TASK_CATEGORIES.find(
                  (x) => x.key === stItem.category,
                );
                const added = Boolean(addedSprintIdxs[idx]);
                return (
                  <View key={`sp-${idx}`} style={styles.sprintTaskBox}>
                    <View
                      style={[
                        styles.rowBetween,
                        { flexDirection: rowDirection },
                      ]}>
                      <StatusBadge
                        tone="primary"
                        label={`${catMeta ? c(catMeta.labelEn, catMeta.labelAr) : stItem.category} · ${stItem.estimated_minutes}m`}
                      />
                      <SecondaryButton
                        compact
                        disabled={added || locked}
                        icon={
                          added ? 'checkmark-circle-outline' : 'add-outline'
                        }
                        label={
                          added
                            ? c('Added to Board', 'تمت الإضافة')
                            : c('Add Task', 'أضف للمهام')
                        }
                        onPress={() =>
                          handleAddSprintTask(
                            idx,
                            stItem.title,
                            stItem.category,
                          )
                        }
                      />
                    </View>
                    <AppText
                      variant="bodySmall"
                      weight="700"
                      style={{ textAlign: textAlignStart }}>
                      {stItem.title}
                    </AppText>
                    <AppText
                      variant="caption"
                      muted
                      style={{ textAlign: textAlignStart }}>
                      {stItem.why_it_matters}
                    </AppText>
                  </View>
                );
              })}
            </View>
          ) : null}
        </View>
      ) : null}

      {section === 'customize' ? (
        <View style={styles.sectionBody}>
          <SectionHeader title={c('Desk & Office Customization', 'تخصيص المكتب والسمات')} />
          <AppText variant="bodySmall" muted>
            {c(
              `Available balance: ${state.coins} TawteenPro Coins`,
              `رصيدك المتاح: ${state.coins} عملة TawteenPro`,
            )}
          </AppText>
          <View style={[styles.tabRow, { flexDirection: rowDirection }]}>
            {OFFICE_SLOTS.map((slot) => (
              <FilterChip
                key={slot.key}
                label={c(slot.labelEn, slot.labelAr)}
                selected={selectedSlot === slot.key}
                onPress={() => setSelectedSlot(slot.key)}
              />
            ))}
          </View>

          <View style={styles.catalogList}>
            {slotItems.map((item) => {
              const owned = state.office.ownedItemIds.includes(item.id);
              const equipped = state.office.equippedBySlot[item.slot] === item.id;
              const canAfford = state.coins >= item.cost;

              return (
                <View
                  key={item.id}
                  style={[styles.card, equipped ? styles.equippedCard : null]}>
                  <View style={[styles.itemHeader, { flexDirection: rowDirection }]}>
                    <View
                      style={[
                        styles.itemIcon,
                        { backgroundColor: `${item.accentColor}22` },
                      ]}>
                      <Ionicons
                        name={item.icon as keyof typeof Ionicons.glyphMap}
                        size={22}
                        color={masariColors.primary}
                      />
                    </View>
                    <View style={styles.flexOne}>
                      <AppText variant="subtitle" weight="700">
                        {c(item.nameEn, item.nameAr)}
                      </AppText>
                      <AppText variant="bodySmall" muted>
                        {c(item.descriptionEn, item.descriptionAr)}
                      </AppText>
                    </View>
                    {equipped ? (
                      <StatusBadge label={c('Equipped', 'مُجهّز')} tone="success" />
                    ) : owned ? (
                      <StatusBadge label={c('Owned', 'مملوك')} tone="primary" />
                    ) : (
                      <StatusBadge
                        label={c(`${item.cost} Coins`, `${item.cost} عملة`)}
                        tone="warning"
                      />
                    )}
                  </View>

                  {!equipped ? (
                    owned ? (
                      <SecondaryButton
                        compact
                        disabled={locked}
                        label={c('Equip Item', 'تجهيز العنصر')}
                        icon="checkmark-circle-outline"
                        onPress={() =>
                          onDispatch({ type: 'equipOfficeItem', itemId: item.id })
                        }
                      />
                    ) : (
                      <PrimaryButton
                        compact
                        disabled={locked || !canAfford}
                        label={
                          canAfford
                            ? c(`Unlock for ${item.cost} Coins`, `افتح مقابل ${item.cost} عملة`)
                            : c(
                                `Need ${item.cost - state.coins} more Coins`,
                                `تحتاج ${item.cost - state.coins} عملة إضافية`,
                              )
                        }
                        icon="lock-open-outline"
                        onPress={() =>
                          onDispatch({ type: 'buyOfficeItem', itemId: item.id })
                        }
                      />
                    )
                  ) : null}
                </View>
              );
            })}
          </View>
        </View>
      ) : null}

      {section === 'tasks' ? (
        <View style={styles.sectionBody}>
          <SectionHeader title={c('Career & Workplace Tasks', 'المهام المهنية ومهام المكتب')} />
          <AppText variant="bodySmall" muted>
            {c(
              'Complete tasks to earn +1 Play Energy per task for the Game Zone.',
              'أكمل المهام لكسب +1 طاقة لعب لكل مهمة في ساحة الألعاب.',
            )}
          </AppText>

          <View style={[styles.topStatsRow, { flexDirection: rowDirection }]}>
            <View style={styles.flexOne}>
              <StatCard
                label={c('Completed', 'مكتملة')}
                value={String(completedTasks)}
                icon="checkmark-done-outline"
                tone="primary"
              />
            </View>
            <View style={styles.flexOne}>
              <StatCard
                label={c('Pending', 'قيد التنفيذ')}
                value={String(pendingTasks)}
                icon="hourglass-outline"
                tone="violet"
              />
            </View>
          </View>

          {energyBanner ? (
            <View style={styles.energyToast}>
              <Ionicons name="flash" size={18} color={masariColors.success} />
              <AppText variant="bodySmall" weight="600" style={{ flex: 1 }}>
                {energyBanner}
              </AppText>
            </View>
          ) : null}

          <View style={styles.card}>
            <AppText variant="bodySmall" weight="700">
              {c('Add New Task', 'إضافة مهمة جديدة')}
            </AppText>
            <View style={[styles.tabRow, { flexDirection: rowDirection }]}>
              {TASK_CATEGORIES.map((cat) => (
                <FilterChip
                  key={cat.key}
                  label={c(cat.labelEn, cat.labelAr)}
                  selected={taskCategory === cat.key}
                  onPress={() => setTaskCategory(cat.key)}
                />
              ))}
            </View>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              editable={!locked}
              maxLength={240}
              accessibilityLabel={c('New task', 'مهمة جديدة')}
              placeholder={c(
                'Example: Practise 2 mock interview answers',
                'مثال: التدرّب على إجابتين لمقابلة عمل',
              )}
              placeholderTextColor={masariColors.textSecondary}
              style={[styles.input, { textAlign: textAlignStart }]}
            />
            <PrimaryButton
              disabled={locked || !draft.trim()}
              label={c('Add Task', 'إضافة مهمة')}
              icon="add-circle-outline"
              onPress={handleAddTask}
            />
          </View>

          <View style={[styles.tabRow, { flexDirection: rowDirection }]}>
            <FilterChip
              label={c('All', 'الكل')}
              selected={filterCategory === 'all'}
              onPress={() => setFilterCategory('all')}
            />
            {TASK_CATEGORIES.map((cat) => (
              <FilterChip
                key={cat.key}
                label={c(cat.labelEn, cat.labelAr)}
                selected={filterCategory === cat.key}
                onPress={() => setFilterCategory(cat.key)}
              />
            ))}
          </View>

          {visibleTasks.length === 0 ? (
            <EmptyState
              icon="clipboard-outline"
              title={c('No tasks in this category', 'لا توجد مهام في هذا التصنيف')}
              description={c(
                'Add a small learning, interview, or workplace task above to earn Play Energy when you check it off.',
                'أضف مهمة تعليمية أو تدريبية أعلاه لكسب طاقة اللعب عند إنجازها.',
              )}
            />
          ) : (
            <View style={styles.catalogList}>
              {visibleTasks.map((task) => {
                const catMeta = TASK_CATEGORIES.find(
                  (x) => x.key === (task.category ?? 'workplace'),
                );
                return (
                  <View key={task.id} style={styles.card}>
                    <View style={[styles.rowBetween, { flexDirection: rowDirection }]}>
                      <StatusBadge
                        label={catMeta ? c(catMeta.labelEn, catMeta.labelAr) : ''}
                        tone={task.done ? 'success' : 'neutral'}
                      />
                      {task.done ? (
                        <StatusBadge label="+1⚡" tone="primary" />
                      ) : null}
                    </View>
                    <SecondaryButton
                      label={task.title}
                      icon={task.done ? 'checkbox-outline' : 'square-outline'}
                      disabled={locked}
                      onPress={() => handleToggleTask(task.id, task.done)}
                    />
                    <View
                      style={[
                        styles.actionsRow,
                        { flexDirection: rowDirection },
                      ]}>
                      <SecondaryButton
                        compact
                        icon="sparkles-outline"
                        loading={coachingLoadingId === task.id}
                        disabled={coachingLoadingId === task.id}
                        label={
                          coachingByTaskId[task.id]
                            ? c('Hide AI Steps', 'إخفاء خطوات الذكاء')
                            : c('Ask AI Co-Pilot', 'خطة تنفيذ ذكية')
                        }
                        onPress={() => {
                          void handleCoachTask(
                            task.id,
                            task.title,
                            task.category ?? 'workplace',
                          );
                        }}
                        style={styles.flexOne}
                      />
                      <SecondaryButton
                        compact
                        destructive
                        label={c('Remove', 'إزالة')}
                        disabled={locked}
                        onPress={() =>
                          onDispatch({ type: 'delete', id: task.id })
                        }
                      />
                    </View>
                    {coachingByTaskId[task.id] ? (
                      <View style={styles.taskCoachBox}>
                        <AppText
                          variant="caption"
                          weight="700"
                          style={{
                            color: masariColors.primary,
                            textAlign: textAlignStart,
                          }}>
                          {coachingByTaskId[task.id]!.objective}
                        </AppText>
                        {coachingByTaskId[task.id]!.steps.map((stLine, sIdx) => (
                          <AppText
                            key={`${task.id}-s-${sIdx}`}
                            variant="caption"
                            style={{ textAlign: textAlignStart }}>
                            • {stLine}
                          </AppText>
                        ))}
                        <View style={styles.templateBox}>
                          <AppText
                            variant="caption"
                            selectable
                            style={{ textAlign: textAlignStart }}>
                            {coachingByTaskId[task.id]!.deliverable_template}
                          </AppText>
                        </View>
                        <AppText
                          variant="caption"
                          muted
                          style={{ textAlign: textAlignStart }}>
                          ✓ {coachingByTaskId[task.id]!.quality_check}
                        </AppText>
                      </View>
                    ) : null}
                  </View>
                );
              })}
            </View>
          )}
        </View>
      ) : null}

      {section === 'profile' ? (
        <View style={styles.sectionBody}>
          <SectionHeader title={c('Career Profile & Achievements', 'الملف المهني والإنجازات')} />
          <AppText variant="bodySmall" muted>
            {c(
              'Synced locally with your TawteenPro Game Zone and learning practice.',
              'متزامن محلياً مع ساحة ألعاب TawteenPro وتدريبك.',
            )}
          </AppText>
          <View style={[styles.topStatsRow, { flexDirection: rowDirection }]}>
            <View style={styles.flexOne}>
              <StatCard
                label={c('Total XP', 'إجمالي الخبرة')}
                value={String(state.xp)}
                icon="star-outline"
                tone="violet"
              />
            </View>
            <View style={styles.flexOne}>
              <StatCard
                label={c('Badges Earned', 'الشارات المكتسبة')}
                value={`${earnedBadges.length}/${badges.length}`}
                icon="trophy-outline"
                tone="primary"
              />
            </View>
          </View>

          <View style={styles.catalogList}>
            {badges.map((badge) => (
              <View
                key={badge.id}
                style={[
                  styles.card,
                  badge.earned ? styles.equippedCard : null,
                ]}>
                <View style={[styles.rowBetween, { flexDirection: rowDirection }]}>
                  <View style={[styles.itemHeader, { flexDirection: rowDirection, flex: 1 }]}>
                    <Ionicons
                      name={badge.icon as keyof typeof Ionicons.glyphMap}
                      size={20}
                      color={badge.earned ? masariColors.primary : masariColors.textSecondary}
                    />
                    <AppText variant="subtitle" weight="700">
                      {c(badge.titleEn, badge.titleAr)}
                    </AppText>
                  </View>
                  <StatusBadge
                    label={badge.earned ? c('Earned', 'مكتسبة') : c('Locked', 'مقفلة')}
                    tone={badge.earned ? 'success' : 'neutral'}
                  />
                </View>
                <AppText variant="bodySmall" muted>
                  {c(badge.descriptionEn, badge.descriptionAr)}
                </AppText>
              </View>
            ))}
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    gap: 14,
  },
  flexOne: {
    flex: 1,
  },
  topStatsRow: {
    gap: 10,
  },
  tabRow: {
    flexWrap: 'wrap',
    gap: 8,
  },
  sectionBody: {
    gap: 12,
  },
  officeStage: {
    borderRadius: masariRadii.xl,
    borderWidth: 1.5,
    borderColor: masariColors.border,
    padding: 16,
    minHeight: 210,
    justifyContent: 'space-between',
    ...masariShadows.card,
  },
  officeWallRow: {
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  wallBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.86)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: masariRadii.pill,
  },
  decorFrame: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.9)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: masariRadii.md,
    borderWidth: 1,
    borderColor: '#DDD3F7',
  },
  deskAssembly: {
    alignItems: 'center',
    gap: 6,
    marginTop: 14,
  },
  deskTopItems: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 18,
  },
  deskProp: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.88)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  monitorProp: {
    width: 72,
    height: 52,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.95)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: masariColors.border,
  },
  deskSurface: {
    width: '92%',
    height: 18,
    borderRadius: 8,
  },
  chairPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.86)',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: masariRadii.pill,
  },
  card: {
    backgroundColor: masariColors.surface,
    borderRadius: masariRadii.lg,
    borderWidth: 1,
    borderColor: masariColors.border,
    padding: 14,
    gap: 10,
  },
  equippedCard: {
    borderColor: masariColors.primary,
    backgroundColor: '#F5FBF9',
  },
  rowBetween: {
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  actionsRow: {
    flexWrap: 'wrap',
    gap: 10,
  },
  errorToast: {
    backgroundColor: '#FCE8E8',
    borderRadius: masariRadii.md,
    borderWidth: 1,
    borderColor: masariColors.error,
    padding: 12,
  },
  coachTipBox: {
    backgroundColor: masariColors.softLavender,
    borderRadius: masariRadii.md,
    padding: 10,
    gap: 3,
  },
  sprintTaskBox: {
    backgroundColor: masariColors.surface,
    borderRadius: masariRadii.md,
    borderWidth: 1,
    borderColor: masariColors.border,
    padding: 12,
    gap: 6,
  },
  taskCoachBox: {
    backgroundColor: masariColors.softSage,
    borderRadius: masariRadii.md,
    padding: 12,
    gap: 6,
  },
  templateBox: {
    backgroundColor: masariColors.surface,
    borderRadius: masariRadii.sm,
    borderWidth: 1,
    borderColor: masariColors.border,
    padding: 8,
  },
  catalogList: {
    gap: 10,
  },
  itemHeader: {
    alignItems: 'center',
    gap: 10,
  },
  itemIcon: {
    width: 44,
    height: 44,
    borderRadius: masariRadii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    padding: 12,
    color: masariColors.textPrimary,
    borderWidth: 1,
    borderColor: masariColors.borderStrong,
    borderRadius: masariRadii.md,
    backgroundColor: masariColors.surfaceSubtle,
  },
  energyToast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: masariColors.successBg,
    borderWidth: 1,
    borderColor: '#C5E6CF',
    borderRadius: masariRadii.md,
    padding: 12,
  },
});
