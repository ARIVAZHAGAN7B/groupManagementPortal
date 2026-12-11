const LEADERSHIP_ROLES = ["CAPTAIN", "VICE_CAPTAIN", "STRATEGIST", "MANAGER"];

export const LEADERSHIP_ROLE_SHORT_LABELS = {
  CAPTAIN: "C",
  VICE_CAPTAIN: "VC",
  STRATEGIST: "SRT",
  MANAGER: "MGR"
};

export const getMissingLeadershipRoles = (members) => {
  const activeRoles = new Set(
    (Array.isArray(members) ? members : [])
      .map((member) => String(member?.role || "").toUpperCase())
      .filter(Boolean)
  );

  return LEADERSHIP_ROLES.filter((role) => !activeRoles.has(role));
};
