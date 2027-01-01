import { AdminGrid } from './AdminGrid';
import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import {
  AppText,
  ProgressBar,
  SectionHeader,
  StatCard,
  StatusBadge,
} from '@/components/ui';
import type { AdminActivityEvent, AdminOverviewData } from '@/features/admin/adminTypes';
import { masariColors, masariRadii, masariShadows } from '@/styles/tokens';
import { metricLabel } from './adminDisplay';

function eventIcon(category: AdminActivityEvent['category']): keyof typeof Ionicons.glyphMap {
  switch (category) {
    case 'ai':
      return 'sparkles-outline';
    case 'user':
      return 'person-add-outline';
    case 'course':
      return 'book-outline';
    case 'system':
    default:
      return 'pulse-outline';
  }
}

function eventTone(category: AdminActivityEvent['category']): 'violet' | 'primary' | 'success' | 'neutral' {
  switch (category) {
    case 'ai':
      return 'violet';
    case 'user':
      return 'primary';
    case 'course':
      return 'success';
    case 'system':
    default:
      return 'neutral';
  }
}

export interface AdminOverviewSectionProps {
  readonly data: AdminOverviewData;
}

export function AdminOverviewSection({
  data,
}: AdminOverviewSectionProps): React.JSX.Element {
  const { stats, recentActivity } = data;

  return (
    <View style={styles.root}>
      {/* Hero Summary Banner */}
      <View style={[styles.heroCard, masariShadows.elevated]}>
        <View style={styles.heroTop}>
          <StatusBadge label="Owner Console" icon="shield-checkmark-outline" />
          <AppText variant="caption" style={styles.heroMeta}>
            Avg AI latency: {metricLabel(stats.averageResponseTimeMs, ' ms')}
          </AppText>
        </View>
        <AppText variant="title" weight="700" style={styles.heroTitle}>
          Platform Health & Activity
        </AppText>
        <AppText variant="bodySmall" style={styles.heroSubtitle}>
          Past 7 days · Active learners: {metricLabel(stats.activeUsers7d)} · Lessons completed: {metricLabel(stats.lessonsCompleted7d)}
        </AppText>
        <View style={styles.onboardingWrap}>
          <View style={styles.rowBetween}>
            <AppText variant="caption" weight="600" style={styles.heroMeta}>
              Onboarding Completion Rate
            </AppText>
            <AppText variant="caption" weight="700" style={styles.heroTitle}>
              {metricLabel(stats.onboardingCompletionRate, '%')}
            </AppText>
          </View>
          {stats.onboardingCompletionRate != null && (
            <ProgressBar
              value={stats.onboardingCompletionRate}
              height={7}
              tone="success"
              accessibilityLabel="Onboarding completion rate"
            />
          )}
        </View>
      </View>

      {/* Primary KPI Grid */}
      <View style={styles.section}>
        <SectionHeader title="Key Metrics" />
        <AdminGrid minCell={140} maxColumns={2}>
          <StatCard
            icon="people-outline"
            tone="primary"
            value={metricLabel(stats.totalRegisteredUsers)}
            label="Registered Users"
          />
          <StatCard
            icon="flash-outline"
            tone="success"
            value={metricLabel(stats.activeUsers7d)}
            label="Active Users (7d)"
          />
        </AdminGrid>
        <AdminGrid minCell={140} maxColumns={2}>
          <StatCard
            icon="book-outline"
            tone="violet"
            value={metricLabel(stats.totalCourses)}
            label="Total Courses"
          />
          <StatCard
            icon="layers-outline"
            tone="primary"
            value={metricLabel(stats.activeEnrollments)}
            label="Active Enrollments"
          />
        </AdminGrid>
        <AdminGrid minCell={140} maxColumns={2}>
          <StatCard
            icon="sparkles-outline"
            tone="violet"
            value={metricLabel(stats.aiRequestsToday)}
            label="AI Requests Today"
          />
          <StatCard
            icon="checkmark-done-outline"
            tone="success"
            value={metricLabel(stats.lessonsCompleted7d)}
            label="Lessons Done (7d)"
          />
        </AdminGrid>
      </View>

      {/* Recent Platform Activity */}
      <View style={styles.section}>
        <SectionHeader title="Recent Platform Activity" />
        <View style={[styles.feedCard, masariShadows.card]}>
          {recentActivity.length === 0 && <AppText variant="bodySmall" muted>No recent platform activity.</AppText>}
          {recentActivity.map((item, idx) => (
            <View
              key={item.id}
              style={[styles.feedRow, idx > 0 ? styles.feedDivider : null]}>
              <View style={styles.feedIconWrap}>
                <Ionicons
                  name={eventIcon(item.category)}
                  size={18}
                  color={masariColors.primary}
                />
              </View>
              <View style={styles.flexOne}>
                <View style={styles.rowBetween}>
                  <AppText variant="bodySmall" weight="700" style={styles.activityTitle}>
                    {item.title}
                  </AppText>
                  <StatusBadge tone={eventTone(item.category)} label={item.timestampLabel} />
                </View>
                <AppText variant="caption" muted>
                  {item.subtitle}
                </AppText>
              </View>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    gap: 18,
  },
  heroCard: {
    backgroundColor: masariColors.primaryDeep,
    borderRadius: masariRadii.xl,
    padding: 18,
    gap: 10,
  },
  heroTop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  heroTitle: {
    color: masariColors.white,
  },
  heroSubtitle: {
    color: 'rgba(255, 255, 255, 0.86)',
  },
  heroMeta: {
    color: 'rgba(255, 255, 255, 0.82)',
  },
  onboardingWrap: {
    gap: 6,
    marginTop: 4,
  },
  section: {
    gap: 10,
  },
  feedCard: {
    backgroundColor: masariColors.surface,
    borderRadius: masariRadii.lg,
    borderWidth: 1,
    borderColor: masariColors.border,
    padding: 14,
    gap: 12,
  },
  activityTitle: { flexBasis: 140, flexGrow: 1, flexShrink: 1 },
  feedRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  feedDivider: {
    borderTopWidth: 1,
    borderTopColor: masariColors.border,
    paddingTop: 12,
  },
  feedIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: masariColors.softSage,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  flexOne: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  rowBetween: {
    flexWrap: 'wrap',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
});
