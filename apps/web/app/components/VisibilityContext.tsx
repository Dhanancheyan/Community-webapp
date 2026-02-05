"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

type VisibilityState = {
  showTimestamps: boolean;
  showIds: boolean;
  setShowTimestamps: (value: boolean) => void;
  setShowIds: (value: boolean) => void;
};

const VisibilityContext = createContext<VisibilityState | null>(null);
const STORAGE_KEY = "ui.visibility";

function loadVisibility() {
  if (typeof window === "undefined") {
    return { showTimestamps: true, showIds: true };
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { showTimestamps: true, showIds: true };
    const parsed = JSON.parse(raw);
    return {
      showTimestamps: parsed?.showTimestamps !== false,
      showIds: parsed?.showIds !== false,
    };
  } catch {
    return { showTimestamps: true, showIds: true };
  }
}

export function VisibilityProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const initial = useMemo(() => loadVisibility(), []);
  const [showTimestamps, setShowTimestamps] = useState(
    initial.showTimestamps
  );
  const [showIds, setShowIds] = useState(initial.showIds);

  useEffect(() => {
    if (typeof window === "undefined") return;
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ showTimestamps, showIds })
    );
  }, [showTimestamps, showIds]);

  const value = useMemo(
    () => ({
      showTimestamps,
      showIds,
      setShowTimestamps,
      setShowIds,
    }),
    [showTimestamps, showIds]
  );

  return (
    <VisibilityContext.Provider value={value}>
      {children}
    </VisibilityContext.Provider>
  );
}

export function useVisibility() {
  const ctx = useContext(VisibilityContext);
  if (!ctx) {
    return {
      showTimestamps: true,
      showIds: true,
      setShowTimestamps: () => undefined,
      setShowIds: () => undefined,
    };
  }
  return ctx;
}
