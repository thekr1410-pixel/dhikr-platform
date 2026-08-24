export type MeetingEditorDraft = {
  title: string;
  type: "عادي" | "طارئ" | "دوري" | "استثنائي";
  date: string;
  startTime: string;
  endTime: string;
  secretary: string;
  status: "مجدول" | "جارٍ" | "منتهٍ" | "ملغى";
};

export function toMeetingEditorDraft(meeting: {
  title: string;
  type: MeetingEditorDraft["type"];
  date: Date | string;
  startTime?: string | null;
  endTime?: string | null;
  secretary?: string | null;
  status: MeetingEditorDraft["status"];
}): MeetingEditorDraft {
  return {
    title: meeting.title,
    type: meeting.type,
    date: new Date(meeting.date).toISOString().slice(0, 10),
    startTime: meeting.startTime ?? "",
    endTime: meeting.endTime ?? "",
    secretary: meeting.secretary ?? "",
    status: meeting.status,
  };
}

export function toMeetingUpdateInput(meetingId: number, draft: MeetingEditorDraft) {
  return {
    id: meetingId,
    title: draft.title.trim(),
    type: draft.type,
    date: draft.date,
    startTime: draft.startTime || undefined,
    endTime: draft.endTime || undefined,
    secretary: draft.secretary.trim() || undefined,
    status: draft.status,
  };
}
