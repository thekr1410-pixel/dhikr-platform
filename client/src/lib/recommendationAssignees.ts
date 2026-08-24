export const RECOMMENDATION_ASSIGNEES = ["عبدالله زاهر", "عبدالله ناصر"] as const;

export function isRecommendationAssignee(value: string) {
  return RECOMMENDATION_ASSIGNEES.includes(value as (typeof RECOMMENDATION_ASSIGNEES)[number]);
}
