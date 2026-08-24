import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import { COOKIE_NAME } from "../shared/const";
import { getAchievementDestination, getTaskIdFromLocation } from "../client/src/lib/achievementNavigation";
import { partitionEvidenceFiles } from "../client/src/lib/evidenceFileInput";
import { isDeleteAllConfirmed } from "../client/src/lib/deletionConfirmation";
import { getUploadedEvidenceType } from "./evidenceType";
import { isRecommendationAssignee, RECOMMENDATION_ASSIGNEES } from "../client/src/lib/recommendationAssignees";
import { formatMeetingCountdown, getMeetingProgress } from "../client/src/lib/meetingTools";
import { toMeetingEditorDraft, toMeetingUpdateInput } from "../client/src/lib/meetingEditor";
import { getMyWorkDestination, groupMyWork, isMyTasksTaskLocation, matchesMyWorkFilter, normalizeAssigneeName } from "../client/src/lib/myTasks";
import type { TrpcContext } from "./_core/context";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

describe("meeting tools", () => {
  it("creates a complete editor draft from a meeting record", () => {
    expect(toMeetingEditorDraft({ title: "اجتماع", type: "دوري", date: "2026-08-24T00:00:00.000Z", startTime: "09:00", endTime: "10:00", secretary: "عبدالله ناصر", status: "مجدول" }))
      .toEqual({ title: "اجتماع", type: "دوري", date: "2026-08-24", startTime: "09:00", endTime: "10:00", secretary: "عبدالله ناصر", status: "مجدول" });
  });

  it("builds the exact meeting update request without changing its summary", () => {
    expect(toMeetingUpdateInput(60001, { title: "  مبادرات محدثة  ", type: "دوري", date: "2026-08-24", startTime: "09:00", endTime: "", secretary: "  عبدالله ناصر  ", status: "منتهٍ" }))
      .toEqual({ id: 60001, title: "مبادرات محدثة", type: "دوري", date: "2026-08-24", startTime: "09:00", endTime: undefined, secretary: "عبدالله ناصر", status: "منتهٍ" });
  });

  it("formats the countdown safely for the meeting timer", () => {
    expect(formatMeetingCountdown(610)).toBe("10:10");
    expect(formatMeetingCountdown(-5)).toBe("00:00");
  });

  it("calculates meeting progress within valid bounds", () => {
    expect(getMeetingProgress(2, 4)).toBe(50);
    expect(getMeetingProgress(5, 4)).toBe(100);
    expect(getMeetingProgress(0, 0)).toBe(0);
  });
});

function createAuthContext(): { ctx: TrpcContext } {
  const user: AuthenticatedUser = {
    id: 1,
    openId: "test-user-dhikr",
    email: "test@dhikr.org",
    name: "مستخدم تجريبي",
    loginMethod: "manus",
    role: "admin",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };

  const ctx: TrpcContext = {
    user,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      clearCookie: () => {},
    } as TrpcContext["res"],
  };

  return { ctx };
}

function createPublicContext(): { ctx: TrpcContext } {
  const ctx: TrpcContext = {
    user: null,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      clearCookie: () => {},
    } as TrpcContext["res"],
  };

  return { ctx };
}

describe("auth.logout", () => {
  it("clears session cookie and returns success", async () => {
    const clearedCookies: Array<{ name: string; options: Record<string, unknown> }> = [];
    const { ctx } = createAuthContext();
    ctx.res.clearCookie = (name: string, options: Record<string, unknown>) => {
      clearedCookies.push({ name, options });
    };

    const caller = appRouter.createCaller(ctx);
    const result = await caller.auth.logout();

    expect(result).toEqual({ success: true });
    expect(clearedCookies).toHaveLength(1);
    expect(clearedCookies[0]?.name).toBe(COOKIE_NAME);
  });
});

describe("auth.me", () => {
  it("returns user when authenticated", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);
    const user = await caller.auth.me();
    expect(user).toBeTruthy();
    expect(user?.name).toBe("مستخدم تجريبي");
  });

  it("returns null when not authenticated", async () => {
    const { ctx } = createPublicContext();
    const caller = appRouter.createCaller(ctx);
    const user = await caller.auth.me();
    expect(user).toBeNull();
  });
});

describe("dashboard.stats", () => {
  it("returns stats object with required fields", async () => {
    const { ctx } = createPublicContext();
    const caller = appRouter.createCaller(ctx);
    const stats = await caller.dashboard.stats();

    expect(stats).toHaveProperty("totalMeetings");
    expect(stats).toHaveProperty("totalRecommendations");
    expect(stats).toHaveProperty("doneRecommendations");
    expect(stats).toHaveProperty("inProgressTasks");
    expect(stats).toHaveProperty("totalInProgress");
    expect(stats.totalInProgress).toBe(stats.inProgressRecommendations + stats.inProgressTasks);
    expect(stats).toHaveProperty("achievementRate");
    expect(typeof stats.achievementRate).toBe("number");
    expect(stats.achievementRate).toBeGreaterThanOrEqual(0);
    expect(stats.achievementRate).toBeLessThanOrEqual(100);
  });
});

describe("recommendations.checkSimilar", () => {
  it("returns empty array for short queries", async () => {
    const { ctx } = createPublicContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.recommendations.checkSimilar({ title: "ab" });
    expect(result).toEqual([]);
  });

  it("returns array for valid query", async () => {
    const { ctx } = createPublicContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.recommendations.checkSimilar({ title: "برنامج تحفيظ" });
    expect(Array.isArray(result)).toBe(true);
  });
});

describe("recommendations.list", () => {
  it("includes an evidence array for each recommendation", async () => {
    const { ctx } = createPublicContext();
    const caller = appRouter.createCaller(ctx);
    const recommendations = await caller.recommendations.list({});

    expect(recommendations.every((recommendation) => Array.isArray(recommendation.evidences))).toBe(true);
  });
});

describe("meetings.list", () => {
  it("returns array of meetings", async () => {
    const { ctx } = createPublicContext();
    const caller = appRouter.createCaller(ctx);
    const meetings = await caller.meetings.list({});
    expect(Array.isArray(meetings)).toBe(true);
  });
});

describe("ideas.list", () => {
  it("returns array of ideas", async () => {
    const { ctx } = createPublicContext();
    const caller = appRouter.createCaller(ctx);
    const ideas = await caller.ideas.list();
    expect(Array.isArray(ideas)).toBe(true);
  });
});

describe("members.list", () => {
  it("returns array of members", async () => {
    const { ctx } = createPublicContext();
    const caller = appRouter.createCaller(ctx);
    const members = await caller.members.list();
    expect(Array.isArray(members)).toBe(true);
  });
});

describe("tasks.create", () => {
  it("rejects a status outside the task-status options before saving", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    await expect(caller.tasks.create({
      title: "مهمة تحقق",
      assignee: "عبدالله زاهر",
      status: "جاري العمل" as any,
    })).rejects.toThrow();
  });

  it("rejects an empty task batch before creating tasks", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    await expect(caller.tasks.createMany({ tasks: [] })).rejects.toThrow();
  });
});

describe("achievement navigation", () => {
  it("opens the related recommendation detail page when the achievement is a recommendation", () => {
    expect(getAchievementDestination({ source: "recommendation", recommendationId: 42 })).toBe("/recommendations/42");
  });

  it("opens the related task within the completed-tasks view when the achievement is a task", () => {
    expect(getAchievementDestination({ source: "task", id: 17 })).toBe("/tasks?tab=done&task=17");
  });

  it("reads only a valid task id from the destination URL", () => {
    expect(getTaskIdFromLocation("/tasks?tab=done&task=17")).toBe(17);
    expect(getTaskIdFromLocation("?tab=done&task=17")).toBe(17);
    expect(getTaskIdFromLocation("/tasks?task=abc")).toBeNull();
  });
});

describe("evidence file input", () => {
  it("accepts files up to the configured size and rejects larger files", () => {
    const megabyte = 1024 * 1024;
    const files = [{ size: 30 * megabyte }, { size: 30 * megabyte + 1 }];
    const result = partitionEvidenceFiles(files);

    expect(result.accepted).toEqual([files[0]]);
    expect(result.rejected).toEqual([files[1]]);
  });
});

describe("bulk deletion confirmation", () => {
  it("enables bulk deletion only when the exact Arabic confirmation word is entered", () => {
    expect(isDeleteAllConfirmed("حذف")).toBe(true);
    expect(isDeleteAllConfirmed(" حذف ")).toBe(true);
    expect(isDeleteAllConfirmed("حذڤ")).toBe(false);
    expect(isDeleteAllConfirmed("")).toBe(false);
  });
});

describe("uploaded evidence type", () => {
  it("classifies common video formats as video evidence", () => {
    expect(getUploadedEvidenceType("video/mp4", "إنجاز.mp4")).toBe("فيديو");
    expect(getUploadedEvidenceType("application/octet-stream", "meeting.webm")).toBe("فيديو");
    expect(getUploadedEvidenceType("image/png", "proof.png")).toBe("صورة");
  });
});

describe("recommendation assignee options", () => {
  it("uses the requested assignees and keeps custom names outside the preset list", () => {
    expect(RECOMMENDATION_ASSIGNEES).toEqual(["عبدالله زاهر", "عبدالله ناصر"]);
    expect(isRecommendationAssignee("عبدالله زاهر")).toBe(true);
    expect(isRecommendationAssignee("اسم مخصص")).toBe(false);
  });
});

describe("my tasks work grouping", () => {
  it("normalizes prior names and groups a person’s active work by due date", () => {
    const groups = groupMyWork([
      { id: 1, title: "متأخرة", assignee: "عبدالله ناصر الشهري", status: "جاري التنفيذ", dueDate: "2026-08-23", source: "task" },
      { id: 2, title: "اليوم", assignee: "عبدالله ناصر", status: "جاري التنفيذ", dueDate: "2026-08-24", source: "task" },
      { id: 3, title: "قادمة", assignee: "أخرى", assigneeOther: "عبدالله ناصر", status: "جاري التنفيذ", dueDate: "2026-08-26", source: "recommendation", recommendationId: 33 },
      { id: 4, title: "منجزة", assignee: "عبدالله ناصر", status: "تم الإنجاز", dueDate: "2026-08-24", source: "task" },
    ], "عبدالله ناصر", new Date("2026-08-24T12:00:00"));

    expect(normalizeAssigneeName("عبدالله علي الشهري")).toBe("عبدالله زاهر");
    expect(groups.overdue.map((item) => item.id)).toEqual([1]);
    expect(groups.today.map((item) => item.id)).toEqual([2]);
    expect(groups.upcoming.map((item) => item.id)).toEqual([3]);
    expect(getMyWorkDestination(groups.upcoming[0]!)).toBe("/recommendations/33");
  });

  it("keeps the personal-page context when opening a task", () => {
    expect(getMyWorkDestination({ id: 9, title: "مهمة", status: "جاري التنفيذ", source: "task" }, "abdullah-zaher"))
      .toBe("/tasks?task=9&from=my-tasks&assignee=abdullah-zaher");
    expect(isMyTasksTaskLocation("task=9&from=my-tasks&assignee=abdullah-zaher")).toBe(true);
    expect(isMyTasksTaskLocation("task=9")).toBe(false);
  });

  it("filters work into in-progress, overdue, and completed statuses", () => {
    const now = new Date("2026-08-24T12:00:00");
    const overdue = { id: 8, title: "متأخرة", assignee: "عبدالله زاهر", status: "جاري التنفيذ", dueDate: "2026-08-20", source: "task" as const };
    const active = { id: 9, title: "قيد التنفيذ", assignee: "عبدالله زاهر", status: "جاري التنفيذ", dueDate: "2026-08-26", source: "task" as const };
    const completed = { id: 10, title: "مكتملة", assignee: "عبدالله زاهر", status: "تم الإنجاز", dueDate: "2026-08-22", source: "task" as const };

    expect(matchesMyWorkFilter(active, "in-progress", now)).toBe(true);
    expect(matchesMyWorkFilter(overdue, "overdue", now)).toBe(true);
    expect(matchesMyWorkFilter(completed, "completed", now)).toBe(true);
    expect(groupMyWork([overdue, active, completed], "عبدالله زاهر", now, "completed").overdue).toEqual([completed]);
  });
});
