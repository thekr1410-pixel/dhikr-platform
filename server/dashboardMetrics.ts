export type DashboardWorkCounts = {
  totalRecommendations: number;
  doneRecommendations: number;
  totalTasks: number;
  doneTasks: number;
  inProgressRecommendations: number;
  inProgressTasks: number;
};

export function calculateDashboardWorkMetrics(counts: DashboardWorkCounts) {
  const totalWorkItems = counts.totalRecommendations + counts.totalTasks;
  const totalDone = counts.doneRecommendations + counts.doneTasks;
  return {
    totalWorkItems,
    totalDone,
    totalInProgress: counts.inProgressRecommendations + counts.inProgressTasks,
    achievementRate: totalWorkItems > 0 ? Math.round((totalDone / totalWorkItems) * 100) : 0,
  };
}
