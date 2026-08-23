import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import NewMeeting from "./NewMeeting";

const mocks = vi.hoisted(() => ({
  navigate: vi.fn(),
  toastWarning: vi.fn(),
}));

vi.mock("@/_core/hooks/useAuth", () => ({
  useAuth: () => ({ isAuthenticated: true }),
}));

vi.mock("@/components/DhikrLayout", () => ({
  default: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

vi.mock("@/lib/trpc", () => ({
  trpc: {
    useUtils: () => ({
      meetings: { list: { invalidate: vi.fn() } },
      dashboard: { stats: { invalidate: vi.fn() } },
      ideas: { list: { invalidate: vi.fn() } },
    }),
    members: { list: { useQuery: () => ({ data: [] }) } },
    meetings: {
      create: { useMutation: () => ({ isPending: false, mutateAsync: vi.fn() }) },
      saveAttendance: { useMutation: () => ({ isPending: false, mutateAsync: vi.fn() }) },
    },
    agenda: { create: { useMutation: () => ({ isPending: false, mutateAsync: vi.fn() }) } },
    recommendations: { create: { useMutation: () => ({ isPending: false, mutateAsync: vi.fn() }) } },
    ideas: { create: { useMutation: () => ({ isPending: false, mutateAsync: vi.fn() }) } },
  },
}));

vi.mock("wouter", () => ({
  useLocation: () => ["/meetings/new", mocks.navigate],
}));

vi.mock("sonner", () => ({
  toast: {
    error: vi.fn(),
    success: vi.fn(),
    warning: mocks.toastWarning,
  },
}));

describe("NewMeeting meeting tools", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    mocks.toastWarning.mockClear();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("runs the timer, signals a time overrun, tracks completed topics, and mirrors notes live", async () => {
    render(<NewMeeting />);

    const firstTopic = screen.getByPlaceholderText("عنوان المحور");
    fireEvent.change(firstTopic, { target: { value: "مناقشة التقرير الشهري" } });
    fireEvent.click(screen.getByRole("button", { name: "إضافة محور" }));
    const topicInputs = screen.getAllByPlaceholderText("عنوان المحور");
    fireEvent.change(topicInputs[1]!, { target: { value: "اعتماد خطة الشهر" } });

    fireEvent.click(screen.getByRole("button", { name: "تحديد المحور 1 كمحور حالي" }));
    fireEvent.click(screen.getByRole("button", { name: "بدء" }));
    await act(async () => {
      vi.advanceTimersByTime(10 * 60 * 1000);
    });

    expect(screen.getByText(/تجاوز المحور الوقت المحدد/)).toBeTruthy();
    expect(mocks.toastWarning).toHaveBeenCalledWith("انتهى الوقت المحدد لـ مناقشة التقرير الشهري");

    fireEvent.click(screen.getByRole("button", { name: "إنهاء المحور" }));
    expect(screen.getByText("تم إنجاز 1 من 2 محاور مسجلة")).toBeTruthy();
    expect(screen.getByText("50%")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /إضافة توصية/ }));
    fireEvent.change(screen.getByPlaceholderText("عنوان التوصية *"), { target: { value: "اعتماد البرنامج التنفيذي" } });
    expect(screen.getByText("اعتماد البرنامج التنفيذي")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /إضافة فكرة/ }));
    fireEvent.change(screen.getByPlaceholderText("عنوان الفكرة *"), { target: { value: "ورشة لتوثيق الإنجازات" } });
    expect(screen.getByText("ورشة لتوثيق الإنجازات")).toBeTruthy();
  });
});
