import {
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
  boolean,
} from "drizzle-orm/mysql-core";

export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// ===== MEMBERS TABLE =====
export const members = mysqlTable("members", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 200 }).notNull(),
  role: varchar("role", { length: 100 }),
  phone: varchar("phone", { length: 20 }),
  email: varchar("email", { length: 320 }),
  isActive: boolean("isActive").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Member = typeof members.$inferSelect;
export type InsertMember = typeof members.$inferInsert;

// ===== MEETINGS TABLE =====
export const meetings = mysqlTable("meetings", {
  id: int("id").autoincrement().primaryKey(),
  title: varchar("title", { length: 300 }).notNull(),
  type: mysqlEnum("type", ["عادي", "طارئ", "دوري", "استثنائي"]).default("عادي").notNull(),
  date: timestamp("date").notNull(),
  startTime: varchar("startTime", { length: 10 }),
  endTime: varchar("endTime", { length: 10 }),
  secretary: varchar("secretary", { length: 200 }),
  summary: text("summary"),
  status: mysqlEnum("status", ["مجدول", "جارٍ", "منتهٍ", "ملغى"]).default("مجدول").notNull(),
  createdBy: int("createdBy"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Meeting = typeof meetings.$inferSelect;
export type InsertMeeting = typeof meetings.$inferInsert;

// ===== ATTENDANCE TABLE =====
export const attendance = mysqlTable("attendance", {
  id: int("id").autoincrement().primaryKey(),
  meetingId: int("meetingId").notNull(),
  memberName: varchar("memberName", { length: 200 }).notNull(),
  status: mysqlEnum("status", ["حاضر", "معتذر", "غائب"]).default("حاضر").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Attendance = typeof attendance.$inferSelect;
export type InsertAttendance = typeof attendance.$inferInsert;

// ===== AGENDA ITEMS TABLE =====
export const agendaItems = mysqlTable("agenda_items", {
  id: int("id").autoincrement().primaryKey(),
  meetingId: int("meetingId").notNull(),
  title: varchar("title", { length: 500 }).notNull(),
  description: text("description"),
  order: int("order").default(1).notNull(),
  status: mysqlEnum("status", ["معلق", "مناقش", "مؤجل", "منتهٍ"]).default("معلق").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type AgendaItem = typeof agendaItems.$inferSelect;
export type InsertAgendaItem = typeof agendaItems.$inferInsert;

// ===== RECOMMENDATIONS TABLE =====
export const recommendations = mysqlTable("recommendations", {
  id: int("id").autoincrement().primaryKey(),
  meetingId: int("meetingId"),
  title: varchar("title", { length: 500 }).notNull(),
  description: text("description"),
  assignee: varchar("assignee", { length: 200 }),
  dueDate: timestamp("dueDate"),
  status: mysqlEnum("status", [
    "لم يبدأ",
    "جاري التنفيذ",
    "منجزة",
    "متأخرة",
    "في الانتظار",
    "ملغاة",
  ]).default("لم يبدأ").notNull(),
  waitingReason: mysqlEnum("waitingReason", [
    "بانتظار اعتماد",
    "بانتظار ميزانية",
    "بانتظار اعتماد مجلس الإدارة",
    "بانتظار جهة خارجية",
    "سبب آخر",
  ]),
  waitingReasonOther: text("waitingReasonOther"),
  // Journey stage: 1=فكرة 2=توصية 3=تكليف 4=تنفيذ 5=شاهد 6=إنجاز
  journeyStage: int("journeyStage").default(2).notNull(),
  createdBy: int("createdBy"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Recommendation = typeof recommendations.$inferSelect;
export type InsertRecommendation = typeof recommendations.$inferInsert;

// ===== EVIDENCES TABLE =====
export const evidences = mysqlTable("evidences", {
  id: int("id").autoincrement().primaryKey(),
  recommendationId: int("recommendationId").notNull(),
  type: mysqlEnum("type", ["صورة", "فيديو", "PDF", "Word", "رابط", "أخرى"]).notNull(),
  name: varchar("name", { length: 300 }).notNull(),
  url: text("url").notNull(),
  fileKey: varchar("fileKey", { length: 500 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Evidence = typeof evidences.$inferSelect;
export type InsertEvidence = typeof evidences.$inferInsert;

// ===== IDEAS (BANK) TABLE =====
export const ideas = mysqlTable("ideas", {
  id: int("id").autoincrement().primaryKey(),
  title: varchar("title", { length: 300 }).notNull(),
  description: text("description"),
  status: mysqlEnum("status", [
    "جديدة",
    "تحت الدراسة",
    "معتمدة",
    "مؤجلة",
    "مرفوضة",
  ]).default("جديدة").notNull(),
  convertedToRecommendationId: int("convertedToRecommendationId"),
  createdBy: int("createdBy"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Idea = typeof ideas.$inferSelect;
export type InsertIdea = typeof ideas.$inferInsert;

// ===== DHIKR TASKS TABLE =====
export const tasks = mysqlTable("tasks", {
  id: int("id").autoincrement().primaryKey(),
  title: varchar("title", { length: 500 }).notNull(),
  description: text("description"),
  assignee: mysqlEnum("assignee", [
    "عبدالله زاهر الشهري",
    "عبدالله ناصر الشهري",
    "أخرى",
  ]).notNull(),
  assigneeOther: varchar("assigneeOther", { length: 200 }),
  status: mysqlEnum("status", [
    "تم الإنجاز",
    "لم يتم",
    "جاري التنفيذ",
    "ملغاة",
  ]).default("لم يتم").notNull(),
  // Optional: linked recommendation
  recommendationId: int("recommendationId"),
  dueDate: timestamp("dueDate"),
  createdBy: int("createdBy"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Task = typeof tasks.$inferSelect;
export type InsertTask = typeof tasks.$inferInsert;

// ===== TASK EVIDENCES TABLE =====
export const taskEvidences = mysqlTable("task_evidences", {
  id: int("id").autoincrement().primaryKey(),
  taskId: int("taskId").notNull(),
  type: mysqlEnum("type", ["صورة", "فيديو", "PDF", "Word", "رابط", "أخرى"]).notNull(),
  name: varchar("name", { length: 300 }).notNull(),
  url: text("url").notNull(),
  fileKey: varchar("fileKey", { length: 500 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type TaskEvidence = typeof taskEvidences.$inferSelect;
export type InsertTaskEvidence = typeof taskEvidences.$inferInsert;
