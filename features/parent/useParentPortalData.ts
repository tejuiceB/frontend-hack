import { Ionicons } from '@expo/vector-icons';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter, type Href } from 'expo-router';
import { useState } from 'react';
import { Platform } from 'react-native';

import { useAuth } from '@/features';
import { useParentSessionStore } from '@/features/parent/parentSessionStore';
import { useAppLocale } from '@/hooks/useAppLocale';
import {
  consentApi,
  type GuardianPortalItemKind,
  type GuardianPortalSettings,
  type ParentStudent,
} from '@/services/consentApi';
import { signOutParentPhone } from '@/services/parentPhoneAuth';

export type ParentScreenKey =
  | 'overview'
  | 'learning'
  | 'career'
  | 'applications'
  | 'skills'
  | 'activity'
  | 'controls';

export interface ParentNavItemDef {
  readonly key: ParentScreenKey;
  readonly route: string;
  readonly webPath: string;
  readonly icon: keyof typeof Ionicons.glyphMap;
  readonly titleEn: string;
  readonly titleAr: string;
  readonly descEn: string;
  readonly descAr: string;
  readonly group: 'primary' | 'insights' | 'governance';
}

export const PARENT_NAV_ITEMS: readonly ParentNavItemDef[] = [
  {
    key: 'overview',
    route: '/(parent)/dashboard',
    webPath: '/dashboard',
    icon: 'grid-outline',
    titleEn: 'Overview',
    titleAr: 'نظرة عامة',
    descEn: 'Executive summary, KPIs & urgent items',
    descAr: 'ملخص شامل ومؤشرات الأداء والمهام العاجلة',
    group: 'primary',
  },
  {
    key: 'learning',
    route: '/(parent)/parent-learning',
    webPath: '/parent-learning',
    icon: 'book-outline',
    titleEn: 'Learning & Study Plan',
    titleAr: 'التعلّم وخطة الدراسة',
    descEn: 'Weekly tasks, lessons & assign study goals',
    descAr: 'المهام الأسبوعية والدروس وتعيين أهداف دراسية',
    group: 'primary',
  },
  {
    key: 'career',
    route: '/(parent)/parent-career',
    webPath: '/parent-career',
    icon: 'compass-outline',
    titleEn: 'Career & Opportunities',
    titleAr: 'المسار والفرص المهنية',
    descEn: 'Roadmap, deadlines, commute & shortlist roles',
    descAr: 'خارطة الطريق والمواعيد والتنقل وترشيح الفرص',
    group: 'primary',
  },
  {
    key: 'applications',
    route: '/(parent)/parent-applications',
    webPath: '/parent-applications',
    icon: 'document-text-outline',
    titleEn: 'Applications & CV',
    titleAr: 'طلبات التقديم والسيرة',
    descEn: '2-step sign-off, 1-page CV & revision notes',
    descAr: 'اعتماد الطلبات ومعاينة السيرة وملاحظات المراجعة',
    group: 'primary',
  },
  {
    key: 'skills',
    route: '/(parent)/parent-skills',
    webPath: '/parent-skills',
    icon: 'ribbon-outline',
    titleEn: 'Skills & Endorsements',
    titleAr: 'جواز المهارات والتزكيات',
    descEn: 'AI-reviewed evidence & guardian endorsements',
    descAr: 'مهارات موثّقة بالذكاء الاصطناعي وتزكية ولي الأمر',
    group: 'insights',
  },
  {
    key: 'activity',
    route: '/(parent)/parent-activity',
    webPath: '/parent-activity',
    icon: 'pulse-outline',
    titleEn: 'AI Activity & Alerts',
    titleAr: 'نشاط الذكاء والتنبيهات',
    descEn: 'PII-safe AI timeline & guardian alerts',
    descAr: 'سجل النشاط الآمن والتنبيهات المهمة',
    group: 'insights',
  },
  {
    key: 'controls',
    route: '/(parent)/parent-controls',
    webPath: '/parent-controls',
    icon: 'shield-checkmark-outline',
    titleEn: 'Guardian Controls',
    titleAr: 'صلاحيات وإعدادات الوصي',
    descEn: 'Safety rules, alert settings, link & consent',
    descAr: 'ضوابط التنقل والتنبيهات وربط الطلاب والموافقة',
    group: 'governance',
  },
];

export function useParentPortalData() {
  const locale = useAppLocale();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { session } = useAuth();

  const isWebJudgeDemo =
    Platform.OS === 'web' && session?.providerId === 'anonymous';

  const idToken = useParentSessionStore((s) => s.idToken);
  const storedStudents = useParentSessionStore((s) => s.students);
  const selectedStudentIndex = useParentSessionStore(
    (s) => s.selectedStudentIndex,
  );
  const setSelectedStudentIndex = useParentSessionStore(
    (s) => s.setSelectedStudentIndex,
  );
  const setStudents = useParentSessionStore((s) => s.setStudents);
  const setPendingClaim = useParentSessionStore((s) => s.setPendingClaim);
  const clearParentSession = useParentSessionStore((s) => s.clearParentSession);

  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const queryKey = [
    'parent-portal-dashboard',
    isWebJudgeDemo ? `web-demo:${session?.uid ?? ''}` : idToken,
  ] as const;

  const dashboardQuery = useQuery({
    queryKey,
    queryFn: async () => {
      const res = isWebJudgeDemo
        ? await consentApi.webDemoParentStudents()
        : await consentApi.parentStudents(idToken);
      if (!isWebJudgeDemo) {
        setStudents(res.students);
      }
      return res;
    },
    enabled: isWebJudgeDemo || Boolean(idToken),
    staleTime: 25_000,
  });

  const students = dashboardQuery.data?.students ?? storedStudents;
  const activeStudent: ParentStudent | null =
    students[selectedStudentIndex] ?? students[0] ?? null;

  const isMinorMode = Boolean(
    activeStudent?.monitoring_mode === 'under_18_mandatory_approval' ||
      activeStudent?.is_minor,
  );

  const applyStudentsCache = (nextStudents: readonly ParentStudent[]) => {
    if (!isWebJudgeDemo) {
      setStudents(nextStudents);
    }
    queryClient.setQueryData(queryKey, { students: nextStudents });
  };

  const toggleWebJudgeMode = async (under18: boolean) => {
    if (!isWebJudgeDemo) return;
    setBusy(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await consentApi.setWebDemoParentMode(under18);
      applyStudentsCache(res.students);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error && err.message ? err.message : 'Mode switch failed.',
      );
    } finally {
      setBusy(false);
    }
  };

  const decideApplication = async (
    appId: string,
    approved: boolean,
    fp: string,
  ) => {
    setBusy(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      if (isWebJudgeDemo) {
        await consentApi.webDemoDecideApplication(appId, approved, fp);
      } else {
        await consentApi.decideApplication(appId, approved, fp, idToken);
      }
      await dashboardQuery.refetch();
      setSuccessMsg(
        approved
          ? locale.isRTL
            ? 'تم اعتماد طلب التقديم بنجاح.'
            : 'Application approved for sending.'
          : locale.isRTL
            ? 'تم رفض مسودة التقديم وإشعار الطالب.'
            : 'Application draft declined.',
      );
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error && err.message
          ? err.message
          : locale.isRTL
            ? 'تعذّر حفظ قرار مسودة التقديم.'
            : 'Could not save application decision.',
      );
    } finally {
      setBusy(false);
    }
  };

  const saveSettings = async (patch: Partial<GuardianPortalSettings>) => {
    if (!activeStudent) return false;
    setBusy(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = isWebJudgeDemo
        ? await consentApi.webDemoUpdatePortalSettings(patch)
        : await consentApi.updatePortalSettings(
            activeStudent.student_uid,
            patch,
            idToken,
          );
      applyStudentsCache(res.students);
      setSuccessMsg(
        locale.isRTL
          ? 'تم حفظ إعدادات وضوابط ولي الأمر.'
          : 'Guardian preferences & guardrails saved.',
      );
      return true;
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error && err.message
          ? err.message
          : locale.isRTL
            ? 'تعذّر حفظ الإعدادات.'
            : 'Could not save settings.',
      );
      return false;
    } finally {
      setBusy(false);
    }
  };

  const addItem = async (payload: {
    kind: GuardianPortalItemKind;
    title: string;
    subtitle?: string;
    note?: string;
    target_id?: string;
  }) => {
    if (!activeStudent) return false;
    setBusy(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = isWebJudgeDemo
        ? await consentApi.webDemoAddPortalItem(payload)
        : await consentApi.addPortalItem(
            activeStudent.student_uid,
            payload,
            idToken,
          );
      applyStudentsCache(res.students);
      setSuccessMsg(
        locale.isRTL ? 'تم الحفظ وإرساله إلى مساحة الطالب.' : 'Saved and shared with student workspace.',
      );
      return true;
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error && err.message
          ? err.message
          : locale.isRTL
            ? 'تعذّر تنفيذ الإجراء.'
            : 'Could not save guardian action.',
      );
      return false;
    } finally {
      setBusy(false);
    }
  };

  const patchItem = async (
    itemId: string,
    patch: { done?: boolean; delete?: boolean },
  ) => {
    if (!activeStudent) return false;
    setBusy(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = isWebJudgeDemo
        ? await consentApi.webDemoPatchPortalItem(itemId, patch)
        : await consentApi.patchPortalItem(
            activeStudent.student_uid,
            itemId,
            patch,
            idToken,
          );
      applyStudentsCache(res.students);
      return true;
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error && err.message
          ? err.message
          : locale.isRTL
            ? 'تعذّر التحديث.'
            : 'Could not update item.',
      );
      return false;
    } finally {
      setBusy(false);
    }
  };

  const pauseOrRestoreConsent = async (restore: boolean) => {
    if (!activeStudent || isWebJudgeDemo || !idToken) return;
    setBusy(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      if (restore) {
        await consentApi.decide(activeStudent.student_uid, true, true, idToken);
      } else {
        await consentApi.revokeConsent(activeStudent.student_uid, idToken);
      }
      await dashboardQuery.refetch();
      setSuccessMsg(
        restore
          ? locale.isRTL
            ? 'تمت إعادة تفعيل موافقة ولي الأمر.'
            : 'Guardian consent restored.'
          : locale.isRTL
            ? 'تم إيقاف موافقة ولي الأمر مؤقتاً.'
            : 'Guardian consent paused.',
      );
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error && err.message
          ? err.message
          : locale.isRTL
            ? 'تعذّر تحديث حالة الموافقة.'
            : 'Could not update guardian consent status.',
      );
    } finally {
      setBusy(false);
    }
  };

  const claimAnotherStudent = async (codeRaw: string) => {
    if (!idToken || !codeRaw.trim()) return false;
    setBusy(true);
    setErrorMsg(null);
    try {
      const code = codeRaw.trim().toUpperCase();
      const claimed = await consentApi.claimInvitation(code, idToken);
      setPendingClaim({
        studentUid: claimed.student_uid,
        studentName: claimed.student_name,
        inviteCode: code,
        consentStatus: claimed.consent_status,
      });
      router.replace('/(parent)/consent' as Href);
      return true;
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error && err.message
          ? err.message
          : locale.isRTL
            ? 'تعذّر ربط رمز الدعوة.'
            : 'Could not claim invitation code.',
      );
      return false;
    } finally {
      setBusy(false);
    }
  };

  const exitParentPortal = () => {
    if (isWebJudgeDemo) {
      router.replace('/(app)');
      return;
    }
    clearParentSession();
    router.replace(session?.uid ? '/(app)' : '/(auth)/login');
  };

  const fullPhoneSignOut = async () => {
    await signOutParentPhone().catch(() => undefined);
    clearParentSession();
    router.replace(session?.uid ? '/(app)' : '/(auth)/login');
  };

  return {
    isWebJudgeDemo,
    isAuthenticatedParent: isWebJudgeDemo || Boolean(idToken),
    idToken,
    isLoading: dashboardQuery.isPending && storedStudents.length === 0,
    refetch: dashboardQuery.refetch,
    students,
    activeStudent,
    selectedStudentIndex,
    setSelectedStudentIndex,
    isMinorMode,
    busy,
    errorMsg,
    successMsg,
    clearFeedback: () => {
      setErrorMsg(null);
      setSuccessMsg(null);
    },
    setPendingClaim,
    toggleWebJudgeMode,
    decideApplication,
    saveSettings,
    addItem,
    patchItem,
    pauseOrRestoreConsent,
    claimAnotherStudent,
    exitParentPortal,
    fullPhoneSignOut,
  };
}
