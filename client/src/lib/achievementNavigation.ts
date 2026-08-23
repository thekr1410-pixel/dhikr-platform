export type AchievementItem = {
  source?: "task" | "recommendation";
  id?: number;
  recommendationId?: number;
};

export function getAchievementDestination(item: AchievementItem) {
  if (item.source === "recommendation" && item.recommendationId) {
    return `/recommendations/${item.recommendationId}`;
  }

  return `/tasks?tab=done${item.id ? `&task=${item.id}` : ""}`;
}

export function getTaskIdFromLocation(location: string) {
  const queryIndex = location.indexOf("?");
  const query = queryIndex === -1
    ? (location.startsWith("?") ? location.slice(1) : location)
    : location.slice(queryIndex + 1);

  const taskId = Number(new URLSearchParams(query).get("task"));
  return Number.isInteger(taskId) && taskId > 0 ? taskId : null;
}
