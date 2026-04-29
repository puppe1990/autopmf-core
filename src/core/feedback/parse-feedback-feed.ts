export interface NormalizedFeedbackEntry {
  timestamp: string;
  grade: number;
  comments: string;
  suggestion: string;
}

export interface ParsedFeedbackFeed {
  validEntries: NormalizedFeedbackEntry[];
  skippedCount: number;
  totalEntries: number;
  averageNps: number;
  timestamps: string[];
}

export function parseFeedbackFeed(rawFeed: string): ParsedFeedbackFeed {
  const lines = rawFeed.split('\n').filter((line) => line.trim().length > 0);
  const validEntries: NormalizedFeedbackEntry[] = [];
  let skippedCount = 0;

  for (const line of lines) {
    try {
      const parsed = JSON.parse(line) as Record<string, unknown>;
      const normalized = normalizeFeedbackEntry(parsed);

      if (!normalized) {
        skippedCount++;
        continue;
      }

      validEntries.push(normalized);
    } catch {
      skippedCount++;
    }
  }

  const totalGrade = validEntries.reduce((sum, entry) => sum + entry.grade, 0);

  return {
    validEntries,
    skippedCount,
    totalEntries: lines.length,
    averageNps:
      validEntries.length === 0
        ? 0
        : Math.round((totalGrade / validEntries.length) * 10) / 10,
    timestamps: validEntries.map((entry) => entry.timestamp),
  };
}

function normalizeFeedbackEntry(
  entry: Record<string, unknown>,
): NormalizedFeedbackEntry | null {
  if (typeof entry.timestamp !== 'string' || entry.timestamp.length === 0) {
    return null;
  }

  const grade = Number(entry.grade);
  if (!Number.isFinite(grade) || grade < 0 || grade > 10) {
    return null;
  }

  return {
    timestamp: entry.timestamp,
    grade,
    comments: typeof entry.comments === 'string' ? entry.comments : '',
    suggestion: typeof entry.suggestion === 'string' ? entry.suggestion : '',
  };
}
