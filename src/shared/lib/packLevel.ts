export const levels = [
  { id: 10, name: "UNIT", label: "Потребительская упаковка", tone: "unit" },
  { id: 20, name: "GROUP", label: "Групповая упаковка", tone: "group" },
  { id: 25, name: "SET", label: "Набор", tone: "set" },
  { id: 30, name: "BOX", label: "Короб", tone: "box" },
  { id: 40, name: "PALLET", label: "Паллета", tone: "pallet" },
] as const;

export type PackageLevel = number | string;

export function packLevel(value: PackageLevel) {
  const key = String(value).trim().toUpperCase();
  return levels.find(({ id, name }) => String(id) === key || name === key)
    ?? { name: String(value) || "—", label: "Неизвестный уровень", tone: "unknown" as const };
}
