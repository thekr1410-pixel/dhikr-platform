export function shouldDeleteDraftOnCancel(taskId: number | null) {
  return Number.isInteger(taskId) && (taskId ?? 0) > 0;
}

export function shouldCreateDraftForImmediateEvidence(taskId: number | null) {
  return !shouldDeleteDraftOnCancel(taskId);
}
