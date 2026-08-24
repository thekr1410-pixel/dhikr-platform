import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import MeetingDetail from "./MeetingDetail";

const mocks = vi.hoisted(() => ({ meetingUpdate: vi.fn() }));
const mutation = (mutate = vi.fn()) => ({ mutate, mutateAsync: vi.fn(), isPending: false });

vi.mock("@/_core/hooks/useAuth", () => ({ useAuth: () => ({ isAuthenticated: true }) }));
vi.mock("@/components/DhikrLayout", () => ({ default: ({ children }: { children: React.ReactNode }) => <div>{children}</div> }));
vi.mock("@/lib/exportMinutes", () => ({ exportToPDF: vi.fn(), exportToWord: vi.fn() }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() } }));
vi.mock("wouter", () => ({
  Link: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => <a href={href} {...props}>{children}</a>,
  useParams: () => ({ id: "60001" }),
}));
vi.mock("@/lib/trpc", () => ({
  trpc: {
    useUtils: () => ({ meetings: { byId: { invalidate: vi.fn() }, list: { invalidate: vi.fn() } }, dashboard: { stats: { invalidate: vi.fn() } } }),
    members: { list: { useQuery: () => ({ data: [] }) } },
    meetings: {
      byId: { useQuery: () => ({ isLoading: false, data: { meeting: { id: 60001, title: "مبادرات الصيف", type: "دوري", date: new Date("2026-06-09"), startTime: "16:39", endTime: "18:33", secretary: "عبدالله ناصر", status: "مجدول", summary: null }, attendance: [], agenda: [], recommendations: [] } }) },
      update: { useMutation: () => mutation(mocks.meetingUpdate) },
      addAttendee: { useMutation: () => mutation() }, updateAttendee: { useMutation: () => mutation() }, deleteAttendee: { useMutation: () => mutation() },
    },
    recommendations: { create: { useMutation: () => mutation() }, update: { useMutation: () => mutation() }, delete: { useMutation: () => mutation() } },
    agenda: { create: { useMutation: () => mutation() }, update: { useMutation: () => mutation() }, delete: { useMutation: () => mutation() } },
  },
}));

describe("MeetingDetail basic meeting editor", () => {
  it("opens current meeting data and saves it through meetings.update", () => {
    render(<MeetingDetail />);

    fireEvent.click(screen.getByRole("button", { name: "تعديل الاجتماع" }));
    expect((screen.getByLabelText("عنوان الاجتماع") as HTMLInputElement).value).toBe("مبادرات الصيف");
    expect((screen.getByLabelText("أمين الاجتماع") as HTMLInputElement).value).toBe("عبدالله ناصر");

    fireEvent.change(screen.getByLabelText("عنوان الاجتماع"), { target: { value: "مبادرات الصيف المحدثة" } });
    fireEvent.click(screen.getByRole("button", { name: "حفظ التعديلات" }));

    expect(mocks.meetingUpdate).toHaveBeenCalledWith({
      id: 60001, title: "مبادرات الصيف المحدثة", type: "دوري", date: "2026-06-09", startTime: "16:39", endTime: "18:33", secretary: "عبدالله ناصر", status: "مجدول",
    });
  });
});
