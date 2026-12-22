export const QA_PROJECT_ID = 'prj_54xZriv1qBcJTuNqy8nLoSSB04u1';

export function qaGateEnabled(env: Record<string, string | undefined> = process.env) {
  return env.VERCEL_PROJECT_ID === QA_PROJECT_ID || env.QA_GATE_ENABLED === 'true';
}
