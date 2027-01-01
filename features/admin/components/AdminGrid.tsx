import React, { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { gridColumns } from '../adminLayout';

export function AdminGrid({ children, minCell, maxColumns }: { children: React.ReactNode; minCell: number; maxColumns: number }) {
  const [width, setWidth] = useState(0);
  const { fontScale } = useWindowDimensions();
  const columns = gridColumns(width, fontScale, minCell, maxColumns);
  const cells = React.Children.toArray(children);
  const rows = [];
  for (let i = 0; i < cells.length; i += columns) {
    rows.push(<View key={i} style={styles.row}>{cells.slice(i, i + columns).map((cell, j) => <View key={j} style={styles.cell}>{cell}</View>)}</View>);
  }
  return <View style={styles.grid} onLayout={e => setWidth(e.nativeEvent.layout.width)}>{rows}</View>;
}

const styles = StyleSheet.create({ grid: { gap: 8, alignSelf: 'stretch' }, row: { flexDirection: 'row', gap: 8 }, cell: { flex: 1, minWidth: 0, flexDirection: 'row' } });
