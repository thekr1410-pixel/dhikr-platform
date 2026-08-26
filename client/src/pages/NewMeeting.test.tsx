import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import NewMeeting from "./NewMeeting";
import { NEW_MEETING_DRAFT_KEY } from "@/lib/meetingDraft";

const mocks = vi.hoisted(() => ({
  navigate: vi.fn(),
  toastWarning: vi.fn(),
  oscillatorStart: vi.fn(),
  createMeeting: vi.fn(async () => ({ insertId: 987 })),
}));

const originalAudioContext = window.AudioContext;

class MockAudioContext {
  state: AudioContextState = "running";
  currentTime = 0;
  destination = {} as AudioDestinationNode;
  resume = vi.fn(async () => undefined);
  close = vi.fn(async () => undefined);
  createGain = () => ({
    connect: vi.fn(),
    gain: {
      setValueAtTime: vi.fn(),
      linearRampToValueAtTime: vi.fn(),
      exponentialRampToValueAtTime: vi.fn(),
    },
  });
  createOscillator = () => ({
    type: "sine" as OscillatorType,
    frequency: { setValueAtTime: vi.fn() },
    connect: vi.fn(),
    start: mocks.oscillatorStart,
    stop: vi.fn(),
  });
}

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
      create: { useMutation: () => ({ isPending: false, mutateAsync: mocks.createMeeting }) },
      byId: { useQuery: () => ({ data: undefined, isLoading: false }) },
      update: { useMutation: () => ({ isPending: false, mutateAsync: vi.fn() }) },
      saveAttendance: { useMutation: () => ({ isPending: false, mutateAsync: vi.fn() }) },
    },
    agenda: { create: { useMutation: () => ({ isPending: false, mutateAsync: vi.fn() }) }, update: { useMutation: () => ({ isPending: false, mutateAsync: vi.fn() }) }, delete: { useMutation: () => ({ isPending: false, mutateAsync: vi.fn() }) } },
    recommendations: { create: { useMutation: () => ({ isPending: false, mutateAsync: vi.fn() }) }, update: { useMutation: () => ({ isPending: false, mutateAsync: vi.fn() }) }, delete: { useMutation: () => ({ isPending: false, mutateAsync: vi.fn() }) } },
    ideas: { create: { useMutation: () => ({ isPending: false, mutateAsync: vi.fn() }) } },
  },
}));

vi.mock("wouter", () => ({
  useLocation: () => ["/meetings/new", mocks.navigate],
  useParams: () => ({}),
}));

vi.mock("sonner", () => ({
  toast: {
    error: vi.fn(),
    success: vi.fn(),
    warning: mocks.toastWarning,
    info: vi.fn(),
  },
}));

describe("NewMeeting meeting tools", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    mocks.toastWarning.mockClear();
    mocks.oscillatorStart.mockClear();
    mocks.createMeeting.mockClear();
    Object.defineProperty(window, "AudioContext", { configurable: true, value: MockAudioContext });
    window.localStorage.clear();
    mocks.navigate.mockClear();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    Object.defineProperty(window, "AudioContext", { configurable: true, value: originalAudioContext });
    window.localStorage.clear();
  });

  it("runs the timer, signals a time overrun, tracks completed topics, and mirrors notes live", async () => {
    render(<NewMeeting />);

    expect(screen.getByRole("switch", { name: "التنبيه الصوتي: مفعّل" })).toBeTruthy();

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
    expect(mocks.oscillatorStart).toHaveBeenCalledTimes(2);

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

  it("does not play the timer sound when the optional sound alert is disabled", async () => {
    render(<NewMeeting />);

    fireEvent.click(screen.getByRole("switch", { name: "التنبيه الصوتي: مفعّل" }));
    expect(screen.getByRole("switch", { name: "التنبيه الصوتي: متوقف" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "اختبار الصوت" })).toHaveProperty("disabled", true);

    fireEvent.change(screen.getByPlaceholderText("عنوان المحور"), { target: { value: "مراجعة الأعمال" } });
    fireEvent.click(screen.getByRole("button", { name: "بدء" }));
    await act(async () => {
      vi.advanceTimersByTime(10 * 60 * 1000);
    });

    expect(screen.getByText(/تجاوز المحور الوقت المحدد/)).toBeTruthy();
    expect(mocks.oscillatorStart).not.toHaveBeenCalled();
  });

  it("autosaves and restores the meeting draft until the user explicitly cancels it", async () => {
    const confirmMock = vi.spyOn(window, "confirm").mockReturnValue(true);
    const firstRender = render(<NewMeeting />);

    fireEvent.change(screen.getByLabelText("عنوان الاجتماع *"), { target: { value: "اجتماع اللجنة التعليمية" } });
    fireEvent.change(screen.getByPlaceholderText("عنوان المحور"), { target: { value: "مراجعة البرامج" } });
    fireEvent.click(screen.getByRole("button", { name: "إضافة توصية" }));
    fireEvent.change(screen.getByPlaceholderText("عنوان التوصية *"), { target: { value: "اعتماد الخطة" } });

    expect(window.localStorage.getItem(NEW_MEETING_DRAFT_KEY)).toContain("اجتماع اللجنة التعليمية");
    firstRender.unmount();

    render(<NewMeeting />);
    expect(screen.getByDisplayValue("اجتماع اللجنة التعليمية")).toBeTruthy();
    expect(screen.getByDisplayValue("مراجعة البرامج")).toBeTruthy();
    expect(screen.getByDisplayValue("اعتماد الخطة")).toBeTruthy();
    expect(screen.getByText("مسودتك محفوظة تلقائياً على هذا الجهاز")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "إلغاء المسودة" }));
    expect(confirmMock).toHaveBeenCalled();
    expect(window.localStorage.getItem(NEW_MEETING_DRAFT_KEY)).toBeNull();
    expect(mocks.navigate).toHaveBeenCalledWith("/meetings");
    confirmMock.mockRestore();
  });

  it("clears the local draft only after the meeting is saved successfully", async () => {
    render(<NewMeeting />);

    fireEvent.change(screen.getByLabelText("عنوان الاجتماع *"), { target: { value: "اجتماع الحفظ الآمن" } });
    fireEvent.change(screen.getByLabelText("التاريخ *"), { target: { value: "2026-08-25" } });
    expect(window.localStorage.getItem(NEW_MEETING_DRAFT_KEY)).toContain("اجتماع الحفظ الآمن");

    fireEvent.click(screen.getByRole("button", { name: "حفظ الاجتماع" }));
    await act(async () => undefined);

    expect(mocks.createMeeting).toHaveBeenCalledWith(expect.objectContaining({ title: "اجتماع الحفظ الآمن", date: "2026-08-25" }));
    expect(window.localStorage.getItem(NEW_MEETING_DRAFT_KEY)).toBeNull();
    expect(mocks.navigate).toHaveBeenCalledWith("/meetings/987");
  });
});
