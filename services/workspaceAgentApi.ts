import { apiClient } from '@/services/apiClient';
import type { TaskCategory } from '@/features/home/careerActivities';

export interface WorkplaceScenarioOption {
  readonly id: string;
  readonly label: string;
  readonly impact_summary: string;
  readonly trust_delta: string;
  readonly is_optimal: boolean;
}

export interface WorkplaceScenario {
  readonly scenario_id: string;
  readonly title: string;
  readonly track_label: string;
  readonly sender_name: string;
  readonly sender_role: string;
  readonly channel: string;
  readonly urgency: 'Normal' | 'High' | 'Critical';
  readonly situation_brief: string;
  readonly incoming_message: string;
  readonly skill_focus: string;
  readonly rubric: readonly string[];
  readonly options: readonly WorkplaceScenarioOption[];
  readonly generated_by?: string;
}

export interface WorkplaceEvaluationResult {
  readonly readiness_score: number;
  readonly verdict: 'excellent' | 'strong' | 'needs_refinement';
  readonly manager_feedback: string;
  readonly strengths: readonly string[];
  readonly improvement_tip: string;
  readonly model_reply: string;
  readonly criteria: readonly {
    readonly label: string;
    readonly met: boolean;
    readonly note: string;
  }[];
  readonly passport_updated?: boolean;
  readonly safety_blocked?: boolean;
}

export interface WorkspaceSprintPlan {
  readonly sprint_title: string;
  readonly standup_summary: string;
  readonly priority_tip: string;
  readonly tasks: readonly {
    readonly title: string;
    readonly category: TaskCategory;
    readonly estimated_minutes: number;
    readonly why_it_matters: string;
  }[];
}

export interface WorkspaceTaskCoaching {
  readonly objective: string;
  readonly steps: readonly string[];
  readonly deliverable_template: string;
  readonly quality_check: string;
}

export const workspaceAgentApi = {
  generateScenario: (params: {
    readonly track?: string;
    readonly difficulty?: string;
  }) =>
    apiClient.request<
      WorkplaceScenario,
      { action: 'generate_scenario'; track: string; difficulty: string }
    >('/api/v1/workspace/agent', {
      method: 'POST',
      body: {
        action: 'generate_scenario',
        track: params.track ?? '',
        difficulty: params.difficulty ?? 'intermediate',
      },
    }),

  evaluateResponse: (params: {
    readonly scenario_title: string;
    readonly incoming_message: string;
    readonly skill_focus: string;
    readonly selected_option_label: string;
    readonly selected_option_optimal: boolean;
    readonly written_response: string;
  }) =>
    apiClient.request<
      WorkplaceEvaluationResult,
      {
        action: 'evaluate_response';
        scenario_title: string;
        incoming_message: string;
        skill_focus: string;
        selected_option_label: string;
        selected_option_optimal: boolean;
        written_response: string;
      }
    >('/api/v1/workspace/agent', {
      method: 'POST',
      body: {
        action: 'evaluate_response',
        ...params,
      },
    }),

  planSprint: (params: {
    readonly track?: string;
    readonly focus_note?: string;
  }) =>
    apiClient.request<
      WorkspaceSprintPlan,
      { action: 'plan_sprint'; track: string; focus_note: string }
    >('/api/v1/workspace/agent', {
      method: 'POST',
      body: {
        action: 'plan_sprint',
        track: params.track ?? '',
        focus_note: params.focus_note ?? '',
      },
    }),

  coachTask: (params: {
    readonly task_title: string;
    readonly task_category: string;
    readonly track?: string;
  }) =>
    apiClient.request<
      WorkspaceTaskCoaching,
      {
        action: 'coach_task';
        task_title: string;
        task_category: string;
        track: string;
      }
    >('/api/v1/workspace/agent', {
      method: 'POST',
      body: {
        action: 'coach_task',
        task_title: params.task_title,
        task_category: params.task_category,
        track: params.track ?? '',
      },
    }),
};
