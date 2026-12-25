import type { UserProgressState } from "../../types/cloudverse";

export type BackendProvider = "local";

export function detectConfiguredBackend(): BackendProvider {
  return "local";
}

export interface CloudSyncAdapter {
  provider: BackendProvider;
  label: string;
  load: (userId: string) => Promise<UserProgressState | null>;
  save: (userId: string, state: UserProgressState) => Promise<void>;
}

export function getBackendStatusSummary(): {
  provider: BackendProvider;
  label: string;
  description: string;
} {
  return {
    provider: "local",
    label: "Firebase Authentication Only (Browser Storage)",
    description:
      "Sign-in, registration, verification, and password resets are handled by Firebase Authentication (Email/Password). No cloud database is connected — learning progress is stored locally in this browser per signed-in account.",
  };
}
