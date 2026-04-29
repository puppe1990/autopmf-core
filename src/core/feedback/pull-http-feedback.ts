import type { AutoPmfConfig } from '../config/config-schema.js';

export async function pullHttpFeedback(
  feedbackConfig: AutoPmfConfig['feedback'],
): Promise<string> {
  const response = await fetch(feedbackConfig.pullUrl);

  if (!response.ok) {
    throw new Error(`Feedback pull failed with status ${response.status}`);
  }

  return response.text();
}
