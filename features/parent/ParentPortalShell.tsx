import { Ionicons } from '@expo/vector-icons';
import { Redirect, useRouter, type Href } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Animated,
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import AppIconSource from '@/assets/icon.png';
import {
  AppHeader,
  AppText,
  EmptyState,
  FilterChip,
  IconButton,
  LoadingSkeleton,
  PrimaryButton,
  ScreenContainer,
  StatusBadge,
  TouchTarget,
} from '@/components/ui';
import {
  PARENT_NAV_ITEMS,
  type ParentScreenKey,
  useParentPortalData,
} from '@/features/parent/useParentPortalData';
import { useAppLocale } from '@/hooks/useAppLocale';
import { masariColors, masariRadii, masariShadows } from '@/styles/tokens';

export interface ParentPortalShellProps {
  readonly activeScreen: ParentScreenKey;
  readonly title: string;
  readonly portal: ReturnType<typeof useParentPortalData>;
  readonly requireStudentAccess?: boolean;
  readonly children: React.ReactNode;
}

const BOTTOM_TABS: readonly ParentScreenKey[] = [
  'overview',
  'learning',
  'career',
  'applications',
];

export function ParentPortalShell({
  activeScreen,
  title,
  portal,
  requireStudentAccess = true,
  children,
}: ParentPortalShellProps): React.JSX.Element {
  const { t } = useTranslation('common');
  const locale = useAppLocale();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const isMobileNative = Platform.OS !== 'web';
  const drawerWidth = Math.min(316, Math.round(width * 0.84));
  const [slideAnim] = useState(
    () => new Animated.Value(locale.isRTL ? drawerWidth : -drawerWidth),
  );

  useEffect(() => {
    if (!isMobileNative) return;
    if (drawerOpen) {
      Animated.spring(slideAnim, {
        toValue: 0,
        useNativeDriver: true,
        damping: 22,
        stiffness: 210,
      }).start();
    } else {
      slideAnim.setValue(locale.isRTL ? drawerWidth : -drawerWidth);
    }
  }, [drawerOpen, drawerWidth, isMobileNative, locale.isRTL, slideAnim]);

  if (!portal.isAuthenticatedParent) {
    return <Redirect href={'/(parent)/auth' as Href} />;
  }

  if (portal.isLoading) {
    return (
      <ScreenContainer scrollable>
        <LoadingSkeleton rows={6} />
      </ScreenContainer>
    );
  }

  const activeStudent = portal.activeStudent;
  const st = activeStudent?.student;
  const studentDisplayName =
    st?.full_name || activeStudent?.student_name || t('parentPortal.authTitle');
  const pendingSignOffCount = (st?.application_approvals ?? []).filter(
    (a) =>
      a.status === 'DRAFT' &&
      a.parent_approval_required &&
      a.student_approved &&
      !a.parent_approved,
  ).length;

  const navigateTo = (route: string) => {
    setDrawerOpen(false);
    portal.clearFeedback();
    router.replace(route as Href);
  };

  const renderBlockedOrEmptyStudent = () => {
    if (!activeStudent) {
      return (
        <View style={[styles.card, masariShadows.card]}>
          <EmptyState
            icon="people-outline"
            title={
              locale.isRTL
                ? 'لا يوجد طالب مرتبط حالياً'
                : 'No linked student yet'
            }
            description={
              locale.isRTL
                ? 'افتح شاشة صلاحيات الوصي لربط رمز دعوة الطالب.'
                : 'Open Guardian Controls in the sidebar to link a student invitation code.'
            }
          />
          <PrimaryButton
            compact
            icon="person-add-outline"
            label={
              locale.isRTL
                ? 'فتح صلاحيات الوصي وربط طالب'
                : 'Open Guardian Controls & Link Student'
            }
            onPress={() => navigateTo('/(parent)/parent-controls')}
          />
        </View>
      );
    }

    return (
      <View style={[styles.card, masariShadows.card]}>
        <View
          style={[styles.rowBetween, { flexDirection: locale.rowDirection }]}>
          <View style={styles.flexOne}>
            <AppText
              variant="subtitle"
              weight="700"
              style={{ textAlign: locale.textAlignStart }}>
              {activeStudent.student_name}
            </AppText>
            <AppText
              variant="caption"
              muted
              style={{ textAlign: locale.textAlignStart }}>
              {activeStudent.consent_status === 'revoked'
                ? locale.isRTL
                  ? 'تم إيقاف موافقة ولي الأمر مؤقتاً. حساب الطالب دون 18 مقفل حتى إعادة التفعيل.'
                  : 'Guardian consent is currently paused. Under-18 student access remains locked until restored.'
                : locale.isRTL
                  ? 'أوقف الطالب مشاركة المتابعة الاختيارية أو لم تكتمل الموافقة بعد.'
                  : 'Monitoring access is currently inactive or awaiting approval.'}
            </AppText>
          </View>
          <StatusBadge
            tone="warning"
            label={
              activeStudent.consent_status === 'pending'
                ? t('parentPortal.statusPending')
                : activeStudent.consent_status === 'revoked'
                  ? t('parentPortal.statusRevoked')
                  : t('parentPortal.statusDeclined')
            }
          />
        </View>
        {activeStudent.consent_status === 'pending' ? (
          <PrimaryButton
            compact
            icon="checkmark-circle-outline"
            label={t('parentPortal.consentTitle')}
            onPress={() => {
              portal.setPendingClaim({
                studentUid: activeStudent.student_uid,
                studentName: activeStudent.student_name,
                inviteCode: '',
                consentStatus: activeStudent.consent_status,
                studentAge: activeStudent.student_age,
                adultMonitoringEnabled: activeStudent.adult_monitoring_enabled,
              });
              router.replace('/(parent)/consent' as Href);
            }}
          />
        ) : !portal.isWebJudgeDemo &&
          (activeStudent.consent_status === 'revoked' ||
            activeStudent.consent_status === 'declined') ? (
          <PrimaryButton
            compact
            icon="refresh-circle-outline"
            loading={portal.busy}
            disabled={portal.busy}
            label={
              locale.isRTL
                ? 'إعادة تفعيل موافقة ولي الأمر'
                : 'Restore Guardian Consent & Unlock Access'
            }
            onPress={() => {
              void portal.pauseOrRestoreConsent(true);
            }}
          />
        ) : null}
      </View>
    );
  };

  return (
    <View style={styles.root}>
      <ScreenContainer
        scrollable
        edges={isMobileNative ? ['top', 'left', 'right'] : ['top', 'bottom', 'left', 'right']}
        contentStyle={styles.container}>
        <AppHeader
          title={title}
          subtitle={studentDisplayName}
          showBrandMark={!isMobileNative}
          onMenuPress={isMobileNative ? () => setDrawerOpen(true) : undefined}
          menuLabel={locale.isRTL ? 'قائمة بوابة ولي الأمر' : 'Parent Portal Menu'}
          rightAction={
            <StatusBadge
              tone={portal.isMinorMode ? 'warning' : 'primary'}
              icon={
                portal.isMinorMode ? 'shield-checkmark-outline' : 'eye-outline'
              }
              label={
                portal.isMinorMode
                  ? t('parentPortal.mandatoryBadge')
                  : t('parentPortal.readOnlyBadge')
              }
            />
          }
        />

        <View
          style={[
            styles.body,
            isMobileNative && { paddingBottom: Math.max(insets.bottom, 12) + 88 },
          ]}>
          {portal.isWebJudgeDemo ? (
            <View style={[styles.switcherCard, masariShadows.card]}>
              <AppText
                variant="caption"
                weight="700"
                style={{ textAlign: locale.textAlignStart }}>
                {locale.isRTL
                  ? 'وضع معاينة التحكيم (التبديل بين قواعد دون 18 و 18+)'
                  : 'Judge Demo Mode Switcher (Test Under-18 vs 18+ Rules)'}
              </AppText>
              <View
                style={[
                  styles.chipsRow,
                  { flexDirection: locale.rowDirection },
                ]}>
                <FilterChip
                  label={
                    locale.isRTL
                      ? 'دون 18 (اعتماد وصلاحيات كاملة)'
                      : 'Under-18 Guardian Mode (Age 17)'
                  }
                  selected={portal.isMinorMode}
                  onPress={() => {
                    void portal.toggleWebJudgeMode(true);
                  }}
                />
                <FilterChip
                  label={
                    locale.isRTL
                      ? '18+ (للقراءة فقط)'
                      : '18+ Read-Only Mode (Age 18)'
                  }
                  selected={!portal.isMinorMode}
                  onPress={() => {
                    void portal.toggleWebJudgeMode(false);
                  }}
                />
                <FilterChip
                  label={
                    locale.isRTL
                      ? 'معاينة شاشة الموافقة'
                      : 'Preview Consent Screen'
                  }
                  selected={false}
                  onPress={() => router.push('/(parent)/consent' as Href)}
                />
              </View>
            </View>
          ) : null}

          {portal.students.length > 1 ? (
            <View
              style={[styles.chipsRow, { flexDirection: locale.rowDirection }]}>
              {portal.students.map((s, idx) => (
                <FilterChip
                  key={s.student_uid}
                  label={s.student?.full_name || s.student_name}
                  selected={idx === portal.selectedStudentIndex}
                  onPress={() => portal.setSelectedStudentIndex(idx)}
                />
              ))}
            </View>
          ) : null}

          {portal.errorMsg ? (
            <View style={[styles.bannerError, masariShadows.card]}>
              <Ionicons
                name="alert-circle-outline"
                size={18}
                color={masariColors.error}
              />
              <AppText
                variant="caption"
                accessibilityRole="alert"
                style={[styles.flexOne, { color: masariColors.error }]}>
                {portal.errorMsg}
              </AppText>
            </View>
          ) : null}

          {portal.successMsg ? (
            <View style={[styles.bannerSuccess, masariShadows.card]}>
              <Ionicons
                name="checkmark-circle-outline"
                size={18}
                color={masariColors.success}
              />
              <AppText
                variant="caption"
                weight="600"
                style={[styles.flexOne, { color: masariColors.primary }]}>
                {portal.successMsg}
              </AppText>
            </View>
          ) : null}

          {requireStudentAccess &&
          (!activeStudent || !activeStudent.access_allowed)
            ? renderBlockedOrEmptyStudent()
            : children}
        </View>
      </ScreenContainer>

      {/* Mobile Bottom Tab Bar + Drawer Trigger */}
      {isMobileNative ? (
        <View
          style={[
            styles.bottomBar,
            {
              flexDirection: locale.rowDirection,
              paddingBottom: Math.max(insets.bottom, 8),
            },
          ]}>
          {BOTTOM_TABS.map((key) => {
            const item = PARENT_NAV_ITEMS.find((n) => n.key === key)!;
            const active = activeScreen === key;
            const shortLabel =
              key === 'overview'
                ? locale.isRTL
                  ? 'الرئيسية'
                  : 'Overview'
                : key === 'learning'
                  ? locale.isRTL
                    ? 'الدراسة'
                    : 'Learning'
                  : key === 'career'
                    ? locale.isRTL
                      ? 'المسار'
                      : 'Career'
                    : locale.isRTL
                      ? 'التقديم'
                      : 'Approvals';
            return (
              <Pressable
                key={key}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                onPress={() => navigateTo(item.route)}
                style={styles.bottomTab}>
                <View style={styles.bottomIconWrap}>
                  <Ionicons
                    name={item.icon}
                    size={21}
                    color={
                      active ? masariColors.primary : masariColors.textSecondary
                    }
                  />
                  {key === 'applications' && pendingSignOffCount > 0 ? (
                    <View style={styles.badgeDot} />
                  ) : null}
                </View>
                <AppText
                  variant="caption"
                  weight={active ? '700' : '500'}
                  numberOfLines={1}
                  style={{
                    color: active
                      ? masariColors.primary
                      : masariColors.textSecondary,
                    fontSize: 11,
                  }}>
                  {shortLabel}
                </AppText>
              </Pressable>
            );
          })}
          <Pressable
            accessibilityRole="button"
            onPress={() => setDrawerOpen(true)}
            style={styles.bottomTab}>
            <Ionicons
              name="menu-outline"
              size={22}
              color={
                !BOTTOM_TABS.includes(activeScreen)
                  ? masariColors.primary
                  : masariColors.textSecondary
              }
            />
            <AppText
              variant="caption"
              weight={!BOTTOM_TABS.includes(activeScreen) ? '700' : '500'}
              numberOfLines={1}
              style={{
                color: !BOTTOM_TABS.includes(activeScreen)
                  ? masariColors.primary
                  : masariColors.textSecondary,
                fontSize: 11,
              }}>
              {locale.isRTL ? 'المزيد' : 'More'}
            </AppText>
          </Pressable>
        </View>
      ) : null}

      {/* Mobile Hamburger Slide-Out Sidebar Drawer */}
      {isMobileNative ? (
        <Modal
          visible={drawerOpen}
          transparent
          animationType="fade"
          onRequestClose={() => setDrawerOpen(false)}>
          <View
            style={[
              styles.backdrop,
              { flexDirection: locale.isRTL ? 'row-reverse' : 'row' },
            ]}>
            <Animated.View
              style={[
                styles.drawerSheet,
                {
                  width: drawerWidth,
                  paddingTop: insets.top + 12,
                  paddingBottom: Math.max(insets.bottom, 16),
                  transform: [{ translateX: slideAnim }],
                },
              ]}>
              <View
                style={[
                  styles.drawerBrandRow,
                  { flexDirection: locale.rowDirection },
                ]}>
                <Image
                  source={AppIconSource}
                  style={styles.drawerLogo}
                  resizeMode="cover"
                />
                <View style={styles.flexOne}>
                  <AppText variant="subtitle" weight="700">
                    {t('parentPortal.authTitle')}
                  </AppText>
                  <AppText variant="caption" muted numberOfLines={1}>
                    {studentDisplayName}
                  </AppText>
                </View>
                <IconButton
                  icon="close-outline"
                  accessibilityLabel={locale.isRTL ? 'إغلاق' : 'Close'}
                  onPress={() => setDrawerOpen(false)}
                />
              </View>

              <ScrollView
                style={styles.flexOne}
                contentContainerStyle={styles.drawerScroll}
                showsVerticalScrollIndicator={false}>
                {(
                  [
                    [
                      'primary',
                      locale.isRTL ? 'متابعة وإدارة الطالب' : 'STUDENT MANAGEMENT',
                    ],
                    [
                      'insights',
                      locale.isRTL ? 'المهارات والنشاط' : 'SKILLS & AI INSIGHTS',
                    ],
                    [
                      'governance',
                      locale.isRTL ? 'الصلاحيات والأمان' : 'CONTROLS & ACCESS',
                    ],
                  ] as const
                ).map(([grp, heading]) => (
                  <View key={grp} style={styles.drawerGroup}>
                    <AppText
                      variant="caption"
                      weight="700"
                      muted
                      style={[
                        styles.drawerGroupTitle,
                        { textAlign: locale.textAlignStart },
                      ]}>
                      {heading}
                    </AppText>
                    {PARENT_NAV_ITEMS.filter((i) => i.group === grp).map(
                      (item) => {
                        const active = activeScreen === item.key;
                        return (
                          <TouchTarget
                            key={item.key}
                            accessibilityLabel={
                              locale.isRTL ? item.titleAr : item.titleEn
                            }
                            accessibilityState={{ selected: active }}
                            onPress={() => navigateTo(item.route)}
                            style={[
                              styles.drawerItem,
                              { flexDirection: locale.rowDirection },
                              active && styles.drawerItemActive,
                            ]}>
                            <Ionicons
                              name={item.icon}
                              size={19}
                              color={
                                active
                                  ? masariColors.primary
                                  : masariColors.textSecondary
                              }
                            />
                            <AppText
                              variant="bodySmall"
                              weight={active ? '700' : '500'}
                              style={[
                                styles.flexOne,
                                {
                                  textAlign: locale.textAlignStart,
                                  color: active
                                    ? masariColors.primary
                                    : masariColors.textPrimary,
                                },
                              ]}>
                              {locale.isRTL ? item.titleAr : item.titleEn}
                            </AppText>
                            {item.key === 'applications' &&
                            pendingSignOffCount > 0 ? (
                              <StatusBadge
                                tone="warning"
                                label={String(pendingSignOffCount)}
                              />
                            ) : null}
                          </TouchTarget>
                        );
                      },
                    )}
                    {grp === 'governance' ? (
                      <TouchTarget
                        accessibilityLabel={
                          locale.isRTL ? 'تعرّف على الفريق' : 'Meet the team'
                        }
                        onPress={() => {
                          setDrawerOpen(false);
                          portal.clearFeedback();
                          router.push('/team' as Href);
                        }}
                        style={[
                          styles.drawerItem,
                          { flexDirection: locale.rowDirection },
                        ]}>
                        <Ionicons
                          name="people-outline"
                          size={19}
                          color={masariColors.textSecondary}
                        />
                        <AppText
                          variant="bodySmall"
                          weight="500"
                          style={[
                            styles.flexOne,
                            {
                              textAlign: locale.textAlignStart,
                              color: masariColors.textPrimary,
                            },
                          ]}>
                          {locale.isRTL ? 'تعرّف على الفريق' : 'Meet the team'}
                        </AppText>
                      </TouchTarget>
                    ) : null}
                  </View>
                ))}
              </ScrollView>

              <View style={styles.drawerFooter}>
                <TouchTarget
                  accessibilityLabel={t('parentPortal.signOutParent')}
                  onPress={() => {
                    setDrawerOpen(false);
                    portal.exitParentPortal();
                  }}
                  style={[
                    styles.drawerExitBtn,
                    { flexDirection: locale.rowDirection },
                  ]}>
                  <Ionicons
                    name="arrow-back-outline"
                    size={19}
                    color={masariColors.primary}
                  />
                  <AppText
                    variant="bodySmall"
                    weight="600"
                    style={{ color: masariColors.primary }}>
                    {t('parentPortal.signOutParent')}
                  </AppText>
                </TouchTarget>
              </View>
            </Animated.View>

            <Pressable
              style={styles.backdropDismiss}
              onPress={() => setDrawerOpen(false)}
            />
          </View>
        </Modal>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: masariColors.background },
  container: { paddingHorizontal: 0, paddingVertical: 0, maxWidth: '100%' },
  body: {
    padding: 20,
    gap: 14,
    maxWidth: 820,
    width: '100%',
    alignSelf: 'center',
    paddingBottom: 36,
  },
  card: {
    backgroundColor: masariColors.surface,
    borderRadius: masariRadii.lg,
    borderWidth: 1,
    borderColor: masariColors.border,
    padding: 16,
    gap: 12,
  },
  switcherCard: {
    backgroundColor: masariColors.surface,
    borderRadius: masariRadii.lg,
    borderWidth: 1,
    borderColor: masariColors.border,
    padding: 14,
    gap: 8,
  },
  bannerError: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FCE8E8',
    borderRadius: masariRadii.md,
    borderWidth: 1,
    borderColor: masariColors.error,
    padding: 12,
  },
  bannerSuccess: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: masariColors.softSage,
    borderRadius: masariRadii.md,
    borderWidth: 1,
    borderColor: masariColors.primary,
    padding: 12,
  },
  chipsRow: { flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  rowBetween: {
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  flexOne: { flex: 1, minWidth: 140, gap: 2 },
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: masariColors.surface,
    borderTopWidth: 1,
    borderTopColor: masariColors.border,
    paddingTop: 8,
    paddingHorizontal: 6,
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  bottomTab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    minHeight: 46,
  },
  bottomIconWrap: { position: 'relative' },
  badgeDot: {
    position: 'absolute',
    top: -2,
    right: -5,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: masariColors.warning,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
  },
  backdropDismiss: { flex: 1 },
  drawerSheet: {
    backgroundColor: masariColors.surface,
    paddingHorizontal: 14,
    gap: 12,
  },
  drawerBrandRow: {
    alignItems: 'center',
    gap: 10,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: masariColors.border,
  },
  drawerLogo: {
    width: 38,
    height: 38,
    borderRadius: 10,
  },
  drawerScroll: { gap: 16, paddingVertical: 8 },
  drawerGroup: { gap: 4 },
  drawerGroupTitle: {
    paddingHorizontal: 8,
    marginBottom: 4,
    letterSpacing: 0.5,
  },
  drawerItem: {
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRadius: masariRadii.md,
  },
  drawerItemActive: {
    backgroundColor: masariColors.softSage,
  },
  drawerFooter: {
    borderTopWidth: 1,
    borderTopColor: masariColors.border,
    paddingTop: 10,
  },
  drawerExitBtn: {
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRadius: masariRadii.md,
    backgroundColor: masariColors.softSage,
  },
});
