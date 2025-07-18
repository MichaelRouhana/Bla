"use client";

import { useEffect, useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
  DialogActions,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  FormLabel,
  Box,
  Stack,
  Typography,
  IconButton,
} from "@mui/material";
import { Role, Scan, User } from "@prisma/client";
import { Pencil, Plus, Trash } from "lucide-react";
import { toast } from "@/components/ui/sonner";
import socket from "@/lib/socket";
import axios from "axios";
import { useSession } from "next-auth/react";

interface UserWithScans extends User {
  scans: Scan[];
  role: Role | null;
  password?: string;
}
type RawUserWithScans = Omit<UserWithScans, "id" | "role"> & {
  _id: string;
  role: { _id: string; name: string } | null;
};

const DisplayUsers = () => {
  const [userList, setUsers] = useState<UserWithScans[]>([]);
  const [filterQuery, setFilterQuery] = useState("");
  const [editingUser, setEditingUser] = useState<UserWithScans | null>(null);
  const [deletingUser, setDeletingUser] = useState<UserWithScans | null>(null);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [roles, setRoles] = useState<Role[]>([]);
  const { data: session } = useSession();

  // Inside component
  const [form, setForm] = useState({
    name: "",
    email: "",
    credits: "",
    password: "",
    roleId: "",
  });
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (!session?.user.id) return;
    axios.get("/api/users").then((res) => setUsers(res.data));
  }, [session]);

  useEffect(() => {
    axios.get("/api/get-roles").then((res) => {
      const allRoles: Role[] = res.data;
      setRoles(allRoles);

      // Set default to USER if it's empty and roles are loaded
      const userRole = allRoles.find((r) => r.name === "USER");
      if (form.roleId === "" && userRole) {
        setForm((prev) => ({ ...prev, roleId: userRole.id }));
      }
    });
  }, [form.roleId]);

  useEffect(() => {
    if (!socket) return;
    
    if (!socket.connected) {
      socket.connect();
    }

    socket.on("user:updated", (data: { user: RawUserWithScans }) => {
      const transformedUser: UserWithScans = {
        ...data.user,
        id: data.user._id, // ✅ FIX: normalize _id to id
        role: data.user.role
          ? { id: data.user.role._id, name: data.user.role.name }
          : null,
      };

      setUsers((prev) =>
        prev.map((u) =>
          String(u.id) === String(transformedUser.id) ? transformedUser : u
        )
      );
    });

    socket.on("user:created", (data: { user: RawUserWithScans }) => {
      const newUser: UserWithScans = {
        ...data.user,
        id: data.user._id, // ✅ FIX: normalize _id to id
        role: data.user.role
          ? { id: data.user.role._id, name: data.user.role.name }
          : null,
      };

      setUsers((prev) => [...prev, newUser]);
    });

    return () => {
      if (socket) {
        socket.off("user:created");
        socket.off("user:updated");
      }
    };
  }, []);

  const handleCreateUser = async () => {
    if (!form.email || isNaN(Number(form.credits)) || !form.password) {
      toast.error("Please fill all fields correctly");
      return;
    }

    try {
      setCreating(true);
      const res = await fetch("/api/users/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          email: form.email,
          password: form.password,
          credits: parseInt(form.credits),
          roleId: form.roleId,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        toast.error(err?.error || "Failed to create user");
        return;
      }

      toast.success("User created!");
      setCreateDialogOpen(false);
      setForm({ name: "", email: "", credits: "", password: "", roleId: "" });
    } catch {
      toast.error("Something went wrong");
    } finally {
      setCreating(false);
    }
  };

  return (
    <Box>
      {/* Create User Dialog */}
      <Dialog open={createDialogOpen} onClose={() => setCreateDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Create New User</DialogTitle>
        <DialogContent>
          <Stack spacing={3} sx={{ mt: 2 }}>
            <TextField
              label="Email"
              placeholder="user@example.com"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              fullWidth
              variant="outlined"
            />
            <TextField
              label="Name"
              placeholder="username"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              fullWidth
              variant="outlined"
            />
            <TextField
              label="Password"
              placeholder="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              fullWidth
              variant="outlined"
            />
            <FormControl fullWidth>
              <InputLabel>Role</InputLabel>
              <Select
                value={form.roleId}
                label="Role"
                onChange={(e) => setForm((prev) => ({ ...prev, roleId: e.target.value }))}
              >
                {roles.map((role: Role) => (
                  <MenuItem value={role.id} key={role.id}>
                    {role.name[0] +
                      role.name
                        .replaceAll("_", " ")
                        .toLowerCase()
                        .substring(1)}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <TextField
              label="Initial Credits"
              type="number"
              placeholder="e.g. 5"
              value={form.credits}
              onChange={(e) => setForm({ ...form, credits: e.target.value })}
              fullWidth
              variant="outlined"
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreateDialogOpen(false)} color="inherit">
            Cancel
          </Button>
          <Button
            onClick={handleCreateUser}
            disabled={creating}
            variant="contained"
          >
            {creating ? "Creating..." : "Create User"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Header with Add Button and Filter */}
      <Box sx={{ mt: 2, mb: 4, mx: 3 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={2} flexWrap="wrap">
          <IconButton
            onClick={() => setCreateDialogOpen(true)}
            sx={{
              width: 48,
              height: 48,
              borderRadius: '50%',
              bgcolor: 'primary.main',
              color: 'white',
              boxShadow: 2,
              '&:hover': {
                bgcolor: 'primary.dark',
              },
            }}
          >
            <Plus size={24} />
          </IconButton>
          <TextField
            placeholder="Filter by user name..."
            value={filterQuery}
            onChange={(e) => setFilterQuery(e.target.value)}
            sx={{ width: 256 }}
            variant="outlined"
            size="small"
          />
        </Stack>
      </Box>

      {/* Users Table */}
      <Table sx={{ tableLayout: 'fixed' }}>
        <TableHead>
          <TableRow>
            <TableCell sx={{ width: '150px' }}>Name</TableCell>
            <TableCell sx={{ width: '250px', maxWidth: '250px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>Email</TableCell>
            <TableCell sx={{ width: '100px' }}>Credits</TableCell>
            <TableCell sx={{ width: '120px' }}>Role</TableCell>
            <TableCell sx={{ width: '100px' }}>Joined</TableCell>
            <TableCell sx={{ width: '120px' }}>Actions</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {userList
            .filter((user) =>
              user.name?.toLowerCase().includes(filterQuery.toLowerCase())
            )
            .sort(
              (a, b) =>
                new Date(a.createdAt).getTime() -
                new Date(b.createdAt).getTime()
            )
            .map((user) => (
              <TableRow key={user.id || user.email}>
                <TableCell sx={{ width: '150px' }}>{user.name || "—"}</TableCell>
                <TableCell sx={{ width: '250px', maxWidth: '250px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user.email}</TableCell>
                <TableCell sx={{ width: '100px' }}>{user.credits}</TableCell>
                <TableCell sx={{ width: '120px' }}>
                  {user.role &&
                    user.role.name[0] +
                      user.role.name
                        .toLowerCase()
                        .substring(1)
                        .replaceAll("_", " ")}
                </TableCell>
                <TableCell sx={{ width: '100px' }}>
                  {new Date(user.createdAt).toLocaleDateString()}
                </TableCell>
                <TableCell sx={{ width: '120px' }}>
                  <Stack direction="row" spacing={1}>
                    <IconButton 
                      size="small" 
                      onClick={() => setEditingUser(user)}
                      sx={{ color: 'primary.main' }}
                    >
                      <Pencil size={20} />
                    </IconButton>
                    <IconButton 
                      size="small" 
                      onClick={() => setDeletingUser(user)}
                      sx={{ color: 'error.main' }}
                    >
                      <Trash size={20} />
                    </IconButton>
                  </Stack>
                </TableCell>
              </TableRow>
            ))}
        </TableBody>
      </Table>

      {/* Edit User Dialog */}
      <Dialog open={!!editingUser} onClose={() => setEditingUser(null)} maxWidth="sm" fullWidth>
        <DialogTitle>Edit User</DialogTitle>
        <DialogContent>
          <Stack spacing={3} sx={{ mt: 2 }}>
            <TextField
              label="Username"
              placeholder="Name"
              value={editingUser?.name || ""}
              onChange={(e) =>
                setEditingUser((prev) =>
                  prev ? { ...prev, name: e.target.value } : null
                )
              }
              fullWidth
              variant="outlined"
            />
            <TextField
              label="Email"
              placeholder="Email"
              type="email"
              value={editingUser?.email || ""}
              onChange={(e) =>
                setEditingUser((prev) =>
                  prev ? { ...prev, email: e.target.value } : null
                )
              }
              fullWidth
              variant="outlined"
            />
            <TextField
              label="Reset Password"
              placeholder="New Password"
              type="text"
              onChange={(e) =>
                setEditingUser((prev) =>
                  prev ? { ...prev, password: e.target.value } : null
                )
              }
              fullWidth
              variant="outlined"
            />
            <TextField
              label="Credits"
              placeholder="Credits"
              type="number"
              value={editingUser?.credits || ""}
              onChange={(e) =>
                setEditingUser((prev) =>
                  prev ? { ...prev, credits: parseInt(e.target.value) } : null
                )
              }
              fullWidth
              variant="outlined"
            />
            <FormControl fullWidth>
              <InputLabel>Role</InputLabel>
              <Select
                value={editingUser?.role?.id || ""}
                label="Role"
                onChange={(e) =>
                  setEditingUser((prev) =>
                    prev
                      ? { ...prev, role: { ...prev.role, id: e.target.value } as Role }
                      : null
                  )
                }
              >
                {roles.map((role) => (
                  <MenuItem value={role.id} key={role.id}>
                    {role.name[0] +
                      role.name.replaceAll("_", " ").toLowerCase().substring(1)}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditingUser(null)} color="inherit">
            Cancel
          </Button>
          <Button
            onClick={async () => {
              if (!editingUser) return;
              const res = await fetch(`/api/users/${editingUser.id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  name: editingUser.name,
                  email: editingUser.email,
                  credits: editingUser.credits,
                  password: editingUser.password,
                  roleId: editingUser.role?.id,
                }),
              });

              if (!res.ok) {
                toast.error("Failed to update user");
                return;
              }

              toast.success("User updated");
              setUsers((prev) =>
                prev.map((u) => (u.id === editingUser.id ? editingUser : u))
              );
              setEditingUser(null);
            }}
            variant="contained"
          >
            Save
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete User Dialog */}
      <Dialog open={!!deletingUser} onClose={() => setDeletingUser(null)} maxWidth="xs" fullWidth>
        <DialogTitle>Confirm Deletion</DialogTitle>
        <DialogContent>
          <Typography>Are you sure you want to delete {deletingUser?.name}?</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeletingUser(null)} color="inherit">
            Cancel
          </Button>
          <Button
            color="error"
            variant="contained"
            onClick={async () => {
              const res = await fetch(`/api/users/${deletingUser?.id}`, {
                method: "DELETE",
              });

              if (!res.ok) {
                toast.error("Failed to delete user");
                return;
              }

              toast.success("User deleted");
              setUsers((prev) =>
                prev.filter((u) => u.id !== deletingUser?.id)
              );
              setDeletingUser(null);
            }}
          >
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default DisplayUsers;
