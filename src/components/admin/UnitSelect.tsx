import type { Catalog } from "@/lib/data/catalog";
import { t } from "@/lib/format";

/** Liste déroulante des unités groupées par établissement. */
export function UnitSelect({ catalog, name = "unit_id", id, defaultValue, includeInactive }: {
  catalog: Catalog;
  name?: string;
  id?: string;
  defaultValue?: string;
  includeInactive?: boolean;
}) {
  return (
    <select id={id ?? name} name={name} required defaultValue={defaultValue} className="field">
      {catalog.properties.map((p) => (
        <optgroup key={p.id} label={`${p.name} — ${p.city}`}>
          {catalog.units
            .filter((u) => u.property_id === p.id && (includeInactive || u.is_active))
            .map((u) => (
              <option key={u.id} value={u.id}>
                {t(u.name, "fr")}{u.is_active ? "" : " (inactive)"}
              </option>
            ))}
        </optgroup>
      ))}
    </select>
  );
}
