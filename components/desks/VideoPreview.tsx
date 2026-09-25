"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { VIDEO_FORMATS, buildComposition, previewDocument, type VideoSpec } from "@/lib/video/hyperframes";
import { cn } from "@/lib/utils";

/** Live, looping preview of a HyperFrames composition, scaled to fit. */
export default function VideoPreview({
  spec,
  className,
  maxHeight = 520,
}: {
  spec: VideoSpec;
  className?: string;
  maxHeight?: number;
}) {
  const { width, height } = VIDEO_FORMATS[spec.format] ?? VIDEO_FORMATS.portrait;
  const boxRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  const srcDoc = useMemo(() => previewDocument(buildComposition(spec)), [spec]);

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const update = () => setScale(el.clientWidth / width);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);

  const displayW = Math.min(width, (maxHeight * width) / height);

  return (
    <div className={cn("mx-auto w-full", className)} style={{ maxWidth: displayW }}>
      <div
        ref={boxRef}
        className="relative w-full overflow-hidden rounded-xl bg-ink shadow-ap ring-1 ring-black/10"
        style={{ aspectRatio: `${width} / ${height}` }}
      >
        {scale > 0 && (
          <iframe
            title={`Preview: ${spec.title}`}
            srcDoc={srcDoc}
            sandbox="allow-scripts"
            loading="lazy"
            className="pointer-events-none absolute left-0 top-0 origin-top-left border-0"
            style={{ width, height, transform: `scale(${scale})` }}
          />
        )}
      </div>
    </div>
  );
}
