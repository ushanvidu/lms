import { getImageProps } from "next/image";
import type { VideoThumb } from "@/components/site/islands/video-lite";

/** YouTube thumbnail through the image optimiser (AVIF/WebP, sized srcset), for VideoLite. */
export function youtubeThumb(youtubeId: string, sizes: string): VideoThumb {
  const { props } = getImageProps({ src: `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`, alt: "", width: 480, height: 360, sizes });
  return { src: props.src, srcSet: props.srcSet, sizes: props.sizes, width: 480, height: 360 };
}
