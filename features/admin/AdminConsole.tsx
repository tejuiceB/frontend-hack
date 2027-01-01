import { useFocusEffect } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import type { z } from 'zod';

import { AppText, SecondaryButton } from '@/components/ui';
import { apiClient, ApiClientError } from '@/services/apiClient';
import { coursesResponse, reportResponse, usersResponse } from './adminResponse';
import type { AdminDashboardSection } from './adminTypes';
import { AdminAiAgentsSection } from './components/AdminAiAgentsSection';
import { AdminAnalyticsSection } from './components/AdminAnalyticsSection';
import { AdminCoursesSection } from './components/AdminCoursesSection';
import { AdminOverviewSection } from './components/AdminOverviewSection';
import { AdminUsersSection } from './components/AdminUsersSection';

type Directory = 'users' | 'courses';
type Result =
  | { kind: 'reports'; value: z.infer<typeof reportResponse> }
  | { kind: 'users'; value: z.infer<typeof usersResponse> }
  | { kind: 'courses'; value: z.infer<typeof coursesResponse> };
type RequestState = { key: string; result?: Result; error?: string };
const pageSize = 25;

export function AdminConsole({ section }: { section: AdminDashboardSection }) {
  const directory: Directory | null = section === 'users' || section === 'courses' ? section : null;
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [offset, setOffset] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<RequestState | null>(null);
  const key = JSON.stringify([directory, search, filter, offset, attempt]);

  useEffect(() => {
    const timer = setTimeout(() => { setSearch(query.trim()); setOffset(0); }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  useFocusEffect(useCallback(() => {
    const abort = new AbortController();
    setState(null);
    async function load(): Promise<Result> {
      if (!directory) {
        const raw = await apiClient.request<unknown>('/api/v1/admin/reports', { signal: abort.signal });
        return { kind: 'reports', value: reportResponse.parse(raw) };
      }
      const raw = await apiClient.request<unknown>(`/api/v1/admin/directory/${directory}`, {
        signal: abort.signal, query: { query: search, status: filter, limit: pageSize, offset },
      });
      return directory === 'users' ? { kind: 'users', value: usersResponse.parse(raw) }
        : { kind: 'courses', value: coursesResponse.parse(raw) };
    }
    void load().then(result => {
      if (abort.signal.aborted) return;
      if (result.kind !== 'reports' && offset > 0 && offset >= result.value.total) {
        setOffset(Math.max(0, Math.floor((result.value.total - 1) / pageSize) * pageSize));
      } else setState({ key, result });
    }).catch((e: unknown) => {
      if (!abort.signal.aborted) setState({ key, error: e instanceof ApiClientError && [401, 403].includes(e.status)
        ? 'Admin access is not available for this account.' : 'Could not load this section from the backend.' });
    });
    return () => abort.abort();
  }, [directory, filter, key, offset, search]));

  const current = state?.key === key && query.trim() === search ? state : null;
  const result = current?.result;
  const reload = () => setAttempt(n => n + 1);
  if (current?.error) return <View style={styles.stack}><AppText accessibilityRole="alert">{current.error}</AppText><SecondaryButton label="Retry" onPress={reload} /></View>;
  const props = {
    query, filter, onQuery: (value: string) => setQuery(value.slice(0, 200)),
    onFilter: (value: string) => { setFilter(value); setOffset(0); },
    pending: !result, total: result && result.kind !== 'reports' ? result.value.total : 0,
    allTotal: result && result.kind !== 'reports' ? result.value.allTotal : 0,
  };
  return <View style={styles.stack}>
    {directory === 'users' ? <AdminUsersSection {...props} users={result?.kind === 'users' ? result.value.items : []} />
      : directory === 'courses' ? <AdminCoursesSection {...props} courses={result?.kind === 'courses' ? result.value.items : []} />
      : result?.kind !== 'reports' ? <ActivityIndicator accessibilityLabel="Loading admin reports" />
      : section === 'overview' ? <AdminOverviewSection data={result.value.overview} />
      : section === 'analytics' ? <AdminAnalyticsSection data={result.value.analytics} />
      : <AdminAiAgentsSection data={result.value.aiMonitoring} />}
    {directory && result && props.total > pageSize && <View style={styles.stack}>
      <AppText variant="caption">Page {1 + Math.floor(offset / pageSize)} of {Math.ceil(props.total / pageSize)}</AppText>
      {offset > 0 && <SecondaryButton label="Previous page" onPress={() => setOffset(n => Math.max(0, n - pageSize))} />}
      {offset + pageSize < props.total && <SecondaryButton label="Next page" onPress={() => setOffset(n => n + pageSize)} />}
    </View>}
    {result && <SecondaryButton label="Refresh data" icon="refresh-outline" onPress={reload} />}
  </View>;
}

const styles = StyleSheet.create({ stack: { gap: 12 } });
