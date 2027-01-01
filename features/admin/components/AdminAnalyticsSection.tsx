import { AdminGrid } from './AdminGrid';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import {
  AppText,
  ProgressBar,
  SectionHeader,
  StatCard,
} from '@/components/ui';
import type { AdminAnalyticsData } from '@/features/admin/adminTypes';
import { masariColors, masariRadii, masariShadows } from '@/styles/tokens';
import { AdminBarChart } from './AdminBarChart';
import { metricLabel, unavailable } from './adminDisplay';

export interface AdminAnalyticsSectionProps {
  readonly data: AdminAnalyticsData;
}

export function AdminAnalyticsSection({
  data,
}: AdminAnalyticsSectionProps): React.JSX.Element {
  return (
    <View style={styles.root}>
      <SectionHeader title="Performance & Retention" />

      <AdminGrid minCell={134} maxColumns={3}>
        <StatCard
          icon="time-outline"
          tone="primary"
          value={metricLabel(data.averageSessionMinutes, 'm')}
          label="Avg Study Session"
        />
        <StatCard
          icon="repeat-outline"
          tone="success"
          value={metricLabel(data.weeklyRetentionRate, '%')}
          label="Weekly Retention"
        />
        <StatCard
          icon="mic-outline"
          tone="violet"
          value={metricLabel(data.interviewCompletionRate, '%')}
          label="Interview Finish"
        />
      </AdminGrid>

      <AdminBarChart
        title="Weekly Active Learners"
        subtitle="Learners creating courses or earning lessons each day · UTC"
        data={data.weeklyActiveLearners}
        orientation="vertical"
        barColor={masariColors.primary}
      />

      <AdminBarChart
        title="Career Track Distribution"
        subtitle="Share of students by target career focus"
        data={data.careerTrackDistribution}
        orientation="horizontal"
        barColor={masariColors.violet}
        valueSuffix="%"
      />

      <View style={[styles.card, masariShadows.card]}>
        <AppText variant="subtitle" weight="700">
          Engagement Benchmarks
        </AppText>
        <View style={styles.metricsList}>
          {data.engagementMetrics.length === 0 && <AppText variant="bodySmall" muted>No engagement benchmarks available.</AppText>}
          {data.engagementMetrics.map((metric) => (
            <View key={metric.id} style={styles.metricRow}>
              <View style={styles.rowBetween}>
                <AppText variant="bodySmall" weight="600">
                  {metric.title}
                </AppText>
                <AppText variant="bodySmall" weight="700">
                  {metric.valueLabel ?? metricLabel(metric.percentage, '%')}
                </AppText>
              </View>
              {metric.percentage == null && metric.valueLabel != null && (
                <AppText variant="caption" muted>Benchmark percentage: {unavailable}</AppText>
              )}
              {metric.percentage != null && (
                <ProgressBar
                  value={metric.percentage}
                  height={8}
                  tone={metric.tone === 'warning' ? 'primary' : metric.tone}
                  accessibilityLabel={metric.title}
                />
              )}
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    gap: 16,
  },
  card: {
    backgroundColor: masariColors.surface,
    borderRadius: masariRadii.lg,
    borderWidth: 1,
    borderColor: masariColors.border,
    padding: 16,
    gap: 14,
  },
  metricsList: {
    gap: 14,
  },
  metricRow: {
    gap: 6,
  },
  rowBetween: {
    flexWrap: 'wrap',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
});
