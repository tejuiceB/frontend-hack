import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';

import { AppHeader, AppText, ScreenContainer, SecondaryButton } from '@/components/ui';
import { TEAM_MEMBERS, TEAM_PAGE_COPY } from '@/features/web/teamMembers';
import { useAppLocale } from '@/hooks/useAppLocale';
import { masariColors, masariRadii, masariShadows } from '@/styles/tokens';

export default function MeetTheTeamScreen(): React.JSX.Element {
  const locale = useAppLocale();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const [openCardIds, setOpenCardIds] = useState<Record<string, boolean>>({});

  const ar = locale.isRTL;
  const columns = width >= 1060 ? 3 : width >= 680 ? 2 : 1;
  const cardWidthStyle =
    columns === 3
      ? styles.colThree
      : columns === 2
        ? styles.colTwo
        : styles.colOne;

  const allExpanded = TEAM_MEMBERS.every((m) => Boolean(openCardIds[m.id]));

  const toggleCard = (id: string) => {
    setOpenCardIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleAll = () => {
    if (allExpanded) {
      setOpenCardIds({});
    } else {
      const next: Record<string, boolean> = {};
      for (const m of TEAM_MEMBERS) next[m.id] = true;
      setOpenCardIds(next);
    }
  };

  return (
    <ScreenContainer
      scrollable
      edges={['top', 'bottom', 'left', 'right']}
      contentStyle={styles.container}>
      <AppHeader
        title={ar ? TEAM_PAGE_COPY.titleAr : TEAM_PAGE_COPY.titleEn}
        onBack={() => {
          if (router.canGoBack()) {
            router.back();
          } else {
            router.replace('/');
          }
        }}
        backLabel={ar ? 'رجوع' : 'Back'}
      />

      <View style={styles.body}>
        {/* Executive UAE Heritage Hero Banner */}
        <View style={[styles.heroBanner, masariShadows.elevated]}>
          <View style={[styles.kickerRow, { flexDirection: locale.rowDirection }]}>
            <View style={styles.goldBar} />
            <AppText
              variant="caption"
              weight="700"
              style={styles.kickerText}>
              {ar ? TEAM_PAGE_COPY.kickerAr : TEAM_PAGE_COPY.kickerEn}
            </AppText>
          </View>

          <AppText
            variant="title"
            weight="700"
            accessibilityRole="header"
            style={[styles.heroTitle, { textAlign: locale.textAlignStart }]}>
            {ar ? TEAM_PAGE_COPY.titleAr : TEAM_PAGE_COPY.titleEn}
          </AppText>

          <AppText
            variant="body"
            style={[styles.heroSubtitle, { textAlign: locale.textAlignStart }]}>
            {ar ? TEAM_PAGE_COPY.subtitleAr : TEAM_PAGE_COPY.subtitleEn}
          </AppText>

          <View style={[styles.pillarsRow, { flexDirection: locale.rowDirection }]}>
            {TEAM_PAGE_COPY.pillars.map((pillar) => (
              <View
                key={pillar.en}
                style={[styles.pillarPill, { flexDirection: locale.rowDirection }]}>
                <Ionicons name={pillar.icon} size={14} color="#EAD2A4" />
                <AppText variant="caption" weight="600" style={styles.pillarText}>
                  {ar ? pillar.ar : pillar.en}
                </AppText>
              </View>
            ))}
          </View>

          <View style={[styles.heroActionsRow, { flexDirection: locale.rowDirection }]}>
            <SecondaryButton
              compact
              icon={allExpanded ? 'contract-outline' : 'expand-outline'}
              label={
                allExpanded
                  ? ar
                    ? TEAM_PAGE_COPY.collapseAllAr
                    : TEAM_PAGE_COPY.collapseAllEn
                  : ar
                    ? TEAM_PAGE_COPY.expandAllAr
                    : TEAM_PAGE_COPY.expandAllEn
              }
              onPress={toggleAll}
            />
          </View>
        </View>

        {/* 6 Team Member Executive Cards */}
        <View
          style={[
            styles.grid,
            { flexDirection: ar && columns > 1 ? 'row-reverse' : 'row' },
          ]}>
          {TEAM_MEMBERS.map((member) => {
            const name = ar ? member.nameAr : member.nameEn;
            const roleTitle = ar ? member.titleAr : member.titleEn;
            const pillarLabel = ar ? member.pillarAr : member.pillarEn;
            const highlight = ar ? member.highlightAr : member.highlightEn;
            const cardText = ar ? member.cardTextAr : member.cardTextEn;
            const shortBio = ar ? member.shortBioAr : member.shortBioEn;
            const isOpen = Boolean(openCardIds[member.id]);

            return (
              <View key={member.id} style={[styles.cardWrap, cardWidthStyle]}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ expanded: isOpen }}
                  accessibilityLabel={`${name} — ${roleTitle}`}
                  onPress={() => toggleCard(member.id)}
                  style={[
                    styles.card,
                    masariShadows.card,
                    isOpen && styles.cardActive,
                  ]}>
                  <View style={styles.cardAccentBar} />

                  {/* Framed Portrait Stage */}
                  <View
                    style={[
                      styles.portraitStage,
                      { flexDirection: locale.rowDirection },
                    ]}>
                    <View style={styles.avatarRing}>
                      <Image
                        source={member.photo}
                        accessibilityLabel={name}
                        alt={name}
                        resizeMode="cover"
                        style={styles.photo}
                      />
                    </View>

                    <View style={styles.headerMeta}>
                      <View
                        style={[
                          styles.topBadgesRow,
                          { flexDirection: locale.rowDirection },
                        ]}>
                        <View style={styles.indexBadge}>
                          <AppText
                            variant="caption"
                            weight="700"
                            style={styles.indexBadgeText}>
                            {member.indexLabel}
                          </AppText>
                        </View>
                        <View style={styles.domainBadge}>
                          <AppText
                            variant="caption"
                            weight="600"
                            numberOfLines={1}
                            style={styles.domainBadgeText}>
                            {pillarLabel}
                          </AppText>
                        </View>
                      </View>

                      <AppText
                        variant="subtitle"
                        weight="700"
                        style={[
                          styles.memberName,
                          { textAlign: locale.textAlignStart },
                        ]}>
                        {name}
                      </AppText>

                      <AppText
                        variant="caption"
                        weight="700"
                        style={[
                          styles.roleTitle,
                          { textAlign: locale.textAlignStart },
                        ]}>
                        {roleTitle}
                      </AppText>
                    </View>
                  </View>

                  <View style={styles.cardContent}>
                    <AppText
                      variant="bodySmall"
                      style={[
                        styles.cardSummary,
                        { textAlign: locale.textAlignStart },
                      ]}>
                      {cardText}
                    </AppText>

                    <View
                      style={[
                        styles.highlightRow,
                        { flexDirection: locale.rowDirection },
                      ]}>
                      <Ionicons
                        name="sparkles-outline"
                        size={13}
                        color="#996C32"
                      />
                      <AppText
                        variant="caption"
                        muted
                        numberOfLines={1}
                        style={[
                          styles.highlightText,
                          { textAlign: locale.textAlignStart },
                        ]}>
                        {highlight}
                      </AppText>
                    </View>

                    <View
                      style={[
                        styles.expandRow,
                        { flexDirection: locale.rowDirection },
                      ]}>
                      <AppText
                        variant="caption"
                        weight="700"
                        style={{ color: masariColors.primary }}>
                        {isOpen
                          ? ar
                            ? TEAM_PAGE_COPY.hideBioAr
                            : TEAM_PAGE_COPY.hideBioEn
                          : ar
                            ? TEAM_PAGE_COPY.readBioAr
                            : TEAM_PAGE_COPY.readBioEn}
                      </AppText>
                      <View style={styles.chevronCircle}>
                        <Ionicons
                          name={isOpen ? 'chevron-up' : 'chevron-down'}
                          size={15}
                          color={masariColors.primary}
                        />
                      </View>
                    </View>

                    {isOpen ? (
                      <View style={styles.bioBox}>
                        <AppText
                          variant="caption"
                          weight="700"
                          style={[
                            styles.bioHeading,
                            { textAlign: locale.textAlignStart },
                          ]}>
                          {ar
                            ? TEAM_PAGE_COPY.readBioAr
                            : TEAM_PAGE_COPY.readBioEn}
                        </AppText>
                        <AppText
                          variant="bodySmall"
                          style={[
                            styles.bioText,
                            { textAlign: locale.textAlignStart },
                          ]}>
                          {shortBio}
                        </AppText>
                      </View>
                    ) : null}
                  </View>
                </Pressable>
              </View>
            );
          })}
        </View>

        <View style={styles.footerPill}>
          <Ionicons
            name="color-wand-outline"
            size={14}
            color={masariColors.textSecondary}
          />
          <AppText
            variant="caption"
            muted
            style={{ textAlign: 'center' }}>
            {ar
              ? TEAM_PAGE_COPY.portraitsNoteAr
              : TEAM_PAGE_COPY.portraitsNoteEn}
          </AppText>
        </View>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingBottom: 36,
  },
  body: {
    paddingHorizontal: 16,
    paddingTop: 12,
    gap: 20,
    maxWidth: 1220,
    width: '100%',
    alignSelf: 'center',
  },
  heroBanner: {
    backgroundColor: '#0E3A34',
    borderRadius: masariRadii.xl,
    borderWidth: 1,
    borderColor: '#1E5D53',
    padding: 22,
    gap: 12,
  },
  kickerRow: {
    alignItems: 'center',
    gap: 8,
  },
  goldBar: {
    width: 24,
    height: 2.5,
    borderRadius: 2,
    backgroundColor: '#D4A857',
  },
  kickerText: {
    color: '#EAD2A4',
    letterSpacing: 0.8,
    fontSize: 11,
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 26,
    lineHeight: 32,
  },
  heroSubtitle: {
    color: '#DCEBE7',
    lineHeight: 23,
  },
  pillarsRow: {
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  pillarPill: {
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.10)',
    borderWidth: 1,
    borderColor: 'rgba(234, 210, 164, 0.26)',
    borderRadius: masariRadii.pill,
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  pillarText: {
    color: '#F4F9F7',
    fontSize: 11.5,
  },
  heroActionsRow: {
    marginTop: 4,
  },
  grid: {
    flexWrap: 'wrap',
    marginHorizontal: -8,
    rowGap: 16,
  },
  cardWrap: {
    paddingHorizontal: 8,
  },
  colOne: {
    width: '100%',
  },
  colTwo: {
    width: '50%',
  },
  colThree: {
    width: '33.3333%',
  },
  card: {
    backgroundColor: masariColors.surface,
    borderRadius: masariRadii.xl,
    borderWidth: 1,
    borderColor: '#D7E3E0',
    overflow: 'hidden',
    flexGrow: 1,
  },
  cardActive: {
    borderColor: masariColors.primary,
  },
  cardAccentBar: {
    height: 4,
    backgroundColor: '#12695F',
  },
  portraitStage: {
    alignItems: 'center',
    gap: 14,
    padding: 16,
    backgroundColor: '#F2F7F5',
    borderBottomWidth: 1,
    borderBottomColor: '#E2ECE9',
  },
  avatarRing: {
    width: 92,
    height: 92,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    overflow: 'hidden',
    flexShrink: 0,
  },
  photo: {
    width: '100%',
    height: '100%',
  },
  headerMeta: {
    flex: 1,
    gap: 4,
  },
  topBadgesRow: {
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
    marginBottom: 2,
  },
  indexBadge: {
    backgroundColor: '#FAF3E3',
    borderWidth: 1,
    borderColor: '#E6CFA0',
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  indexBadgeText: {
    color: '#8C6223',
    fontSize: 11,
  },
  domainBadge: {
    backgroundColor: '#E4F0EC',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 2,
    maxWidth: '100%',
  },
  domainBadgeText: {
    color: '#12695F',
    fontSize: 11,
  },
  memberName: {
    color: '#132D30',
    fontSize: 16.5,
    lineHeight: 21,
  },
  roleTitle: {
    color: '#12695F',
    fontSize: 12.5,
  },
  cardContent: {
    padding: 16,
    gap: 10,
  },
  cardSummary: {
    color: '#2B4447',
    lineHeight: 21,
  },
  highlightRow: {
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FAF8F3',
    borderRadius: masariRadii.md,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: '#EFE6D5',
  },
  highlightText: {
    flex: 1,
    fontSize: 11.5,
    color: '#6A5638',
  },
  expandRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    marginTop: 2,
    borderTopWidth: 1,
    borderTopColor: '#E6EEEC',
  },
  chevronCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#E7F2EF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bioBox: {
    marginTop: 4,
    padding: 14,
    borderRadius: masariRadii.md,
    backgroundColor: '#F6FAF8',
    borderLeftWidth: 3,
    borderLeftColor: '#C6923A',
    gap: 6,
  },
  bioHeading: {
    color: '#8C6223',
    fontSize: 11.5,
  },
  bioText: {
    color: '#344E52',
    lineHeight: 21,
  },
  footerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: masariRadii.pill,
    backgroundColor: '#EDF3F1',
  },
});

