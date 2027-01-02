import { MasariLiveAudio } from '@/modules/masari-live-audio';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  AppHeader,
  AppText,
  PrimaryButton,
  SecondaryButton,
  TouchTarget,
} from '@/components/ui';
import { useAppLocale } from '@/hooks/useAppLocale';
import { useAuth } from '@/features/auth/context/AuthContext';
import GuidanceVoice from '@/features/guidance/GuidanceVoice';
import { replyLines } from '@/features/guidance/replyFormatting';
import GuidanceVisuals from '@/features/guidance/GuidanceVisuals';
import GuidanceFiles from '@/features/guidance/GuidanceFiles';
import GuidanceHistory from '@/features/guidance/GuidanceHistory';
import { useGuidanceThread } from '@/features/guidance/useGuidanceThread';
import {
  masariColors,
  masariLayout,
  masariRadii,
  resolveSansFontFamily,
} from '@/styles/tokens';

export default function GuidanceScreen(): React.JSX.Element | null {
  const { session } = useAuth();
  return session?.uid ? <CareerAssistantConversationScreen key={session.uid} /> : null;
}

function inferChatCareerFocus(turns: readonly { role: string; content: string }[]): string {
  const recentText = turns
    .slice(-4)
    .map((m) => m.content)
    .join(' ')
    .toLowerCase();
  const rules: readonly [RegExp, string][] = [
    [/\b(cybersecurity|cyber|phishing|soc|security)\b|سيبراني|أمن المعلومات/, 'Cybersecurity'],
    [/\b(bank|banking|finance|financial|audit|compliance|insurance|fab|mashreq|cbd|zurich)\b|مصرف|بنك|مالية|تأمين|امتثال/, 'Banking & Finance'],
    [/\b(retail|luxury|e-commerce|ecommerce|merchandising|fashion|marketing|brand|futtaim|chalhoub|landmark)\b|تجزئة|فاخرة|تجارة إلكترونية|تسويق/, 'Retail, Brand Marketing & E-Commerce'],
    [/\b(aviation|logistics|supply chain|cargo|freight|procurement|dnata|aramex|dhl|dp world)\b|طيران|لوجست|إمداد|شحن|مشتريات/, 'Logistics & Aviation Operations'],
    [/\b(hospitality|hotel|tourism|guest|real estate|property|events|emaar|aldar|jumeirah|rotana)\b|ضيافة|فنادق|سياحة|عقار|فعاليات/, 'Hospitality & Guest Operations'],
    [/\b(emiratisation|human resources|\bhr\b|talent|government relations|\bpro\b|office manager)\b|توطين|موارد بشرية|علاقات حكومية/, 'Human Resources & Office Operations'],
    [/\b(health|clinic|medical|hospital|patient|pharmacy|nursing)\b|صحة|عيادة|طبي|تمريض/, 'Health Data'],
    [/\b(robotics|iot|arduino|sensor|solar|clean energy)\b|روبوت|طاقة/, 'Robotics'],
    [/\b(data analyst|analytics|sql|spreadsheet|excel|bi)\b|تحليل بيانات|بيانات/, 'Data Analysis'],
    [/\b(ai|artificial intelligence|cloud|software|coding|web|python|g42|microsoft|accenture)\b|ذكاء اصطناعي|برمج|سحاب/, 'AI & Software'],
  ];
  for (const [pattern, track] of rules) {
    if (pattern.test(recentText)) return track;
  }
  return '';
}

function CareerAssistantConversationScreen(): React.JSX.Element {
  const { t } = useTranslation('common');
  const locale = useAppLocale();
  const router = useRouter();
  const params = useLocalSearchParams<{ mode?: string; prompt?: string }>();
  const rowDir = locale.rowDirection;
  const voiceAvailable = MasariLiveAudio.isAvailable();
  const chat = useGuidanceThread(locale.language, voiceAvailable && params.mode === 'voice');
  const assistantSending = chat.busy;
  const assistantError = chat.error;
  const lastFailedPrompt = chat.pendingText;
  const assistantTurns = [...(chat.thread?.messages ?? []), ...(lastFailedPrompt ? [{
    id: 'pending', role: 'user' as const, content: lastFailedPrompt, mode: 'text' as const,
  }] : [])];

  const [inputText, setInputText] = useState(params.prompt?.slice(0, 4000) ?? '');
  const [draftHeight, setDraftHeight] = useState(48);
  const [composerFocused, setComposerFocused] = useState(false);
  const [focusOnReturn, setFocusOnReturn] = useState(false);
  const [showResources, setShowResources] = useState(false);
  const [showAttachments, setShowAttachments] = useState(false);
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView> | null>(null);

  const suggestedPrompts = useMemo(
    () => [
      t('home.aiPromptInternships'),
      t('home.aiPromptCareerFit'),
      t('home.aiPromptImproveCv'),
      t('home.aiPromptSkills'),
      t('home.aiPromptExplore'),
    ],
    [t],
  );


  useEffect(() => {
    const timer = setTimeout(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    }, 80);
    return () => clearTimeout(timer);
  }, [assistantTurns.length, assistantSending]);

  const handleBack = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(app)');
    }
  }, [router]);

  const handleSend = () => {
    if (!inputText.trim() || assistantSending || !chat.thread) return;
    void chat.send(inputText.trim());
    setInputText('');
  };
  const handlePickPrompt = (content: string) => { void chat.send(content); };
  if (chat.panel === 'voice' && chat.thread) {
    const id = chat.thread.id;
    return <SafeAreaView edges={['top', 'bottom', 'left', 'right']} style={styles.safeArea}><GuidanceVoice threadId={id} language={locale.language}
      onExit={(typeMessage = false) => { setFocusOnReturn(typeMessage); chat.setPanel('chat'); void chat.open(id); }} /></SafeAreaView>;
  }

  return (
    <SafeAreaView
      edges={['top', 'bottom', 'left', 'right']}
      style={styles.safeArea}>
      <AppHeader
        title={t('home.aiGuideTitle')}
        subtitle={t('home.aiGuideBadge')}
        onBack={handleBack}
        backLabel={t('profile.backToHome')}
        rightAction={<SecondaryButton compact icon={chat.panel==='history'?'chatbubble-outline':'time-outline'} label={t(chat.panel==='history'?'home.guidanceChat':'home.guidanceHistory')} disabled={assistantSending} onPress={()=>{if(chat.panel==='history'){if(chat.thread)chat.setPanel('chat');else void chat.newChat();}else chat.showHistory();}}/>}
      />

      {chat.panel === 'history' ? <><GuidanceHistory language={locale.language} onDeleted={chat.deleted}
        onOpen={id => { setInputText(''); void chat.open(id); }} onNew={() => { setInputText(''); void chat.newChat(); }} />
        {assistantSending && <ActivityIndicator />}{!!assistantError && <AppText accessibilityRole="alert">{assistantError}</AppText>}</> : !chat.thread ? <View style={styles.scrollContent}>{assistantError ? <>
        <AppText accessibilityRole="alert">{assistantError}</AppText><SecondaryButton label={t('home.aiRetryAction')} onPress={chat.initialize} />
      </> : <ActivityIndicator />}</View> : <KeyboardAvoidingView
        style={styles.flexOne}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          ref={scrollRef}
          style={styles.flexOne}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}>
          {assistantTurns.length === 0 && !assistantSending ? (
            <View style={styles.welcomeWrap}>
              <View style={styles.welcomeCard}>
                <View style={[styles.welcomeHeader, { flexDirection: rowDir }]}>
                  <View style={styles.aiIconBadge}>
                    <Ionicons
                      name="sparkles"
                      size={20}
                      color={masariColors.primary}
                    />
                  </View>
                  <View style={styles.flexOne}>
                    <AppText
                      variant="subtitle"
                      weight="700"
                      style={[
                        styles.welcomeTitle,
                        { textAlign: locale.textAlignStart },
                      ]}>
                      {t('home.aiGuideTitle')}
                    </AppText>
                    <AppText
                      variant="bodySmall"
                      style={[
                        styles.welcomeBody,
                        { textAlign: locale.textAlignStart },
                      ]}>
                      {t('home.aiGuideSubtitle')}
                    </AppText>
                  </View>
                </View>
              </View>

              <View style={[styles.promptsGrid, { flexDirection: rowDir }]}>
                {suggestedPrompts.map((promptText) => (
                  <TouchTarget
                    key={promptText}
                    accessibilityRole="button"
                    accessibilityLabel={promptText}
                    onPress={() => handlePickPrompt(promptText)}
                    style={[styles.promptChip, { flexDirection: rowDir }]}>
                    <Ionicons
                      name="sparkles-outline"
                      size={13}
                      color={masariColors.primary}
                    />
                    <AppText
                      variant="caption"
                      weight="600"
                      style={styles.promptChipText}>
                      {promptText}
                    </AppText>
                  </TouchTarget>
                ))}
              </View>
            </View>
          ) : (
            assistantTurns.map((turn) => {
              const isUser = turn.role === 'user';
              const parsedLines = isUser ? [] : replyLines(turn.content);
              const inlineLinks = isUser
                ? []
                : Array.from(
                    new Map(
                      parsedLines
                        .flatMap((ln) => ln.links)
                        .map((lnk) => [lnk.url, lnk]),
                    ).values(),
                  ).slice(0, 4);

              return (
                <View
                  key={turn.id}
                  style={[
                    styles.messageBubble,
                    isUser
                      ? [
                          styles.userBubble,
                          locale.isRTL
                            ? styles.alignSelfStart
                            : styles.alignSelfEnd,
                        ]
                      : [
                          styles.assistantBubble,
                          locale.isRTL
                            ? styles.alignSelfEnd
                            : styles.alignSelfStart,
                        ],
                  ]}>
                  {!isUser ? (
                    <View
                      style={[
                        styles.assistantLabelRow,
                        { flexDirection: rowDir },
                      ]}>
                      <View style={styles.liveDot} />
                      <AppText
                        variant="caption"
                        weight="700"
                        style={styles.assistantLabelText}>
                        {locale.isRTL ? 'مستشارك المهني · مباشر' : 'Career Mentor · Live'}
                      </AppText>
                    </View>
                  ) : null}

                  {isUser ? (
                    <AppText selectable variant="bodySmall" style={styles.userText}>
                      {turn.content}
                    </AppText>
                  ) : (
                    parsedLines.map((line, index) => (
                      <AppText
                        key={index}
                        selectable
                        accessibilityRole={line.heading ? 'header' : undefined}
                        weight={line.heading ? '700' : '400'}
                        variant={line.heading ? 'subtitle' : 'bodySmall'}
                        style={[
                          styles.assistantText,
                          line.heading && styles.assistantHeading,
                          {
                            textAlign: line.rtl ? 'right' : 'left',
                            writingDirection: line.rtl ? 'rtl' : 'ltr',
                          },
                        ]}>
                        {line.bullet ? '•  ' : ''}
                        {line.body}
                      </AppText>
                    ))
                  )}

                  {inlineLinks.length > 0 ? (
                    <View style={[styles.inlineLinksRow, { flexDirection: rowDir }]}>
                      {inlineLinks.map((lnk) => (
                        <TouchTarget
                          key={lnk.url}
                          accessibilityRole="link"
                          accessibilityLabel={lnk.label}
                          onPress={() => void Linking.openURL(lnk.url)}
                          style={[styles.sourceChip, { flexDirection: rowDir }]}>
                          <Ionicons
                            name="open-outline"
                            size={13}
                            color={masariColors.primary}
                          />
                          <AppText
                            variant="caption"
                            weight="600"
                            numberOfLines={1}
                            style={styles.sourceChipText}>
                            {lnk.label}
                          </AppText>
                        </TouchTarget>
                      ))}
                    </View>
                  ) : null}
                </View>
              );
            })
          )}

          {!assistantSending && assistantTurns.some((m) => m.role !== 'user') ? (
            <View style={[styles.nextStepBar, { flexDirection: rowDir }]}>
              <PrimaryButton
                compact
                icon="briefcase-outline"
                label={
                  locale.isRTL
                    ? 'اعثر على تدريبي العملي'
                    : 'Find my internship'
                }
                onPress={() => {
                  const career = inferChatCareerFocus(assistantTurns);
                  router.push({
                    pathname: '/(app)/applications',
                    params: career ? { autoMatch: '1', career } : { autoMatch: '1' },
                  });
                }}
              />
              <SecondaryButton
                compact
                icon="ribbon-outline"
                label={
                  locale.isRTL
                    ? 'جرّب مهمة مهارة عملية'
                    : 'Practice skill task'
                }
                onPress={() => router.push('/(app)/skills-passport')}
              />
            </View>
          ) : null}
          {!assistantSending && <SecondaryButton compact icon="map-outline" label={locale.isRTL ? 'أدوات استكشاف المسار' : 'Career exploration tools'} onPress={() => setShowResources(v => !v)} />}
          {!assistantSending && showResources && <GuidanceVisuals threadId={chat.thread.id} language={locale.language} />}
          {assistantSending ? (
            <View
              style={[
                styles.thinkingCard,
                { flexDirection: rowDir },
                locale.isRTL ? styles.alignSelfEnd : styles.alignSelfStart,
              ]}>
              <ActivityIndicator size="small" color={masariColors.primary} />
              <AppText
                variant="caption"
                weight="600"
                style={styles.thinkingText}>
                {t('home.aiThinkingLabel')}
              </AppText>
            </View>
          ) : null}

          {assistantError ? (
            <View style={styles.errorCard}>
              <AppText
                variant="caption"
                style={[styles.errorText, { textAlign: locale.textAlignStart }]}>
                {assistantError}
              </AppText>
              {lastFailedPrompt ? (
                <SecondaryButton
                  label={t('home.aiRetryAction')}
                  icon="refresh-outline"
                  compact
                  onPress={() =>
                    void chat.send(lastFailedPrompt)
                  }
                />
              ) : null}
            </View>
          ) : null}
        </ScrollView>

        {showAttachments && <GuidanceFiles key={chat.thread.id} threadId={chat.thread.id} language={locale.language} />}
        <View style={[styles.composerBar, { flexDirection: rowDir }, composerFocused && styles.composerFocused]}>
          <TouchTarget accessibilityLabel={locale.isRTL ? 'المرفقات' : 'Attachments'}
            accessibilityState={{ expanded: showAttachments }} onPress={() => setShowAttachments(v => !v)}
            style={[styles.toolButton, showAttachments && styles.toolSelected]}>
            <Ionicons name={showAttachments ? 'close' : 'add'} size={23} color={masariColors.primary} />
          </TouchTarget>
          <TextInput
            autoFocus={focusOnReturn}
            accessibilityLabel={t('home.aiGuidePlaceholder')}
            onFocus={() => { setFocusOnReturn(false); setComposerFocused(true); }}
            onBlur={() => setComposerFocused(false)}
            onContentSizeChange={({ nativeEvent }) => setDraftHeight(Math.ceil(nativeEvent.contentSize.height))}
            underlineColorAndroid="transparent"
            value={inputText}
            onChangeText={setInputText}
            placeholder={t('home.aiGuidePlaceholder')}
            placeholderTextColor={masariColors.textSecondary}
            editable={!assistantSending}
            onSubmitEditing={handleSend}
            returnKeyType="send"
            multiline
            maxLength={4000}
            style={[
              styles.composerInput,
              {
                height: inputText ? Math.min(120, Math.max(48, draftHeight)) : 48,
                textAlign: locale.textAlignStart,
                writingDirection: locale.direction,
                fontFamily: resolveSansFontFamily('400', locale.isRTL),
              },
            ]}
          />
          <TouchTarget
            accessibilityLabel={!voiceAvailable || inputText.trim() ? t('home.aiAssistantSend') : t('home.guidanceVoice')}
            disabled={assistantSending || (!voiceAvailable && !inputText.trim())}
            onPress={!voiceAvailable || inputText.trim() ? handleSend : () => chat.setPanel('voice')}
            style={styles.sendBtn}>
            {assistantSending ? <ActivityIndicator size="small" color="white" /> : (
              <Ionicons name={!voiceAvailable || inputText.trim() ? 'arrow-up' : 'pulse'} size={24} color="white" />
            )}
          </TouchTarget>
        </View>
      </KeyboardAvoidingView>}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: masariColors.background,
  },
  flexOne: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: masariLayout.screenPaddingX,
    paddingVertical: 16,
    gap: 12,
  },
  welcomeWrap: {
    gap: 14,
  },
  welcomeCard: {
    backgroundColor: masariColors.surface,
    borderRadius: masariRadii.xl,
    borderWidth: 1,
    borderColor: masariColors.border,
    padding: 16,
  },
  welcomeHeader: {
    alignItems: 'flex-start',
    gap: 12,
  },
  aiIconBadge: {
    width: 40,
    height: 40,
    borderRadius: masariRadii.md,
    backgroundColor: masariColors.softSage,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  welcomeTitle: {
    fontSize: 17,
    lineHeight: 22,
    color: masariColors.textPrimary,
  },
  welcomeBody: {
    marginTop: 4,
    color: masariColors.textSecondary,
    lineHeight: 20,
  },
  promptsGrid: {
    flexWrap: 'wrap',
    gap: 8,
  },
  promptChip: {
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: masariRadii.pill,
    backgroundColor: masariColors.surface,
    borderWidth: 1,
    borderColor: masariColors.border,
  },
  promptChipText: {
    color: masariColors.textPrimary,
    fontSize: 12.5,
  },
  messageBubble: {
    maxWidth: '88%',
    borderRadius: masariRadii.lg,
    paddingHorizontal: 14,
    paddingVertical: 11,
    gap: 6,
  },
  userBubble: {
    backgroundColor: masariColors.primary,
  },
  assistantBubble: {
    backgroundColor: masariColors.surface,
    borderWidth: 1,
    borderColor: masariColors.border,
  },
  alignSelfEnd: {
    alignSelf: 'flex-end',
  },
  alignSelfStart: {
    alignSelf: 'flex-start',
  },
  assistantLabelRow: {
    alignItems: 'center',
    gap: 6,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: masariColors.success,
  },
  assistantLabelText: {
    color: masariColors.primary,
    fontSize: 11,
  },
  userText: {
    color: masariColors.white,
    lineHeight: 21,
  },
  assistantText: {
    color: masariColors.textPrimary,
    lineHeight: 21,
  },
  assistantHeading: {
    marginTop: 4,
  },
  inlineLinksRow: {
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 4,
  },
  nextStepBar: {
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    marginTop: 2,
  },
  sourceChip: {
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: masariRadii.pill,
    backgroundColor: masariColors.softSage,
  },
  sourceChipText: {
    color: masariColors.primary,
    fontSize: 11.5,
    maxWidth: 250,
  },
  thinkingCard: {
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: masariRadii.lg,
    backgroundColor: masariColors.softSage,
  },
  thinkingText: {
    color: masariColors.primary,
  },
  errorCard: {
    backgroundColor: masariColors.errorBg,
    borderRadius: masariRadii.md,
    padding: 12,
    gap: 8,
  },
  errorText: {
    color: masariColors.error,
  },
  composerBar: {
    marginHorizontal: masariLayout.screenPaddingX,
    marginVertical: 8,
    padding: 4,
    alignItems: 'center',
    backgroundColor: masariColors.surface,
    borderWidth: 1,
    borderColor: masariColors.borderStrong,
    borderRadius: 30,
  },
  composerFocused: { borderColor: '#82adff' },
  composerInput: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: 10,
    paddingVertical: 10,
    fontSize: 16,
    lineHeight: 22,
    color: masariColors.textPrimary,
    textAlignVertical: 'center',
  },
  toolButton: { borderRadius: masariRadii.pill, backgroundColor: masariColors.surfaceSubtle },
  toolSelected: { backgroundColor: masariColors.softSage },
  sendBtn: {
    borderRadius: masariRadii.pill,
    backgroundColor: '#3268c9',
  },
});
