export const RECOMMENDATION_ASSIGNEES = ["عبدالله ناصر الشهري", "عبدالله علي الشهري"] as const;

export function isRecommendationAssignee(value: string) {
  return RECOMMENDATION_ASSIGNEES.includes(value as (typeof RECOMMENDATION_ASSIGNEES)[number]);
}
