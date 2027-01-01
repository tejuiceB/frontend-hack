import { apiClient } from '@/services/apiClient';

export type ParentConsentStatus =
  | 'not_requested'
  | 'pending'
  | 'approved'
  | 'declined'
  | 'revoked';

export type StudentConsentStatus = {
  readonly student_age: number | null;
  readonly student_consent: boolean;
  readonly consent_status: ParentConsentStatus;
  readonly adult_monitoring_enabled: boolean;
  readonly parent_approval_required: boolean;
  readonly access_allowed: boolean;
};

export type ParentApplicationReplySummary = {
  readonly type: string;
  readonly status: string;
  readonly summary: string;
  readonly requested?: readonly string[];
};

export type ParentApplicationApprovalItem = {
  readonly app_id: string;
  readonly opportunity_title: string;
  readonly organization: string;
  readonly recipient: string;
  readonly subject: string;
  readonly body: string;
  readonly cv_text: string;
  readonly facts_used?: readonly string[];
  readonly fingerprint: string;
  readonly status: string;
  readonly pipeline_stage?:
    | 'drafted'
    | 'student_approved'
    | 'parent_approved'
    | 'sent'
    | 'declined'
    | 'replied';
  readonly student_approved: boolean;
  readonly parent_approved: boolean;
  readonly parent_approval_required: boolean;
  readonly last_reply?: ParentApplicationReplySummary | null;
  readonly parent_notes?: readonly GuardianPortalItem[];
  readonly updated_at: string;
};

export type GuardianPortalSettings = {
  readonly max_commute_minutes: number;
  readonly work_mode_preference: 'any' | 'onsite_nearby' | 'hybrid_remote';
  readonly preferred_emirate: string;
  readonly career_guidance_note: string;
  readonly notify_on_deadlines: boolean;
  readonly notify_on_application_drafts: boolean;
  readonly notify_on_skill_verifications: boolean;
  readonly notify_on_safety_blocks: boolean;
  readonly updated_at?: string | null;
};

export type GuardianPortalItemKind =
  | 'study_goal'
  | 'recommended_opportunity'
  | 'skill_endorsement'
  | 'application_note';

export type GuardianPortalItem = {
  readonly item_id: string;
  readonly student_uid: string;
  readonly kind: GuardianPortalItemKind;
  readonly title: string;
  readonly subtitle: string;
  readonly note: string;
  readonly target_id: string;
  readonly done: boolean;
  readonly created_at: string;
  readonly updated_at: string;
};

export type ParentConsentAudit = {
  readonly student_consent: boolean;
  readonly student_consent_at: string | null;
  readonly guardian_consent_at: string | null;
  readonly guardian_phone_masked: string;
  readonly guardian_name: string | null;
  readonly guardian_relationship_attested: boolean;
  readonly monitoring_mode: 'under_18_mandatory_approval' | 'adult_view_only';
  readonly updated_at: string | null;
};

export type ParentReadinessBreakdown = {
  readonly profile_completion_pct: number;
  readonly cv_ready: boolean;
  readonly verified_skills_count: number;
  readonly self_reported_skills_count: number;
  readonly roadmap_active: boolean;
  readonly completed_lessons_count: number;
  readonly due_reviews_count: number;
  readonly pending_parent_approvals_count: number;
};

export type ParentRoadmapSummary = {
  readonly track_title: string;
  readonly completed_steps: number;
  readonly total_steps: number;
  readonly progress_pct: number;
  readonly replan_count: number;
  readonly max_replans: number;
  readonly milestones: readonly {
    readonly id: string;
    readonly title: string;
    readonly done: boolean;
    readonly detail?: string;
  }[];
};

export type ParentTaskItem = {
  readonly id: string;
  readonly title: string;
  readonly done: boolean;
  readonly category?: string;
  readonly detail?: string;
  readonly badge?: string;
};

export type ParentPassportSkillItem = {
  readonly skill_id: string;
  readonly name: string;
  readonly category?: string;
  readonly proficiency_level: string;
  readonly evidence_count: number;
  readonly reviewed_by_ai: boolean;
  readonly verification_label?: string;
  readonly last_assessed_at?: string | null;
  readonly evidence_items?: readonly {
    readonly title: string;
    readonly issuer: string;
    readonly completion_date: string;
    readonly description: string;
  }[];
};

export type ParentDeadlineItem = {
  readonly id: string;
  readonly title: string;
  readonly organization: string;
  readonly deadline: string;
  readonly days_remaining?: number | null;
  readonly emirate?: string;
  readonly commute_minutes?: number | null;
  readonly min_age?: number | null;
  readonly age_eligible?: boolean;
  readonly is_sample_data?: boolean;
  readonly source_kind?: 'saved' | 'matched';
  readonly recommended_by_parent?: boolean;
};

export type ParentRecentActivityItem = {
  readonly id: string;
  readonly agent: string;
  readonly action: string;
  readonly reason: string;
  readonly status: string;
  readonly blocked_reason?: string | null;
  readonly time?: string | null;
};

export type ParentStudent = {
  readonly student_uid: string;
  readonly student_name: string;
  readonly student_age?: number | null;
  readonly is_minor?: boolean;
  readonly monitoring_mode?: 'under_18_mandatory_approval' | 'adult_view_only';
  readonly consent_status: ParentConsentStatus;
  readonly adult_monitoring_enabled: boolean;
  readonly access_allowed: boolean;
  readonly consent_audit?: ParentConsentAudit;
  readonly student?: {
    readonly full_name: string;
    readonly age: number | null;
    readonly education_level: string;
    readonly institution: string;
    readonly emirate?: string;
    readonly last_active_at?: string | null;
    readonly career_goal?: string;
    readonly career_interests: readonly string[];
    readonly preferred_roles: readonly string[];
    readonly onboarding_completed: boolean;
    readonly profile_completion_pct?: number;
    readonly learning_paths_count?: number;
    readonly saved_opportunities_count?: number;
    readonly applications_count?: number;
    readonly guardian_settings?: GuardianPortalSettings;
    readonly parent_goals?: readonly GuardianPortalItem[];
    readonly recommended_opportunities?: readonly GuardianPortalItem[];
    readonly guardian_endorsements?: readonly GuardianPortalItem[];
    readonly readiness_breakdown?: ParentReadinessBreakdown;
    readonly roadmap_summary?: ParentRoadmapSummary;
    readonly tasks?: readonly ParentTaskItem[];
    readonly passport_skills?: readonly ParentPassportSkillItem[];
    readonly upcoming_deadlines?: readonly ParentDeadlineItem[];
    readonly application_approvals?: readonly ParentApplicationApprovalItem[];
    readonly recent_activities?: readonly ParentRecentActivityItem[];
  };
};

export const consentApi = {
  status: () =>
    apiClient.request<StudentConsentStatus>('/api/v1/consent/status'),

  updateStudentConsent: (student_consent: boolean, age?: number) =>
    apiClient.request<
      StudentConsentStatus,
      { student_consent: boolean; age?: number }
    >('/api/v1/consent/student', {
      method: 'PUT',
      body: age !== undefined ? { student_consent, age } : { student_consent },
    }),

  createInvitation: (adult_monitoring_enabled = false) =>
    apiClient.request<
      { invite_code: string; expires_at: string; consent_status: 'pending' },
      { adult_monitoring_enabled: boolean }
    >('/api/v1/consent/parent-invitations', {
      method: 'POST',
      body: { adult_monitoring_enabled },
    }),

  disableAdultMonitoring: () =>
    apiClient.request<StudentConsentStatus>(
      '/api/v1/consent/parent-monitoring',
      { method: 'DELETE' },
    ),

  claimInvitation: (invite_code: string, idToken: string) =>
    apiClient.request<
      {
        student_uid: string;
        student_name: string;
        consent_status: ParentConsentStatus;
      },
      { invite_code: string }
    >('/api/v1/parent/invitations/claim', {
      method: 'POST',
      skipAuth: true,
      headers: { Authorization: `Bearer ${idToken}` },
      body: { invite_code },
    }),

  decide: (
    student_uid: string,
    approved: boolean,
    guardian_relationship_attested: boolean,
    idToken: string,
  ) =>
    apiClient.request<
      { student_name: string; consent_status: ParentConsentStatus },
      { approved: boolean; guardian_relationship_attested: boolean }
    >(`/api/v1/parent/students/${encodeURIComponent(student_uid)}/consent`, {
      method: 'POST',
      skipAuth: true,
      headers: { Authorization: `Bearer ${idToken}` },
      body: { approved, guardian_relationship_attested },
    }),

  revokeConsent: (student_uid: string, idToken: string) =>
    apiClient.request<{
      student_name: string;
      consent_status: ParentConsentStatus;
    }>(`/api/v1/parent/students/${encodeURIComponent(student_uid)}/revoke`, {
      method: 'POST',
      skipAuth: true,
      headers: { Authorization: `Bearer ${idToken}` },
    }),

  parentStudents: (idToken: string) =>
    apiClient.request<{ students: readonly ParentStudent[] }>(
      '/api/v1/parent/students',
      {
        skipAuth: true,
        headers: { Authorization: `Bearer ${idToken}` },
      },
    ),

  decideApplication: (
    app_id: string,
    approved: boolean,
    seen_fingerprint: string,
    idToken: string,
  ) =>
    apiClient.request<
      ParentApplicationApprovalItem,
      { approved: boolean; seen_fingerprint: string }
    >(`/api/v1/parent/applications/${encodeURIComponent(app_id)}/decide`, {
      method: 'POST',
      skipAuth: true,
      headers: { Authorization: `Bearer ${idToken}` },
      body: { approved, seen_fingerprint },
    }),

  webDemoParentStudents: () =>
    apiClient.request<{ students: readonly ParentStudent[] }>(
      '/api/v1/parent/web-demo/students',
    ),

  setWebDemoParentMode: (under_18_mode: boolean) =>
    apiClient.request<
      { students: readonly ParentStudent[]; student_age: number },
      { under_18_mode: boolean }
    >('/api/v1/parent/web-demo/mode', {
      method: 'POST',
      body: { under_18_mode },
    }),

  webDemoDecideApplication: (
    app_id: string,
    approved: boolean,
    seen_fingerprint: string,
  ) =>
    apiClient.request<
      ParentApplicationApprovalItem,
      { approved: boolean; seen_fingerprint: string }
    >(
      `/api/v1/parent/web-demo/applications/${encodeURIComponent(app_id)}/decide`,
      {
        method: 'POST',
        body: { approved, seen_fingerprint },
      },
    ),

  updatePortalSettings: (
    student_uid: string,
    patch: Partial<GuardianPortalSettings>,
    idToken: string,
  ) =>
    apiClient.request<
      { settings: GuardianPortalSettings; students: readonly ParentStudent[] },
      Partial<GuardianPortalSettings>
    >(`/api/v1/parent/students/${encodeURIComponent(student_uid)}/settings`, {
      method: 'PUT',
      skipAuth: true,
      headers: { Authorization: `Bearer ${idToken}` },
      body: patch,
    }),

  webDemoUpdatePortalSettings: (patch: Partial<GuardianPortalSettings>) =>
    apiClient.request<
      { settings: GuardianPortalSettings; students: readonly ParentStudent[] },
      Partial<GuardianPortalSettings>
    >('/api/v1/parent/web-demo/settings', {
      method: 'PUT',
      body: patch,
    }),

  addPortalItem: (
    student_uid: string,
    payload: {
      kind: GuardianPortalItemKind;
      title: string;
      subtitle?: string;
      note?: string;
      target_id?: string;
    },
    idToken: string,
  ) =>
    apiClient.request<
      { item: GuardianPortalItem; students: readonly ParentStudent[] },
      typeof payload
    >(`/api/v1/parent/students/${encodeURIComponent(student_uid)}/items`, {
      method: 'POST',
      skipAuth: true,
      headers: { Authorization: `Bearer ${idToken}` },
      body: payload,
    }),

  webDemoAddPortalItem: (payload: {
    kind: GuardianPortalItemKind;
    title: string;
    subtitle?: string;
    note?: string;
    target_id?: string;
  }) =>
    apiClient.request<
      { item: GuardianPortalItem; students: readonly ParentStudent[] },
      typeof payload
    >('/api/v1/parent/web-demo/items', {
      method: 'POST',
      body: payload,
    }),

  patchPortalItem: (
    student_uid: string,
    item_id: string,
    patch: { done?: boolean; delete?: boolean },
    idToken: string,
  ) =>
    apiClient.request<
      { item: unknown; students: readonly ParentStudent[] },
      typeof patch
    >(
      `/api/v1/parent/students/${encodeURIComponent(student_uid)}/items/${encodeURIComponent(item_id)}`,
      {
        method: 'PATCH',
        skipAuth: true,
        headers: { Authorization: `Bearer ${idToken}` },
        body: patch,
      },
    ),

  webDemoPatchPortalItem: (
    item_id: string,
    patch: { done?: boolean; delete?: boolean },
  ) =>
    apiClient.request<
      { item: unknown; students: readonly ParentStudent[] },
      typeof patch
    >(`/api/v1/parent/web-demo/items/${encodeURIComponent(item_id)}`, {
      method: 'PATCH',
      body: patch,
    }),
};
