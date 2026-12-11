import { REQUEST_TYPE_META } from "./requestCenter.utils";

export function RequestTypePill({ typeKey }) {
  const meta = REQUEST_TYPE_META[typeKey] || REQUEST_TYPE_META.GROUP_JOIN;

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}
    >
      {meta.label}
    </span>
  );
}
