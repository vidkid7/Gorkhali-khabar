import { useAdminRole } from "./AdminRoleProvider";

export function TopStoryPosition({ visible, onVisible, value, onChange }: { visible: boolean; onVisible: (visible: boolean) => void; value: number | null; onChange: (value: number | null) => void }) {
  if (useAdminRole() === "AUTHOR") return null;
  return (
    <fieldset className="space-y-2">
      <legend className="font-bold">होमपेजको मुख्य समाचार · Homepage position</legend>
      <label className="flex items-center gap-2 font-semibold">
        <input type="checkbox" checked={visible} onChange={event => onVisible(event.target.checked)} />
        Show in homepage
      </label>
      <div className="flex flex-wrap gap-4">
        {["No pin", "First", "Second"].map((label, i) => (
          <label key={label} className="inline-flex items-center gap-2">
            <input type="radio" disabled={!visible} name="homepage-position" checked={(value ?? 0) === i} onChange={() => onChange(i || null)} />
            {label}
          </label>
        ))}
      </div>
      <p className="text-sm text-muted">{visible ? "Published stories appear newest first. Pinning replaces the selected story. Moving between slots swaps the stories." : "Published stories remain in their category and accessible by link."}</p>
    </fieldset>
  );
}
