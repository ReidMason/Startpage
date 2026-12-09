import type { Settings } from "@/api";
import { defaultSearchPlaceholder, isValidSearchEngine, maxSearchPlaceholderLength, searchEnginePresets } from "@/lib/settings";

type Props = {
  draft: Settings;
  onChange: (draft: Settings) => void;
  customAddress: string | undefined;
  onCustomAddressChange: (address: string | undefined) => void;
};

export function SearchSettings({ draft, onChange, customAddress, onCustomAddressChange }: Props) {
  const valid = isValidSearchEngine(draft.searchEngine);
  // Tied to an address so Discard, which changes it, also drops the Custom choice
  const custom =
    draft.searchEngine === customAddress || !searchEnginePresets.some((preset) => preset.url === draft.searchEngine);
  const changeAddress = (searchEngine: string) => {
    onCustomAddressChange(searchEngine);
    onChange({ ...draft, searchEngine });
  };
  const pill =
    "rounded-full bg-secondary px-3 py-1 text-sm text-muted-foreground hover:text-foreground aria-pressed:bg-primary aria-pressed:text-primary-foreground";

  return (
    <div className="space-y-2">
      <p id="search-engine" className="text-sm font-semibold">
        Search engine
      </p>
      <div role="group" aria-labelledby="search-engine" className="flex flex-wrap gap-2">
        {searchEnginePresets.map((preset) => (
          <button
            key={preset.name}
            type="button"
            aria-pressed={!custom && draft.searchEngine === preset.url}
            onClick={() => {
              onCustomAddressChange(undefined);
              onChange({ ...draft, searchEngine: preset.url });
            }}
            className={pill}
          >
            {preset.name}
          </button>
        ))}
        <button type="button" aria-pressed={custom} onClick={() => onCustomAddressChange(draft.searchEngine)} className={pill}>
          Custom
        </button>
      </div>
      {custom && (
        <>
          <input
            type="text"
            aria-label="Search engine address"
            value={draft.searchEngine}
            onChange={(e) => changeAddress(e.target.value.trim())}
            aria-invalid={!valid}
            autoComplete="off"
            className="w-full rounded-lg bg-secondary px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-ring"
          />
          {!valid && <p className="text-sm text-destructive">Enter a valid http or https address.</p>}
        </>
      )}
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
