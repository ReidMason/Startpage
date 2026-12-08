import type { BackgroundImage, Settings } from "@/api";
import { Dependent } from "@/components/ui/dependent";
import { Switch } from "@/components/ui/switch";
import { acceptedImageTypes, backgroundThumbnailUrl } from "@/lib/backgroundImage";
import { maxBackgroundBlur, withSelectedImage } from "@/lib/settings";

export type ImageControls = {
  images: BackgroundImage[];
  uploading: boolean;
  uploadError: string | undefined;
  onUpload: (file: File) => void;
  deleting: boolean;
  deleteError: boolean;
  onDelete: (id: number) => void;
};

type Props = ImageControls & {
  draft: Settings;
  saving: boolean;
  onChange: (draft: Settings) => void;
};

export function BackgroundImageSettings({ draft, saving, onChange, images, uploading, uploadError, onUpload, deleting, deleteError, onDelete }: Props) {
  const disabled = uploading || deleting || saving;

  return (
    <div className="space-y-2">
      <label className="block text-sm font-semibold">
        Background image
        <input
          type="file"
          accept={acceptedImageTypes.join(",")}
          disabled={disabled}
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
                disabled={disabled}
                onClick={() => onChange(withSelectedImage(draft, image.id))}
                className="block w-full overflow-hidden rounded-lg bg-secondary ring-offset-2 ring-offset-background aria-pressed:ring-2 aria-pressed:ring-primary"
              >
                <img src={backgroundThumbnailUrl(image.id)} alt="" className="aspect-video w-full object-cover" />
              </button>
              <button
                type="button"
                aria-label={`Delete image ${i + 1}`}
                title="Delete permanently"
                disabled={disabled}
                onClick={() => onDelete(image.id)}
                className="absolute top-1 right-1 flex size-5 items-center justify-center rounded-full bg-background text-sm text-muted-foreground hover:text-destructive"
              >
                &times;
              </button>
            </li>
          ))}
        </ul>
      )}
      {deleteError && <p role="alert" className="text-sm text-destructive">Could not delete. Try again.</p>}
      {draft.backgroundImageId !== null && (
        <>
          <Switch
            label="Show background image"
            checked={draft.backgroundEnabled}
            onChange={(backgroundEnabled) => onChange({ ...draft, backgroundEnabled })}
          />
          <Dependent>
            <label className="block text-sm font-semibold has-disabled:opacity-40">
              <span className="flex justify-between">
                Background blur
                <span className="font-normal text-muted-foreground">{draft.backgroundBlur}%</span>
              </span>
              <input
                type="range"
                min={0}
                max={maxBackgroundBlur}
                value={draft.backgroundBlur}
                disabled={!draft.backgroundEnabled}
                onChange={(e) => onChange({ ...draft, backgroundBlur: Number(e.target.value) })}
                className="mt-2 block w-full accent-primary"
              />
            </label>
          </Dependent>
        </>
      )}
    </div>
  );
}
