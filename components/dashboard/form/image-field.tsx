"use client";

import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";
import Cropper from "react-easy-crop";
import { useFormContext, useWatch } from "react-hook-form";
import { ImageIcon, Loader2Icon, Trash2Icon, UploadIcon } from "lucide-react";
import { IMAGE_USES, type ImageUse } from "@/lib/media/uses";
import { cropAndShrink, uploadAsset, type CropArea } from "@/lib/media/browser";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/input";
import { useFieldError } from "@/components/dashboard/form/editor-form";
import { cn } from "@/lib/utils";

/**
 * An image picker bound to an asset-id field. Choose a photo -> crop it (fixed shape per use) ->
 * it is shrunk in the browser and uploaded -> the field holds the new asset id. The server
 * re-encodes it to WebP and strips location data.
 */
export function ImageField({
  siteId,
  name,
  use,
  label,
  hint,
  initialUrl,
  className,
  onUploaded,
}: {
  siteId: string;
  name: string;
  use: ImageUse;
  label: ReactNode;
  hint?: ReactNode;
  /** URL of the asset the field holds when the form opens. */
  initialUrl?: string | null;
  className?: string;
  onUploaded?: (asset: { id: string; url: string }) => void;
}) {
  const inputId = useId();
  const { setValue } = useFormContext();
  const value = useWatch({ name }) as string | null | undefined;
  const error = useFieldError(name);
  const [preview, setPreview] = useState<string | null>(initialUrl ?? null);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const fileRef = useRef<HTMLInputElement>(null);
  const [source, setSource] = useState<{ url: string; name: string } | null>(null);

  useEffect(() => () => {
    if (source) URL.revokeObjectURL(source.url);
  }, [source]);

  const shown = value ? preview : null;
  const aspect = IMAGE_USES[use].aspects[0];

  async function upload(area: CropArea) {
    if (!source) return;
    setBusy(true);
    setProblem(null);
    try {
      const blob = await cropAndShrink(source.url, area, IMAGE_USES[use].maxSide);
      const asset = await uploadAsset(siteId, blob, use, source.name.replace(/\.[^.]+$/, "") + ".jpg");
      setValue(name, asset.id, { shouldDirty: true, shouldValidate: true });
      setPreview(asset.url);
      onUploaded?.(asset);
      setSource(null);
    } catch (e) {
      setProblem(e instanceof Error ? e.message : "Upload failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={cn("space-y-2", className)}>
      <Label htmlFor={inputId}>{label}</Label>
      <div className="flex flex-wrap items-center gap-4">
        <div
          className="flex shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-muted text-muted-foreground"
          style={{ width: 96, aspectRatio: String(aspect) }}
        >
          {shown ? (
            // Dashboard thumbnail of the teacher's own upload; next/image isn't needed here.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={shown} alt="" className="size-full object-cover" />
          ) : (
            <ImageIcon className="size-6" aria-hidden />
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" size="sm" onClick={() => fileRef.current?.click()} disabled={busy}>
            <UploadIcon aria-hidden /> {value ? "Replace photo" : "Upload photo"}
          </Button>
          {value ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setValue(name, null, { shouldDirty: true, shouldValidate: true });
                setPreview(null);
              }}
            >
              <Trash2Icon aria-hidden /> Remove
            </Button>
          ) : null}
        </div>
        <input
          ref={fileRef}
          id={inputId}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif,image/gif,image/heic,image/heif"
          className="sr-only"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) setSource({ url: URL.createObjectURL(file), name: file.name });
          }}
        />
      </div>
      {hint && !error && !problem ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
      {problem || error ? (
        <p className="text-xs font-medium text-destructive" role="alert">
          {problem ?? error}
        </p>
      ) : null}
      <CropDialog
        source={source?.url ?? null}
        aspects={IMAGE_USES[use].aspects}
        busy={busy}
        problem={problem}
        onCancel={() => setSource(null)}
        onConfirm={upload}
      />
    </div>
  );
}

function CropDialog({
  source,
  aspects,
  busy,
  problem,
  onCancel,
  onConfirm,
}: {
  source: string | null;
  aspects: readonly number[];
  busy: boolean;
  problem: string | null;
  onCancel: () => void;
  onConfirm: (area: CropArea) => void;
}) {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [aspect, setAspect] = useState(aspects[0]);
  const [area, setArea] = useState<CropArea | null>(null);
  const onComplete = useCallback((_: CropArea, pixels: CropArea) => setArea(pixels), []);

  return (
    <Dialog open={source !== null} onOpenChange={(open) => (!open && !busy ? onCancel() : undefined)}>
      <DialogContent wide>
        <DialogHeader>
          <DialogTitle>Crop your photo</DialogTitle>
          <DialogDescription>Drag to move, pinch or use the slider to zoom.</DialogDescription>
        </DialogHeader>
        <div className="relative h-[min(60vh,420px)] w-full overflow-hidden rounded-md bg-neutral-900">
          {source ? (
            <Cropper image={source} crop={crop} zoom={zoom} aspect={aspect} onCropChange={setCrop} onZoomChange={setZoom} onCropComplete={onComplete} objectFit="contain" />
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <label className="flex flex-1 items-center gap-3 text-sm">
            Zoom
            <input type="range" min={1} max={3} step={0.05} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} className="w-full accent-primary" />
          </label>
          {aspects.length > 1 ? (
            <div className="flex gap-1" role="group" aria-label="Shape">
              {aspects.map((a) => (
                <Button key={a} type="button" size="sm" variant={a === aspect ? "default" : "outline"} onClick={() => setAspect(a)}>
                  {a > 1 ? "Landscape" : a < 1 ? "Portrait" : "Square"}
                </Button>
              ))}
            </div>
          ) : null}
        </div>
        {problem ? (
          <p className="text-sm text-destructive" role="alert">
            {problem}
          </p>
        ) : null}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onCancel} disabled={busy}>
            Cancel
          </Button>
          <Button type="button" onClick={() => area && onConfirm(area)} disabled={busy || !area}>
            {busy ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
            {busy ? "Uploading…" : "Use this photo"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
