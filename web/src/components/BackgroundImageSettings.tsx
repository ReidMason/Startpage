import { useState } from "react";

import type { BackgroundImage, Settings } from "@/api";
import { Dependent } from "@/components/ui/dependent";
import { Switch } from "@/components/ui/switch";
import { acceptedImageTypes, backgroundImageUrl, backgroundThumbnailUrl } from "@/lib/backgroundImage";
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
  const [draggingOver, setDraggingOver] = useState(false);

  return (
    <div className="space-y-2">
      <label
        data-dragging-over={draggingOver}
        onDragOver={(e) => {
          e.preventDefault();
          e.dataTransfer.dropEffect = disabled ? "none" : "copy";
          setDraggingOver(!disabled);
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDraggingOver(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          setDraggingOver(false);
          const file = e.dataTransfer.files[0];
          if (file && !disabled) onUpload(file);
        }}
        className="relative flex aspect-video cursor-pointer items-center justify-center overflow-hidden rounded-lg border border-dashed border-border bg-secondary text-center text-sm text-muted-foreground hover:text-foreground has-focus-visible:ring-2 has-focus-visible:ring-ring has-disabled:cursor-default has-disabled:opacity-40 data-[dragging-over=true]:border-primary data-[dragging-over=true]:text-foreground data-[dragging-over=true]:ring-2 data-[dragging-over=true]:ring-primary"
      >
        {draft.backgroundImageId === null ? (
          <span className="px-4">Drop an image or click to upload</span>
        ) : (
          <img src={backgroundImageUrl(draft.backgroundImageId)} alt="Current Background image" className="size-full object-cover" />
        )}
        <input
          type="file"
          aria-label="Background image"
          accept={acceptedImageTypes.join(",")}
          disabled={disabled}
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) onUpload(file);
          }}
          className="sr-only"
        />
      </label>
      {uploading && <p role="status" className="text-sm text-muted-foreground">Uploading...</p>}
      {uploadError && <p role="alert" className="text-sm text-destructive">{uploadError}</p>}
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
    </div>
  );
}
