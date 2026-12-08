import { Icon } from "@iconify/react";
import { useQuery } from "@tanstack/react-query";

import { Skeleton } from "@/components/ui/skeleton";
import { loadWeather, readFreshWeather, type WeatherDeps } from "@/lib/weather";

const timeoutMs = 10_000;

const browser: WeatherDeps = {
  getPosition: () =>
    new Promise((resolve, reject) =>
      navigator.geolocation.getCurrentPosition(({ coords }) => resolve(coords), reject, { timeout: timeoutMs }),
    ),
  fetch: (url) => fetch(url, { signal: AbortSignal.timeout(timeoutMs) }),
  storage: {
    getItem: (key) => localStorage.getItem(key),
    setItem: (key, value) => localStorage.setItem(key, value),
  },
  now: Date.now,
};

const box = "h-20 w-72";

export function Weather({ detailed }: { detailed: boolean }) {
  const { data: weather } = useQuery({
    queryKey: ["weather"],
    queryFn: () => loadWeather(browser),
    initialData: () => readFreshWeather(browser),
    staleTime: Infinity,
    gcTime: 0,
    // offline must fail and hide rather than pause on the skeleton
    networkMode: "always",
  });

  if (weather === null) return null;
  if (!weather) return <Skeleton className={box} />;
  return (
    <div className={`${box} flex items-center gap-4 lg:justify-end`}>
      <Icon icon={weather.icon} aria-hidden className="size-14 shrink-0 text-primary" />
      <div className="min-w-0">
        <div className="text-3xl font-bold">{Math.round(weather.temperature)}°C</div>
        <div className="truncate text-sm text-muted-foreground">{weather.description}</div>
        {detailed && (
          <div className="truncate text-sm text-muted-foreground">
            Feels like {Math.round(weather.feelsLike)}°C · Rain {weather.rainChance}%
          </div>
        )}
      </div>
    </div>
  );
}
