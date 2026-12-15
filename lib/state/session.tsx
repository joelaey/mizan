"use client";

import {
  createContext,
  useCallback,
  useContext,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { DebiasResultSchema, type DebiasResult } from "@/lib/schemas";

export interface MizanSessionState {
  datasetId: string | null;
  modelId: string | null;
  originalModelId: string | null;
  debiasId: string | null;
  lastDebias: DebiasResult | null;
  sensitiveAttributes: string[];
  targetColumn: string | null;
}

const DEFAULT_SESSION: MizanSessionState = {
  datasetId: null,
  modelId: null,
  originalModelId: null,
  debiasId: null,
  lastDebias: null,
  sensitiveAttributes: [],
  targetColumn: null,
};

const STORAGE_KEY = "mizan-session";
const listeners = new Set<() => void>();
let cachedRaw: string | null = null;
let cachedSnapshot: MizanSessionState = DEFAULT_SESSION;

function readSessionStorage(): MizanSessionState {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) {
      return cachedSnapshot;
    }
    cachedRaw = raw;
    if (!raw) {
      cachedSnapshot = DEFAULT_SESSION;
      return cachedSnapshot;
    }
    const parsed = JSON.parse(raw) as Partial<MizanSessionState>;
    const parsedDebias = DebiasResultSchema.safeParse(parsed.lastDebias);

    cachedSnapshot = {
      datasetId: typeof parsed.datasetId === "string" ? parsed.datasetId : null,
      modelId: typeof parsed.modelId === "string" ? parsed.modelId : null,
      originalModelId:
        typeof parsed.originalModelId === "string"
          ? parsed.originalModelId
          : null,
      debiasId: typeof parsed.debiasId === "string" ? parsed.debiasId : null,
      lastDebias: parsedDebias.success ? parsedDebias.data : null,
      sensitiveAttributes: Array.isArray(parsed.sensitiveAttributes)
        ? parsed.sensitiveAttributes.filter(
            (item): item is string => typeof item === "string"
          )
        : [],
      targetColumn:
        typeof parsed.targetColumn === "string" ? parsed.targetColumn : null,
    };
    return cachedSnapshot;
  } catch {
    return DEFAULT_SESSION;
  }
}

function writeSessionStorage(next: MizanSessionState): void {
  try {
    const raw = JSON.stringify(next);
    cachedRaw = raw;
    cachedSnapshot = next;
    window.sessionStorage.setItem(STORAGE_KEY, raw);
  } catch {
    // Abaikan error jika sessionStorage tidak tersedia
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getServerSnapshot(): MizanSessionState {
  return DEFAULT_SESSION;
}

interface SessionContextValue extends MizanSessionState {
  setSession: (patch: Partial<MizanSessionState>) => void;
  resetSession: () => void;
}

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const state = useSyncExternalStore(
    subscribe,
    readSessionStorage,
    getServerSnapshot
  );

  const setSession = useCallback((patch: Partial<MizanSessionState>) => {
    const current = readSessionStorage();
    writeSessionStorage({ ...current, ...patch });
  }, []);

  const resetSession = useCallback(() => {
    writeSessionStorage(DEFAULT_SESSION);
  }, []);

  return (
    <SessionContext.Provider value={{ ...state, setSession, resetSession }}>
      {children}
    </SessionContext.Provider>
  );
}

export function useSession(): SessionContextValue {
  const ctx = useContext(SessionContext);
  if (!ctx) {
    throw new Error("useSession harus digunakan di dalam SessionProvider");
  }
  return ctx;
}
