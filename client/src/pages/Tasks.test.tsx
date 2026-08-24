import React from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { EditTaskForm } from "./Tasks";

vi.mock("@/lib/trpc", () => ({
  trpc: {
    useUtils: () => ({ tasks: { list: { invalidate: vi.fn() } } }),
    members: { list: { useQuery: () => ({ data: [{ id: 1, name: "عبدالله ناصر" }] }) } },
    tasks: {
      createEvidence: { useMutation: () => ({ mutateAsync: vi.fn() }) },
      deleteEvidence: { useMutation: () => ({ mutateAsync: vi.fn() }) },
    },
  },
}));

vi.mock("@/components/EvidenceDropzone", () => ({
  EvidenceDropzone: () => <div data-testid="evidence-dropzone" />,
}));

const formProps = {
  item: { id: 1, evidences: [] },
  editTitle: "مهمة متابعة",
  setEditTitle: vi.fn(),
  editDesc: "",
  setEditDesc: vi.fn(),
  editAssignee: "أخرى",
  setEditAssignee: vi.fn(),
  editAssigneeOther: "اسم مخصص",
  setEditAssigneeOther: vi.fn(),
  editStatus: "جاري التنفيذ",
  setEditStatus: vi.fn(),
  editDue: "2026-08-26",
  setEditDue: vi.fn(),
  updateTask: { mutate: vi.fn(), isPending: false },
  onCancel: vi.fn(),
};

describe("EditTaskForm assignee visibility", () => {
  afterEach(() => cleanup());

  it("shows assignee fields from the general tasks page", () => {
    render(<EditTaskForm {...formProps} hideAssigneeFields={false} />);

    expect(screen.getByText("المنفذ")).toBeTruthy();
    expect(screen.getByPlaceholderText("اسم المنفذ")).toBeTruthy();
  });

  it("hides assignee fields when the task is opened from مهامي", () => {
    render(<EditTaskForm {...formProps} hideAssigneeFields />);

    expect(screen.queryByText("المنفذ")).toBeNull();
    expect(screen.queryByPlaceholderText("اسم المنفذ")).toBeNull();
  });
});
