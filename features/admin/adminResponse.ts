import { z } from 'zod';

const count = z.number().int().nonnegative();
const metric = z.number().nonnegative().nullable();
const text = z.string().nullable();
const stats = z.object({ totalRegisteredUsers: metric, activeUsers7d: metric, onboardingCompletionRate: metric, totalCourses: metric, activeEnrollments: metric, lessonsCompleted7d: metric, aiRequestsToday: metric, averageResponseTimeMs: metric });
const event = z.object({ id: z.string(), title: z.string(), subtitle: z.string(), timestampLabel: z.string(), category: z.enum(['user','course','ai','system']) });
const point = z.object({ label: z.string(), value: metric, secondaryLabel: text.optional() });
const benchmark = z.object({ id: z.string(), title: z.string(), valueLabel: text, percentage: metric, tone: z.enum(['primary','violet','success','warning']) });
const agent = z.object({ id: z.string(), name: z.string(), domain: z.string(), status: z.enum(['healthy','degraded','offline']).nullable(), requests24h: metric, successRate: metric, avgLatencyMs: metric, activeSessions: metric });
const log = z.object({ id: z.string(), agentName: z.string(), summary: z.string(), status: z.enum(['success','warning','error']).nullable(), latencyMs: metric, timestampLabel: z.string() });
export const reportResponse = z.object({
  overview: z.object({ stats, recentActivity: z.array(event) }),
  analytics: z.object({ weeklyActiveLearners: z.array(point), careerTrackDistribution: z.array(point), engagementMetrics: z.array(benchmark), averageSessionMinutes: metric, weeklyRetentionRate: metric, interviewCompletionRate: metric }),
  aiMonitoring: z.object({ agents: z.array(agent), recentLogs: z.array(log) }),
});
const user = z.object({ id: z.string(), fullName: z.string(), email: text, emirate: text, educationLevel: text, targetCareer: text, status: z.enum(['active','onboarding','inactive']).nullable(), enrolledCoursesCount: metric, completedLessonsCount: metric, skillsCount: metric, profileCompleteness: metric, joinedDate: text, lastActiveLabel: text });
const course = z.object({ id: z.string(), title: z.string(), category: text, level: z.enum(['beginner','intermediate','advanced']).nullable(), status: z.enum(['active','paused','draft','archived']).nullable(), enrolledStudents: metric, activeThisWeek: metric, completionRate: metric, totalModules: metric, totalLessons: metric, averageStudyHoursPerWeek: metric });
export const usersResponse = z.object({ items: z.array(user), total: count, allTotal: count });
export const coursesResponse = z.object({ items: z.array(course), total: count, allTotal: count });
