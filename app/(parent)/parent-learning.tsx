import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import {
  AppText,
  EmptyState,
  FilterChip,
  PrimaryButton,
  ProgressBar,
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

type TaskFilter = 'all' | 'pending' | 'done' | 'parent_goal';

function categoryBadgeLabel(category: string | undefined, isRTL: boolean): string {
  switch (category) {
    case 'weekly_study':
      return isRTL ? 'خطة أسبوعية' : 'Weekly Study';
    case 'learning_path':
      return isRTL ? 'مسار تعلّم' : 'Learning Path';
    case 'skill_task':
      return isRTL ? 'مهمة مهارية' : 'Skill Task';
    case 'roadmap':
      return isRTL ? 'خطوة المسار' : 'Roadmap Step';
    case 'parent_goal':
      return isRTL ? 'هدف من ولي الأمر' : 'Parent Goal';
    default:
      return isRTL ? 'مهمة' : 'Task';
  }
}

export default function ParentLearningScreen(): React.JSX.Element {
  const locale = useAppLocale();
  const portal = useParentPortalData();

  const [goalTitle, setGoalTitle] = useState('');
  const [goalDue, setGoalDue] = useState('');
  const [goalNote, setGoalNote] = useState('');
  const [taskFilter, setTaskFilter] = useState<TaskFilter>('all');

  const st = portal.activeStudent?.student;
  const tasks = st?.tasks ?? [];
  const doneCount = tasks.filter((t) => t.done).length;
  const parentGoals = st?.parent_goals ?? [];
  const readiness = st?.readiness_breakdown;

  const filteredTasks = tasks.filter((item) => {
    if (taskFilter === 'pending') return !item.done;
    if (taskFilter === 'done') return item.done;
    if (taskFilter === 'parent_goal') return item.category === 'parent_goal';
    return true;
  });

  const quickPresets: readonly (readonly [string, string])[] = locale.isRTL
    ? [
        ['إكمال درس الأسبوع الحالي في المسار التعليمي', 'خطة أسبوعية · هذا الخميس'],
        ['إنهاء مهمة مهارية عملية لتوثيقها بالذكاء الاصطناعي', 'مهمة مهارية · 20 دقيقة'],
        ['التدرب على مقابلة تجريبية لمدة 15 دقيقة', 'استعداد للمقابلة · نهاية الأسبوع'],
      ]
    : [
        ['Complete current week study module & quiz', 'Weekly Study · Due Friday'],
        ['Finish 1 practical micro-task for AI Passport verification', 'Skill Task · 20 min'],
        ['Complete a 15-minute mock interview session', 'Interview Prep · This Weekend'],
      ];

  const handleAssignGoal = async () => {
    if (!goalTitle.trim()) return;
    const ok = await portal.addItem({
      kind: 'study_goal',
      title: goalTitle.trim(),
      subtitle:
        goalDue.trim() ||
        (locale.isRTL ? 'هدف دراسي من ولي الأمر' : 'Assigned by Guardian'),
      note: goalNote.trim(),
    });
    if (ok) {
      setGoalTitle('');
      setGoalDue('');
      setGoalNote('');
    }
  };

  return (
    <ParentPortalShell
      activeScreen="learning"
      title={locale.isRTL ? 'التعلّم وخطة الدراسة' : 'Learning & Study Plan'}
      portal={portal}>
      {/* Learning KPI Row */}
      <View style={[styles.statsRow, { flexDirection: locale.rowDirection }]}>
        <View style={styles.statCol}>
          <StatCard
            icon="checkmark-done-outline"
            label={locale.isRTL ? 'المهام المكتملة' : 'Tasks Completed'}
            value={`${doneCount}/${tasks.length}`}
            tone="primary"
          />
        </View>
        <View style={styles.statCol}>
          <StatCard
            icon="book-outline"
            label={locale.isRTL ? 'مسارات التعلّم' : 'Learning Paths'}
            value={String(st?.learning_paths_count ?? 0)}
            tone="violet"
          />
        </View>
        <View style={styles.statCol}>
          <StatCard
            icon="school-outline"
            label={locale.isRTL ? 'الدروس المنجزة' : 'Lessons Done'}
            value={String(readiness?.completed_lessons_count ?? 0)}
            tone="primary"
          />
        </View>
        <View style={styles.statCol}>
          <StatCard
            icon="flag-outline"
            label={locale.isRTL ? 'أهداف ولي الأمر' : 'Parent Goals'}
            value={String(parentGoals.length)}
            tone="warning"
          />
        </View>
      </View>

      {/* Assign Study Goal / Check-In Card */}
      <SectionHeader
        title={
          locale.isRTL
            ? 'تعيين هدف دراسي أو متابعة أسبوعية للطالب'
            : 'Assign a Study Goal or Weekly Check-In'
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
                ? 'يمكنك إضافة هدف دراسي تشجيعي أو موعد مراجعة ليظهر ضمن خطة مهام الطالب.'
                : 'Add a supportive weekly study target or practice milestone directly to your student’s study checklist.'}
            </AppText>
            <View
              style={[styles.chipsRow, { flexDirection: locale.rowDirection }]}>
              {quickPresets.map(([presetTitle, presetDue]) => (
                <FilterChip
                  key={presetTitle}
                  label={presetTitle}
                  selected={goalTitle === presetTitle}
                  onPress={() => {
                    setGoalTitle(presetTitle);
                    setGoalDue(presetDue);
                  }}
                />
              ))}
            </View>
            <TextInput
              value={goalTitle}
              onChangeText={setGoalTitle}
              placeholder={
                locale.isRTL
                  ? 'عنوان الهدف الدراسي (مثال: مراجعة درس تحليل البيانات)'
                  : 'Study goal title (e.g. Complete Python data lab)'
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
              value={goalDue}
              onChangeText={setGoalDue}
              placeholder={
                locale.isRTL
                  ? 'الموعد المقترح أو الفئة (مثال: الخميس القادم · 25 دقيقة)'
                  : 'Target schedule / focus (e.g. Due Thursday · 25 min)'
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
              value={goalNote}
              onChangeText={setGoalNote}
              placeholder={
                locale.isRTL
                  ? 'ملاحظة تشجيعية للطالب (اختياري)'
                  : 'Encouraging note for your student (optional)'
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
              icon="add-circle-outline"
              loading={portal.busy}
              disabled={portal.busy || !goalTitle.trim()}
              label={
                locale.isRTL
                  ? 'إضافة الهدف إلى خطة الطالب'
                  : 'Assign Study Goal to Student'
              }
              onPress={() => {
                void handleAssignGoal();
              }}
            />
          </>
        ) : (
          <View
            style={[styles.readOnlyBox, { flexDirection: locale.rowDirection }]}>
            <Ionicons
              name="eye-outline"
              size={20}
              color={masariColors.primary}
            />
            <AppText
              variant="bodySmall"
              style={[styles.flexOne, { textAlign: locale.textAlignStart }]}>
              {locale.isRTL
                ? 'وضع 18+ للقراءة فقط: يدير الطالب البالغ خطته الدراسية بشكل مستقل، ويمكنك متابعة إنجازاته أدناه.'
                : '18+ Read-Only Mode: Adult students manage their own study goals independently while sharing progress below.'}
            </AppText>
          </View>
        )}

        {parentGoals.length > 0 ? (
          <View style={styles.subList}>
            <AppText
              variant="caption"
              weight="700"
              style={{ textAlign: locale.textAlignStart }}>
              {locale.isRTL
                ? 'الأهداف المعينة من ولي الأمر'
                : 'Guardian-Assigned Study Goals'}
            </AppText>
            {parentGoals.map((pg) => (
              <View key={pg.item_id} style={styles.goalBox}>
                <View
                  style={[
                    styles.rowBetween,
                    { flexDirection: locale.rowDirection },
                  ]}>
                  <Pressable
                    accessibilityRole="button"
                    disabled={!portal.isMinorMode || portal.busy}
                    onPress={() => {
                      void portal.patchItem(pg.item_id, { done: !pg.done });
                    }}
                    style={[
                      styles.goalCheckRow,
                      { flexDirection: locale.rowDirection },
                    ]}>
                    <Ionicons
                      name={pg.done ? 'checkmark-circle' : 'ellipse-outline'}
                      size={21}
                      color={
                        pg.done
                          ? masariColors.success
                          : masariColors.primary
                      }
                    />
                    <View style={styles.flexOne}>
                      <AppText
                        variant="bodySmall"
                        weight="700"
                        style={{ textAlign: locale.textAlignStart }}>
                        {pg.title}
                      </AppText>
                      {pg.subtitle ? (
                        <AppText
                          variant="caption"
                          muted
                          style={{ textAlign: locale.textAlignStart }}>
                          {pg.subtitle}
                        </AppText>
                      ) : null}
                    </View>
                  </Pressable>
                  <View
                    style={[
                      styles.chipsRow,
                      { flexDirection: locale.rowDirection },
                    ]}>
                    <StatusBadge
                      tone={pg.done ? 'success' : 'warning'}
                      label={
                        pg.done
                          ? locale.isRTL
                            ? 'منجز'
                            : 'Completed'
                          : locale.isRTL
                            ? 'نشط'
                            : 'Active'
                      }
                    />
                    {portal.isMinorMode ? (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={
                          locale.isRTL ? 'حذف الهدف' : 'Remove goal'
                        }
                        disabled={portal.busy}
                        onPress={() => {
                          void portal.patchItem(pg.item_id, { delete: true });
                        }}
                        style={styles.deleteBtn}>
                        <Ionicons
                          name="trash-outline"
                          size={17}
                          color={masariColors.error}
                        />
                      </Pressable>
                    ) : null}
                  </View>
                </View>
                {pg.note ? (
                  <AppText
                    variant="caption"
                    style={{ textAlign: locale.textAlignStart }}>
                    {pg.note}
                  </AppText>
                ) : null}
              </View>
            ))}
          </View>
        ) : null}
      </View>

      {/* Full Student Tasks & Study Checklist */}
      <SectionHeader
        title={
          locale.isRTL
            ? 'سجل المهام الدراسية والعملية الكامل'
            : 'Complete Study & Skill Task Checklist'
        }
      />
      <View style={[styles.card, masariShadows.card]}>
        <View style={[styles.rowBetween, { flexDirection: locale.rowDirection }]}>
          <AppText variant="caption" muted>
            {locale.isRTL
              ? `نسبة الإنجاز: ${tasks.length > 0 ? Math.round((doneCount / tasks.length) * 100) : 0}%`
              : `Completion rate: ${tasks.length > 0 ? Math.round((doneCount / tasks.length) * 100) : 0}%`}
          </AppText>
          {(readiness?.due_reviews_count ?? 0) > 0 ? (
            <StatusBadge
              tone="warning"
              label={
                locale.isRTL
                  ? `${readiness?.due_reviews_count} مراجعة مستحقة`
                  : `${readiness?.due_reviews_count} Due Review(s)`
              }
            />
          ) : null}
        </View>
        <ProgressBar
          value={
            tasks.length > 0 ? Math.round((doneCount / tasks.length) * 100) : 0
          }
          tone="primary"
        />
        <View style={[styles.chipsRow, { flexDirection: locale.rowDirection }]}>
          {(
            [
              ['all', locale.isRTL ? 'الكل' : 'All Tasks'],
              ['pending', locale.isRTL ? 'قيد التنفيذ' : 'Pending'],
              ['done', locale.isRTL ? 'المكتملة' : 'Completed'],
              ['parent_goal', locale.isRTL ? 'أهداف الوصي' : 'Parent Goals'],
            ] as const
          ).map(([key, label]) => (
            <FilterChip
              key={key}
              label={label}
              selected={taskFilter === key}
              onPress={() => setTaskFilter(key)}
            />
          ))}
        </View>

        {filteredTasks.length === 0 ? (
          <EmptyState
            icon="checkbox-outline"
            title={
              locale.isRTL
                ? 'لا توجد مهام ضمن هذا التصنيف'
                : 'No tasks match this filter'
            }
            description={
              locale.isRTL
                ? 'اختر تصنيفاً آخر أو أضف هدفاً دراسياً جديداً أعلاه.'
                : 'Switch filters or assign a new study goal above.'
            }
          />
        ) : (
          filteredTasks.map((task) => (
            <View
              key={task.id}
              style={[styles.itemRow, { flexDirection: locale.rowDirection }]}>
              <Ionicons
                name={task.done ? 'checkmark-circle' : 'ellipse-outline'}
                size={19}
                color={
                  task.done ? masariColors.success : masariColors.textSecondary
                }
              />
              <View style={styles.flexOne}>
                <AppText
                  variant="bodySmall"
                  weight="600"
                  style={{ textAlign: locale.textAlignStart }}>
                  {task.title}
                </AppText>
                <View
                  style={[
                    styles.chipsRow,
                    { flexDirection: locale.rowDirection },
                  ]}>
                  <AppText variant="caption" muted>
                    {categoryBadgeLabel(task.category, locale.isRTL)}
                    {task.detail ? ` · ${task.detail}` : ''}
                  </AppText>
                  {task.badge ? (
                    <StatusBadge
                      tone={
                        task.badge === 'Reviewed by AI' ? 'success' : 'violet'
                      }
                      label={task.badge}
                    />
                  ) : null}
                </View>
              </View>
              <StatusBadge
                tone={task.done ? 'success' : 'neutral'}
                label={
                  task.done
                    ? locale.isRTL
                      ? 'مكتمل'
                      : 'Done'
                    : locale.isRTL
                      ? 'قيد التنفيذ'
                      : 'Pending'
                }
              />
            </View>
          ))
        )}
      </View>
    </ParentPortalShell>
  );
}

const styles = StyleSheet.create({
  statsRow: { flexWrap: 'wrap', gap: 10 },
  statCol: { flexGrow: 1, flexBasis: 150, minWidth: 135 },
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
  readOnlyBox: {
    alignItems: 'center',
    gap: 10,
    backgroundColor: masariColors.softSage,
    borderRadius: masariRadii.md,
    padding: 12,
  },
  subList: {
    borderTopWidth: 1,
    borderTopColor: masariColors.border,
    paddingTop: 10,
    gap: 8,
  },
  goalBox: {
    backgroundColor: masariColors.surfaceSubtle,
    borderRadius: masariRadii.md,
    borderWidth: 1,
    borderColor: masariColors.border,
    padding: 12,
    gap: 6,
  },
  goalCheckRow: {
    flex: 1,
    minWidth: 180,
    alignItems: 'center',
    gap: 10,
  },
  deleteBtn: {
    padding: 6,
  },
  itemRow: {
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: masariColors.surfaceSubtle,
  },
});
