export type AdminDashboardSection =
  | 'overview'
  | 'users'
  | 'courses'
  | 'analytics'
  | 'ai_agents';

export type AdminUserStatus = 'active' | 'onboarding' | 'inactive';

export type AdminCourseStatus = 'active' | 'paused' | 'draft' | 'archived';

export type AdminAgentStatus = 'healthy' | 'degraded' | 'offline';

export interface AdminOverviewStats {
  readonly totalRegisteredUsers: number | null;
  readonly activeUsers7d: number | null;
  readonly onboardingCompletionRate: number | null;
  readonly totalCourses: number | null;
  readonly activeEnrollments: number | null;
  readonly lessonsCompleted7d: number | null;
  readonly aiRequestsToday: number | null;
  readonly averageResponseTimeMs: number | null;
}

export interface AdminActivityEvent {
  readonly id: string;
  readonly title: string;
  readonly subtitle: string;
  readonly timestampLabel: string;
  readonly category: 'user' | 'course' | 'ai' | 'system';
}

export interface AdminOverviewData {
  readonly stats: AdminOverviewStats;
  readonly recentActivity: readonly AdminActivityEvent[];
}

export interface AdminUserRecord {
  readonly id: string;
  readonly fullName: string;
  readonly email: string | null;
  readonly emirate: string | null;
  readonly educationLevel: string | null;
  readonly targetCareer: string | null;
  readonly status: AdminUserStatus | null;
  readonly enrolledCoursesCount: number | null;
  readonly completedLessonsCount: number | null;
  readonly skillsCount: number | null;
  readonly profileCompleteness: number | null;
  readonly joinedDate: string | null;
  readonly lastActiveLabel: string | null;
}

export interface AdminCourseRecord {
  readonly id: string;
  readonly title: string;
  readonly category: string | null;
  readonly level: 'beginner' | 'intermediate' | 'advanced' | null;
  readonly status: AdminCourseStatus | null;
  readonly enrolledStudents: number | null;
  readonly activeThisWeek: number | null;
  readonly completionRate: number | null;
  readonly totalModules: number | null;
  readonly totalLessons: number | null;
  readonly averageStudyHoursPerWeek: number | null;
}

export interface AdminChartPoint {
  readonly label: string;
  readonly value: number | null;
  readonly secondaryLabel?: string | null;
}

export interface AdminCohortMetric {
  readonly id: string;
  readonly title: string;
  readonly valueLabel: string | null;
  readonly percentage: number | null;
  readonly tone: 'primary' | 'violet' | 'success' | 'warning';
}

export interface AdminAnalyticsData {
  readonly weeklyActiveLearners: readonly AdminChartPoint[];
  readonly careerTrackDistribution: readonly AdminChartPoint[];
  readonly engagementMetrics: readonly AdminCohortMetric[];
  readonly averageSessionMinutes: number | null;
  readonly weeklyRetentionRate: number | null;
  readonly interviewCompletionRate: number | null;
}

export interface AdminAiAgentRecord {
  readonly id: string;
  readonly name: string;
  readonly domain: string;
  readonly status: AdminAgentStatus | null;
  readonly requests24h: number | null;
  readonly successRate: number | null;
  readonly avgLatencyMs: number | null;
  readonly activeSessions: number | null;
}

export interface AdminAgentLogEntry {
  readonly id: string;
  readonly agentName: string;
  readonly summary: string;
  readonly status: 'success' | 'warning' | 'error' | null;
  readonly latencyMs: number | null;
  readonly timestampLabel: string;
}

export interface AdminAiMonitoringData {
  readonly agents: readonly AdminAiAgentRecord[];
  readonly recentLogs: readonly AdminAgentLogEntry[];
}

export interface AdminDashboardPreviewBundle {
  readonly overview: AdminOverviewData;
  readonly users: readonly AdminUserRecord[];
  readonly courses: readonly AdminCourseRecord[];
  readonly analytics: AdminAnalyticsData;
  readonly aiMonitoring: AdminAiMonitoringData;
}

export interface AdminDirectoryControls {
  readonly query: string;
  readonly filter: string;
  readonly onQuery: (query: string) => void;
  readonly onFilter: (filter: string) => void;
  readonly total: number;
  readonly allTotal: number;
  readonly pending?: boolean;
}
