import React from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { AppText } from '@/components/ui';
import type { AdminChartPoint } from '@/features/admin/adminTypes';
import { masariColors, masariRadii, masariShadows } from '@/styles/tokens';

import { metricLabel, unavailable } from './adminDisplay';

export interface AdminBarChartProps {
  readonly title: string;
  readonly subtitle?: string;
  readonly data: readonly AdminChartPoint[];
  readonly orientation?: 'vertical' | 'horizontal';
  readonly barColor?: string;
  readonly valueSuffix?: string;
}

export function AdminBarChart({
  title,
  subtitle,
  data,
  orientation = 'vertical',
  barColor = masariColors.primary,
  valueSuffix = '',
}: AdminBarChartProps): React.JSX.Element {
  const { fontScale } = useWindowDimensions();
  const [width, setWidth] = React.useState(0);
  const vertical = orientation === 'vertical' && width - 34 >= data.length * (32 * fontScale + 6);
  const maxVal = valueSuffix === '%' ? 100 : data.reduce((max, point) => Math.max(max, point.value ?? 0), 0);

  return (
    <View onLayout={e => setWidth(e.nativeEvent.layout.width)} style={[styles.card, masariShadows.card]}>
      <View style={styles.header}>
        <AppText variant="subtitle" weight="700">
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="caption" muted>
            {subtitle}
          </AppText>
        ) : null}
      </View>

      {data.length === 0 ? (
        <AppText variant="bodySmall" muted>No chart data available.</AppText>
      ) : vertical ? (
        <View style={styles.verticalChart}>
          {data.map((point) => {
            return (
              <View key={point.label} style={styles.verticalCol}>
                <AppText variant="caption" weight="600" style={styles.valueText}>
                  {metricLabel(point.value, valueSuffix)}
                </AppText>
                {point.value != null && (
                  <View style={styles.verticalTrack}>
                    <View
                      style={[
                        styles.verticalBar,
                        {
                          height: `${maxVal > 0 ? (point.value / maxVal) * 100 : 0}%`,
                          backgroundColor: barColor,
                        },
                      ]}
                    />
                  </View>
                )}
                <AppText
                  variant="caption"
                  muted
                  style={styles.axisLabel}>
                  {point.label}
                </AppText>
              </View>
            );
          })}
        </View>
      ) : (
        <View style={styles.horizontalList}>
          {data.map((point) => {
            return (
              <View key={point.label} style={styles.horizontalRow}>
                <View style={styles.horizontalTop}>
                  <AppText variant="bodySmall" weight="600">
                    {point.label}
                  </AppText>
                  <AppText variant="caption" weight="700" style={{ color: barColor }}>
                    {point.value == null ? unavailable : point.secondaryLabel ?? metricLabel(point.value, valueSuffix)}
                  </AppText>
                </View>
                {point.value != null && (
                  <View style={styles.horizontalTrack}>
                    <View
                      style={[
                        styles.horizontalBar,
                        {
                          width: `${maxVal > 0 ? (point.value / maxVal) * 100 : 0}%`,
                          backgroundColor: barColor,
                        },
                      ]}
                    />
                  </View>
                )}
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: masariColors.surface,
    borderRadius: masariRadii.lg,
    borderWidth: 1,
    borderColor: masariColors.border,
    padding: 16,
    gap: 14,
  },
  header: {
    gap: 2,
  },
  verticalChart: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 6,
    paddingTop: 6,
  },
  verticalCol: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  valueText: {
    color: masariColors.textPrimary,
    fontSize: 11,
  },
  verticalTrack: {
    width: '100%',
    maxWidth: 28,
    height: 112,
    borderRadius: 8,
    backgroundColor: masariColors.surfaceSubtle,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  verticalBar: {
    width: '100%',
    borderRadius: 8,
  },
  axisLabel: {
    fontSize: 11,
  },
  horizontalList: {
    gap: 12,
  },
  horizontalRow: {
    gap: 6,
  },
  horizontalTop: {
    flexWrap: 'wrap',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  horizontalTrack: {
    width: '100%',
    height: 10,
    borderRadius: 5,
    backgroundColor: masariColors.surfaceSubtle,
    overflow: 'hidden',
  },
  horizontalBar: {
    height: '100%',
    borderRadius: 5,
  },
});
