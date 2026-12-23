import type { Settings, Startpage, Theme } from "@/api";
import { client } from "@/api/client.gen";
import { defaultSearchEngine, defaultSearchPlaceholder } from "@/lib/settings";

export type FakeApiOptions = {
  settings?: Partial<Settings>;
  groups?: Startpage["groups"];
  backgroundImageIds?: number[];
  themeNames?: string[];
  displayName?: string;
};

type Handler = (request: Request, id: number) => Response | Promise<Response>;

const theme = (name: string, id: number): Theme => ({
  id,
  name,
  mode: name === "light" ? "light" : "dark",
  background: `#00000${id}`,
  foreground: "#fff",
  card: "#000",
  cardForeground: "#fff",
  primary: "#fff",
  primaryForeground: "#000",
  secondary: "#111",
  secondaryForeground: "#fff",
  muted: "#111",
  mutedForeground: "#999",
  accent: "#222",
  accentForeground: "#fff",
  destructive: "#f00",
  border: "#333",
  input: "#333",
  ring: "#555",
});

const defaultSettings: Settings = {
  searchEngine: defaultSearchEngine,
  searchPlaceholder: defaultSearchPlaceholder,
  showNameInGreeting: false,
  calendarLink: "",
  themeId: null,
  showWeather: false,
  detailedWeather: false,
  backgroundImageId: null,
  backgroundEnabled: false,
  backgroundBlur: 0,
  cardOpacity: 100,
  cardBlur: 0,
  capitaliseAppNames: false,
};

const noContent = () => new Response(null, { status: 204 });

/** Replaces the API client's transport with an in-memory Startpage. Override or add routes with `on`. */
export function installFakeApi({
  settings,
  groups = [{ id: 1, name: "", style: "tiles", collapsed: false, apps: [] }],
  backgroundImageIds = [],
  themeNames = ["light", "dark"],
  displayName = "Sam",
}: FakeApiOptions = {}) {
  const startpage: Startpage = {
    groups,
    backgroundImages: backgroundImageIds.map((id) => ({ id })),
    settings: { ...defaultSettings, ...settings },
  };
  const themes = themeNames.map((name, i) => theme(name, i + 1));
  const settingsUpdates: unknown[] = [];
  const routes = new Map<string, Handler>();
  const on = (route: string, handler: Handler) => void routes.set(route, handler);

  on("GET /api/startpage", () => Response.json(startpage));
  on("GET /api/themes", () => Response.json(themes));
  on("GET /api/me", () => Response.json({ displayName }));
  on("PATCH /api/settings", async (request) => {
    const changes = await request.json();
    settingsUpdates.push(changes);
    Object.assign(startpage.settings, changes);
    return noContent();
  });
  on("POST /api/background-images", () => {
    const id = Math.max(0, ...startpage.backgroundImages.map((image) => image.id)) + 1;
    startpage.backgroundImages.unshift({ id });
    return Response.json({ id }, { status: 201 });
  });

  on("DELETE /api/background-images/{id}", (_, id) => {
    startpage.backgroundImages = startpage.backgroundImages.filter((image) => image.id !== id);
    if (startpage.settings.backgroundImageId === id) startpage.settings.backgroundImageId = null;
    return noContent();
  });

  client.setConfig({
    baseUrl: window.location.origin,
    fetch: async (input) => {
      const request = input as Request;
      const { pathname } = new URL(request.url);
      const route = `${request.method} ${pathname.replace(/\/\d+(?=\/|$)/, "/{id}")}`;
      const handler = routes.get(route);
      if (!handler) throw new Error(`fake API has no route for ${route}`);
      return handler(request, Number(/\/(\d+)(?=\/|$)/.exec(pathname)?.[1]));
    },
  });

  return { startpage, themes, settingsUpdates, on };
}
