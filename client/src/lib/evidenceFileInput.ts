export const EVIDENCE_MAX_SIZE_MB = 30;

export type EvidenceFileCandidate = { size: number };

export function partitionEvidenceFiles<T extends EvidenceFileCandidate>(files: T[], maxSizeMb = EVIDENCE_MAX_SIZE_MB) {
  const maxBytes = maxSizeMb * 1024 * 1024;
  return {
    accepted: files.filter((file) => file.size <= maxBytes),
    rejected: files.filter((file) => file.size > maxBytes),
  };
}
