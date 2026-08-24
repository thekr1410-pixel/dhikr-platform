import React from "react";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Tasks from "./Tasks";

const mocks = vi.hoisted(() => ({
  search: "task=1",
  navigate: vi.fn(),
  task: {
    id: 1,
    source: "task",
    title: "مهمة اختبار السياق",
    description: "",
    assignee: "أخرى",
    assigneeOther: "اسم مخصص",
    status: "جاري التنفيذ",
    dueDate: null,
    evidences: [],
  },
  mutation: () => ({ mutate: vi.fn(), mutateAsync: vi.fn(), isPending: false }),
}));

vi.mock("@/_core/hooks/useAuth", () => ({ useAuth: () => ({ isAuthenticated: true }) }));
vi.mock("@/components/DhikrLayout", () => ({ default: ({ children }: { children: React.ReactNode }) => <div>{children}</div> }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@/components/EvidenceDropzone", () => ({ EvidenceDropzone: () => <div /> }));
vi.mock("wouter", () => ({
  Link: ({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) => <a href={href} className={className}>{children}</a>,
  useLocation: () => ["/tasks", mocks.navigate],
  useSearch: () => mocks.search,
}));
vi.mock("@/lib/trpc", () => ({
  trpc: {
    useUtils: () => ({
      tasks: { list: { invalidate: vi.fn() } },
      dashboard: { stats: { invalidate: vi.fn() } },
      recommendations: { list: { invalidate: vi.fn() } },
      achievements: { all: { invalidate: vi.fn() } },
    }),
    members: { list: { useQuery: () => ({ data: [{ id: 1, name: "عبدالله ناصر" }] }) } },
    tasks: {
      list: { useQuery: () => ({ data: [mocks.task], isLoading: false }) },
      createMany: { useMutation: mocks.mutation },
      createEvidence: { useMutation: mocks.mutation },
      deleteEvidence: { useMutation: mocks.mutation },
      update: { useMutation: mocks.mutation },
      delete: { useMutation: mocks.mutation },
    },
    deleteAll: { tasks: { useMutation: mocks.mutation } },
    recommendations: { delete: { useMutation: mocks.mutation }, update: { useMutation: mocks.mutation } },
  },
}));

describe("Tasks deep-link assignee visibility", () => {
  beforeEach(() => {
    vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
      callback(0);
      return 1;
    });
    vi.stubGlobal("cancelAnimationFrame", vi.fn());
    Object.defineProperty(Element.prototype, "scrollIntoView", { configurable: true, value: vi.fn() });
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("shows assignee controls when a task opens from the general link", async () => {
    mocks.search = "task=1";
    render(<Tasks />);

    await waitFor(() => expect(screen.getByText("المنفذ")).toBeTruthy());
    expect(screen.getByPlaceholderText("اسم المنفذ")).toBeTruthy();
  });

  it("hides assignee controls when the same task opens from مهامي", async () => {
    mocks.search = "task=1&from=my-tasks&assignee=abdullah-nasser";
    render(<Tasks />);

    await waitFor(() => expect(screen.getByText("الحالة")).toBeTruthy());
    expect(screen.queryByText("المنفذ")).toBeNull();
    expect(screen.queryByPlaceholderText("اسم المنفذ")).toBeNull();
  });
});
