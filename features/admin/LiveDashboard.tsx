import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { z } from 'zod';

import { AppText, SecondaryButton } from '@/components/ui';
import { LiveAgents, LiveAnalytics, LiveDirectory, LiveOverview } from './LiveSections';
import { UserDetails } from './UserDetails';
import { apiClient, ApiClientError } from '@/services/apiClient';
import { masariColors, masariRadii } from '@/styles/tokens';
import type { AdminDashboardSection } from './adminTypes';

const count = z.number().int().nonnegative();
const snapshot = z.object({
  as_of: z.string(),
  overview: z.object({ accounts: count, signed_in_7d: count, onboarded: count, courses: count, learners: count }),
  users: z.array(z.object({ id: z.string(), name: z.string().nullable(), language: z.string(), onboarding: z.string().nullable(), last_sign_in: z.string() })),
  courses: z.array(z.object({ id: z.string(), goal: z.string(), status: z.string(), generation: z.string() })),
  guidance: z.object({ text: count, voice: count }),
  planner: z.object({ ready: count, pending: count, failed: count }).optional(),
  interviews: z.object({ started: count, completed: count, interrupted: count }).optional(),
});
const pageSize = 25;
export type Snapshot = z.infer<typeof snapshot>;

export function LiveDashboard({ section }: { section: AdminDashboardSection }) {
  const [offset, setOffset] = useState(0);
  const [refresh, setRefresh] = useState(0);
  return <DashboardPage key={`${offset}:${refresh}`} section={section} offset={offset} setOffset={setOffset} reload={() => setRefresh(n => n + 1)} />;
}

function DashboardPage({ section, offset, setOffset, reload }: { section: AdminDashboardSection; offset: number; setOffset: React.Dispatch<React.SetStateAction<number>>; reload: () => void }) {
  const [data, setData] = useState<Snapshot | null>(null);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  useFocusEffect(useCallback(() => {
    const abort = new AbortController();
    setData(null);
    setError('');
    void apiClient.request<unknown>('/api/v1/admin/dashboard', { query: { offset, limit: pageSize }, signal: abort.signal })
      .then(raw => { if (!abort.signal.aborted) setData(snapshot.parse(raw)); })
      .catch(e => { if (!abort.signal.aborted) setError(e instanceof ApiClientError && [401, 403].includes(e.status)
        ? 'Admin access is not available for this account.' : 'Could not load live data from the backend.'); });
    return () => abort.abort();
  }, [offset]));

  if (error) return <View style={styles.list}><AppText accessibilityRole="alert">{error}</AppText><SecondaryButton label="Retry" onPress={reload} /></View>;
  if (!data) return <ActivityIndicator accessibilityLabel="Loading admin data" />;
  const o = data.overview;
  const total = section === 'users' ? o.accounts : section === 'courses' ? o.courses : null;
  return <View style={styles.list}>
    {section === 'overview' && <LiveOverview data={data} />}
    {section === 'analytics' && <LiveAnalytics data={data} />}
    {section === 'ai_agents' && <LiveAgents data={data} />}
    {total !== null && <LiveDirectory key={`${section}:${offset}`} data={data} users={section === 'users'} open={setSelected} />}
    {selected && <Modal transparent animationType="slide" onRequestClose={() => setSelected(null)}>
      <View style={styles.backdrop}>
        <Pressable accessible={false} style={StyleSheet.absoluteFill} onPress={() => setSelected(null)} />
        <View accessibilityViewIsModal style={styles.sheet}><ScrollView keyboardShouldPersistTaps="handled"><UserDetails id={selected} onBack={() => setSelected(null)} /></ScrollView></View>
      </View>
    </Modal>}
    <AppText variant="caption" muted>Updated {new Date(data.as_of).toLocaleString()}</AppText>
    {total !== null && <>
      <AppText variant="caption">{total === 0 ? 'No records yet.' : `${total} total · Page ${Math.floor(offset / pageSize) + 1}`}</AppText>
      {offset > 0 && <SecondaryButton label="Previous page" onPress={() => setOffset(n => Math.max(0, n - pageSize))} />}
      {offset + pageSize < total && <SecondaryButton label="Next page" onPress={() => setOffset(n => n + pageSize)} />}
    </>}
    <SecondaryButton label="Refresh data" icon="refresh-outline" onPress={reload} />
  </View>;
}

const styles = StyleSheet.create({
  list: { gap: 12 },
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.4)' },
  sheet: { maxHeight: '85%', backgroundColor: masariColors.surface, borderTopLeftRadius: masariRadii.xl, borderTopRightRadius: masariRadii.xl, padding: 20, paddingBottom: 32 },
});
