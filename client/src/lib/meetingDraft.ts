export const NEW_MEETING_DRAFT_KEY = "dhikr:new-meeting-draft:v1";

export type NewMeetingDraft = {
  title: string;
  type: "عادي" | "طارئ" | "دوري" | "استثنائي";
  date: string;
  startTime: string;
  endTime: string;
  secretary: string;
  attendees: { memberName: string; status: "حاضر" | "معتذر" | "غائب" }[];
  topics: { title: string; description: string; isCompleted?: boolean }[];
  recommendations: { title: string; description: string; assignee: string; assigneeIsOther?: boolean; dueDate: string }[];
  ideas: { title: string; description: string }[];
  activeTopicIndex: number;
  topicDurationMinutes: number;
  remainingSeconds: number;
  isSoundAlertEnabled: boolean;
  savedAt: string;
};

export function loadNewMeetingDraft(): NewMeetingDraft | null {
  try {
    const rawDraft = window.localStorage.getItem(NEW_MEETING_DRAFT_KEY);
    if (!rawDraft) return null;
    const draft = JSON.parse(rawDraft) as Partial<NewMeetingDraft>;
    if (typeof draft.title !== "string" || !Array.isArray(draft.attendees) || !Array.isArray(draft.topics)) return null;
    return draft as NewMeetingDraft;
  } catch {
    return null;
  }
}

export function saveNewMeetingDraft(draft: NewMeetingDraft) {
  window.localStorage.setItem(NEW_MEETING_DRAFT_KEY, JSON.stringify(draft));
}

export function clearNewMeetingDraft() {
  window.localStorage.removeItem(NEW_MEETING_DRAFT_KEY);
}

export function hasMeetingDraftContent(draft: Omit<NewMeetingDraft, "savedAt">) {
  return Boolean(
    draft.title.trim() || draft.date || draft.startTime || draft.endTime || draft.secretary.trim()
    || draft.attendees.some((attendee) => attendee.memberName.trim())
    || draft.topics.some((topic) => topic.title.trim() || topic.description.trim())
    || draft.recommendations.some((recommendation) => recommendation.title.trim() || recommendation.description.trim() || recommendation.assignee.trim() || recommendation.dueDate)
    || draft.ideas.some((idea) => idea.title.trim() || idea.description.trim()),
  );
}
