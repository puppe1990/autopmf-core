import type { AutoPmfConfig } from './config-schema.js';

export function createStarterConfig(): AutoPmfConfig {
  return {
    project: {
      spec: ['product.md'],
      editablePaths: ['src'],
    },
    feedback: {
      provider: 'http',
      pullUrl: 'https://example.com/api/feedback',
      markProcessedUrl: 'https://example.com/api/feedback/process',
    },
    commands: {
      test: 'npm test',
      build: 'npm run build',
      deploy: 'npm run deploy',
    },
    rules: {
      requireTests: true,
      maxFilesChanged: 10,
    },
  };
}
