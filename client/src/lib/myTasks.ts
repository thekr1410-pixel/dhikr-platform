export const MY_TASK_ASSIGNEES = [
  { slug: "abdullah-zaher", name: "عبدالله زاهر" },
  { slug: "abdullah-nasser", name: "عبدالله ناصر" },
] as const;

const LEGACY_ASSIGNEE_NAMES: Record<string, string> = {
  "عبدالله زاهر الشهري": "عبدالله زاهر",
  "عبدالله علي الشهري": "عبدالله زاهر",
  "عبدالله ناصر الشهري": "عبدالله ناصر",
};

export type MyWorkItem = {
  id: number;
  title: string;
  description?: string | null;
  assignee?: string | null;
  assigneeOther?: string | null;
  status: string;
  dueDate?: Date | string | null;
  source: "task" | "recommendation";
  recommendationId?: number | null;
};

export type MyWorkGroups = {
  overdue: MyWorkItem[];
  today: MyWorkItem[];
  upcoming: MyWorkItem[];
  unscheduled: MyWorkItem[];
};

export type MyWorkFilter = "in-progress" | "completed" | "overdue";

export function normalizeAssigneeName(value?: string | null) {
  if (!value) return "";
  return LEGACY_ASSIGNEE_NAMES[value] ?? value;
}

export function getMyWorkAssignee(item: MyWorkItem) {
  return normalizeAssigneeName(item.assignee === "أخرى" ? item.assigneeOther : item.assignee);
}

export function getMyWorkDestination(item: MyWorkItem, assigneeSlug?: string) {
  if (item.source === "recommendation" && item.recommendationId) return `/recommendations/${item.recommendationId}`;
  const sourceContext = assigneeSlug ? `&from=my-tasks&assignee=${encodeURIComponent(assigneeSlug)}` : "";
  return `/tasks?task=${item.id}${sourceContext}`;
}

export function isMyTasksTaskLocation(search: string) {
  return new URLSearchParams(search).get("from") === "my-tasks";
}

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function matchesMyWorkFilter(item: MyWorkItem, filter: MyWorkFilter, referenceDate = new Date()) {
  const isCompleted = ["تم الإنجاز", "منجزة"].includes(item.status);
  if (filter === "completed") return isCompleted;
  if (filter === "in-progress") return item.status === "جاري التنفيذ";
  if (isCompleted || item.status === "ملغاة" || !item.dueDate) return false;
  return startOfDay(new Date(item.dueDate)).getTime() < startOfDay(referenceDate).getTime();
}

export function groupMyWork(items: MyWorkItem[], assignee: string, referenceDate = new Date(), filter: MyWorkFilter = "in-progress"): MyWorkGroups {
  const today = startOfDay(referenceDate).getTime();
  const tomorrow = today + 24 * 60 * 60 * 1000;
  const result: MyWorkGroups = { overdue: [], today: [], upcoming: [], unscheduled: [] };

  items
    .filter((item) => getMyWorkAssignee(item) === assignee)
    .filter((item) => matchesMyWorkFilter(item, filter, referenceDate))
    .forEach((item) => {
      if (!item.dueDate) {
        result.unscheduled.push(item);
        return;
      }

      const due = startOfDay(new Date(item.dueDate)).getTime();
      if (due < today) result.overdue.push(item);
      else if (due < tomorrow) result.today.push(item);
      else result.upcoming.push(item);
    });

  (Object.keys(result) as Array<keyof MyWorkGroups>).forEach((key) => {
    result[key].sort((first, second) => {
      if (!first.dueDate) return 1;
      if (!second.dueDate) return -1;
      return new Date(first.dueDate).getTime() - new Date(second.dueDate).getTime();
    });
  });

  return result;
}
