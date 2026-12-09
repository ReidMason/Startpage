import type { Settings } from "@/api";
import { addressInput, pill } from "@/components/pill";
import { Dependent } from "@/components/Dependent";
import { Switch } from "@/components/Switch";
import { calendarLinkPresets, isValidCalendarLink } from "@/lib/settings";

type Props = {
  draft: Settings;
  onChange: (draft: Settings) => void;
  customCalendarLink: string | undefined;
  onCustomCalendarLinkChange: (address: string | undefined) => void;
};

export function GreetingSettings({ draft, onChange, customCalendarLink, onCustomCalendarLinkChange }: Props) {
  const link = draft.calendarLink;
  const valid = isValidCalendarLink(link);
  // Tied to an address so Discard, which changes it, also drops the Custom choice
  const custom = link === customCalendarLink || (link !== "" && !calendarLinkPresets.some((preset) => preset.url === link));
  const choose = (calendarLink: string) => {
    onCustomCalendarLinkChange(undefined);
    onChange({ ...draft, calendarLink });
  };

  return (
    <div className="space-y-4">
      <Switch
        label="Show name in greeting"
        checked={draft.showNameInGreeting}
        onChange={(showNameInGreeting) => onChange({ ...draft, showNameInGreeting })}
      />
      <Switch
        label="Show weather"
        checked={draft.showWeather}
        onChange={(showWeather) => onChange({ ...draft, showWeather })}
      />
      {draft.showWeather && (
        <Dependent>
          <Switch
            label="Detailed weather"
            checked={draft.detailedWeather}
            onChange={(detailedWeather) => onChange({ ...draft, detailedWeather })}
          />
        </Dependent>
      )}
      <div className="space-y-2">
        <p id="calendar-link" className="text-sm font-semibold">
          Calendar link
        </p>
        <div role="group" aria-labelledby="calendar-link" className="flex flex-wrap gap-2">
          <button type="button" aria-pressed={!custom && link === ""} onClick={() => choose("")} className={pill}>
            None
          </button>
          {calendarLinkPresets.map((preset) => (
            <button
              key={preset.name}
              type="button"
              aria-pressed={!custom && link === preset.url}
              onClick={() => choose(preset.url)}
              className={pill}
            >
              {preset.name}
            </button>
          ))}
          <button type="button" aria-pressed={custom} onClick={() => onCustomCalendarLinkChange(link)} className={pill}>
            Custom
          </button>
        </div>
        {custom && (
          <>
            <input
              type="text"
              aria-label="Calendar link address"
              value={link}
              onChange={(e) => {
                const calendarLink = e.target.value.trim();
                onCustomCalendarLinkChange(calendarLink);
                onChange({ ...draft, calendarLink });
              }}
              aria-invalid={!valid}
              autoComplete="off"
              className={addressInput}
            />
            {!valid && <p className="text-sm text-destructive">Enter a valid http or https address.</p>}
          </>
        )}
      </div>
    </div>
  );
}
