import type { Settings, Theme } from "@/api";
import { themeLabel } from "@/lib/theme";

type Props = {
  draft: Settings;
  themes: Theme[];
  onChange: (draft: Settings) => void;
};

export function ThemeSettings({ draft, themes, onChange }: Props) {
  return (
    <label className="flex items-center justify-between gap-4 text-sm font-semibold">
      Theme
      <select
        value={draft.themeId == null ? "" : String(draft.themeId)}
        onChange={(e) => onChange({ ...draft, themeId: e.target.value === "" ? null : Number(e.target.value) })}
        className="rounded-lg bg-secondary px-3 py-2 text-sm font-normal outline-none focus:ring-1 focus:ring-ring"
      >
        <option value="">System</option>
        {themes.map((t) => (
          <option key={t.id} value={t.id}>
            {themeLabel(t.name)}
          </option>
        ))}
      </select>
    </label>
  );
}
