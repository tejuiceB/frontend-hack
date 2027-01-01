import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Platform, StyleSheet, TextInput, View } from 'react-native';

import {
  AppText,
  PrimaryButton,
  ScreenContainer,
  SecondaryButton,
  StatusBadge,
} from '@/components/ui';
import { useAuth } from '@/features';
import { SkillsPassport } from '@/features/learning/SkillsPassport';
import { useAppLocale } from '@/hooks/useAppLocale';
import { apiClient } from '@/services/apiClient';
import { masariColors, masariRadii, masariShadows } from '@/styles/tokens';

type RecommendedTask = {
  task_id: string;
  skill_name: string;
  estimated_minutes: number;
  title: string;
  prompt: string;
  criteria: readonly { id: string; label: string }[];
};

type TaskEvalResult = {
  verdict: 'met' | 'revise' | 'cannot_review';
  feedback: string;
  passport_updated: boolean;
  verification_badge: string | null;
  criteria_results: readonly { id: string; label: string; status: string }[];
};

function PracticalSkillTaskCard({
  owner,
  onPassportUpdated,
}: {
  owner: string;
  onPassportUpdated: () => void;
}) {
  const locale = useAppLocale();
  const qc = useQueryClient();
  const [submission, setSubmission] = useState('');
  const [attachedFileName, setAttachedFileName] = useState<string | null>(null);
  const [result, setResult] = useState<TaskEvalResult | null>(null);

  const taskQuery = useQuery({
    queryKey: ['recommended-skill-task', owner, locale.language],
    queryFn: () =>
      apiClient.request<RecommendedTask>('/api/v1/skills-tasks/recommended', {
        appLanguage: locale.language,
      }),
    enabled: !!owner,
  });

  const evalMutation = useMutation({
    mutationFn: (overrideText?: string) =>
      apiClient.request<
        TaskEvalResult,
        { task_id?: string; submission: string }
      >('/api/v1/skills-tasks/evaluate', {
        method: 'POST',
        appLanguage: locale.language,
        body: {
          task_id: taskQuery.data?.task_id,
          submission: (overrideText ?? submission).trim(),
        },
      }),
    onSuccess: async (res) => {
      setResult(res);
      await qc.invalidateQueries({ queryKey: ['agent-activity-panel', owner] });
      if (res.verdict === 'met') {
        onPassportUpdated();
      }
    },
  });

  const handleAttachFile = async () => {
    try {
      const picked = await DocumentPicker.getDocumentAsync({
        type: ['text/*', 'application/json', '*/*'],
        copyToCacheDirectory: true,
      });
      if (picked.canceled || !picked.assets?.length) return;
      const asset = picked.assets[0]!;
      setAttachedFileName(asset.name || 'submission.txt');
      if (typeof asset.size === 'number' && asset.size === 0) {
        setSubmission('');
        evalMutation.mutate('');
        return;
      }
      let fileText = '';
      if (Platform.OS === 'web' && asset.file) {
        fileText = await asset.file.text();
      } else if (asset.uri) {
        fileText = await FileSystem.readAsStringAsync(asset.uri).catch(() => '');
      }
      const cleaned = fileText.trim();
      setSubmission(cleaned);
      if (!cleaned) {
        evalMutation.mutate('');
      }
    } catch {
      evalMutation.mutate('');
    }
  };

  const task = taskQuery.data;
  if (!task) return null;

  const metCount =
    result?.criteria_results.filter((c) => c.status === 'met').length ?? 0;

  return (
    <View style={[styles.card, masariShadows.card]}>
      <View style={styles.headerBlock}>
        <StatusBadge
          tone="violet"
          label={task.skill_name}
          style={styles.selfStart}
        />
        <AppText
          variant="subtitle"
          weight="700"
          style={{ textAlign: locale.textAlignStart }}>
          {locale.isRTL
            ? `مهمة عملية (${task.estimated_minutes} د): ${task.title}`
            : `Practical Task (${task.estimated_minutes}m): ${task.title}`}
        </AppText>
      </View>
      <AppText variant="bodySmall" style={{ textAlign: locale.textAlignStart }}>
        {task.prompt}
      </AppText>
      {attachedFileName ? (
        <StatusBadge
          tone="neutral"
          icon="document-attach-outline"
          label={
            locale.isRTL
              ? `الملف المرفق: ${attachedFileName}`
              : `Attached file: ${attachedFileName}`
          }
          style={styles.selfStart}
        />
      ) : null}
      <TextInput
        value={submission}
        onChangeText={(txt) => {
          setSubmission(txt);
          if (result) setResult(null);
        }}
        multiline
        placeholder={
          locale.isRTL
            ? 'اكتب إجابتك هنا (4–6 جمل تغطي المعايير الثلاثة)...'
            : 'Write your 4–6 sentence solution covering all 3 criteria...'
        }
        placeholderTextColor={masariColors.textSecondary}
        style={[styles.input, { textAlign: locale.textAlignStart }]}
      />
      <View style={[styles.buttonRow, { flexDirection: locale.rowDirection }]}>
        <PrimaryButton
          icon="sparkles-outline"
          loading={evalMutation.isPending}
          disabled={evalMutation.isPending}
          label={
            locale.isRTL
              ? 'مراجعة بالذكاء الاصطناعي وتحديث الجواز'
              : 'Review with AI & Update Passport'
          }
          onPress={() => evalMutation.mutate(undefined)}
          style={styles.flexBtn}
        />
        <SecondaryButton
          compact
          icon="attach-outline"
          disabled={evalMutation.isPending}
          label={locale.isRTL ? 'إرفاق ملف' : 'Attach File'}
          onPress={() => {
            void handleAttachFile();
          }}
        />
      </View>
      {result ? (
        <View
          style={[
            styles.resultBox,
            result.verdict === 'met' ? styles.resultBoxSuccess : styles.resultBoxWarn,
          ]}>
          <View style={[styles.resultHeader, { flexDirection: locale.rowDirection }]}>
            <StatusBadge
              tone={
                result.verdict === 'met'
                  ? 'success'
                  : result.verdict === 'revise'
                    ? 'warning'
                    : 'error'
              }
              label={
                result.verdict === 'met'
                  ? locale.isRTL
                    ? 'Reviewed by AI · استوفت المعايير الثلاثة'
                    : 'Reviewed by AI · All 3 Criteria Met'
                  : result.verdict === 'revise'
                    ? locale.isRTL
                      ? `يحتاج لمراجعة (${metCount}/3 معايير مكتملة) · لم يُضف للجواز`
                      : `Needs Revision (${metCount}/3 Criteria Met) · Not Added to Passport`
                    : locale.isRTL
                      ? 'تعذّرت المراجعة · لم يُضف للجواز'
                      : 'Cannot Review Work · Not Added to Passport'
              }
            />
          </View>
          <AppText variant="caption" weight="600" style={{ textAlign: locale.textAlignStart }}>
            {result.feedback}
          </AppText>
          {result.criteria_results.length > 0 ? (
            <View style={styles.criteriaList}>
              {result.criteria_results.map((cr) => {
                const isMet = cr.status === 'met';
                const isCannot = cr.status === 'cannot_review';
                return (
                  <View
                    key={cr.id}
                    style={[styles.criterionRow, { flexDirection: locale.rowDirection }]}>
                    <Ionicons
                      name={
                        isMet
                          ? 'checkmark-circle'
                          : isCannot
                            ? 'remove-circle-outline'
                            : 'alert-circle'
                      }
                      size={17}
                      color={
                        isMet
                          ? masariColors.success
                          : isCannot
                            ? masariColors.textSecondary
                            : masariColors.warning
                      }
                    />
                    <AppText
                      variant="caption"
                      style={[styles.flexText, { textAlign: locale.textAlignStart }]}>
                      {cr.label}
                    </AppText>
                  </View>
                );
              })}
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

export default function SkillsPassportScreen() {
  const { session } = useAuth();
  const router = useRouter();
  const { journeyId } = useLocalSearchParams<{ journeyId?: string }>();
  const [refreshTick, setRefreshTick] = useState(0);
  return (
    <ScreenContainer scrollable contentStyle={{ maxWidth: 700, width: '100%', alignSelf: 'center', gap: 16 }}>
      {session?.uid ? (
        <>
          <PracticalSkillTaskCard
            owner={session.uid}
            onPassportUpdated={() => setRefreshTick((n) => n + 1)}
          />
          <SkillsPassport
            key={`${session.uid}:${journeyId ?? ''}:${refreshTick}`}
            owner={session.uid}
            journeyId={journeyId}
            onBack={() => router.back()}
          />
        </>
      ) : null}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: masariColors.surface,
    borderRadius: masariRadii.lg,
    borderWidth: 1,
    borderColor: masariColors.border,
    padding: 16,
    gap: 10,
  },
  headerBlock: { gap: 8 },
  selfStart: { alignSelf: 'flex-start' },
  input: {
    minHeight: 100,
    borderWidth: 1,
    borderColor: masariColors.borderStrong,
    borderRadius: masariRadii.md,
    backgroundColor: masariColors.background,
    padding: 10,
    color: masariColors.textPrimary,
    textAlignVertical: 'top',
  },
  resultBox: {
    padding: 12,
    borderRadius: masariRadii.md,
    borderWidth: 1,
    gap: 8,
  },
  resultBoxSuccess: {
    backgroundColor: masariColors.softSage,
    borderColor: masariColors.primary,
  },
  resultBoxWarn: {
    backgroundColor: '#FFF9EB',
    borderColor: masariColors.warning,
  },
  resultHeader: {
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  buttonRow: {
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  flexBtn: {
    flex: 1,
    minWidth: 200,
  },
  criteriaList: {
    borderTopWidth: 1,
    borderTopColor: masariColors.border,
    paddingTop: 8,
    gap: 6,
  },
  criterionRow: {
    alignItems: 'flex-start',
    gap: 8,
  },
  flexText: {
    flex: 1,
  },
});
