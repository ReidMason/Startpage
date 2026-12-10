import { Icon } from "@iconify/react";
import { useState } from "react";

import type { Settings, SettingsUpdate, Theme } from "@/api";
import { BackgroundImageSettings, type ImageControls } from "@/components/BackgroundImageSettings";
import { GreetingSettings } from "@/components/GreetingSettings";
import { SearchSettings } from "@/components/SearchSettings";
import { ThemeSettings } from "@/components/ThemeSettings";
import { isValidCalendarLink, isValidHttpAddress } from "@/lib/settings";

type Props = {
  draft: Settings | undefined;
  themes: Theme[];
  changes: SettingsUpdate;
  saving: boolean;
  error: boolean;
  imageControls: ImageControls;
  onChange: (draft: Settings) => void;
  onSave: () => void;
  onDiscard: () => void;
  onClose: () => void;
};

type SectionProps = Pick<Props, "themes" | "saving" | "imageControls" | "onChange"> & {
  draft: Settings;
  customAddress: string | undefined;
  onCustomAddressChange: (address: string | undefined) => void;
  customCalendarLink: string | undefined;
  onCustomCalendarLinkChange: (address: string | undefined) => void;
};

const sections = [
  { name: "Search", icon: "lucide:search", content: (props: SectionProps) => <SearchSettings {...props} /> },
  { name: "Theme", icon: "lucide:palette", content: (props: SectionProps) => <ThemeSettings {...props} /> },
  {
    name: "Background",
    icon: "lucide:image",
    content: ({ imageControls, ...props }: SectionProps) => <BackgroundImageSettings {...imageControls} {...props} />,
  },
  { name: "Greeting", icon: "lucide:smile", content: (props: SectionProps) => <GreetingSettings {...props} /> },
] as const;

type SectionName = (typeof sections)[number]["name"];

const sectionOf: Record<keyof Settings, SectionName> = {
  searchEngine: "Search",
  searchPlaceholder: "Search",
  themeId: "Theme",
  cardOpacity: "Theme",
  cardBlur: "Theme",
  capitaliseAppNames: "Theme",
  backgroundImageId: "Background",
  backgroundEnabled: "Background",
  backgroundBlur: "Background",
  showNameInGreeting: "Greeting",
  calendarLink: "Greeting",
  showWeather: "Greeting",
  detailedWeather: "Greeting",
};

export function SettingsDrawer({ draft, themes, changes, saving, error, imageControls, onChange, onSave, onDiscard, onClose }: Props) {
  const dirty = Object.keys(changes).length > 0;
  const secondary = dirty ? { label: "Discard", onClick: onDiscard } : { label: "Close", onClick: onClose };
  const invalid = draft
    ? [
        { id: "settings-invalid-search", label: "Search engine address", section: sectionOf.searchEngine, invalid: !isValidHttpAddress(draft.searchEngine) },
        { id: "settings-invalid-calendar", label: "Calendar link address", section: sectionOf.calendarLink, invalid: !isValidCalendarLink(draft.calendarLink) },
      ].filter((entry) => entry.invalid)
    : [];
  const invalidSections = new Set(invalid.map((entry) => entry.section));
  const changingImages = imageControls.uploading || imageControls.deleting;
  const [openSection, setOpenSection] = useState<SectionName>("Search");
  const [customAddress, setCustomAddress] = useState<string>();
  const [customCalendarLink, setCustomCalendarLink] = useState<string>();
  const changedSections = new Set((Object.keys(changes) as (keyof Settings)[]).map((setting) => sectionOf[setting]));
  const changedNames = sections.map(({ name }) => name).filter((name) => changedSections.has(name));
  const describe = (name: SectionName) => {
    if (invalidSections.has(name)) return changedSections.has(name) ? "Invalid value, unsaved changes" : "Invalid value";
    return changedSections.has(name) ? "Unsaved changes" : undefined;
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
              <span aria-hidden className="absolute top-1 right-1 flex h-4 items-center gap-0.5">
                {changedSections.has(name) && <span data-testid="unsaved-dot" className="mx-1 size-2 rounded-full bg-current" />}
                {invalidSections.has(name) && (
                  <span className="flex size-4 items-center justify-center rounded-full bg-background font-bold text-destructive">!</span>
                )}
              </span>
            </button>
          ))}
        </nav>
        <section aria-labelledby="settings-section-name" className="min-w-0 flex-1 space-y-4 overflow-y-auto p-6">
          <h2 id="settings-section-name" className="text-lg font-semibold">
            {openSection}
          </h2>
          {draft &&
            sections
              .find(({ name }) => name === openSection)
              ?.content({ draft, themes, saving, imageControls, onChange, customAddress, onCustomAddressChange: setCustomAddress, customCalendarLink, onCustomCalendarLinkChange: setCustomCalendarLink })}
        </section>
      </div>
      <div className="space-y-2 border-t border-border p-4">
        {changedNames.length > 0 && <p className="text-sm text-muted-foreground">Unsaved changes in {changedNames.join(", ")}</p>}
        {invalid.map(({ id, label, section }) => (
          <p key={id} id={id} className="text-sm text-destructive">
            Invalid {label} in {section}
          </p>
        ))}
        {error && <p className="text-sm text-destructive">Could not save. Try again.</p>}
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onSave}
            aria-describedby={invalid.map(({ id }) => id).join(" ") || undefined}
            disabled={!dirty || invalid.length > 0 || saving || changingImages}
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
