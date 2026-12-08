import type { Settings } from "@/api";

type SwitchProps = {
  label: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
};

function SettingSwitch({ label, checked, disabled, onChange }: SwitchProps) {
  return (
    <label className="flex items-center justify-between gap-4 text-sm font-semibold has-disabled:opacity-40">
      {label}
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="size-4 accent-primary"
      />
    </label>
  );
}

type Props = {
  draft: Settings;
  onChange: (draft: Settings) => void;
};

export function GreetingSettings({ draft, onChange }: Props) {
  return (
    <div className="space-y-4">
      <SettingSwitch
        label="Show name in greeting"
        checked={draft.showNameInGreeting}
        onChange={(showNameInGreeting) => onChange({ ...draft, showNameInGreeting })}
      />
      <SettingSwitch
        label="Show weather"
        checked={draft.showWeather}
        onChange={(showWeather) => onChange({ ...draft, showWeather })}
      />
      <SettingSwitch
        label="Detailed weather"
        checked={draft.detailedWeather}
        disabled={!draft.showWeather}
        onChange={(detailedWeather) => onChange({ ...draft, detailedWeather })}
      />
    </div>
  );
}
