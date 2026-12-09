import { useState } from "react";

import { backgroundImageUrl } from "@/lib/backgroundImage";
import { blurRadiusPx } from "@/lib/settings";

export function BackgroundImage({ id, blur }: { id: number; blur: number }) {
  const [loaded, setLoaded] = useState(false);
  const radius = blurRadiusPx(blur);
  return (
    <>
      <img
        src={backgroundImageUrl(id)}
        alt=""
        onLoad={() => setLoaded(true)}
        className={`pointer-events-none fixed inset-0 -z-10 h-full w-full object-cover transition-opacity duration-500 ${loaded ? "opacity-100" : "opacity-0"}`}
      />
      {/* filter on the image itself would fade its edges, and hiding that means enlarging the picture */}
      {radius > 0 && (
        <div className="pointer-events-none fixed inset-0 -z-10" style={{ backdropFilter: `blur(${radius}px)` }} />
      )}
    </>
  );
}
