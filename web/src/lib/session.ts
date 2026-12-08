import { getMe, logout } from "@/api";
import { clearCachedStartpage } from "@/lib/startpage";
import { browserStorage, withStorage } from "@/lib/storage";

const NAME_KEY = "startpage:displayName";

export const meQueryKey = ["me"] as const;

export function readCachedName(): string | undefined {
  return withStorage(browserStorage, undefined, (s) => s.getItem(NAME_KEY) ?? undefined);
}

function writeCachedName(name: string) {
  withStorage(browserStorage, undefined, (s) => s.setItem(NAME_KEY, name));
}

function clearCachedName() {
  withStorage(browserStorage, undefined, (s) => s.removeItem(NAME_KEY));
}

export function goToLogin() {
  clearCachedName();
  clearCachedStartpage();
  window.location.assign("/auth/login");
}

export async function fetchDisplayName(): Promise<string> {
  const { data, response } = await getMe();
  if (response?.status === 401) {
    goToLogin();
    // never settles so callers don't render while the browser navigates away
    return new Promise<string>(() => {});
  }
  if (!data) throw new Error(`GET /api/me failed: ${response?.status}`);
  writeCachedName(data.displayName);
  return data.displayName;
}

export async function signOut() {
  let destination: string | undefined;
  try {
    destination = (await logout()).data?.redirectUrl;
  } finally {
    clearCachedName();
    clearCachedStartpage();
    window.location.assign(destination ?? "/");
  }
}
