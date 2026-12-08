import { describe, expect, it, vi } from "vitest";
import { loadWeather, readFreshWeather, type WeatherDeps } from "./weather";

const hour = (iso: string) => Date.parse(iso) / 1000;

const openMeteo = (current: Record<string, unknown> = {}) => ({
  current: {
    time: hour("2026-12-08T14:45Z"),
    temperature_2m: 7.4,
    apparent_temperature: 4.1,
    weather_code: 0,
    is_day: 1,
    ...current,
  },
  hourly: {
    time: [hour("2026-12-08T13:00Z"), hour("2026-12-08T14:00Z"), hour("2026-12-08T15:00Z")],
    precipitation_probability: [10, 35, 80],
  },
});

function fakes(body: unknown = openMeteo()) {
  const requests: URL[] = [];
  const stored = new Map<string, string>();
  const deps: WeatherDeps = {
    getPosition: async () => ({ latitude: 51.507351, longitude: -0.127758 }),
    fetch: async (url) => {
      requests.push(new URL(url));
      return Response.json(body);
    },
    storage: { getItem: (key) => stored.get(key) ?? null, setItem: (key, value) => void stored.set(key, value) },
    now: () => clock,
  };
  let clock = Date.parse("2026-12-08T14:50Z");
  const advance = (ms: number) => {
    clock += ms;
  };
  return { deps, requests, stored, advance };
}

describe("loadWeather", () => {
  it("reads current conditions from Open-Meteo", async () => {
    const { deps } = fakes();

    expect(await loadWeather(deps)).toEqual({
      description: "Sunny",
      icon: "lucide:sun",
      temperature: 7.4,
      feelsLike: 4.1,
      rainChance: 80,
    });
  });

  it("sends Open-Meteo only coordinates rounded to 2 decimals", async () => {
    const { deps, requests } = fakes();

    await loadWeather(deps);

    expect(requests).toHaveLength(1);
    expect(requests[0].origin + requests[0].pathname).toBe("https://api.open-meteo.com/v1/forecast");
    expect(Object.fromEntries(requests[0].searchParams)).toEqual({
      latitude: "51.51",
      longitude: "-0.13",
      current: "temperature_2m,apparent_temperature,weather_code,is_day",
      hourly: "precipitation_probability",
      forecast_days: "2",
      timeformat: "unixtime",
    });
  });

  it("takes rain chance from the next day's first entry in the last hour of a day", async () => {
    const { deps } = fakes({
      ...openMeteo({ time: hour("2026-12-08T23:45Z") }),
      hourly: { time: [hour("2026-12-08T23:00Z"), hour("2026-12-09T00:00Z")], precipitation_probability: [20, 65] },
    });

    expect(await loadWeather(deps)).toMatchObject({ rainChance: 65 });
  });

  it("uses night wording and icon when Open-Meteo says it is not day", async () => {
    const { deps } = fakes(openMeteo({ is_day: 0 }));

    expect(await loadWeather(deps)).toMatchObject({ description: "Clear", icon: "lucide:moon" });
  });
});

describe("an unanswered location prompt", () => {
  it("hides Weather after 30 seconds", async () => {
    vi.useFakeTimers();
    const { deps } = fakes();
    deps.getPosition = () => new Promise(() => {});
    let weather: unknown = "loading";

    void loadWeather(deps).then((result) => (weather = result));
    await vi.advanceTimersByTimeAsync(29_999);
    expect(weather).toBe("loading");
    await vi.advanceTimersByTimeAsync(1);
    expect(weather).toBeNull();

    vi.useRealTimers();
  });
});

const minutes = (n: number) => n * 60_000;

const noPosition = async (): Promise<never> => {
  throw new Error("position asked for");
};

describe("cached Weather", () => {
  it("is used for up to an hour without asking for position or calling Open-Meteo", async () => {
    const { deps, requests, advance } = fakes();
    const first = await loadWeather(deps);
    advance(minutes(59));
    deps.getPosition = noPosition;

    expect(readFreshWeather(deps)).toEqual(first);
    expect(await loadWeather(deps)).toEqual(first);
    expect(requests).toHaveLength(1);
  });

  it("is refreshed once it is an hour old", async () => {
    const { deps, requests, advance } = fakes();
    await loadWeather(deps);
    advance(minutes(60));

    expect(readFreshWeather(deps)).toBeUndefined();
    await loadWeather(deps);
    expect(requests).toHaveLength(2);
  });

  it("is ignored when unreadable", async () => {
    const { deps, stored } = fakes();
    await loadWeather(deps);
    for (const key of stored.keys()) stored.set(key, "{not json");

    expect(readFreshWeather(deps)).toBeUndefined();
    expect(await loadWeather(deps)).toMatchObject({ description: "Sunny" });
  });

  it("is optional: Weather still loads when storage is unavailable", async () => {
    const { deps } = fakes();
    const unavailable = () => {
      throw new Error("storage unavailable");
    };
    deps.storage = { getItem: unavailable, setItem: unavailable };

    expect(await loadWeather(deps)).toMatchObject({ description: "Sunny" });
  });
});

describe("unavailable Weather", () => {
  const failures: [string, Partial<WeatherDeps>][] = [
    ["location is denied or unavailable", { getPosition: noPosition }],
    ["Open-Meteo is unreachable", { fetch: async () => Promise.reject(new TypeError("offline")) }],
    ["Open-Meteo returns an error status", { fetch: async () => Response.json(openMeteo(), { status: 500 }) }],
    ["the response is not JSON", { fetch: async () => new Response("<html>") }],
    ["the response has no readings", { fetch: async () => Response.json({}) }],
    ["a reading is not a number", { fetch: async () => Response.json(openMeteo({ temperature_2m: null })) }],
    ["the weather code is unknown", { fetch: async () => Response.json(openMeteo({ weather_code: 42 })) }],
    ["the current hour has no rain chance", { fetch: async () => Response.json(openMeteo({ time: hour("2026-12-09T09:00Z") })) }],
  ];

  it.each(failures)("is null when %s, even with an expired reading", async (_, broken) => {
    const { deps, advance } = fakes();
    await loadWeather(deps);
    advance(minutes(61));

    expect(await loadWeather({ ...deps, ...broken })).toBeNull();
    expect(readFreshWeather(deps)).toBeUndefined();
  });
});
