import React, { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { MeetingDetailsEditor } from "./MeetingDetailsEditor";
import type { MeetingEditorDraft } from "@/lib/meetingEditor";

const initialDraft: MeetingEditorDraft = {
  title: "مبادرات الصيف", type: "دوري", date: "2026-06-09", startTime: "16:39", endTime: "18:33", secretary: "عبدالله ناصر", status: "مجدول",
};

function EditorHarness({ onSave }: { onSave: (draft: MeetingEditorDraft) => void }) {
  const [draft, setDraft] = useState(initialDraft);
  return <MeetingDetailsEditor draft={draft} isSaving={false} onChange={setDraft} onCancel={vi.fn()} onSave={() => onSave(draft)} />;
}

describe("MeetingDetailsEditor", () => {
  it("shows the current values and sends the edited meeting draft on save", () => {
    const onSave = vi.fn();
    render(<EditorHarness onSave={onSave} />);

    expect((screen.getByLabelText("عنوان الاجتماع") as HTMLInputElement).value).toBe("مبادرات الصيف");
    expect((screen.getByLabelText("أمين الاجتماع") as HTMLInputElement).value).toBe("عبدالله ناصر");

    fireEvent.change(screen.getByLabelText("عنوان الاجتماع"), { target: { value: "مبادرات الصيف المحدثة" } });
    fireEvent.click(screen.getByRole("button", { name: "حفظ التعديلات" }));

    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ title: "مبادرات الصيف المحدثة", status: "مجدول", date: "2026-06-09" }));
  });
});
