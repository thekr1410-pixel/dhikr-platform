import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import NewMeeting from "./NewMeeting";

const mocks = vi.hoisted(() => ({
  navigate: vi.fn(),
  meetingUpdate: vi.fn().mockResolvedValue(undefined),
  attendanceSave: vi.fn().mockResolvedValue(undefined),
  agendaUpdate: vi.fn().mockResolvedValue(undefined),
  recommendationUpdate: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("@/_core/hooks/useAuth", () => ({ useAuth: () => ({ isAuthenticated: true }) }));
vi.mock("@/components/DhikrLayout", () => ({ default: ({ children }: { children: React.ReactNode }) => <div>{children}</div> }));
vi.mock("@/const", () => ({ getLoginUrl: vi.fn() }));
vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn(), warning: vi.fn(), info: vi.fn() } }));
vi.mock("wouter", () => ({ useLocation: () => ["/meetings/60001/edit", mocks.navigate], useParams: () => ({ id: "60001" }) }));
vi.mock("@/lib/trpc", () => ({
  trpc: {
    useUtils: () => ({ meetings: { list: { invalidate: vi.fn() }, byId: { invalidate: vi.fn() } }, dashboard: { stats: { invalidate: vi.fn() } }, ideas: { list: { invalidate: vi.fn() } } }),
    members: { list: { useQuery: () => ({ data: [] }) } },
    meetings: {
      byId: { useQuery: () => ({ isLoading: false, data: { meeting: { id: 60001, title: "مبادرات الصيف", type: "دوري", date: new Date("2026-06-09"), startTime: "16:39", endTime: "18:33", secretary: "عبدالله ناصر", status: "مجدول" }, attendance: [{ id: 1, memberName: "فارس العمري", status: "حاضر" }], agenda: [{ id: 21, title: "اعتماد الخطة", description: "مناقشة الخطة" }], recommendations: [{ id: 31, title: "متابعة التنفيذ", description: "تفاصيل", assignee: "عبدالله زاهر", dueDate: new Date("2026-06-20") }] } }) },
      create: { useMutation: () => ({ isPending: false, mutateAsync: vi.fn() }) },
      update: { useMutation: () => ({ isPending: false, mutateAsync: mocks.meetingUpdate }) },
      saveAttendance: { useMutation: () => ({ isPending: false, mutateAsync: mocks.attendanceSave }) },
    },
    agenda: { create: { useMutation: () => ({ isPending: false, mutateAsync: vi.fn() }) }, update: { useMutation: () => ({ isPending: false, mutateAsync: mocks.agendaUpdate }) }, delete: { useMutation: () => ({ isPending: false, mutateAsync: vi.fn() }) } },
    recommendations: { create: { useMutation: () => ({ isPending: false, mutateAsync: vi.fn() }) }, update: { useMutation: () => ({ isPending: false, mutateAsync: mocks.recommendationUpdate }) }, delete: { useMutation: () => ({ isPending: false, mutateAsync: vi.fn() }) } },
    ideas: { create: { useMutation: () => ({ isPending: false, mutateAsync: vi.fn() }) } },
  },
}));

describe("NewMeeting edit mode", () => {
  it("fills the same meeting form with the existing meeting and saves edits", async () => {
    render(<NewMeeting />);

    await waitFor(() => expect((screen.getByLabelText("عنوان الاجتماع *") as HTMLInputElement).value).toBe("مبادرات الصيف"));
    expect(screen.getByText("تعديل الاجتماع")).toBeTruthy();
    expect((screen.getByLabelText("مقرر الاجتماع") as HTMLInputElement).value).toBe("عبدالله ناصر");
    expect((screen.getByDisplayValue("اعتماد الخطة") as HTMLInputElement).value).toBe("اعتماد الخطة");
    expect((screen.getByDisplayValue("متابعة التنفيذ") as HTMLInputElement).value).toBe("متابعة التنفيذ");

    fireEvent.change(screen.getByLabelText("عنوان الاجتماع *"), { target: { value: "مبادرات الصيف المحدثة" } });
    fireEvent.click(screen.getByRole("button", { name: "حفظ تعديلات الاجتماع" }));

    await waitFor(() => expect(mocks.meetingUpdate).toHaveBeenCalledWith({
      id: 60001, title: "مبادرات الصيف المحدثة", type: "دوري", date: "2026-06-09", startTime: "16:39", endTime: "18:33", secretary: "عبدالله ناصر",
    }));
    expect(mocks.attendanceSave).toHaveBeenCalledWith({ meetingId: 60001, attendees: [{ memberName: "فارس العمري", status: "حاضر" }] });
    expect(mocks.agendaUpdate).toHaveBeenCalledWith({ id: 21, title: "اعتماد الخطة", description: "مناقشة الخطة", order: 1 });
    expect(mocks.recommendationUpdate).toHaveBeenCalledWith({ id: 31, title: "متابعة التنفيذ", description: "تفاصيل", assignee: "عبدالله زاهر", dueDate: "2026-06-20" });
    expect(mocks.navigate).toHaveBeenCalledWith("/meetings/60001");
  });
});
