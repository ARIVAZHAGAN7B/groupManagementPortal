import { formatOnDutyLabel } from "./onDuty.utils";

const EXTERNAL_STATUS_CLASS_NAMES = {
  APPROVED: "border-emerald-200 bg-emerald-50 text-emerald-700",
  PENDING: "border-amber-200 bg-amber-50 text-amber-700",
  REJECTED: "border-rose-200 bg-rose-50 text-rose-700",
  NOT_SUBMITTED: "border-slate-300 bg-slate-100 text-slate-600"
};

const ADMIN_STATUS_CLASS_NAMES = {
  ...EXTERNAL_STATUS_CLASS_NAMES,
  CANCELLED: "border-slate-300 bg-slate-100 text-slate-700"
};

const normalizeStatusKey = (value) =>
  String(value || "")
    .trim()
    .toUpperCase()
    .replace(/\s+/g, "_");

const getStatusClassName = (type, value) => {
  const normalized = normalizeStatusKey(value) || "PENDING";

  if (type === "external") {
    return EXTERNAL_STATUS_CLASS_NAMES[normalized] || EXTERNAL_STATUS_CLASS_NAMES.PENDING;
  }

  return ADMIN_STATUS_CLASS_NAMES[normalized] || ADMIN_STATUS_CLASS_NAMES.PENDING;
};

export function OnDutyStatusBadge({
  emptyLabel = "-",
  type = "admin",
  value
}) {
  return (
    <span
      className={`inline-flex rounded-full border px-2.5 py-1 text-[11px] font-semibold ${getStatusClassName(
        type,
        value
      )}`}
    >
      {formatOnDutyLabel(value, emptyLabel)}
    </span>
  );
}
