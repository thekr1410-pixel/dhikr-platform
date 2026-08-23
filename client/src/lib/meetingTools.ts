export function formatMeetingCountdown(totalSeconds: number) {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safeSeconds / 60);
  const seconds = safeSeconds % 60;

  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function getMeetingProgress(completedTopics: number, totalTopics: number) {
  if (totalTopics <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((completedTopics / totalTopics) * 100)));
}
