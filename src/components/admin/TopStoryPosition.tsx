import { useAdminRole } from "./AdminRoleProvider";

export function TopStoryPosition({ value, onChange }: { value: number | null; onChange: (value: number | null) => void }) {
  if (useAdminRole() === "AUTHOR") return null;
  return (
    <fieldset className="space-y-2">
      <legend className="font-bold">होमपेजको मुख्य समाचार · Homepage position</legend>
      <div className="flex flex-wrap gap-4">
        {["Off", "First", "Second"].map((label, i) => (
          <label key={label} className="inline-flex items-center gap-2">
            <input type="radio" name="homepage-position" checked={(value ?? 0) === i} onChange={() => onChange(i || null)} />
            {label}
          </label>
        ))}
      </div>
      <p className="text-sm text-muted">Publishing replaces the selected story. Moving between slots swaps the stories. Drafts do not appear.</p>
    </fieldset>
  );
}
