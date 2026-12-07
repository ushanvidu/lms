"use client";

import { useEffect, useRef, useState } from "react";
import { ExternalLinkIcon, MonitorIcon, RotateCwIcon, SmartphoneIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const DEVICES = { phone: { width: 390, label: "Phone" }, desktop: { width: 1280, label: "Computer" } } as const;
type Device = keyof typeof DEVICES;

/**
 * Live preview: the site's draft in an iframe, through Draft Mode (unpublished edits included).
 * `src` is the dashboard's /sites/{id}/preview route, which hands out a fresh entry link on each
 * load. `revision` changes after every save (Server Actions refresh the layout), which reloads it.
 */
export function PreviewPane({ src, revision, className }: { src: string; revision: string; className?: string }) {
  const [device, setDevice] = useState<Device>("phone");
  const [reloads, setReloads] = useState(0);
  const [seen, setSeen] = useState(revision);
  const [loading, setLoading] = useState(true);
  if (seen !== revision) {
    setSeen(revision);
    setReloads((n) => n + 1);
    setLoading(true);
  }
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 400, height: 700 });

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setSize({ width: entry.contentRect.width, height: entry.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const deviceWidth = DEVICES[device].width;
  const scale = Math.min(1, size.width / deviceWidth);

  return (
    <div className={cn("flex h-full min-h-0 flex-col", className)}>
      <div className="flex items-center gap-1 border-b px-3 py-2">
        <p className="mr-auto text-sm font-medium">Preview</p>
        {(Object.keys(DEVICES) as Device[]).map((d) => (
          <Button key={d} type="button" size="icon" variant={device === d ? "secondary" : "ghost"} aria-pressed={device === d} aria-label={`Preview on a ${DEVICES[d].label.toLowerCase()}`} onClick={() => setDevice(d)}>
            {d === "phone" ? <SmartphoneIcon aria-hidden /> : <MonitorIcon aria-hidden />}
          </Button>
        ))}
        <Button
          type="button"
          size="icon"
          variant="ghost"
          aria-label="Reload preview"
          onClick={() => {
            setLoading(true);
            setReloads((n) => n + 1);
          }}
        >
          <RotateCwIcon aria-hidden className={cn(loading && "animate-spin")} />
        </Button>
        <Button asChild size="icon" variant="ghost">
          <a href={src} target="_blank" rel="noopener" aria-label="Open the preview in a new tab">
            <ExternalLinkIcon aria-hidden />
          </a>
        </Button>
      </div>
      <div ref={box} className="relative min-h-0 flex-1 overflow-hidden bg-muted/40">
        <iframe
          key={reloads}
          src={src}
          title="Preview of your site"
          onLoad={() => setLoading(false)}
          className="absolute top-0 left-1/2 origin-top border-0 bg-white"
          style={{ width: deviceWidth, height: size.height / scale, transform: `translateX(-50%) scale(${scale})` }}
        />
      </div>
    </div>
  );
}
