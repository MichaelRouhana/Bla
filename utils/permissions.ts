// utils/permissions.ts
export function hasPermission(
  userPermissions: string[] = [],
  requiredPermissions: string[] = [],
  mode: "all" | "any" = "all" // "all" = strict, "any" = loose
): boolean {
  if (mode === "all") {
    return requiredPermissions.every((p) => userPermissions.includes(p));
  }

  return requiredPermissions.some((p) => userPermissions.includes(p));
}
