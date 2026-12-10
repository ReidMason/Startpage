import type { Settings, SettingsUpdate } from "@/api";

export const defaultSearchEngine = "https://www.google.com/search?q=";

export const searchEnginePresets = [
  { name: "DuckDuckGo", url: "https://duckduckgo.com/?q=" },
  { name: "Google", url: defaultSearchEngine },
  { name: "Bing", url: "https://www.bing.com/search?q=" },
  { name: "Brave", url: "https://search.brave.com/search?q=" },
  { name: "Kagi", url: "https://kagi.com/search?q=" },
] as const;

export const calendarLinkPresets = [
  { name: "Google", url: "https://calendar.google.com" },
  { name: "Outlook", url: "https://outlook.live.com/calendar" },
  { name: "iCloud", url: "https://www.icloud.com/calendar" },
  { name: "Proton", url: "https://calendar.proton.me" },
] as const;

export const defaultSearchPlaceholder = "Search...";
export const maxSearchPlaceholderLength = 40;
export const maxPercent = 100;

export const blurRadiusPx = (percent: number) => percent / 2;

export function isValidHttpAddress(address: string): boolean {
  try {
    const { protocol, host } = new URL(address.trim());
    return (protocol === "http:" || protocol === "https:") && host !== "";
  } catch {
    return false;
  }
}

export const isValidCalendarLink = (address: string): boolean => address.trim() === "" || isValidHttpAddress(address);

export function changedSettings(saved: Settings, draft: Settings): SettingsUpdate {
  const changes: SettingsUpdate = {};
  if (draft.searchEngine !== saved.searchEngine) changes.searchEngine = draft.searchEngine;
  if (draft.searchPlaceholder !== saved.searchPlaceholder) changes.searchPlaceholder = draft.searchPlaceholder;
  if (draft.calendarLink !== saved.calendarLink) changes.calendarLink = draft.calendarLink;
  if (draft.showNameInGreeting !== saved.showNameInGreeting) changes.showNameInGreeting = draft.showNameInGreeting;
  if (draft.themeId !== saved.themeId) changes.themeId = draft.themeId;
  if (draft.showWeather !== saved.showWeather) changes.showWeather = draft.showWeather;
  if (draft.detailedWeather !== saved.detailedWeather) changes.detailedWeather = draft.detailedWeather;
  if (draft.backgroundImageId !== saved.backgroundImageId) changes.backgroundImageId = draft.backgroundImageId;
  if (draft.backgroundEnabled !== saved.backgroundEnabled) changes.backgroundEnabled = draft.backgroundEnabled;
  if (draft.backgroundBlur !== saved.backgroundBlur) changes.backgroundBlur = draft.backgroundBlur;
  if (draft.cardOpacity !== saved.cardOpacity) changes.cardOpacity = draft.cardOpacity;
  if (draft.cardBlur !== saved.cardBlur) changes.cardBlur = draft.cardBlur;
  if (draft.capitaliseAppNames !== saved.capitaliseAppNames) changes.capitaliseAppNames = draft.capitaliseAppNames;
  return changes;
}

export const withSelectedImage = (settings: Settings, backgroundImageId: number): Settings => ({
  ...settings,
  backgroundImageId,
  backgroundEnabled: true,
});

export const withoutImage = (settings: Settings, imageId: number): Settings =>
  settings.backgroundImageId === imageId ? { ...settings, backgroundImageId: null } : settings;
