"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  createAdminUser,
  updateAdminUser,
  type User,
} from "@/lib/api";
import { isSuperAdminUser } from "@/lib/roles";
import { toastError, toastSuccess } from "@/lib/toast";
import { cn } from "@/lib/utils";

interface UsersManagementProps {
  users: User[];
  onChange: (users: User[]) => void;
}

type AccountUser = User & { createdAt?: string | Date | null };

function roleBadgeClass(role: string) {
  const normalized = role.toLowerCase();
  if (normalized === "super_admin") {
    return "bg-brand/15 text-brand";
  }
  if (normalized === "admin") {
    return "bg-secondary text-foreground";
  }
  return "bg-muted text-muted-foreground";
}

function formatDate(value?: string | Date | null) {
  if (!value) return "—";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function UsersManagement({ users, onChange }: UsersManagementProps) {
  const [form, setForm] = React.useState({
    name: "",
    email: "",
    password: "",
    phone: "",
    role: "admin" as "admin" | "user",
  });
  const [saving, setSaving] = React.useState(false);
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [draft, setDraft] = React.useState({ name: "", phone: "" });

  const accounts = users as AccountUser[];

  async function handleCreate(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    try {
      const created = await createAdminUser({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        phone: form.phone.trim() || null,
        role: form.role,
      });
      onChange([created, ...users]);
      setForm({ name: "", email: "", password: "", phone: "", role: "admin" });
      toastSuccess("Account created", created.email ?? created.name ?? "");
    } catch (reason) {
      toastError(reason, "Unable to create account");
    } finally {
      setSaving(false);
    }
  }

  async function setRole(user: User, role: "admin" | "user") {
    if (isSuperAdminUser(user)) {
      toastError(new Error("Super admin role is locked"), "Not allowed");
      return;
    }
    try {
      const updated = await updateAdminUser(user.id, { role });
      onChange(users.map((item) => (item.id === user.id ? updated : item)));
      toastSuccess("Role updated", updated.email ?? updated.name ?? role);
    } catch (reason) {
      toastError(reason, "Unable to update role");
    }
  }

  function startEdit(user: User) {
    setEditingId(user.id);
    setDraft({ name: user.name ?? "", phone: user.phone ?? "" });
  }

  function cancelEdit() {
    setEditingId(null);
    setDraft({ name: "", phone: "" });
  }

  async function saveProfile(user: User) {
    try {
      const updated = await updateAdminUser(user.id, {
        name: draft.name.trim(),
        phone: draft.phone.trim() || null,
      });
      onChange(users.map((item) => (item.id === user.id ? updated : item)));
      toastSuccess("Profile updated", updated.name ?? "");
      cancelEdit();
    } catch (reason) {
      toastError(reason, "Unable to update profile");
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="font-display text-xl">Create admin / user</CardTitle>
          <CardDescription>
            Super admin can create multiple store admins and customer accounts.
            There is only one super admin in the database.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="grid gap-4 sm:grid-cols-2">
            <Input
              placeholder="Full name"
              value={form.name}
              onChange={(e) => setForm((c) => ({ ...c, name: e.target.value }))}
              required
            />
            <Input
              type="email"
              placeholder="Email"
              value={form.email}
              onChange={(e) => setForm((c) => ({ ...c, email: e.target.value }))}
              required
            />
            <PasswordInput
              placeholder="Temporary password"
              value={form.password}
              onChange={(e) => setForm((c) => ({ ...c, password: e.target.value }))}
              required
              minLength={8}
            />
            <Input
              placeholder="Phone (optional, with country code)"
              value={form.phone}
              onChange={(e) => setForm((c) => ({ ...c, phone: e.target.value }))}
            />
            <select
              className="h-10 rounded-md border border-input bg-background px-3 text-sm"
              value={form.role}
              onChange={(e) =>
                setForm((c) => ({
                  ...c,
                  role: e.target.value as "admin" | "user",
                }))
              }
            >
              <option value="admin">Admin</option>
              <option value="user">User</option>
            </select>
            <Button type="submit" variant="brand" disabled={saving}>
              {saving ? "Creating…" : "Create account"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="font-display text-xl">
            All accounts ({accounts.length})
          </CardTitle>
          <CardDescription>
            Every registered account in one table. Super admin role cannot be changed.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {accounts.length === 0 ? (
            <p className="px-6 py-8 text-sm text-muted-foreground">No users found.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] border-t border-border text-left text-sm">
                <thead className="bg-secondary/60 text-xs uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 font-medium">Name</th>
                    <th className="px-4 py-3 font-medium">Email</th>
                    <th className="px-4 py-3 font-medium">Phone</th>
                    <th className="px-4 py-3 font-medium">Role</th>
                    <th className="px-4 py-3 font-medium">Verified</th>
                    <th className="px-4 py-3 font-medium">Joined</th>
                    <th className="px-4 py-3 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {accounts.map((user) => {
                    const locked = isSuperAdminUser(user);
                    const isEditing = editingId === user.id;

                    return (
                      <tr
                        key={user.id}
                        className="border-t border-border align-middle hover:bg-secondary/30"
                      >
                        <td className="px-4 py-3">
                          {isEditing ? (
                            <Input
                              value={draft.name}
                              onChange={(e) =>
                                setDraft((c) => ({ ...c, name: e.target.value }))
                              }
                              className="h-9 min-w-[140px]"
                            />
                          ) : (
                            <span className="font-medium">{user.name || "—"}</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">
                          {user.email || "—"}
                        </td>
                        <td className="px-4 py-3">
                          {isEditing ? (
                            <Input
                              value={draft.phone}
                              onChange={(e) =>
                                setDraft((c) => ({ ...c, phone: e.target.value }))
                              }
                              className="h-9 min-w-[120px]"
                              placeholder="Phone"
                            />
                          ) : (
                            <span className="text-muted-foreground">
                              {user.phone || "—"}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={cn(
                              "inline-flex rounded px-2 py-0.5 text-xs font-medium capitalize",
                              roleBadgeClass(user.role),
                            )}
                          >
                            {user.role.replace("_", " ")}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-muted-foreground">
                          {user.emailVerified ? "Email" : "—"}
                          {user.phoneVerified ? " · Phone" : ""}
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">
                          {formatDate(user.createdAt)}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap items-center gap-2">
                            {isEditing ? (
                              <>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="brand"
                                  onClick={() => void saveProfile(user)}
                                >
                                  Save
                                </Button>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  onClick={cancelEdit}
                                >
                                  Cancel
                                </Button>
                              </>
                            ) : (
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => startEdit(user)}
                              >
                                Edit
                              </Button>
                            )}
                            {!locked && !isEditing && (
                              <>
                                {user.role !== "admin" && (
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    onClick={() => void setRole(user, "admin")}
                                  >
                                    Make admin
                                  </Button>
                                )}
                                {user.role !== "user" && (
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    onClick={() => void setRole(user, "user")}
                                  >
                                    Make user
                                  </Button>
                                )}
                              </>
                            )}
                            {locked && (
                              <span className="text-xs font-medium text-brand">
                                Locked
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
