import type { Settings } from "@/api";
import { defaultSearchPlaceholder, isValidSearchEngine, maxSearchPlaceholderLength, searchEnginePresets } from "@/lib/settings";

type Props = {
  draft: Settings;
  onChange: (draft: Settings) => void;
};

export function SearchSettings({ draft, onChange }: Props) {
  const valid = isValidSearchEngine(draft.searchEngine);

  return (
    <div className="space-y-2">
      <label htmlFor="search-engine" className="block text-sm font-semibold">
        Search engine
      </label>
      <div className="flex flex-wrap gap-2">
        {searchEnginePresets.map((preset) => (
          <button
            key={preset.name}
            type="button"
            aria-pressed={draft.searchEngine === preset.url}
            onClick={() => onChange({ ...draft, searchEngine: preset.url })}
            className="rounded-full bg-secondary px-3 py-1 text-sm text-muted-foreground hover:text-foreground aria-pressed:bg-primary aria-pressed:text-primary-foreground"
          >
            {preset.name}
          </button>
        ))}
      </div>
      <input
        id="search-engine"
        type="text"
        value={draft.searchEngine}
        onChange={(e) => onChange({ ...draft, searchEngine: e.target.value.trim() })}
        aria-invalid={!valid}
        autoComplete="off"
        className="w-full rounded-lg bg-secondary px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-ring"
      />
      {!valid && <p className="text-sm text-destructive">Enter a valid http or https address.</p>}
      <label htmlFor="search-placeholder" className="block pt-2 text-sm font-semibold">
        Search placeholder
      </label>
      <input
        id="search-placeholder"
        type="text"
        value={draft.searchPlaceholder}
        placeholder={defaultSearchPlaceholder}
        maxLength={maxSearchPlaceholderLength}
        onChange={(e) => onChange({ ...draft, searchPlaceholder: e.target.value })}
        autoComplete="off"
        className="w-full rounded-lg bg-secondary px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-ring"
      />
    </div>
  );
}
