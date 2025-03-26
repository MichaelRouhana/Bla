"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Scan, User } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { CircleArrowLeft, CircleArrowRight, Plus } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { toast } from "sonner"; // if not already imported at the top
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";

interface UserWithScans extends User {
  scans: Scan[];
}

function getPaginationRange(
  current: number,
  total: number
): (number | string)[] {
  const delta = 2; // number of pages around the current one
  const range: (number | string)[] = [];
  const rangeWithDots: (number | string)[] = [];

  for (let i = 1; i <= total; i++) {
    if (
      i === 1 ||
      i === total ||
      (i >= current - delta && i <= current + delta)
    ) {
      range.push(i);
    }
  }

  let prev: number | null = null;
  for (const i of range) {
    if (prev !== null && typeof i === "number" && i - prev > 1) {
      rangeWithDots.push("...");
    }
    rangeWithDots.push(i);
    if (typeof i === "number") prev = i;
  }

  return rangeWithDots;
}

export default function UsersPage() {
  const { data: session, status } = useSession();
  const [users, setUsers] = useState<UserWithScans[]>([]);
  const router = useRouter();
  const [currentPage, setCurrentPage] = useState<number>(1);
  const pageSize = 5;

  const paginatedData = users.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  const totalPages = Math.ceil(users.length / pageSize);

  // Inside component
  const [form, setForm] = useState({ name: "", email: "", credits: "" });
  const [creating, setCreating] = useState(false);

  const handleCreateUser = async () => {
    if (!form.email || isNaN(Number(form.credits))) {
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
          credits: parseInt(form.credits),
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        toast.error(err?.error || "Failed to create user");
        return;
      }

      toast.success("User created!");
      setForm({ name: "", email: "", credits: "" });

      // Optional: refresh user list
      const updated = await fetch("/api/users").then((res) => res.json());
      setUsers(updated);
    } catch {
      toast.error("Something went wrong");
    } finally {
      setCreating(false);
    }
  };

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/");
    }
  }, [status, router]);

  useEffect(() => {
    const fetchData = async () => {
      if (!session?.user) return;

      const userRes = await fetch("/api/me");
      const currentUser = await userRes.json();

      if (!currentUser.user?.isAdmin) return;

      const res = await fetch("/api/users");
      const data = await res.json();
      setUsers(data);
    };

    fetchData();
  }, [session]);

  if (status === "loading") {
    return (
      <div className="p-8 space-y-4">
        <Skeleton className="h-8 w-1/3" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
      </div>
    );
  }

  if (!session?.user) {
    return null;
  }

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-6">All Users</h1>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Email</TableHead>
            <TableHead>Credits</TableHead>
            <TableHead>Scans</TableHead>
            <TableHead>Role</TableHead>
            <TableHead>Joined</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {paginatedData.map((user) => (
            <TableRow key={user.id}>
              <TableCell>{user.name || "—"}</TableCell>
              <TableCell>{user.email}</TableCell>
              <TableCell>{user.credits}</TableCell>
              <TableCell>{user.scans ? user.scans.length : 0}</TableCell>
              <TableCell>
                <Badge variant={user.isAdmin ? "default" : "outline"}>
                  {user.isAdmin ? "Admin" : "User"}
                </Badge>
              </TableCell>
              <TableCell>
                {new Date(user.createdAt).toLocaleDateString()}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {totalPages > 1 && (
        <div className="flex justify-center items-center mt-6 gap-2 flex-wrap">
          <Button
            variant="ghost"
            className="p-0 flex items-center justify-center hover:!bg-transparent"
            onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
            disabled={currentPage === 1}
          >
            <CircleArrowLeft
              className={`${!(currentPage === 1) && "text-primary"} !h-8 !w-8`}
            />
          </Button>

          {getPaginationRange(currentPage, totalPages).map((page, idx) =>
            typeof page === "number" ? (
              <Button
                key={idx}
                variant={page === currentPage ? "default" : "outline"}
                size="sm"
                onClick={() => setCurrentPage(page)}
                className="w-10"
              >
                {page}
              </Button>
            ) : (
              <span key={idx} className="px-2 text-muted-foreground">
                {page}
              </span>
            )
          )}

          <Button
            variant="ghost"
            className="p-0 flex items-center justify-center hover:!bg-transparent"
            onClick={() =>
              setCurrentPage((prev) => Math.min(prev + 1, totalPages))
            }
            disabled={currentPage === totalPages}
          >
            <CircleArrowRight
              className={`${
                !(currentPage === totalPages) && "text-primary"
              } !h-8 !w-8`}
            />
          </Button>
        </div>
      )}

      <Dialog>
        <div className="relative mt-6 flex justify-start">
          <DialogTrigger asChild>
            <Button
              className="rounded-full h-12 w-12 p-0 shadow-md"
              variant="default"
            >
              <Plus className="h-6 w-6" />
            </Button>
          </DialogTrigger>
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
                placeholder="Optional name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="credits">Initial Credits</Label>
              <Input
                id="credits"
                type="number"
                placeholder="e.g. 5"
                value={form.credits}
                onChange={(e) => setForm({ ...form, credits: e.target.value })}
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
  );
}
