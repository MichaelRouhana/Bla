"use client"

import { useEffect, useMemo, useState } from "react"
import {
  Box,
  Typography,
  Card,
  CardContent,
  Checkbox,
  FormControlLabel,
  Button,
  Divider,
  Stack,
  Chip,
} from "@mui/material"
import { useSession } from "next-auth/react"
import { toast } from "@/components/ui/sonner"

type Permission = { id: string; name: string; description?: string | null }
type RolePermission = { id: string; permission: Permission }
type Role = { id: string; name: string; permissions: RolePermission[] }

export default function RolesPage() {
  const { data: session } = useSession()
  const [roles, setRoles] = useState<Role[]>([])
  const [permissions, setPermissions] = useState<Permission[]>([])
  const [savingRoleId, setSavingRoleId] = useState<string | null>(null)

  useEffect(() => {
    if (!session?.user?.id) return
    Promise.all([
      fetch("/api/roles").then((r) => r.json()),
      fetch("/api/permissions").then((r) => r.json()),
    ])
      .then(([rolesRes, permsRes]) => {
        setRoles(rolesRes)
        setPermissions(permsRes)
      })
      .catch(() => toast.error("Failed to load roles/permissions"))
  }, [session?.user?.id])

  const permissionById = useMemo(() => {
    const map = new Map<string, Permission>()
    permissions.forEach((p) => map.set(p.id, p))
    return map
  }, [permissions])

  const toggleRolePermission = (roleId: string, permissionId: string) => {
    setRoles((prev) =>
      prev.map((r) => {
        if (r.id !== roleId) return r
        const exists = r.permissions.some((rp) => rp.permission.id === permissionId)
        if (exists) {
          return {
            ...r,
            permissions: r.permissions.filter((rp) => rp.permission.id !== permissionId),
          }
        }
        const perm = permissionById.get(permissionId)
        if (!perm) return r
        return {
          ...r,
          permissions: [...r.permissions, { id: `${roleId}:${permissionId}`, permission: perm }],
        }
      })
    )
  }

  const saveRole = async (role: Role) => {
    try {
      setSavingRoleId(role.id)
      const permissionIds = role.permissions.map((rp) => rp.permission.id)
      const res = await fetch(`/api/roles/${role.id}/permissions`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ permissionIds }),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: "Failed" }))
        toast.error(err.error || "Failed to save role")
        return
      }
      const updated = await res.json()
      setRoles((prev) => prev.map((r) => (r.id === role.id ? updated : r)))
      toast.success("Role updated")
    } catch {
      toast.error("Failed to save role")
    } finally {
      setSavingRoleId(null)
    }
  }

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h5" sx={{ mb: 2, color: "var(--foreground)" }}>
        Roles & Permissions
      </Typography>
      <Typography variant="body2" sx={{ mb: 3, color: "var(--muted-foreground)" }}>
        Toggle permissions for each role. Changes are saved per role.
      </Typography>
      <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" } }}>
        {roles.map((role) => (
          <Box key={role.id}>
            <Card sx={{ bgcolor: "var(--card)", color: "var(--card-foreground)", border: "1px solid var(--border)" }}>
              <CardContent>
                <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
                  <Typography variant="subtitle1" sx={{ textTransform: "capitalize" }}>
                    {role.name.replaceAll("_", " ")}
                  </Typography>
                  <Button
                    variant="contained"
                    size="small"
                    disabled={savingRoleId === role.id}
                    onClick={() => saveRole(role)}
                    sx={{
                      backgroundColor: "var(--primary)",
                      color: "var(--primary-foreground)",
                      fontWeight: 600,
                      textTransform: "uppercase",
                      "&:hover": { backgroundColor: "var(--primary)", opacity: 0.9 },
                      "&:disabled": { opacity: 0.6 },
                    }}
                  >
                    {savingRoleId === role.id ? "Saving..." : "Save"}
                  </Button>
                </Stack>
                <Divider sx={{ mb: 2 }} />
                <Stack direction="row" spacing={1} sx={{ mb: 2, flexWrap: "wrap" }}>
                  {role.permissions.map((rp) => (
                    <Chip
                      key={rp.permission.id}
                      label={rp.permission.name}
                      size="small"
                      variant="outlined"
                      sx={{
                        bgcolor: "var(--secondary)",
                        color: "var(--foreground)",
                        borderColor: "var(--border)",
                      }}
                    />
                  ))}
                </Stack>
                <Box sx={{ display: "grid", gap: 1, gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" } }}>
                  {permissions.map((perm) => {
                    const checked = role.permissions.some((rp) => rp.permission.id === perm.id)
                    return (
                      <Box key={perm.id}>
                        <FormControlLabel
                          control={
                            <Checkbox
                              checked={checked}
                              onChange={() => toggleRolePermission(role.id, perm.id)}
                              sx={{
                                color: "var(--foreground)",
                                "&.Mui-checked": { color: "var(--primary)" },
                              }}
                            />
                          }
                          label={perm.name}
                          sx={{
                            color: "var(--foreground)",
                            "& .MuiFormControlLabel-label": { color: "var(--foreground)" },
                          }}
                        />
                      </Box>
                    )
                  })}
                </Box>
              </CardContent>
            </Card>
          </Box>
        ))}
      </Box>
    </Box>
  )
}


