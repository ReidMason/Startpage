import type { ReactNode } from "react";

export function Dependent({ children }: { children: ReactNode }) {
  return <div className="ml-1 border-l border-border pl-4">{children}</div>;
}
