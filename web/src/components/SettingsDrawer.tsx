import { Icon } from "@iconify/react";
import { useState } from "react";

import type { Settings, SettingsUpdate, Theme } from "@/api";
import { BackgroundImageSettings, type ImageControls } from "@/components/BackgroundImageSettings";
import { GreetingSettings } from "@/components/GreetingSettings";
import { SearchSettings } from "@/components/SearchSettings";
import { ThemeSettings } from "@/components/ThemeSettings";
import { isValidSearchEngine } from "@/lib/settings";

type Props = {
  draft: Settings | undefined;
  themes: Theme[];
  dirty: boolean;
  changes: SettingsUpdate;
  saving: boolean;
  error: boolean;
  imageControls: ImageControls;
  onChange: (draft: Settings) => void;
  onSave: () => void;
  onDiscard: () => void;
  onClose: () => void;
};

const sections = [
  { name: "Search", icon: "lucide:search" },
  { name: "Theme", icon: "lucide:palette" },
  { name: "Background", icon: "lucide:image" },
  { name: "Greeting", icon: "lucide:smile" },
] as const;

type SectionName = (typeof sections)[number]["name"];

const sectionOf: Record<keyof Settings, SectionName> = {
  searchEngine: "Search",
  searchPlaceholder: "Search",
  themeId: "Theme",
  backgroundImageId: "Background",
  backgroundEnabled: "Background",
  backgroundBlur: "Background",
  showNameInGreeting: "Greeting",
  showWeather: "Greeting",
  detailedWeather: "Greeting",
};

export function SettingsDrawer({ draft, themes, dirty, changes, saving, error, imageControls, onChange, onSave, onDiscard, onClose }: Props) {
  const secondary = dirty ? { label: "Discard", onClick: onDiscard } : { label: "Close", onClick: onClose };
  const invalid = draft && !isValidSearchEngine(draft.searchEngine) ? ({ setting: "searchEngine", label: "Search engine address" } as const) : undefined;
  const invalidSection = invalid && sectionOf[invalid.setting];
  const changingImages = imageControls.uploading || imageControls.deleting;
  const [openSection, setOpenSection] = useState<SectionName>("Search");
  const changed = new Set((Object.keys(changes) as (keyof Settings)[]).map((setting) => sectionOf[setting]));
  const changedNames = sections.map(({ name }) => name).filter((name) => changed.has(name));
  const describe = (name: SectionName) => {
    if (name === invalidSection) return changed.has(name) ? "Invalid value, unsaved changes" : "Invalid value";
    return changed.has(name) ? "Unsaved changes" : undefined;
  };

  return (
    <aside aria-label="Settings" className="sticky top-0 flex h-screen w-100 shrink-0 flex-col bg-background">
      <div className="flex min-h-0 flex-1">
        <nav aria-label="Settings sections" className="flex w-24 shrink-0 flex-col gap-1 overflow-y-auto border-r border-border p-2">
          {sections.map(({ name, icon }) => (
            <button
              key={name}
              type="button"
              aria-current={openSection === name}
              aria-description={describe(name)}
              onClick={() => setOpenSection(name)}
              className="relative flex flex-col items-center gap-1 rounded-lg px-1 py-3 text-xs text-muted-foreground hover:text-foreground aria-[current=true]:bg-primary aria-[current=true]:text-primary-foreground"
            >
              <Icon icon={icon} aria-hidden className="size-5" />
              {name}
              {name === invalidSection ? (
                <span
                  aria-hidden
                  className="absolute top-1 right-1 flex size-4 items-center justify-center rounded-full bg-background font-bold text-destructive"
                >
                  !
                </span>
              ) : (
                changed.has(name) && <span aria-hidden className="absolute top-2 right-2 size-2 rounded-full bg-current" />
              )}
            </button>
          ))}
        </nav>
        <section aria-labelledby="settings-section-name" className="min-w-0 flex-1 space-y-4 overflow-y-auto p-6">
          <h2 id="settings-section-name" className="text-lg font-semibold">
            {openSection}
          </h2>
          {draft && openSection === "Search" && <SearchSettings draft={draft} onChange={onChange} />}
          {draft && openSection === "Theme" && <ThemeSettings draft={draft} themes={themes} onChange={onChange} />}
          {draft && openSection === "Background" && (
            <BackgroundImageSettings {...imageControls} draft={draft} saving={saving} onChange={onChange} />
          )}
          {draft && openSection === "Greeting" && <GreetingSettings draft={draft} onChange={onChange} />}
        </section>
      </div>
      <div className="space-y-2 border-t border-border p-4">
        {changedNames.length > 0 && <p className="text-sm text-muted-foreground">Unsaved changes in {changedNames.join(", ")}</p>}
        {invalid && (
          <p id="settings-invalid" className="text-sm text-destructive">
            Invalid {invalid.label} in {invalidSection}
          </p>
        )}
        {error && <p className="text-sm text-destructive">Could not save. Try again.</p>}
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onSave}
            aria-describedby={invalid && "settings-invalid"}
            disabled={!dirty || !!invalid || saving || changingImages}
            className="flex-1 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-40"
          >
            Save
          </button>
          <button
            type="button"
            onClick={secondary.onClick}
            disabled={saving || changingImages}
            className="flex-1 rounded-full bg-secondary px-4 py-2 text-sm text-muted-foreground hover:text-foreground"
          >
            {secondary.label}
          </button>
        </div>
      </div>
    </aside>
  );
}
