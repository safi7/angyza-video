import {
  AudioLines, Clapperboard, Combine, Crop, Download, FileDown, FileVideo, Film, FlipHorizontal, Gauge, Gift, Globe, Heart, Image, Infinity as InfinityIcon,
  Languages, Layers, Lock, Monitor, Music, Palette, Ratio, Repeat, RotateCw, Scissors, Shield, SlidersHorizontal, Smartphone, Sparkles, Split, Timer, Type, Upload, VolumeX, WandSparkles, Zap,
  Bell, Crosshair, Move, Vibrate, Volume2,
  Blend, Camera, Captions, Columns2, Droplets, Eraser, Images, Keyboard, LayoutTemplate, Mic, PictureInPicture2, Rewind, ScreenShare, Spline, Stamp, Subtitles,
  type LucideIcon,
} from "lucide-react";
import type { PageIcon } from "@/content/types";

export const PAGE_ICON: Record<PageIcon, LucideIcon> = {
  clapperboard: Clapperboard, scissors: Scissors, split: Split, combine: Combine, crop: Crop, ratio: Ratio, "rotate-cw": RotateCw,
  "flip-horizontal": FlipHorizontal, image: Image, music: Music, "volume-x": VolumeX, "file-down": FileDown, repeat: Repeat, type: Type,
  gauge: Gauge, film: Film, layers: Layers, sparkles: Sparkles, wand: WandSparkles, shield: Shield, zap: Zap, smartphone: Smartphone,
  monitor: Monitor, globe: Globe, languages: Languages, download: Download, upload: Upload, timer: Timer, palette: Palette,
  sliders: SlidersHorizontal, "audio-lines": AudioLines, "file-video": FileVideo, gift: Gift, lock: Lock, heart: Heart, infinity: InfinityIcon,
  captions: Captions, rewind: Rewind, stamp: Stamp, droplets: Droplets, "picture-in-picture": PictureInPicture2, columns: Columns2, mic: Mic,
  camera: Camera, "screen-share": ScreenShare, blend: Blend, spline: Spline, "layout-template": LayoutTemplate, images: Images, eraser: Eraser,
  subtitles: Subtitles, keyboard: Keyboard,
  vibrate: Vibrate, crosshair: Crosshair, volume: Volume2, move: Move, bell: Bell,
};

export function PageIconTile({ icon, className = "size-11" }: { icon: PageIcon; className?: string }) {
  const Icon = PAGE_ICON[icon];
  return (
    <span className={`icon-tile grid shrink-0 place-items-center rounded-card ${className}`}>
      <Icon className="size-5" aria-hidden="true" />
    </span>
  );
}
