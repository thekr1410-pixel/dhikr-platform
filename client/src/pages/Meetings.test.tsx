import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import Meetings from "./Meetings";

const mocks = vi.hoisted(() => ({ navigate: vi.fn() }));

vi.mock("@/_core/hooks/useAuth", () => ({ useAuth: () => ({ isAuthenticated: true }) }));
vi.mock("@/components/DhikrLayout", () => ({ default: ({ children }: { children: React.ReactNode }) => <div>{children}</div> }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("wouter", () => ({
  Link: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a>,
  useLocation: () => ["/meetings", mocks.navigate],
}));
vi.mock("@/lib/trpc", () => ({
  trpc: {
    useUtils: () => ({ meetings: { list: { invalidate: vi.fn() } }, dashboard: { stats: { invalidate: vi.fn() } } }),
    meetings: {
      list: { useQuery: () => ({ data: [{ id: 60001, title: "مبادرات الصيف", date: new Date("2026-06-09"), startTime: "16:39", endTime: "18:33", secretary: "عبدالله ناصر", type: "دوري", status: "مجدول" }], isLoading: false }) },
      delete: { useMutation: () => ({ mutate: vi.fn(), isPending: false }) },
    },
    deleteAll: { meetings: { useMutation: () => ({ mutate: vi.fn(), isPending: false }) } },
  },
}));

describe("Meeting list navigation", () => {
  it("opens the meeting detail page when its card is clicked", () => {
    render(<Meetings />);

    fireEvent.click(screen.getByRole("link", { name: "فتح وتعديل الاجتماع: مبادرات الصيف" }));

    expect(mocks.navigate).toHaveBeenCalledWith("/meetings/60001");
  });
});
