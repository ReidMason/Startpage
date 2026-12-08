import { Icon } from "@iconify/react";
import { useQuery } from "@tanstack/react-query";

import { Skeleton } from "@/components/ui/skeleton";
import { browserStorage } from "@/lib/storage";
import { loadWeather, readFreshWeather, type WeatherDeps } from "@/lib/weather";

const timeoutMs = 10_000;

const browserDeps: WeatherDeps = {
  getPosition: () =>
    new Promise((resolve, reject) =>
      navigator.geolocation.getCurrentPosition(({ coords }) => resolve(coords), reject, { timeout: timeoutMs }),
    ),
  fetch: (url) => fetch(url, { signal: AbortSignal.timeout(timeoutMs) }),
  storage: browserStorage,
  now: Date.now,
};

const weatherSize = "h-20 w-72 max-w-full";

export function Weather({ detailed }: { detailed: boolean }) {
  const { data: weather } = useQuery({
    queryKey: ["weather"],
    queryFn: () => loadWeather(browserDeps),
    initialData: () => readFreshWeather(browserDeps),
    staleTime: Infinity,
    gcTime: 0,
    // offline must fail and hide rather than pause on the skeleton
    networkMode: "always",
  });

  if (weather === null) return null;
  if (!weather) return <Skeleton className={weatherSize} />;
  return (
    <div className={`${weatherSize} flex items-center gap-3 sm:gap-4 lg:justify-end`}>
      <Icon icon={weather.icon} aria-hidden className="size-10 shrink-0 sm:size-14 text-primary" />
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
