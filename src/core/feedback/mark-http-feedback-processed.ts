import type { AutoPmfConfig } from '../config/config-schema.js';

export async function markHttpFeedbackProcessed(
  feedbackConfig: AutoPmfConfig['feedback'],
  timestamps: string[],
): Promise<void> {
  const response = await fetch(feedbackConfig.markProcessedUrl, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
    },
    body: JSON.stringify({ timestamps }),
  });

  if (!response.ok) {
    throw new Error(
      `Feedback mark-processed failed with status ${response.status}`,
    );
  }
}
