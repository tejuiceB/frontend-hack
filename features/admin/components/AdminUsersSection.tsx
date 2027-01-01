import { AdminGrid } from './AdminGrid';
import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import {
  AppText,
  EmptyState,
  FilterChip,
  IconButton,
  ProgressBar,
  SearchBar,
  SectionHeader,
  StatusBadge,
  TouchTarget,
} from '@/components/ui';
import type { AdminDirectoryControls, AdminUserRecord, AdminUserStatus } from '@/features/admin/adminTypes';
import { masariColors, masariRadii, masariShadows } from '@/styles/tokens';

import { metricLabel, unavailable } from './adminDisplay';

function statusTone(status: AdminUserStatus | null): 'success' | 'warning' | 'neutral' {
  switch (status) {
    case 'active':
      return 'success';
    case 'onboarding':
      return 'warning';
    case 'inactive':
    default:
      return 'neutral';
  }
}

function statusLabel(status: AdminUserStatus | null): string {
  switch (status) {
    case 'active':
      return 'Active';
    case 'onboarding':
      return 'Onboarding';
    case 'inactive':
      return 'Inactive';
    default:
      return unavailable;
  }
}

export interface AdminUsersSectionProps extends AdminDirectoryControls {
  readonly users: readonly AdminUserRecord[];
}

export function AdminUsersSection({
  users, query, filter, onQuery, onFilter, total, allTotal, pending,
}: AdminUsersSectionProps): React.JSX.Element {
  const [selectedUser, setSelectedUser] = useState<AdminUserRecord | null>(null);

  return (
    <View style={styles.root}>
      <SectionHeader title={pending ? 'Registered Students' : `Registered Students (${total})`} />

      <SearchBar
        value={query}
        onChangeText={onQuery}
        placeholder="Search by name, emirate, or goal..."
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
            { key: 'onboarding', label: 'Onboarding' },
            { key: 'inactive', label: 'Inactive' },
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
        <ActivityIndicator accessibilityLabel="Loading users" />
      ) : users.length === 0 ? (
        <EmptyState
          icon="people-outline"
          title="No matching users"
          description="Try clearing the search query or switching status filters."
          actionLabel="Reset filters"
          onAction={() => {
            onQuery('');
            onFilter('all');
          }}
        />
      ) : (
        <View style={styles.listGap}>
          {users.map((user) => (
            <TouchTarget
              key={user.id}
              accessibilityRole="button"
              accessibilityLabel={`View details for ${user.fullName}`}
              onPress={() => setSelectedUser(user)}
              style={[styles.userCard, masariShadows.card]}>
              <View style={styles.rowBetween}>
                <View style={styles.userLeft}>
                  <View style={styles.avatarCircle}>
                    <AppText variant="bodySmall" weight="700" style={styles.avatarText}>
                      {user.fullName
                        .split(/\s+/)
                        .slice(0, 2)
                        .map((p) => p[0] ?? '')
                        .join('')
                        .toUpperCase()}
                    </AppText>
                  </View>
                  <View style={styles.flexOne}>
                    <AppText variant="body" weight="700">
                      {user.fullName}
                    </AppText>
                    <AppText variant="caption" muted>
                      {user.targetCareer ?? unavailable} · {user.emirate ?? unavailable}
                    </AppText>
                  </View>
                </View>
                <StatusBadge
                  tone={statusTone(user.status)}
                  label={statusLabel(user.status)}
                />
              </View>

              <View style={styles.progressWrap}>
                <View style={styles.rowBetween}>
                  <AppText variant="caption" muted>
                    Profile Completeness
                  </AppText>
                  <AppText variant="caption" weight="700">
                    {metricLabel(user.profileCompleteness, '%')}
                  </AppText>
                </View>
                {user.profileCompleteness != null && (
                  <ProgressBar
                    value={user.profileCompleteness}
                    height={6}
                    tone={user.profileCompleteness >= 85 ? 'success' : 'primary'}
                  />
                )}
              </View>

              <View style={styles.metaFooter}>
                <AppText variant="caption" muted>
                  Courses: {metricLabel(user.enrolledCoursesCount)} · Lessons: {metricLabel(user.completedLessonsCount)}
                </AppText>
                <AppText variant="caption" muted>
                  Last active: {user.lastActiveLabel ?? unavailable}
                </AppText>
              </View>
            </TouchTarget>
          ))}
        </View>
      )}

      {/* User Detail Modal */}
      <Modal
        transparent
        animationType="fade"
        visible={selectedUser !== null}
        onRequestClose={() => setSelectedUser(null)}>
        <View style={styles.modalBackdrop}>
          <Pressable
            accessible={false}
            style={StyleSheet.absoluteFill}
            onPress={() => setSelectedUser(null)}
          />
          {selectedUser ? (
            <ScrollView accessibilityViewIsModal style={styles.modalSheet} contentContainerStyle={styles.modalContent} keyboardShouldPersistTaps="handled">
              <View style={styles.rowBetween}>
                <AppText variant="subtitle" weight="700" style={styles.flexOne}>
                  {selectedUser.fullName}
                </AppText>
                <IconButton
                  icon="close"
                  accessibilityLabel="Close user details"
                  onPress={() => setSelectedUser(null)}
                />
              </View>

              <StatusBadge
                tone={statusTone(selectedUser.status)}
                label={`${statusLabel(selectedUser.status)} · ${selectedUser.emirate ?? unavailable}`}
                style={styles.selfStart}
              />

              <View style={styles.detailBox}>
                {[
                  { icon: 'mail-outline', label: 'Email', value: selectedUser.email },
                  { icon: 'school-outline', label: 'Education', value: selectedUser.educationLevel },
                  { icon: 'compass-outline', label: 'Target Career', value: selectedUser.targetCareer },
                  { icon: 'calendar-outline', label: 'Joined', value: selectedUser.joinedDate },
                  { icon: 'time-outline', label: 'Last Active', value: selectedUser.lastActiveLabel },
                ].map((row) => (
                  <View key={row.label} style={styles.detailRow}>
                    <Ionicons
                      name={row.icon as keyof typeof Ionicons.glyphMap}
                      size={16}
                      color={masariColors.primary}
                    />
                    <AppText variant="caption" muted style={styles.detailLabel}>
                      {row.label}
                    </AppText>
                    <AppText variant="bodySmall" weight="600" style={styles.flexOne}>
                      {row.value ?? unavailable}
                    </AppText>
                  </View>
                ))}
              </View>

              <AdminGrid minCell={92} maxColumns={3}>
                <View style={styles.miniStat}>
                  <AppText variant="title" weight="700">
                    {metricLabel(selectedUser.enrolledCoursesCount)}
                  </AppText>
                  <AppText variant="caption" muted>
                    Courses
                  </AppText>
                </View>
                <View style={styles.miniStat}>
                  <AppText variant="title" weight="700">
                    {metricLabel(selectedUser.completedLessonsCount)}
                  </AppText>
                  <AppText variant="caption" muted>
                    Lessons
                  </AppText>
                </View>
                <View style={styles.miniStat}>
                  <AppText variant="title" weight="700">
                    {metricLabel(selectedUser.skillsCount)}
                  </AppText>
                  <AppText variant="caption" muted>
                    Skills
                  </AppText>
                </View>
              </AdminGrid>
            </ScrollView>
          ) : null}
        </View>
      </Modal>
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
  userCard: {
    backgroundColor: masariColors.surface,
    borderRadius: masariRadii.lg,
    borderWidth: 1,
    borderColor: masariColors.border,
    padding: 16,
    gap: 12,
    alignItems: 'stretch',
  },
  rowBetween: {
    flexWrap: 'wrap',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  userLeft: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 200,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minWidth: 0,
  },
  avatarCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: masariColors.softSage,
    borderWidth: 1,
    borderColor: masariColors.border,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  avatarText: {
    color: masariColors.primary,
  },
  flexOne: {
    flex: 1,
    minWidth: 0,
  },
  progressWrap: {
    gap: 5,
  },
  metaFooter: {
    flexWrap: 'wrap',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(16, 42, 67, 0.45)',
  },
  modalSheet: {
    backgroundColor: masariColors.surface,
    borderTopLeftRadius: masariRadii.xl,
    borderTopRightRadius: masariRadii.xl,
    maxHeight: '85%',
    flexGrow: 0,
  },
  modalContent: {
    padding: 20,
    gap: 14,
  },
  selfStart: {
    alignSelf: 'flex-start',
  },
  detailBox: {
    backgroundColor: masariColors.background,
    borderRadius: masariRadii.md,
    borderWidth: 1,
    borderColor: masariColors.border,
    padding: 12,
    gap: 10,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  detailLabel: {
    width: 88,
  },
  miniStat: {
    flex: 1,
    backgroundColor: masariColors.softSage,
    borderRadius: masariRadii.md,
    padding: 12,
    alignItems: 'center',
    gap: 2,
  },
});
