import { useState } from "react";

import { backgroundImageUrl } from "@/lib/backgroundImage";

export function BackgroundImage({ id, blur }: { id: number; blur: number }) {
  const [loaded, setLoaded] = useState(false);
  const radius = blur / 4;
  // blur fades the edges to transparent, so the picture overhangs the window
  const overhang = radius * 2;
  return (
    <img
      src={backgroundImageUrl(id)}
      alt=""
      onLoad={() => setLoaded(true)}
      style={{
        filter: radius ? `blur(${radius}px)` : undefined,
        top: -overhang,
        left: -overhang,
        width: `calc(100% + ${overhang * 2}px)`,
        height: `calc(100% + ${overhang * 2}px)`,
      }}
      className={`pointer-events-none fixed -z-10 max-w-none object-cover transition-opacity duration-500 ${loaded ? "opacity-100" : "opacity-0"}`}
    />
  );
}
