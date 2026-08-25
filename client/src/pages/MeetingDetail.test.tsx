import React from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import MeetingDetail from "./MeetingDetail";

const mocks = vi.hoisted(() => ({ meetingUpdate: vi.fn(), navigate: vi.fn(), exportPdf: vi.fn().mockResolvedValue(undefined), exportWord: vi.fn().mockResolvedValue(undefined) }));
const mutation = (mutate = vi.fn()) => ({ mutate, mutateAsync: vi.fn(), isPending: false });

vi.mock("@/_core/hooks/useAuth", () => ({ useAuth: () => ({ isAuthenticated: true }) }));
vi.mock("@/components/DhikrLayout", () => ({ default: ({ children }: { children: React.ReactNode }) => <div>{children}</div> }));
vi.mock("@/lib/exportMinutes", () => ({ exportToPDF: mocks.exportPdf, exportToWord: mocks.exportWord }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() } }));
vi.mock("wouter", () => ({
  Link: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => <a href={href} {...props}>{children}</a>,
  useParams: () => ({ id: "60001" }),
  useLocation: () => ["/meetings/60001", mocks.navigate],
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

afterEach(() => {
  cleanup();
  mocks.exportPdf.mockClear();
  mocks.exportWord.mockClear();
});

describe("MeetingDetail basic meeting editor", () => {
  it("opens the unified meeting form when the edit button is clicked", () => {
    render(<MeetingDetail />);

    fireEvent.click(screen.getByRole("button", { name: "تعديل الاجتماع" }));

    expect(mocks.navigate).toHaveBeenCalledWith("/meetings/60001/edit");
  });

  it("passes the current meeting data to both PDF and Word exports", async () => {
    render(<MeetingDetail />);

    fireEvent.click(screen.getByRole("button", { name: /تصدير المحضر/ }));
    fireEvent.click(screen.getByRole("button", { name: "تصدير PDF" }));
    await waitFor(() => expect(mocks.exportPdf).toHaveBeenCalledWith(expect.objectContaining({ meeting: expect.objectContaining({ id: 60001, title: "مبادرات الصيف" }) })));

    fireEvent.click(screen.getByRole("button", { name: /تصدير المحضر/ }));
    fireEvent.click(screen.getByRole("button", { name: "تصدير Word" }));
    await waitFor(() => expect(mocks.exportWord).toHaveBeenCalledWith(expect.objectContaining({ meeting: expect.objectContaining({ id: 60001, title: "مبادرات الصيف" }) })));
  });
});
