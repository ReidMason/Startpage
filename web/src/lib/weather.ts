import { withStorage } from "@/lib/storage";

export type WeatherReading = {
  description: string;
  icon: string;
  temperature: number;
  feelsLike: number;
  rainChance: number;
};

type Coordinates = { latitude: number; longitude: number };

export type WeatherDeps = {
  getPosition: () => Promise<Coordinates>;
  fetch: (url: string) => Promise<Response>;
  storage: () => Pick<Storage, "getItem" | "setItem">;
  now: () => number;
};

type Conditions = { description: string; icon: string };

const always = (description: string, icon: string) => {
  const conditions = { description, icon: `lucide:${icon}` };
  return { day: conditions, night: conditions };
};

const dayOrNight = (day: [string, string], night: [string, string]) => ({
  day: { description: day[0], icon: `lucide:${day[1]}` },
  night: { description: night[0], icon: `lucide:${night[1]}` },
});

const showers = (description: string) => dayOrNight([description, "cloud-sun-rain"], [description, "cloud-moon-rain"]);

const weatherCodes: Record<number, { day: Conditions; night: Conditions }> = {
  0: dayOrNight(["Sunny", "sun"], ["Clear", "moon"]),
  1: dayOrNight(["Mainly Sunny", "sun"], ["Mainly Clear", "moon"]),
  2: dayOrNight(["Partly Cloudy", "cloud-sun"], ["Partly Cloudy", "cloud-moon"]),
  3: always("Cloudy", "cloud"),
  45: always("Foggy", "cloud-fog"),
  48: always("Rime Fog", "cloud-fog"),
  51: always("Light Drizzle", "cloud-drizzle"),
  53: always("Drizzle", "cloud-drizzle"),
  55: always("Heavy Drizzle", "cloud-drizzle"),
  56: always("Light Freezing Drizzle", "cloud-drizzle"),
  57: always("Freezing Drizzle", "cloud-drizzle"),
  61: always("Light Rain", "cloud-rain"),
  63: always("Rain", "cloud-rain"),
  65: always("Heavy Rain", "cloud-rain-wind"),
  66: always("Light Freezing Rain", "cloud-rain"),
  67: always("Freezing Rain", "cloud-rain-wind"),
  71: always("Light Snow", "cloud-snow"),
  73: always("Snow", "cloud-snow"),
  75: always("Heavy Snow", "snowflake"),
  77: always("Snow Grains", "cloud-snow"),
  80: showers("Light Showers"),
  81: showers("Showers"),
  82: showers("Heavy Showers"),
  85: always("Light Snow Showers", "cloud-snow"),
  86: always("Snow Showers", "cloud-snow"),
  95: always("Thunderstorm", "cloud-lightning"),
  96: always("Light Thunderstorms With Hail", "cloud-hail"),
  99: always("Thunderstorm With Hail", "cloud-hail"),
};

type OpenMeteoResponse = {
  current: { time: number; temperature_2m: number; apparent_temperature: number; weather_code: number; is_day: number };
  hourly: { time: number[]; precipitation_probability: number[] };
};

const roundCoordinate = (degrees: number) => String(Math.round(degrees * 100) / 100);

function openMeteoUrl({ latitude, longitude }: Coordinates) {
  const params = new URLSearchParams({
    latitude: roundCoordinate(latitude),
    longitude: roundCoordinate(longitude),
    current: "temperature_2m,apparent_temperature,weather_code,is_day",
    hourly: "precipitation_probability",
    forecast_days: "2",
    timeformat: "unixtime",
  });
  return `https://api.open-meteo.com/v1/forecast?${params}`;
}

function toReading({ current, hourly }: OpenMeteoResponse): WeatherReading {
  const { description, icon } = weatherCodes[current.weather_code][current.is_day ? "day" : "night"];
  // precipitation_probability covers the hour before its timestamp
  const thisHour = hourly.time.findIndex((end) => end > current.time);
  const readings = {
    temperature: current.temperature_2m,
    feelsLike: current.apparent_temperature,
    rainChance: hourly.precipitation_probability[thisHour],
  };
  if (!Object.values(readings).every(Number.isFinite)) throw new Error("Open-Meteo response is missing readings");
  return { description, icon, ...readings };
}

const positionTimeoutMs = 30_000;

// geolocation's own timeout only starts once permission is granted
function withPositionTimeout<T>(position: Promise<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("position timed out")), positionTimeoutMs);
    position.then(resolve, reject).finally(() => clearTimeout(timer));
  });
}

const cacheKey = "startpage:weather";
const freshForMs = 60 * 60 * 1000;

export function readFreshWeather({ storage, now }: Pick<WeatherDeps, "storage" | "now">): WeatherReading | undefined {
  return withStorage(storage, undefined, (s) => {
    const { fetchedAt, weather } = JSON.parse(s.getItem(cacheKey) ?? "") as { fetchedAt: number; weather: WeatherReading };
    return now() - fetchedAt < freshForMs ? weather : undefined;
  });
}

function cacheWeather({ storage, now }: WeatherDeps, weather: WeatherReading) {
  withStorage(storage, undefined, (s) => s.setItem(cacheKey, JSON.stringify({ fetchedAt: now(), weather })));
}

export async function loadWeather(deps: WeatherDeps): Promise<WeatherReading | null> {
  const cached = readFreshWeather(deps);
  if (cached) return cached;
  try {
    const response = await deps.fetch(openMeteoUrl(await withPositionTimeout(deps.getPosition())));
    if (!response.ok) return null;
    const weather = toReading((await response.json()) as OpenMeteoResponse);
    cacheWeather(deps, weather);
    return weather;
  } catch {
    return null;
  }
}
