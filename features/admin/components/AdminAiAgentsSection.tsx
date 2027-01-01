import { AdminGrid } from './AdminGrid';
import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import {
  AppText,
  ProgressBar,
  SectionHeader,
  StatusBadge,
} from '@/components/ui';
import type {
  AdminAgentStatus,
  AdminAiMonitoringData,
} from '@/features/admin/adminTypes';
import { masariColors, masariRadii, masariShadows } from '@/styles/tokens';
import { metricLabel, unavailable } from './adminDisplay';

function agentTone(status: AdminAgentStatus | null): 'success' | 'warning' | 'error' | 'neutral' {
  switch (status) {
    case 'healthy':
      return 'success';
    case 'degraded':
      return 'warning';
    case 'offline':
      return 'error';
    default:
      return 'neutral';
  }
}

export interface AdminAiAgentsSectionProps {
  readonly data: AdminAiMonitoringData;
}

export function AdminAiAgentsSection({
  data,
}: AdminAiAgentsSectionProps): React.JSX.Element {
  return (
    <View style={styles.root}>
      <SectionHeader title="AI Agent Health & Usage (24h)" />

      <View style={styles.listGap}>
        {data.agents.length === 0 && <AppText variant="bodySmall" muted>No agent health data available.</AppText>}
        {data.agents.map((agent) => (
          <View key={agent.id} style={[styles.agentCard, masariShadows.card]}>
            <View style={styles.rowBetween}>
              <View style={styles.agentLeft}>
                <View style={styles.agentIconWrap}>
                  <Ionicons name="sparkles-outline" size={18} color={masariColors.violet} />
                </View>
                <View style={styles.flexOne}>
                  <AppText variant="body" weight="700">
                    {agent.name}
                  </AppText>
                  <AppText variant="caption" muted>
                    {agent.domain}
                  </AppText>
                </View>
              </View>
              <StatusBadge
                tone={agentTone(agent.status)}
                label={agent.status?.toUpperCase() ?? unavailable}
              />
            </View>

            <AdminGrid minCell={106} maxColumns={3}>
              <View style={styles.statCell}>
                <AppText variant="caption" muted>
                  Requests
                </AppText>
                <AppText variant="body" weight="700">
                  {metricLabel(agent.requests24h)}
                </AppText>
              </View>
              <View style={styles.statCell}>
                <AppText variant="caption" muted>
                  Avg Latency
                </AppText>
                <AppText variant="body" weight="700">
                  {metricLabel(agent.avgLatencyMs, ' ms')}
                </AppText>
              </View>
              <View style={styles.statCell}>
                <AppText variant="caption" muted>
                  Live Now
                </AppText>
                <AppText variant="body" weight="700">
                  {metricLabel(agent.activeSessions)}
                </AppText>
              </View>
            </AdminGrid>

            <View style={styles.progressWrap}>
              <View style={styles.rowBetween}>
                <AppText variant="caption" muted>
                  Success Rate
                </AppText>
                <AppText variant="caption" weight="700">
                  {metricLabel(agent.successRate, '%')}
                </AppText>
              </View>
              {agent.successRate != null && (
                <ProgressBar
                  value={agent.successRate}
                  height={6}
                  tone={agent.successRate >= 97 ? 'success' : 'primary'}
                  accessibilityLabel={`${agent.name} success rate`}
                />
              )}
            </View>
          </View>
        ))}
      </View>

      <SectionHeader title="Recent AI Activity Logs" />
      <View style={[styles.logsCard, masariShadows.card]}>
        {data.recentLogs.length === 0 && <AppText variant="bodySmall" muted>No recent AI activity logs.</AppText>}
        {data.recentLogs.map((log, idx) => (
          <View
            key={log.id}
            style={[styles.logRow, idx > 0 ? styles.logDivider : null]}>
            <View style={styles.rowBetween}>
              <AppText variant="bodySmall" weight="700" style={styles.logTitle}>
                {log.agentName}
              </AppText>
              <StatusBadge
                tone={log.status ?? 'neutral'}
                label={`${metricLabel(log.latencyMs, ' ms')} · ${log.timestampLabel}`}
              />
            </View>
            <AppText variant="caption" muted>
              {log.summary} · Status: {log.status ?? unavailable}
            </AppText>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    gap: 14,
  },
  listGap: {
    gap: 12,
  },
  agentCard: {
    backgroundColor: masariColors.surface,
    borderRadius: masariRadii.lg,
    borderWidth: 1,
    borderColor: masariColors.border,
    padding: 16,
    gap: 12,
  },
  rowBetween: {
    flexWrap: 'wrap',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  agentLeft: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 200,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minWidth: 0,
  },
  agentIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: masariColors.softLavender,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  flexOne: {
    flex: 1,
    minWidth: 0,
  },
  statCell: {
    flex: 1,
    backgroundColor: masariColors.background,
    borderRadius: masariRadii.md,
    borderWidth: 1,
    borderColor: masariColors.border,
    padding: 10,
    gap: 2,
  },
  progressWrap: {
    gap: 5,
  },
  logsCard: {
    backgroundColor: masariColors.surface,
    borderRadius: masariRadii.lg,
    borderWidth: 1,
    borderColor: masariColors.border,
    padding: 14,
    gap: 12,
  },
  logTitle: { flexBasis: 140, flexGrow: 1, flexShrink: 1 },
  logRow: {
    gap: 4,
  },
  logDivider: {
    borderTopWidth: 1,
    borderTopColor: masariColors.border,
    paddingTop: 12,
  },
});
