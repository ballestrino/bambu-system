import { useMemo, useSyncExternalStore } from "react";

// Las horas nominales guardadas con nombre en este navegador (una cookie).
export type SavedOption = { name: string; value: number };

const COOKIE_KEY = "nominal-hours-saved-options";
const CHANGE_EVENT = "bambu-nominal-hour-options";

const normalizeSavedOption = (item: unknown): SavedOption | null => {
  // Las primeras se guardaban como un número suelto.
  if (typeof item === "number") return { name: `Opción ($${item})`, value: item };
  if (typeof item !== "object" || item === null) return null;
  const { name, value } = item as { name?: unknown; value?: unknown };
  return typeof name === "string" && typeof value === "number" ? { name, value } : null;
};

const readCookie = () => document.cookie.match(new RegExp(`(^| )${COOKIE_KEY}=([^;]+)`))?.[2] ?? "";

const parseOptions = (cookie: string): SavedOption[] => {
  if (!cookie) return [];
  try {
    const parsed: unknown = JSON.parse(decodeURIComponent(cookie));
    return Array.isArray(parsed) ? parsed.map(normalizeSavedOption).filter((item): item is SavedOption => item !== null) : [];
  } catch (error) {
    console.error("Failed to parse saved nominal hours", error);
    return [];
  }
};

const subscribe = (onChange: () => void) => {
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => window.removeEventListener(CHANGE_EVENT, onChange);
};

export const saveNominalHourOptions = (options: SavedOption[]) => {
  const date = new Date();
  date.setFullYear(date.getFullYear() + 1);
  document.cookie = `${COOKIE_KEY}=${encodeURIComponent(JSON.stringify(options))}; path=/; expires=${date.toUTCString()}`;
  window.dispatchEvent(new Event(CHANGE_EVENT));
};

export const useNominalHourOptions = () => {
  const cookie = useSyncExternalStore(subscribe, readCookie, () => "");
  return useMemo(() => parseOptions(cookie), [cookie]);
};
