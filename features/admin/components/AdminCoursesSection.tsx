import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';

import {
  AppText,
  EmptyState,
  FilterChip,
  ProgressBar,
  SearchBar,
  SectionHeader,
  StatusBadge,
} from '@/components/ui';
import type { AdminDirectoryControls, AdminCourseRecord, AdminCourseStatus } from '@/features/admin/adminTypes';
import { masariColors, masariRadii, masariShadows } from '@/styles/tokens';

import { metricLabel, unavailable } from './adminDisplay';

function courseStatusTone(status: AdminCourseStatus | null): 'success' | 'warning' | 'neutral' {
  switch (status) {
    case 'active':
      return 'success';
    case 'draft':
      return 'warning';
    case 'archived':
    default:
      return 'neutral';
  }
}

export interface AdminCoursesSectionProps extends AdminDirectoryControls {
  readonly courses: readonly AdminCourseRecord[];
}

export function AdminCoursesSection({
  courses, query, filter, onQuery, onFilter, total, allTotal, pending,
}: AdminCoursesSectionProps): React.JSX.Element {

  return (
    <View style={styles.root}>
      <SectionHeader title={pending ? 'Courses & Participation' : `Courses & Participation (${total})`} />

      <SearchBar
        value={query}
        onChangeText={onQuery}
        placeholder="Search courses by title..."
        clearLabel="Clear search"
      />

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}>
        {(
          [
            { key: 'all', label: pending ? 'All' : `All (${allTotal})` },
            { key: 'active', label: 'Active' },
            { key: 'draft', label: 'Draft' },
            { key: 'archived', label: 'Archived' },
          ] as const
        ).map((item) => (
          <FilterChip
            key={item.key}
            label={item.label}
            selected={filter === item.key}
            onPress={() => onFilter(item.key)}
          />
        ))}
      </ScrollView>

      {pending ? (
        <ActivityIndicator accessibilityLabel="Loading courses" />
      ) : courses.length === 0 ? (
        <EmptyState
          icon="book-outline"
          title="No matching courses"
          description="Try clearing the search query or switching status filters."
          actionLabel="Reset filters"
          onAction={() => {
            onQuery('');
            onFilter('all');
          }}
        />
      ) : (
        <View style={styles.listGap}>
          {courses.map((course) => (
            <View key={course.id} style={[styles.courseCard, masariShadows.card]}>
              <View style={styles.rowBetween}>
                <StatusBadge tone="violet" label={course.category ?? unavailable} />
                <StatusBadge
                  tone={courseStatusTone(course.status)}
                  label={course.status?.toUpperCase() ?? unavailable}
                />
              </View>

              <AppText variant="subtitle" weight="700">
                {course.title}
              </AppText>

              <AppText variant="caption" muted>
                Level: {course.level ? course.level.charAt(0).toUpperCase() + course.level.slice(1) : unavailable}
                {' · '}Modules: {metricLabel(course.totalModules)} · Lessons: {metricLabel(course.totalLessons)}
                {' · '}Weekly study: {metricLabel(course.averageStudyHoursPerWeek, 'h avg')}
              </AppText>

              <View style={styles.metricsRow}>
                <View style={styles.metricPill}>
                  <Ionicons name="people-outline" size={14} color={masariColors.primary} />
                  <AppText variant="caption" weight="700" style={styles.metricText}>
                    Enrolled: {metricLabel(course.enrolledStudents)}
                  </AppText>
                </View>
                <View style={styles.metricPill}>
                  <Ionicons name="flame-outline" size={14} color={masariColors.violet} />
                  <AppText variant="caption" weight="700" style={styles.metricViolet}>
                    Active this week: {metricLabel(course.activeThisWeek)}
                  </AppText>
                </View>
              </View>

              <View style={styles.progressWrap}>
                <View style={styles.rowBetween}>
                  <AppText variant="caption" muted>
                    Course Completion
                  </AppText>
                  <AppText variant="caption" weight="700">
                    {metricLabel(course.completionRate, '%')}
                  </AppText>
                </View>
                {course.completionRate != null && (
                  <ProgressBar
                    value={course.completionRate}
                    height={7}
                    tone={course.completionRate >= 75 ? 'success' : 'primary'}
                    accessibilityLabel={`${course.title} completion rate`}
                  />
                )}
              </View>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    gap: 14,
  },
  filterRow: {
    gap: 8,
  },
  listGap: {
    gap: 12,
  },
  courseCard: {
    backgroundColor: masariColors.surface,
    borderRadius: masariRadii.lg,
    borderWidth: 1,
    borderColor: masariColors.border,
    padding: 16,
    gap: 10,
  },
  rowBetween: {
    flexWrap: 'wrap',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  metricsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  metricPill: {
    maxWidth: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: masariColors.background,
    borderWidth: 1,
    borderColor: masariColors.border,
    borderRadius: masariRadii.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  metricText: {
    flexShrink: 1,
    color: masariColors.primary,
  },
  metricViolet: {
    flexShrink: 1,
    color: masariColors.violet,
  },
  progressWrap: {
    gap: 6,
    marginTop: 2,
  },
});
