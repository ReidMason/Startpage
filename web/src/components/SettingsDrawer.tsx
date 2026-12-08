import type { BackgroundImage, Settings, Theme } from "@/api";
import { acceptedImageTypes, backgroundThumbnailUrl } from "@/lib/backgroundImage";
import { themeLabel } from "@/lib/theme";
import { defaultSearchPlaceholder, isValidSearchEngine, maxBackgroundBlur, maxSearchPlaceholderLength, searchEnginePresets, withSelectedImage } from "@/lib/settings";

type Props = {
  draft: Settings | undefined;
  images: BackgroundImage[];
  themes: Theme[];
  dirty: boolean;
  saving: boolean;
  error: boolean;
  uploading: boolean;
  uploadError: string | undefined;
  onUpload: (file: File) => void;
  deletingImage: boolean;
  deleteImageError: boolean;
  onDeleteImage: (id: number) => void;
  onChange: (draft: Settings) => void;
  onSave: () => void;
  onDiscard: () => void;
  onClose: () => void;
};

export function SettingsDrawer({ draft, images, themes, dirty, saving, error, uploading, uploadError, onUpload, deletingImage, deleteImageError, onDeleteImage, onChange, onSave, onDiscard, onClose }: Props) {
  const secondary = dirty ? { label: "Discard", onClick: onDiscard } : { label: "Close", onClick: onClose };
  const valid = !draft || isValidSearchEngine(draft.searchEngine);
  const changingImages = uploading || deletingImage;

  return (
    <aside
      aria-label="Settings"
      className="sticky top-0 flex h-screen w-80 shrink-0 flex-col overflow-y-auto bg-background"
    >
      <div className="flex-1 space-y-4 p-6 pb-20">
        <h2 className="text-lg font-semibold">Settings</h2>
        {draft && (
          <section className="space-y-2">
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
          </section>
        )}
        {draft && (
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
        )}
        {draft && (
          <section className="space-y-2">
            <label className="block text-sm font-semibold">
              Background image
              <input
                type="file"
                accept={acceptedImageTypes.join(",")}
                disabled={changingImages || saving}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (file) onUpload(file);
                }}
                className="mt-2 block w-full text-sm font-normal text-muted-foreground file:mr-3 file:cursor-pointer file:rounded-full file:border-0 file:bg-secondary file:px-3 file:py-1 file:text-foreground"
              />
            </label>
            {uploading && <p role="status" className="text-sm text-muted-foreground">Uploading...</p>}
            {uploadError && <p role="alert" className="text-sm text-destructive">{uploadError}</p>}
            {images.length > 0 && (
              <ul aria-label="Kept Background images" className="grid grid-cols-3 gap-3">
                {images.map((image, i) => (
                  <li key={image.id} className="relative">
                    <button
                      type="button"
                      aria-label={`Use image ${i + 1}`}
                      aria-pressed={draft.backgroundImageId === image.id}
                      disabled={changingImages || saving}
                      onClick={() => onChange(withSelectedImage(draft, image.id))}
                      className="block w-full overflow-hidden rounded-lg bg-secondary ring-offset-2 ring-offset-background aria-pressed:ring-2 aria-pressed:ring-primary"
                    >
                      <img src={backgroundThumbnailUrl(image.id)} alt="" className="aspect-video w-full object-cover" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete image ${i + 1}`}
                      title="Delete permanently"
                      disabled={changingImages || saving}
                      onClick={() => onDeleteImage(image.id)}
                      className="absolute top-1 right-1 flex size-5 items-center justify-center rounded-full bg-background text-sm text-muted-foreground hover:text-destructive"
                    >
                      &times;
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {deleteImageError && <p role="alert" className="text-sm text-destructive">Could not delete. Try again.</p>}
            {draft.backgroundImageId !== null && (
              <>
                <label className="flex items-center justify-between gap-4 text-sm font-semibold">
                  Show background image
                  <input
                    type="checkbox"
                    role="switch"
                    checked={draft.backgroundEnabled}
                    onChange={(e) => onChange({ ...draft, backgroundEnabled: e.target.checked })}
                    className="size-4 accent-primary"
                  />
                </label>
                <label className="block text-sm font-semibold">
                  <span className="flex justify-between">
                    Background blur
                    <span className="font-normal text-muted-foreground">{draft.backgroundBlur}%</span>
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={maxBackgroundBlur}
                    value={draft.backgroundBlur}
                    onChange={(e) => onChange({ ...draft, backgroundBlur: Number(e.target.value) })}
                    className="mt-2 block w-full accent-primary"
                  />
                </label>
              </>
            )}
          </section>
        )}
        {draft && (
          <label className="flex items-center justify-between gap-4 text-sm font-semibold">
            Show name in greeting
            <input
              type="checkbox"
              role="switch"
              checked={draft.showNameInGreeting}
              onChange={(e) => onChange({ ...draft, showNameInGreeting: e.target.checked })}
              className="size-4 accent-primary"
            />
          </label>
        )}
      </div>
      <div className="sticky bottom-0 space-y-2 bg-background p-4">
        {error && <p className="text-sm text-destructive">Could not save. Try again.</p>}
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onSave}
            disabled={!dirty || !valid || saving || changingImages}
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
