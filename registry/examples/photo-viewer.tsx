import { PhotoViewer } from "@/dropling/components/photo-viewer/photo-viewer";

export function Album() {
  return (
    <PhotoViewer
      aria-label="Lisbon"
      photos={[
        { src: "/harbour.jpg", alt: "Boats in the harbour at dusk", caption: "Harbour", width: 1600, height: 1200 },
        { src: "/tram.jpg", alt: "A yellow tram on a steep street", caption: "Tram 28", width: 1600, height: 1200 },
      ]}
    />
  );
}
