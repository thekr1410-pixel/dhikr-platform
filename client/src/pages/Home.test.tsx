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
            totalRecommendations: 5,
            doneRecommendations: 2,
            inProgressRecommendations: 0,
            inProgressTasks: 5,
            totalInProgress: 5,
            lateRecommendations: 0,
            cancelledRecommendations: 0,
            waitingRecommendations: 0,
            totalEvidences: 0,
            achievementRate: 40,
            doneTasks: 3,
            totalDone: 5,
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
    expect(within(screen.getByTestId("stat-card-جاري التنفيذ")).getByText("5")).toBeTruthy();
    expect(screen.getByText("توصيات: 0 · مهام: 5")).toBeTruthy();
  });
});
