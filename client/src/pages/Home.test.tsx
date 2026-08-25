import React from "react";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import Home from "./Home";

vi.mock("@/_core/hooks/useAuth", () => ({
  useAuth: () => ({ isAuthenticated: false }),
}));

vi.mock("@/components/DhikrLayout", () => ({
  default: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

vi.mock("@/lib/trpc", () => ({
  trpc: {
    dashboard: {
      stats: {
        useQuery: () => ({
          isLoading: false,
          data: {
            totalMeetings: 1,
            totalRecommendations: 11,
            doneRecommendations: 5,
            inProgressRecommendations: 6,
            inProgressTasks: 5,
            totalTasks: 56,
            totalInProgress: 11,
            lateRecommendations: 0,
            cancelledRecommendations: 0,
            waitingRecommendations: 0,
            totalEvidences: 0,
            achievementRate: 84,
            doneTasks: 51,
            totalDone: 56,
            totalWorkItems: 67,
          },
        }),
      },
    },
    tasks: { list: { useQuery: () => ({ data: [], isLoading: false }) } },
  },
}));

vi.mock("wouter", () => ({
  Link: ({ href, className, children }: { href: string; className?: string; children: React.ReactNode }) => <a href={href} className={className}>{children}</a>,
  useLocation: () => ["/", vi.fn()],
}));

describe("Home dashboard counters", () => {
  it("shows the combined in-progress counter with its task and recommendation breakdown", () => {
    render(<Home />);

    expect(screen.getByText("جاري التنفيذ")).toBeTruthy();
    expect(within(screen.getByTestId("stat-card-جاري التنفيذ")).getByText("11")).toBeTruthy();
    expect(screen.getByText("توصيات: 6 · مهام: 5")).toBeTruthy();
    expect(screen.getByText("84%")).toBeTruthy();
    expect(screen.getByText("5 توصية منجزة · 51 مهمة منجزة · الإجمالي: 56 من 67 توصية ومهمة")).toBeTruthy();
  });
});
