import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import {
  createAgendaItem,
  createEvidence,
  createIdea,
  createMeeting,
  createMember,
  createRecommendation,
  createTask,
  createTaskEvidence,
  deleteAgendaItem,
  deleteAllIdeas,
  deleteAllMeetings,
  deleteAllRecommendations,
  deleteAllTasks,
  deleteAttendanceRecord,
  deleteEvidence,
  deleteIdea,
  deleteMeeting,
  deleteMember,
  deleteRecommendation,
  deleteTask,
  deleteTaskEvidence,
  findSimilarRecommendations,
  getAchievements,
  getTaskById,
  getTaskEvidences,
  getTasks,
  updateTask,
  getAgendaByMeeting,
  getAttendanceByMeeting,
  getDashboardStats,
  getEvidencesByRecommendation,
  getIdeas,
  getMeetingById,
  getMeetings,
  getMembers,
  getMonthlyStats,
  getRecommendationById,
  getRecommendations,
  searchAll,
  updateAgendaItem,
  updateIdea,
  updateMeeting,
  updateMember,
  updateRecommendation,
  upsertAttendance,
} from "./db";
import { storagePut } from "./storage";

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),

  // ===== DASHBOARD =====
  dashboard: router({
    stats: publicProcedure.query(async () => {
      return getDashboardStats();
    }),
    monthlyStats: publicProcedure.query(async () => {
      return getMonthlyStats();
    }),
    recentAchievements: publicProcedure.query(async () => {
      const recs = await getRecommendations({ status: "منجزة" });
      return recs.slice(0, 6);
    }),
  }),

  // ===== MEMBERS =====
  members: router({
    list: publicProcedure.query(async () => {
      return getMembers();
    }),
    create: protectedProcedure
      .input(
        z.object({
          name: z.string().min(1),
          role: z.string().optional(),
          phone: z.string().optional(),
          email: z.string().email().optional().or(z.literal("")),
        })
      )
      .mutation(async ({ input }) => {
        return createMember({ ...input, email: input.email || undefined });
      }),
    update: protectedProcedure
      .input(
        z.object({
          id: z.number(),
          name: z.string().min(1).optional(),
          role: z.string().optional(),
          phone: z.string().optional(),
          email: z.string().optional(),
        })
      )
      .mutation(async ({ input }) => {
        const { id, ...data } = input;
        return updateMember(id, data);
      }),
    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        return deleteMember(input.id);
      }),
  }),

  // ===== MEETINGS =====
  meetings: router({
    list: publicProcedure
      .input(z.object({ limit: z.number().optional(), offset: z.number().optional() }).optional())
      .query(async ({ input }) => {
        return getMeetings(input?.limit ?? 50, input?.offset ?? 0);
      }),
    byId: publicProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        const meeting = await getMeetingById(input.id);
        if (!meeting) throw new TRPCError({ code: "NOT_FOUND" });
        const [attendanceList, agendaList, recsList] = await Promise.all([
          getAttendanceByMeeting(input.id),
          getAgendaByMeeting(input.id),
          getRecommendations({ meetingId: input.id }),
        ]);
        return { meeting, attendance: attendanceList, agenda: agendaList, recommendations: recsList };
      }),
    create: protectedProcedure
      .input(
        z.object({
          title: z.string().min(1),
          type: z.enum(["عادي", "طارئ", "دوري", "استثنائي"]).optional(),
          date: z.string(),
          startTime: z.string().optional(),
          endTime: z.string().optional(),
          secretary: z.string().optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const result = await createMeeting({
          ...input,
          date: new Date(input.date),
          createdBy: ctx.user.id,
        });
        return { insertId: result.insertId };
      }),
    update: protectedProcedure
      .input(
        z.object({
          id: z.number(),
          title: z.string().optional(),
          type: z.enum(["عادي", "طارئ", "دوري", "استثنائي"]).optional(),
          date: z.string().optional(),
          startTime: z.string().optional(),
          endTime: z.string().optional(),
          secretary: z.string().optional(),
          summary: z.string().optional(),
          status: z.enum(["مجدول", "جارٍ", "منتهٍ", "ملغى"]).optional(),
        })
      )
      .mutation(async ({ input }) => {
        const { id, date, ...rest } = input;
        return updateMeeting(id, {
          ...rest,
          ...(date ? { date: new Date(date) } : {}),
        });
      }),
    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        return deleteMeeting(input.id);
      }),
    saveAttendance: protectedProcedure
      .input(
        z.object({
          meetingId: z.number(),
          attendees: z.array(
            z.object({
              memberName: z.string(),
              status: z.enum(["حاضر", "معتذر", "غائب"]),
            })
          ),
        })
      )
      .mutation(async ({ input }) => {
        return upsertAttendance(
          input.meetingId,
          input.attendees.map((a) => ({ ...a, meetingId: input.meetingId }))
        );
      }),
    addAttendee: protectedProcedure
      .input(z.object({
        meetingId: z.number(),
        memberName: z.string().min(1),
        status: z.enum(["حاضر", "معتذر", "غائب"]),
      }))
      .mutation(async ({ input }) => {
        const db = await (await import("./db")).getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
        const { attendance } = await import("../drizzle/schema");
        return db.insert(attendance).values({ meetingId: input.meetingId, memberName: input.memberName, status: input.status });
      }),
    updateAttendee: protectedProcedure
      .input(z.object({
        id: z.number(),
        memberName: z.string().optional(),
        status: z.enum(["حاضر", "معتذر", "غائب"]).optional(),
      }))
      .mutation(async ({ input }) => {
        const db = await (await import("./db")).getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
        const { attendance } = await import("../drizzle/schema");
        const { eq } = await import("drizzle-orm");
        const { id, ...data } = input;
        return db.update(attendance).set(data).where(eq(attendance.id, id));
      }),
    deleteAttendee: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => deleteAttendanceRecord(input.id)),
  }),

  // ===== AGENDA =====
  agenda: router({
    byMeeting: publicProcedure
      .input(z.object({ meetingId: z.number() }))
      .query(async ({ input }) => {
        return getAgendaByMeeting(input.meetingId);
      }),
    create: protectedProcedure
      .input(
        z.object({
          meetingId: z.number(),
          title: z.string().min(1),
          description: z.string().optional(),
          order: z.number().optional(),
        })
      )
      .mutation(async ({ input }) => {
        return createAgendaItem({ ...input, order: input.order ?? 1 });
      }),
    update: protectedProcedure
      .input(
        z.object({
          id: z.number(),
          title: z.string().optional(),
          description: z.string().optional(),
          status: z.enum(["معلق", "مناقش", "مؤجل", "منتهٍ"]).optional(),
          order: z.number().optional(),
        })
      )
      .mutation(async ({ input }) => {
        const { id, ...data } = input;
        return updateAgendaItem(id, data);
      }),
    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        return deleteAgendaItem(input.id);
      }),
  }),

  // ===== RECOMMENDATIONS =====
  recommendations: router({
    list: publicProcedure
      .input(
        z
          .object({
            meetingId: z.number().optional(),
            assignee: z.string().optional(),
            status: z.string().optional(),
          })
          .optional()
      )
      .query(async ({ input }) => {
        const recommendations = await getRecommendations(input);
        return Promise.all(recommendations.map(async (recommendation) => ({
          ...recommendation,
          evidences: await getEvidencesByRecommendation(recommendation.id),
        })));
      }),
    byId: publicProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        const rec = await getRecommendationById(input.id);
        if (!rec) throw new TRPCError({ code: "NOT_FOUND" });
        const evidenceList = await getEvidencesByRecommendation(input.id);
        return { recommendation: rec, evidences: evidenceList };
      }),
    create: protectedProcedure
      .input(
        z.object({
          meetingId: z.number().optional(),
          title: z.string().min(1),
          description: z.string().optional(),
          assignee: z.string().optional(),
          dueDate: z.string().optional(),
          status: z
            .enum(["لم يبدأ", "جاري التنفيذ", "منجزة", "متأخرة", "في الانتظار", "ملغاة"])
            .optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        // Auto-set journeyStage: 3 (تكليف) if assignee provided, else 2 (توصية)
        const journeyStage = input.assignee?.trim() ? 3 : 2;
        return createRecommendation({
          ...input,
          dueDate: input.dueDate ? new Date(input.dueDate) : undefined,
          createdBy: ctx.user.id,
          journeyStage,
        });
      }),
    update: protectedProcedure
      .input(
        z.object({
          id: z.number(),
          title: z.string().optional(),
          description: z.string().optional(),
          assignee: z.string().optional(),
          dueDate: z.string().optional().nullable(),
          status: z
            .enum(["لم يبدأ", "جاري التنفيذ", "منجزة", "متأخرة", "في الانتظار", "ملغاة"])
            .optional(),
          waitingReason: z
            .enum([
              "بانتظار اعتماد",
              "بانتظار ميزانية",
              "بانتظار اعتماد مجلس الإدارة",
              "بانتظار جهة خارجية",
              "سبب آخر",
            ])
            .optional()
            .nullable(),
          waitingReasonOther: z.string().optional().nullable(),
          journeyStage: z.number().optional(),
        })
      )
      .mutation(async ({ input }) => {
        const { id, dueDate, ...rest } = input;
        // Auto-advance journeyStage when assignee is set (if not already past stage 3)
        let autoJourneyStage: number | undefined;
        if (rest.assignee !== undefined && rest.journeyStage === undefined) {
          // Get current rec to check stage
          const current = await getRecommendationById(id);
          if (current && (current.journeyStage ?? 2) < 3 && rest.assignee?.trim()) {
            autoJourneyStage = 3; // تكليف
          }
        }
        return updateRecommendation(id, {
          ...rest,
          ...(dueDate !== undefined ? { dueDate: dueDate ? new Date(dueDate) : undefined } : {}),
          ...(autoJourneyStage !== undefined ? { journeyStage: autoJourneyStage } : {}),
        });
      }),
    checkSimilar: publicProcedure
      .input(z.object({ title: z.string(), excludeId: z.number().optional() }))
      .query(async ({ input }) => {
        if (input.title.length < 3) return [];
        return findSimilarRecommendations(input.title, input.excludeId);
      }),
    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        return deleteRecommendation(input.id);
      }),
  }),

  // ===== EVIDENCES =====
  evidences: router({
    byRecommendation: publicProcedure
      .input(z.object({ recommendationId: z.number() }))
      .query(async ({ input }) => {
        return getEvidencesByRecommendation(input.recommendationId);
      }),
    create: protectedProcedure
      .input(
        z.object({
          recommendationId: z.number(),
          type: z.enum(["صورة", "فيديو", "PDF", "Word", "رابط", "أخرى"]),
          name: z.string().min(1),
          url: z.string().min(1),
          fileKey: z.string().optional(),
        })
      )
      .mutation(async ({ input }) => {
        await createEvidence(input);
        // Links only — do NOT auto-complete the recommendation
        // (auto-complete happens only when a file is uploaded via uploadFile)
        return { success: true };
      }),
    uploadFile: protectedProcedure
      .input(
        z.object({
          recommendationId: z.number(),
          fileName: z.string(),
          mimeType: z.string(),
          base64Data: z.string(),
          type: z.enum(["صورة", "فيديو", "PDF", "Word", "أخرى"]),
        })
      )
      .mutation(async ({ input }) => {
        const buffer = Buffer.from(input.base64Data, "base64");
        const fileKey = `evidences/${input.recommendationId}/${Date.now()}-${input.fileName}`;
        const { key, url } = await storagePut(fileKey, buffer, input.mimeType);
        await createEvidence({
          recommendationId: input.recommendationId,
          type: input.type,
          name: input.fileName,
          url,
          fileKey: key,
        });
        // Auto-advance to إنجاز (stage 6) and mark as منجزة
        await updateRecommendation(input.recommendationId, { journeyStage: 6, status: "منجزة" });
        return { url, key };
      }),
    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        return deleteEvidence(input.id);
      }),
  }),

  // ===== IDEAS =====
  ideas: router({
    list: publicProcedure.query(async () => {
      return getIdeas();
    }),
    create: protectedProcedure
      .input(
        z.object({
          title: z.string().min(1),
          description: z.string().optional(),
          status: z.enum(["جديدة", "تحت الدراسة", "معتمدة", "مؤجلة", "مرفوضة"]).optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        return createIdea({ ...input, createdBy: ctx.user.id });
      }),
    update: protectedProcedure
      .input(
        z.object({
          id: z.number(),
          title: z.string().optional(),
          description: z.string().optional(),
          status: z.enum(["جديدة", "تحت الدراسة", "معتمدة", "مؤجلة", "مرفوضة"]).optional(),
        })
      )
      .mutation(async ({ input }) => {
        const { id, ...data } = input;
        return updateIdea(id, data);
      }),
    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        return deleteIdea(input.id);
      }),
    convertToRecommendation: protectedProcedure
      .input(
        z.object({
          ideaId: z.number(),
          meetingId: z.number().optional(),
          assignee: z.string().optional(),
          dueDate: z.string().optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const idea = (await getIdeas()).find((i) => i.id === input.ideaId);
        if (!idea) throw new TRPCError({ code: "NOT_FOUND" });
        const result = await createRecommendation({
          title: idea.title,
          description: idea.description ?? undefined,
          meetingId: input.meetingId,
          assignee: input.assignee,
          dueDate: input.dueDate ? new Date(input.dueDate) : undefined,
          journeyStage: 1,
          createdBy: ctx.user.id,
        });
        await updateIdea(input.ideaId, { status: "معتمدة" });
        return result;
      }),
  }),

  // ===== TASKS =====
  tasks: router({
    list: publicProcedure
      .input(z.object({ status: z.string().optional(), assignee: z.string().optional() }).optional())
      .query(async ({ input }) => {
        // 1. Manual tasks
        const taskList = await getTasks(input);
        const withEvidences = await Promise.all(
          taskList.map(async (t) => ({
            ...t,
            source: "task" as const,
            evidences: await getTaskEvidences(t.id),
          }))
        );

        // 2. Recommendations — mapped as tasks
        // Map recommendation statuses to task statuses for filtering
        const recStatusToTaskStatus = (s: string) => {
          if (s === "منجزة") return "تم الإنجاز";
          if (s === "جاري التنفيذ") return "جاري التنفيذ";
          if (s === "ملغاة") return "ملغاة";
          return "لم يتم"; // لم يبدأ / متأخرة / في الانتظار
        };

        const allRecs = await getRecommendations();
        const recsMapped = await Promise.all(
          allRecs
            .filter((r) => {
              const mappedStatus = recStatusToTaskStatus(r.status);
              if (input?.status && mappedStatus !== input.status) return false;
              return true;
            })
            .map(async (r) => ({
              id: -r.id, // negative id to distinguish from manual tasks
              title: r.title,
              description: r.description,
              assignee: "أخرى" as const,
              assigneeOther: r.assignee ?? "غير محدد",
              status: recStatusToTaskStatus(r.status) as "تم الإنجاز" | "لم يتم" | "جاري التنفيذ" | "ملغاة",
              recommendationId: r.id,
              dueDate: r.dueDate,
              createdBy: r.createdBy,
              createdAt: r.createdAt,
              updatedAt: r.updatedAt,
              source: "recommendation" as const,
              recOriginalStatus: r.status,
              evidences: await getEvidencesByRecommendation(r.id),
            }))
        );

        // Merge: manual tasks first, then recommendations
        const merged = [...withEvidences, ...recsMapped];
        // Sort by createdAt desc
        merged.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        return merged;
      }),
    create: protectedProcedure
      .input(z.object({
        title: z.string().min(1),
        description: z.string().optional(),
        assignee: z.enum(["عبدالله زاهر الشهري", "عبدالله ناصر الشهري", "أخرى"]),
        assigneeOther: z.string().optional(),
        status: z.enum(["تم الإنجاز", "لم يتم", "جاري التنفيذ", "ملغاة"]).optional(),
        dueDate: z.date().optional(),
        recommendationId: z.number().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        return createTask({ ...input, createdBy: ctx.user.id });
      }),
    createMany: protectedProcedure
      .input(z.object({
        tasks: z.array(z.object({
          title: z.string().min(1),
          description: z.string().optional(),
          assignee: z.enum(["عبدالله زاهر الشهري", "عبدالله ناصر الشهري", "أخرى"]),
          assigneeOther: z.string().optional(),
          status: z.enum(["تم الإنجاز", "لم يتم", "جاري التنفيذ", "ملغاة"]),
          dueDate: z.date().optional(),
        })).min(1).max(20),
      }))
      .mutation(async ({ input, ctx }) => {
        return Promise.all(input.tasks.map((task) => createTask({ ...task, createdBy: ctx.user.id })));
      }),
    update: protectedProcedure
      .input(z.object({
        id: z.number(),
        title: z.string().optional(),
        description: z.string().optional(),
        assignee: z.enum(["عبدالله زاهر الشهري", "عبدالله ناصر الشهري", "أخرى"]).optional(),
        assigneeOther: z.string().optional(),
        status: z.enum(["تم الإنجاز", "لم يتم", "جاري التنفيذ", "ملغاة"]).optional(),
        dueDate: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        const { id, dueDate, ...rest } = input;
        return updateTask(id, { ...rest, ...(dueDate ? { dueDate: new Date(dueDate) } : {}) });
      }),
    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => deleteTask(input.id)),
    createEvidence: protectedProcedure
      .input(z.object({
        taskId: z.number(),
        type: z.enum(["صورة", "فيديو", "PDF", "Word", "رابط", "أخرى"]),
        name: z.string().min(1),
        url: z.string().min(1),
      }))
      .mutation(async ({ input }) => createTaskEvidence(input)),
    uploadEvidence: protectedProcedure
      .input(z.object({
        taskId: z.number(),
        fileName: z.string(),
        mimeType: z.string(),
        base64Data: z.string(),
        type: z.enum(["صورة", "فيديو", "PDF", "Word", "أخرى"]),
      }))
      .mutation(async ({ input }) => {
        const buffer = Buffer.from(input.base64Data, "base64");
        const fileKey = `task-evidences/${input.taskId}/${Date.now()}-${input.fileName}`;
        const { key, url } = await storagePut(fileKey, buffer, input.mimeType);
        return createTaskEvidence({ taskId: input.taskId, type: input.type, name: input.fileName, url, fileKey: key });
      }),
    deleteEvidence: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => deleteTaskEvidence(input.id)),
  }),

  // ===== ACHIEVEMENTS =====
  achievements: router({
    all: publicProcedure.query(async () => getAchievements(8)),
  }),

  // ===== DELETE ALL =====
  deleteAll: router({
    meetings: protectedProcedure.mutation(async () => deleteAllMeetings()),
    recommendations: protectedProcedure.mutation(async () => deleteAllRecommendations()),
    ideas: protectedProcedure.mutation(async () => deleteAllIdeas()),
    tasks: protectedProcedure.mutation(async () => deleteAllTasks()),
  }),

  // ===== SEARCH =====
  search: router({
    all: publicProcedure
      .input(z.object({ query: z.string().min(1) }))
      .query(async ({ input }) => {
        return searchAll(input.query);
      }),
  }),
});

export type AppRouter = typeof appRouter;
