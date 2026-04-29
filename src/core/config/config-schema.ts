import { z } from 'zod';

export const autoPmfConfigSchema = z.object({
  project: z.object({
    spec: z.array(z.string().min(1)).min(1),
    editablePaths: z.array(z.string().min(1)).min(1),
  }),
  feedback: z.object({
    provider: z.literal('http'),
    pullUrl: z.url(),
    markProcessedUrl: z.url(),
  }),
  commands: z.object({
    test: z.string().min(1),
    build: z.string().min(1),
    deploy: z.string().min(1),
  }),
  rules: z.object({
    requireTests: z.boolean(),
    maxFilesChanged: z.number().int().positive(),
  }),
});

export type AutoPmfConfig = z.infer<typeof autoPmfConfigSchema>;
