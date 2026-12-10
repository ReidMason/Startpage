import { Icon } from "@iconify/react";

import type { Settings, Theme } from "@/api";
import { PercentSlider } from "@/components/PercentSlider";
import { Switch } from "@/components/Switch";
import { resolveTheme, themeLabel, themeVariables } from "@/lib/theme";

type Props = {
  draft: Settings;
  themes: Theme[];
  onChange: (draft: Settings) => void;
};

export function ThemeSettings({ draft, themes, onChange }: Props) {
  const tiles = [
    { id: null, label: "System", theme: resolveTheme(themes, null, false), darkHalf: resolveTheme(themes, null, true) },
    ...themes.map((theme) => ({ id: theme.id, label: themeLabel(theme.name), theme, darkHalf: undefined })),
  ];

  return (
    <div className="flex flex-col gap-6">
      <div role="radiogroup" aria-label="Theme" className="grid grid-cols-2 gap-3">
        {tiles.map(({ id, label, theme, darkHalf }) => (
          <label key={label} className="relative cursor-pointer text-center text-sm">
            <input
              type="radio"
              name="theme"
              checked={draft.themeId === id}
              onChange={() => onChange({ ...draft, themeId: id })}
              className="peer sr-only"
            />
            <span
              aria-hidden
              className="relative block aspect-4/3 overflow-hidden rounded-lg border border-border peer-checked:ring-2 peer-checked:ring-primary peer-checked:ring-offset-2 peer-checked:ring-offset-background peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-foreground"
            >
              <ThemePreview theme={theme} />
              {darkHalf && <ThemePreview theme={darkHalf} className="[clip-path:inset(0_0_0_50%)]" />}
            </span>
            <span className="mt-2 block">{label}</span>
            <span className="absolute top-1 right-1 hidden rounded-full bg-primary p-0.5 text-primary-foreground ring-1 ring-primary-foreground peer-checked:block">
              <Icon icon="lucide:check" aria-hidden className="size-3" />
            </span>
          </label>
        ))}
      </div>
      <PercentSlider label="Card opacity" value={draft.cardOpacity} onChange={(cardOpacity) => onChange({ ...draft, cardOpacity })} />
      <PercentSlider label="Card blur" value={draft.cardBlur} onChange={(cardBlur) => onChange({ ...draft, cardBlur })} />
      <Switch label="Capitalise app names" checked={draft.capitaliseAppNames} onChange={(capitaliseAppNames) => onChange({ ...draft, capitaliseAppNames })} />
    </div>
  );
}

function ThemePreview({ theme, className = "" }: { theme: Theme | undefined; className?: string }) {
  return (
    <span
      style={theme && themeVariables(theme)}
      className={`absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-background p-2 ${className}`}
    >
      <span className="h-1.5 w-1/2 rounded-full bg-foreground" />
      <span className="h-2.5 w-3/4 rounded-full bg-secondary" />
      <span className="grid w-full grid-cols-3 gap-1">
        {[0, 1, 2].map((tile) => (
          <span key={tile} className="flex h-5 items-center justify-center rounded-sm border border-border bg-card">
            <span className="size-2 rounded-sm bg-primary" />
          </span>
        ))}
      </span>
    </span>
  );
}
