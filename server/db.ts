import { and, desc, eq, like, or, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  InsertUser,
  agendaItems,
  attendance,
  evidences,
  ideas,
  meetings,
  members,
  recommendations,
  taskEvidences,
  tasks,
  users,
  type InsertAgendaItem,
  type InsertAttendance,
  type InsertEvidence,
  type InsertIdea,
  type InsertMeeting,
  type InsertMember,
  type InsertRecommendation,
  type InsertTask,
  type InsertTaskEvidence,
} from "../drizzle/schema";
import { ENV } from "./_core/env";
import { calculateDashboardWorkMetrics } from "./dashboardMetrics";

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

// ===== USERS =====
export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await getDb();
  if (!db) return;
  try {
    const values: InsertUser = { openId: user.openId };
    const updateSet: Record<string, unknown> = {};
    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];
    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };
    textFields.forEach(assignNullable);
    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = "admin";
      updateSet.role = "admin";
    }
    if (!values.lastSignedIn) values.lastSignedIn = new Date();
    if (Object.keys(updateSet).length === 0) updateSet.lastSignedIn = new Date();
    await db.insert(users).values(values).onDuplicateKeyUpdate({ set: updateSet });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

// ===== MEMBERS =====
export async function getMembers() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(members).where(eq(members.isActive, true)).orderBy(members.name);
}

export async function createMember(data: InsertMember) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  const result = await db.insert(members).values(data);
  return result;
}

export async function updateMember(id: number, data: Partial<InsertMember>) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  return db.update(members).set(data).where(eq(members.id, id));
}

export async function deleteMember(id: number) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  return db.update(members).set({ isActive: false }).where(eq(members.id, id));
}

// ===== MEETINGS =====
export async function getMeetings(limit = 50, offset = 0) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(meetings).orderBy(desc(meetings.date)).limit(limit).offset(offset);
}

export async function getMeetingById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(meetings).where(eq(meetings.id, id)).limit(1);
  return result[0];
}

export async function createMeeting(data: InsertMeeting) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  const result = await db.insert(meetings).values(data);
  // result[0] is ResultSetHeader in mysql2 which has insertId
  return result[0] as unknown as { insertId: number };
}

export async function updateMeeting(id: number, data: Partial<InsertMeeting>) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  return db.update(meetings).set(data).where(eq(meetings.id, id));
}

export async function deleteMeeting(id: number) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  // Delete related records first
  await db.delete(attendance).where(eq(attendance.meetingId, id));
  await db.delete(agendaItems).where(eq(agendaItems.meetingId, id));
  return db.delete(meetings).where(eq(meetings.id, id));
}

// ===== ATTENDANCE =====
export async function getAttendanceByMeeting(meetingId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(attendance).where(eq(attendance.meetingId, meetingId));
}

export async function upsertAttendance(meetingId: number, attendees: InsertAttendance[]) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  // Delete existing and re-insert
  await db.delete(attendance).where(eq(attendance.meetingId, meetingId));
  if (attendees.length > 0) {
    await db.insert(attendance).values(attendees);
  }
}

// ===== AGENDA ITEMS =====
export async function getAgendaByMeeting(meetingId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(agendaItems).where(eq(agendaItems.meetingId, meetingId)).orderBy(agendaItems.order);
}

export async function createAgendaItem(data: InsertAgendaItem) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  return db.insert(agendaItems).values(data);
}

export async function updateAgendaItem(id: number, data: Partial<InsertAgendaItem>) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  return db.update(agendaItems).set(data).where(eq(agendaItems.id, id));
}

export async function deleteAgendaItem(id: number) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  return db.delete(agendaItems).where(eq(agendaItems.id, id));
}

// ===== RECOMMENDATIONS =====
export async function getRecommendations(filters?: { meetingId?: number; assignee?: string; status?: string }) {
  const db = await getDb();
  if (!db) return [];
  const conditions = [];
  if (filters?.meetingId) conditions.push(eq(recommendations.meetingId, filters.meetingId));
  if (filters?.assignee) conditions.push(eq(recommendations.assignee, filters.assignee));
  if (filters?.status) conditions.push(eq(recommendations.status, filters.status as any));
  const query = db.select().from(recommendations).orderBy(desc(recommendations.createdAt));
  if (conditions.length > 0) {
    return query.where(and(...conditions));
  }
  return query;
}

export async function getRecommendationById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(recommendations).where(eq(recommendations.id, id)).limit(1);
  return result[0];
}

export async function createRecommendation(data: InsertRecommendation) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  return db.insert(recommendations).values(data);
}

export async function updateRecommendation(id: number, data: Partial<InsertRecommendation>) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  return db.update(recommendations).set(data).where(eq(recommendations.id, id));
}

export async function deleteRecommendation(id: number) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  // Delete evidences first
  await db.delete(evidences).where(eq(evidences.recommendationId, id));
  return db.delete(recommendations).where(eq(recommendations.id, id));
}

export async function findSimilarRecommendations(title: string, excludeId?: number) {
  const db = await getDb();
  if (!db) return [];
  const words = title.split(" ").filter((w) => w.length > 2);
  if (words.length === 0) return [];
  const searchWord = words[0];
  const results = await db
    .select()
    .from(recommendations)
    .where(like(recommendations.title, `%${searchWord}%`))
    .limit(5);
  return excludeId ? results.filter((r) => r.id !== excludeId) : results;
}

// ===== EVIDENCES =====
export async function getEvidencesByRecommendation(recommendationId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(evidences).where(eq(evidences.recommendationId, recommendationId));
}

export async function createEvidence(data: InsertEvidence) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  return db.insert(evidences).values(data);
}

export async function deleteEvidence(id: number) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  return db.delete(evidences).where(eq(evidences.id, id));
}

// ===== IDEAS =====
export async function getIdeas() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(ideas).orderBy(desc(ideas.createdAt));
}

export async function createIdea(data: InsertIdea) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  return db.insert(ideas).values(data);
}

export async function updateIdea(id: number, data: Partial<InsertIdea>) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  return db.update(ideas).set(data).where(eq(ideas.id, id));
}

export async function deleteIdea(id: number) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  return db.delete(ideas).where(eq(ideas.id, id));
}

// ===== DASHBOARD STATS =====
export async function getDashboardStats() {
  const db = await getDb();
  if (!db) {
    return {
      totalMeetings: 0,
      totalRecommendations: 0,
      doneRecommendations: 0,
      inProgressRecommendations: 0,
      lateRecommendations: 0,
      cancelledRecommendations: 0,
      waitingRecommendations: 0,
      totalEvidences: 0,
      achievementRate: 0,
      doneTasks: 0,
      inProgressTasks: 0,
      totalTasks: 0,
      totalWorkItems: 0,
      totalInProgress: 0,
      totalDone: 0,
    };
  }

  const [meetingsCount] = await db.select({ count: sql<number>`count(*)` }).from(meetings);
  const [recsCount] = await db.select({ count: sql<number>`count(*)` }).from(recommendations);
  const [doneCount] = await db
    .select({ count: sql<number>`count(*)` })
    .from(recommendations)
    .where(eq(recommendations.status, "منجزة"));
  const [inProgressCount] = await db
    .select({ count: sql<number>`count(*)` })
    .from(recommendations)
    .where(eq(recommendations.status, "جاري التنفيذ"));
  const [lateCount] = await db
    .select({ count: sql<number>`count(*)` })
    .from(recommendations)
    .where(eq(recommendations.status, "متأخرة"));
  const [cancelledCount] = await db
    .select({ count: sql<number>`count(*)` })
    .from(recommendations)
    .where(eq(recommendations.status, "ملغاة"));
  const [waitingCount] = await db
    .select({ count: sql<number>`count(*)` })
    .from(recommendations)
    .where(eq(recommendations.status, "في الانتظار"));
  const [evidencesCount] = await db.select({ count: sql<number>`count(*)` }).from(evidences);
  // Task evidences count
  const [taskEvidencesCount] = await db.select({ count: sql<number>`count(*)` }).from(taskEvidences);
  // Done tasks count
  const [doneTasksCount] = await db
    .select({ count: sql<number>`count(*)` })
    .from(tasks)
    .where(eq(tasks.status, "تم الإنجاز"));
  const [tasksCount] = await db.select({ count: sql<number>`count(*)` }).from(tasks);
  const [inProgressTasksCount] = await db
    .select({ count: sql<number>`count(*)` })
    .from(tasks)
    .where(eq(tasks.status, "جاري التنفيذ"));

  const total = Number(recsCount?.count ?? 0);
  const done = Number(doneCount?.count ?? 0);
  const doneTasksNum = Number(doneTasksCount?.count ?? 0);
  const totalTasksNum = Number(tasksCount?.count ?? 0);
  const inProgressTasksNum = Number(inProgressTasksCount?.count ?? 0);
  const inProgressRecommendationsNum = Number(inProgressCount?.count ?? 0);
  const workMetrics = calculateDashboardWorkMetrics({
    totalRecommendations: total,
    doneRecommendations: done,
    totalTasks: totalTasksNum,
    doneTasks: doneTasksNum,
    inProgressRecommendations: inProgressRecommendationsNum,
    inProgressTasks: inProgressTasksNum,
  });

  return {
    totalMeetings: Number(meetingsCount?.count ?? 0),
    totalRecommendations: total,
    doneRecommendations: done,
    inProgressRecommendations: inProgressRecommendationsNum,
    inProgressTasks: inProgressTasksNum,
    totalTasks: totalTasksNum,
    totalInProgress: workMetrics.totalInProgress,
    lateRecommendations: Number(lateCount?.count ?? 0),
    cancelledRecommendations: Number(cancelledCount?.count ?? 0),
    waitingRecommendations: Number(waitingCount?.count ?? 0),
    totalEvidences: Number(evidencesCount?.count ?? 0) + Number(taskEvidencesCount?.count ?? 0),
    achievementRate: workMetrics.achievementRate,
    doneTasks: doneTasksNum,
    totalDone: workMetrics.totalDone,
    totalWorkItems: workMetrics.totalWorkItems,
  };
}

// ===== SEARCH =====
export async function searchAll(query: string) {
  const db = await getDb();
  if (!db) return { meetings: [], recommendations: [], ideas: [] };
  const pattern = `%${query}%`;
  const [meetingsResult, recsResult, ideasResult] = await Promise.all([
    db
      .select()
      .from(meetings)
      .where(or(like(meetings.title, pattern), like(meetings.summary, pattern)))
      .limit(10),
    db
      .select()
      .from(recommendations)
      .where(or(like(recommendations.title, pattern), like(recommendations.description, pattern)))
      .limit(10),
    db
      .select()
      .from(ideas)
      .where(or(like(ideas.title, pattern), like(ideas.description, pattern)))
      .limit(10),
  ]);
  return { meetings: meetingsResult, recommendations: recsResult, ideas: ideasResult };
}

// ===== MONTHLY STATS =====
export async function getMonthlyStats() {
  const db = await getDb();
  if (!db) return [];
  const result = await db.execute(sql`
    SELECT 
      DATE_FORMAT(createdAt, '%Y-%m') as month,
      COUNT(*) as total,
      SUM(CASE WHEN status = 'منجزة' THEN 1 ELSE 0 END) as done
    FROM recommendations
    GROUP BY DATE_FORMAT(createdAt, '%Y-%m')
    ORDER BY month DESC
    LIMIT 12
  `);
  return (result[0] as unknown) as Array<{ month: string; total: number; done: number }>;
}

// ===== DHIKR TASKS =====
export async function getTasks(filters?: { status?: string; assignee?: string }) {
  const db = await getDb();
  if (!db) return [];
  const conditions = [];
  if (filters?.status) conditions.push(eq(tasks.status, filters.status as any));
  if (filters?.assignee) conditions.push(eq(tasks.assignee, filters.assignee as any));
  const query = db.select().from(tasks).orderBy(desc(tasks.createdAt));
  if (conditions.length > 0) return query.where(and(...conditions));
  return query;
}

export async function getTaskById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(tasks).where(eq(tasks.id, id)).limit(1);
  return result[0];
}

export async function createTask(data: InsertTask) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  const result = await db.insert(tasks).values(data);
  // mysql2 returns ResultSetHeader at index 0; expose the id consistently to callers.
  return result[0] as unknown as { insertId: number };
}

export async function updateTask(id: number, data: Partial<InsertTask>) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  return db.update(tasks).set(data).where(eq(tasks.id, id));
}

export async function deleteTask(id: number) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.delete(taskEvidences).where(eq(taskEvidences.taskId, id));
  return db.delete(tasks).where(eq(tasks.id, id));
}

// ===== TASK EVIDENCES =====
export async function getTaskEvidences(taskId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(taskEvidences).where(eq(taskEvidences.taskId, taskId));
}

export async function createTaskEvidence(data: InsertTaskEvidence) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  return db.insert(taskEvidences).values(data);
}

export async function deleteTaskEvidence(id: number) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  return db.delete(taskEvidences).where(eq(taskEvidences.id, id));
}

// ===== ACHIEVEMENTS (tasks done + recommendations done) =====
export async function getAchievements(limit = 10) {
  const db = await getDb();
  if (!db) return { tasks: [], recommendations: [] };
  const [doneTasks, doneRecs] = await Promise.all([
    db.select().from(tasks).where(eq(tasks.status, "تم الإنجاز")).orderBy(desc(tasks.updatedAt)).limit(limit),
    db.select().from(recommendations).where(eq(recommendations.status, "منجزة")).orderBy(desc(recommendations.updatedAt)).limit(limit),
  ]);
  return { tasks: doneTasks, recommendations: doneRecs };
}

// ===== DELETE ALL =====
export async function deleteAllMeetings() {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.delete(attendance);
  await db.delete(agendaItems);
  return db.delete(meetings);
}

export async function deleteAllRecommendations() {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.delete(evidences);
  return db.delete(recommendations);
}

export async function deleteAllIdeas() {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  return db.delete(ideas);
}

export async function deleteAllTasks() {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.delete(taskEvidences);
  return db.delete(tasks);
}

export async function deleteAttendanceRecord(id: number) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  return db.delete(attendance).where(eq(attendance.id, id));
}
