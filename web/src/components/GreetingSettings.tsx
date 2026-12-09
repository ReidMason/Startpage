import type { Settings } from "@/api";
import { Dependent } from "@/components/Dependent";
import { Switch } from "@/components/Switch";

type Props = {
  draft: Settings;
  onChange: (draft: Settings) => void;
};

export function GreetingSettings({ draft, onChange }: Props) {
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
    </div>
  );
}
