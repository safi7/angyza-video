"use client";

import dynamic from "next/dynamic";

/** The editor uses browser-only APIs (WebCodecs, WebGL, OPFS), so it never renders on the server. */
const Editor = dynamic(() => import("./editor").then((m) => m.Editor), {
  ssr: false,
  loading: () => <div className="h-dvh bg-night" />,
});

export function EditorLoader() {
  return <Editor />;
}
