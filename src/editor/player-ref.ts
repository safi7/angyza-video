"use client";

import type { Player } from "@/engine/player";

/** The preview player of the open editor (set by the preview component). */
let current: Player | null = null;

export function setPlayer(p: Player | null) {
  current = p;
}

export function getPlayer() {
  return current;
}
