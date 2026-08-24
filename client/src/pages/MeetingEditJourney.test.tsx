import React, { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import Meetings from "./Meetings";
import MeetingDetail from "./MeetingDetail";

const mocks = vi.hoisted(() => ({ navigate: vi.fn() }));

vi.mock("@/_core/hooks/useAuth", () => ({ useAuth: () => ({ isAuthenticated: true }) }));
vi.mock("@/components/DhikrLayout", () => ({ default: ({ children }: { children: React.ReactNode }) => <div>{children}</div> }));
vi.mock("@/lib/exportMinutes", () => ({ exportToPDF: vi.fn(), exportToWord: vi.fn() }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() } }));
vi.mock("wouter", () => ({
  Link: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => <a href={href} {...props}>{children}</a>,
  useLocation: () => ["/meetings", mocks.navigate],
  useParams: () => ({ id: "60001" }),
}));
vi.mock("@/lib/trpc", () => ({
  trpc: (() => {
    const mutation = () => ({ mutate: vi.fn(), mutateAsync: vi.fn(), isPending: false });
    return {
    useUtils: () => ({ meetings: { byId: { invalidate: vi.fn() }, list: { invalidate: vi.fn() } }, dashboard: { stats: { invalidate: vi.fn() } } }),
    members: { list: { useQuery: () => ({ data: [] }) } },
    meetings: {
      list: { useQuery: () => ({ data: [{ id: 60001, title: "مبادرات الصيف", date: new Date("2026-06-09"), startTime: "16:39", endTime: "18:33", secretary: "عبدالله ناصر", type: "دوري", status: "مجدول" }], isLoading: false }) },
      delete: { useMutation: mutation },
      byId: { useQuery: () => ({ isLoading: false, data: { meeting: { id: 60001, title: "مبادرات الصيف", type: "دوري", date: new Date("2026-06-09"), startTime: "16:39", endTime: "18:33", secretary: "عبدالله ناصر", status: "مجدول", summary: null }, attendance: [], agenda: [], recommendations: [] } }) },
      update: { useMutation: mutation }, addAttendee: { useMutation: mutation }, updateAttendee: { useMutation: mutation }, deleteAttendee: { useMutation: mutation },
    },
    deleteAll: { meetings: { useMutation: mutation } },
    recommendations: { create: { useMutation: mutation }, update: { useMutation: mutation }, delete: { useMutation: mutation } },
    agenda: { create: { useMutation: mutation }, update: { useMutation: mutation }, delete: { useMutation: mutation } },
    };
  })(),
}));

function MeetingJourney() {
  const [route, setRoute] = useState("/meetings");
  mocks.navigate.mockImplementation(setRoute);
  return route === "/meetings" ? <Meetings /> : <MeetingDetail />;
}

describe("Meeting edit journey", () => {
  it("opens a meeting card, reaches its details, and opens the meeting editor", () => {
    render(<MeetingJourney />);

    fireEvent.click(screen.getByRole("link", { name: "فتح وتعديل الاجتماع: مبادرات الصيف" }));
    expect(screen.getByRole("button", { name: "تعديل الاجتماع" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "تعديل الاجتماع" }));
    expect(screen.getByText("تعديل بيانات الاجتماع")).toBeTruthy();
  });
});
