"use client";

import { useSyncExternalStore } from "react";

export type Opportunity = {
  id: string;
  title: string;
  solicitationNumber: string;
  noticeType: string;
  agency: string;
  naics: string;
  setAside: string;
  responseDeadline: string;
  sourceUrl: string;
  description: string;
  createdAt: string;
};

export type CompanyProfile = {
  legalName: string;
  companySize: string;
  uei: string;
  naics: string[];
  capabilities: string;
  pastPerformance: string;
  psc: string[];
  certifications: string;
  geographicCoverage: string;
  contractVehicles: string;
  capacityNotes: string;
  setAsideDeclarations: string;
  reviewedAt: string;
};

const storageEvent = "capturelens:local-storage";
const subscribe = (callback: () => void) => {
  window.addEventListener(storageEvent, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(storageEvent, callback);
    window.removeEventListener("storage", callback);
  };
};

export function useStoredValue<T>(key: string, fallback: T): T {
  const raw = useSyncExternalStore(
    subscribe,
    () => window.localStorage.getItem(key),
    () => null,
  );
  if (raw === null) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveStoredValue<T>(key: string, value: T): void {
  window.localStorage.setItem(key, JSON.stringify(value));
  window.dispatchEvent(new Event(storageEvent));
}

export const OPPORTUNITIES_KEY = "capturelens.opportunities.v1";
export const PROFILE_KEY = "capturelens.company-profile.v1";
export const ASSESSMENTS_KEY = "capturelens.assessments.v1";
