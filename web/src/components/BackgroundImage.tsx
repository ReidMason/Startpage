import { useState } from "react";

import { backgroundImageUrl } from "@/lib/backgroundImage";

export function BackgroundImage({ id }: { id: number }) {
  const [loaded, setLoaded] = useState(false);
  return (
    <img
      src={backgroundImageUrl(id)}
      alt=""
      onLoad={() => setLoaded(true)}
      className={`pointer-events-none fixed inset-0 -z-10 h-full w-full object-cover transition-opacity duration-500 ${loaded ? "opacity-100" : "opacity-0"}`}
    />
  );
}
