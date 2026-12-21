import { useSyncExternalStore } from "react";
import type { Analysis, Improvement } from "./analysis";

// The current analysis lives in memory only: nothing is saved, and a page
// refresh clears it. All screens read and write through this module.
export interface Session {
  resume: File | null;
  jobDescription: string;
  analysis: Analysis | null;
  improvement: Improvement | null;
}

const EMPTY: Session = { resume: null, jobDescription: "", analysis: null, improvement: null };

let state: Session = EMPTY;
const listeners = new Set<() => void>();

export function setSession(patch: Partial<Session>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

export function resetSession() {
  setSession(EMPTY);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useSession(): Session {
  return useSyncExternalStore(subscribe, () => state, () => EMPTY);
}
