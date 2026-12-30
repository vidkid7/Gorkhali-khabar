import { isHomepageImage } from "@/lib/editor-media";
import { MediaPicker } from "./MediaPicker";
import { ImageWithFallback } from "@/components/ui/ImageWithFallback";

export function HomepageImages({ first, second, onChange }: {
  first: string;
  second: string | null;
  onChange: (value: string | null) => void;
}) {
  const paired = second !== null;
  return (
    <fieldset className="space-y-3">
      <legend className="text-sm font-bold">होमपेजको फोटो · Homepage images</legend>
      <div className="flex flex-wrap gap-4 text-sm">
        <label><input type="radio" name="homepage-images" checked={!paired} onChange={() => onChange(null)} /> एउटै · Single</label>
        <label><input type="radio" name="homepage-images" checked={paired} onChange={() => onChange("")} /> दुवै · Both</label>
      </div>
      {paired && (
        <>
          <label className="block text-sm">
            दोस्रो फोटो · Second image
            <input className="site-field mt-1" required maxLength={2048} value={second}
              onChange={event => onChange(event.target.value)} placeholder="https://res.cloudinary.com/…" />
          </label>
          <MediaPicker buttonText="Choose second image" onSelect={asset => onChange(asset.url)} />
          {(!first || first === second) && <p role="alert">Choose two different images including the featured image.</p>}
          {isHomepageImage(second) && (
            <div className="relative aspect-video overflow-hidden rounded-md">
              <ImageWithFallback src={second} alt="Second homepage image" fill sizes="300px" className="object-contain" />
            </div>
          )}
        </>
      )}
    </fieldset>
  );
}
