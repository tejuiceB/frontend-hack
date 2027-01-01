import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { AppText, FilterChip, ProgressBar, SearchBar, SectionHeader, StatCard, StatusBadge, TouchTarget } from '@/components/ui';
import { masariColors as colors, masariRadii, masariShadows } from '@/styles/tokens';
import { AdminBarChart } from './components/AdminBarChart';
import type { Snapshot } from './LiveDashboard';

const percent = (part: number, total: number) => total ? Math.round(100 * part / total) : null;
const readable = (s: string) => s.replaceAll('_', ' ');
const stage = (s: string | null) => s === 'completed' ? 'Completed' : s === 'in_progress' ? 'In progress' : 'Not started';

export function LiveOverview({ data }: { data: Snapshot }) {
  const o = data.overview;
  const completion = percent(o.onboarded, o.accounts);
  return <View style={s.list}>
    <View style={s.hero}>
      <StatusBadge label="Owner console" icon="shield-checkmark-outline" style={s.start} />
      <AppText variant="title" weight="700" style={s.white}>Platform Health & Activity</AppText>
      <AppText variant="bodySmall" style={s.white}>{o.signed_in_7d} accounts signed in during the past 7 days.</AppText>
      <AppText variant="caption" style={s.white}>Onboarding completion · {completion === null ? 'No accounts yet' : `${completion}%`}</AppText>
      {completion !== null && <ProgressBar value={completion} tone="success" accessibilityLabel="Onboarding completed" />}
    </View>
    <SectionHeader title="Key Metrics" />
    <View style={s.row}><StatCard icon="people-outline" label="Registered users" value={String(o.accounts)} /><StatCard icon="flash-outline" tone="success" label="Signed in (7d)" value={String(o.signed_in_7d)} /></View>
    <View style={s.row}><StatCard icon="book-outline" tone="violet" label="Total courses" value={String(o.courses)} /><StatCard icon="school-outline" label="Course owners" value={String(o.learners)} /></View>
    <View style={s.row}><StatCard icon="chatbubbles-outline" tone="violet" label="Text exchanges (24h)" value={String(data.guidance.text)} /><StatCard icon="mic-outline" label="Voice exchanges (24h)" value={String(data.guidance.voice)} /></View>
    <SectionHeader title="Recent Platform Activity" />
    <View style={s.card}><ReportRow label="AI Coach · saved exchanges in 24h" value={data.guidance.text + data.guidance.voice} />{data.interviews && <ReportRow label="Interviews started in 7 days" value={data.interviews.started} />}{data.planner && <ReportRow label="Course plans needing attention now" value={data.planner.failed} />}</View>
  </View>;
}

function ReportRow({ label, value }: { label: string; value: number }) {
  return <View style={s.split}><AppText variant="bodySmall" style={s.flex}>{label}</AppText><AppText weight="700">{value.toLocaleString()}</AppText></View>;
}

export function LiveDirectory({ data, users, open }: { data: Snapshot; users: boolean; open: (id: string) => void }) {
  const [query, search] = useState('');
  const [filter, select] = useState('All');
  const choices = users ? ['Completed', 'In progress', 'Not started'] : [...new Set(data.courses.map(c => readable(c.generation)))];
  const matches = (text: string, state: string) => (filter === 'All' || filter === state) && text.toLowerCase().includes(query.trim().toLowerCase());
  const people = data.users.filter(u => matches(`${u.name || 'Unnamed account'} ${u.language}`, stage(u.onboarding)));
  const courses = data.courses.filter(c => matches(`${c.goal} ${c.status}`, readable(c.generation)));
  const size = users ? people.length : courses.length;
  return <View style={s.list}><SectionHeader title={`${users ? 'Registered Students' : 'Courses & Participation'} (${size})`} />
    <SearchBar value={query} onChangeText={search} placeholder={`Search ${users ? 'names' : 'course titles'} on this page…`} />
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.row}>{['All', ...choices].map(k => <FilterChip key={k} selected={filter === k} label={k} onPress={() => select(k)} />)}</ScrollView>
    {!size && <AppText muted>No matching records on this page.</AppText>}
    {users ? people.map(u => <TouchTarget key={u.id} accessibilityLabel={`View details for ${u.name || 'unnamed account'}`} style={s.card} onPress={() => open(u.id)}>
      <View style={s.split}><View style={s.avatar}><AppText weight="700" style={s.white}>{(u.name || '?').trim().split(/\s+/).slice(0, 2).map(n => n[0]).join('').toUpperCase()}</AppText></View><View style={s.flex}><AppText weight="700">{u.name || 'Unnamed account'}</AppText><AppText muted variant="caption">{u.language.toUpperCase()} · Account details ›</AppText></View><StatusBadge label={stage(u.onboarding)} tone={u.onboarding === 'completed' ? 'success' : 'neutral'} /></View>
      <AppText variant="caption" muted>Last sign-in: {new Date(u.last_sign_in).toLocaleString()}</AppText>
    </TouchTarget>) : courses.map(c => <View key={c.id} style={s.card}><View style={s.split}><StatusBadge icon="book-outline" tone="violet" label="Study course" /><StatusBadge label={readable(c.status)} /></View><AppText weight="700" variant="subtitle">{c.goal}</AppText><AppText variant="bodySmall" muted>Course plan: {readable(c.generation)}</AppText></View>)}
  </View>;
}

export function LiveAnalytics({ data }: { data: Snapshot }) {
  const o = data.overview;
  const rate = percent(o.onboarded, o.accounts);
  return <View style={s.list}><SectionHeader title="Participation & Engagement" /><View style={s.row}><StatCard icon="people-outline" label="Signed in (7d)" value={String(o.signed_in_7d)} /><StatCard icon="checkmark-circle-outline" tone="success" label="Onboarded" value={rate === null ? '—' : `${rate}%`} /></View>
    <AdminBarChart title="Account participation" subtitle="Counts overlap: one account may appear in several groups." data={[{label:'Registered',value:o.accounts},{label:'Onboarded',value:o.onboarded},{label:'Signed in (7d)',value:o.signed_in_7d}]} />
    <AdminBarChart orientation="horizontal" title="AI Coach activity" subtitle="Saved exchanges in the past 24 hours" barColor={colors.violet} data={[{label:'Text',value:data.guidance.text},{label:'Voice',value:data.guidance.voice}]} />
  </View>;
}

export function LiveAgents({ data }: { data: Snapshot }) {
  const p = data.planner, i = data.interviews;
  return <View style={s.list}><SectionHeader title="AI Agent Activity" />
    {[
      {name:'Career Guidance Agent', desc:'Text & voice advisory · last 24 hours', icon:'sparkles-outline' as const, rows:[['Text exchanges',data.guidance.text],['Voice exchanges',data.guidance.voice]] as const},
      {name:'Learning Planner', desc:'Curriculum generation · current plans', icon:'school-outline' as const, rows:p ? [['Ready or completed',p.ready],['In progress or queued',p.pending],['Need attention',p.failed]] as const : null},
      {name:'Interview Studio Agent', desc:'Sessions started in the past 7 days', icon:'mic-outline' as const, rows:i ? [['Started',i.started],['Completed',i.completed],['Interrupted',i.interrupted]] as const : null},
    ].map(a => <View key={a.name} style={s.card}><View style={s.split}><Ionicons name={a.icon} size={24} color={colors.violet} /><View style={s.flex}><AppText weight="700">{a.name}</AppText><AppText variant="caption" muted>{a.desc}</AppText></View><StatusBadge label={!a.rows ? 'Unavailable' : a.name === 'Learning Planner' && p?.failed ? 'Attention' : 'Reported'} tone={!a.rows ? 'neutral' : a.name === 'Learning Planner' && p?.failed ? 'warning' : 'primary'} /></View>{a.rows?.map(([label,value]) => <ReportRow key={label} label={label} value={value} />)}</View>)}
    <AppText variant="caption" muted>Recorded activity is not a live provider health check.</AppText>
  </View>;
}

const s = StyleSheet.create({ list:{gap:12}, row:{flexDirection:'row',gap:8}, split:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8,alignSelf:'stretch'}, flex:{flex:1,minWidth:0}, start:{alignSelf:'flex-start'}, hero:{backgroundColor:colors.primaryDeep,borderRadius:masariRadii.xl,padding:18,gap:10}, white:{color:colors.white}, avatar:{width:36,height:36,borderRadius:18,backgroundColor:colors.primary,alignItems:'center',justifyContent:'center'}, card:{...masariShadows.card,backgroundColor:colors.surface,borderColor:colors.border,borderWidth:1,borderRadius:masariRadii.lg,padding:16,gap:10,alignItems:'stretch'} });
