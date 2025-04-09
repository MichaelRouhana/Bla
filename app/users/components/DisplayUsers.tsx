"use client";

import { useEffect, useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Role, Scan, User } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Pencil, Plus, Trash } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import socket from "@/lib/socket";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useSession } from "next-auth/react";
import axios from "axios";

interface UserWithScans extends User {
  scans: Scan[];
  role: Role | null;
  password?: string;
}

interface DisplayUsersProps {
  users: UserWithScans[];
}

type RawUserWithScans = Omit<UserWithScans, "id" | "role"> & {
  _id: string;
  role: { _id: string; name: string } | null;
};

const DisplayUsers: React.FC<DisplayUsersProps> = ({ users }) => {
  const { data: session } = useSession();
  const [userList, setUsers] = useState<UserWithScans[]>(users);
  const [filterQuery, setFilterQuery] = useState("");
  const [editingUser, setEditingUser] = useState<UserWithScans | null>(null);
  const [deletingUser, setDeletingUser] = useState<UserWithScans | null>(null);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [roles, setRoles] = useState<Role[]>([]);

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

    axios.get("/api/get-roles").then((res) => {
      const allRoles: Role[] = res.data;
      setRoles(allRoles);

      // Set default to USER if it's empty and roles are loaded
      const userRole = allRoles.find((r) => r.name === "USER");
      if (form.roleId === "" && userRole) {
        setForm((prev) => ({ ...prev, roleId: userRole.id }));
      }
    });
  }, [session?.user.id, form.roleId]);

  useEffect(() => {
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
      socket.off("user:created");
      socket.off("user:updated");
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
    <div>
      <div>
        <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
          <div className="relative mt-2 mb-4 flex justify-between flex-wrap items-center gap-2 mx-6">
            <div className="flex items-center gap-2">
              <DialogTrigger asChild>
                <Button
                  className="rounded-full h-12 w-12 p-0 shadow-md"
                  variant="default"
                >
                  <Plus className="h-6 w-6" />
                </Button>
              </DialogTrigger>
            </div>
            <Input
              placeholder="Filter by user name..."
              value={filterQuery}
              onChange={(e) => setFilterQuery(e.target.value)}
              className="w-64"
            />
          </div>
          <DialogContent className="p-4">
            <DialogHeader>
              <DialogTitle>Create New User</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  placeholder="user@example.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="name">Name</Label>
                <Input
                  id="name"
                  placeholder="username"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  placeholder="password"
                  value={form.password}
                  onChange={(e) =>
                    setForm({ ...form, password: e.target.value })
                  }
                />
                <Label>Role</Label>
                <Select
                  value={form.roleId}
                  onValueChange={(value) =>
                    setForm((prev) => ({ ...prev, roleId: value }))
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue>
                      {roles.find((r) => r.id === form.roleId)?.name ||
                        "Select role"}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {roles.map((role: Role) => (
                      <SelectItem value={role.id} key={role.id}>
                        {role.name[0] +
                          role.name
                            .replaceAll("_", " ")
                            .toLowerCase()
                            .substring(1)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="credits">Initial Credits</Label>
                <Input
                  id="credits"
                  type="number"
                  placeholder="e.g. 5"
                  value={form.credits}
                  onChange={(e) =>
                    setForm({ ...form, credits: e.target.value })
                  }
                />
              </div>
              <Button
                onClick={handleCreateUser}
                disabled={creating}
                className="w-full"
              >
                {creating ? "Creating..." : "Create User"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
      <Table className="table-fixed">
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Email</TableHead>
            <TableHead>Credits</TableHead>
            <TableHead>Role</TableHead>
            <TableHead>Joined</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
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
                <TableCell>{user.name || "—"}</TableCell>
                <TableCell>{user.email}</TableCell>
                <TableCell>{user.credits}</TableCell>
                <TableCell>
                  {user.role &&
                    user.role.name[0] +
                      user.role.name
                        .toLowerCase()
                        .substring(1)
                        .replaceAll("_", " ")}
                </TableCell>
                <TableCell>
                  {new Date(user.createdAt).toLocaleDateString()}
                </TableCell>
                <TableCell className="space-x-2">
                  <Button variant="ghost" onClick={() => setEditingUser(user)}>
                    <Pencil className="!h-6 !w-6 text-primary" />
                  </Button>
                  <Button variant="ghost" onClick={() => setDeletingUser(user)}>
                    <Trash className="!h-6 !w-6 text-red-500" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
        </TableBody>
      </Table>

      <Dialog open={!!editingUser} onOpenChange={() => setEditingUser(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit User</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <Label>Username</Label>
            <Input
              placeholder="Name"
              value={editingUser?.name || ""}
              onChange={(e) =>
                setEditingUser((prev) =>
                  prev ? { ...prev, name: e.target.value } : null
                )
              }
            />
            <Label>Email</Label>
            <Input
              placeholder="Email"
              type="email"
              value={editingUser?.email || ""}
              onChange={(e) =>
                setEditingUser((prev) =>
                  prev ? { ...prev, email: e.target.value } : null
                )
              }
            />
            <Label>Reset Password</Label>
            <Input
              placeholder="New Password"
              type="text"
              onChange={(e) =>
                setEditingUser((prev) =>
                  prev ? { ...prev, password: e.target.value } : null
                )
              }
            />
            <Label>Credits</Label>
            <Input
              placeholder="Credits"
              type="number"
              value={editingUser?.credits || ""}
              onChange={(e) =>
                setEditingUser((prev) =>
                  prev ? { ...prev, credits: parseInt(e.target.value) } : null
                )
              }
            />
            <Label>Role</Label>
            <Select
              value={editingUser?.role?.id || ""}
              onValueChange={(value) =>
                setEditingUser((prev) =>
                  prev
                    ? { ...prev, role: { ...prev.role, id: value } as Role }
                    : null
                )
              }
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select role" />
              </SelectTrigger>
              <SelectContent>
                {roles.map((role) => (
                  <SelectItem value={role.id} key={role.id}>
                    {role.name[0] +
                      role.name.replaceAll("_", " ").toLowerCase().substring(1)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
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
            >
              Save
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      <Dialog open={!!deletingUser} onOpenChange={() => setDeletingUser(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Deletion</DialogTitle>
          </DialogHeader>
          <p>Are you sure you want to delete {deletingUser?.name}?</p>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setDeletingUser(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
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
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default DisplayUsers;
