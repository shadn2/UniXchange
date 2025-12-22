"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Label } from "@/components/ui/label";
import { adminApi, usersApi } from "@/lib/api";
import { formatDate, getInitials, getRoleColor } from "@/lib/utils";
import { useAuthStore } from "@/store/authStore";
import {
  UserCog,
  Plus,
  MoreHorizontal,
  Shield,
  ShieldCheck,
  Trash2,
  RefreshCw,
  Search,
  UserPlus,
} from "lucide-react";
import type { User } from "@/types";

export default function AdminsPage() {
  const { user: currentUser } = useAuthStore();
  const [admins, setAdmins] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [promoteModalOpen, setPromoteModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  // Create admin form
  const [newAdmin, setNewAdmin] = useState({
    email: "",
    name: "",
    password: "",
    role: "MODERATOR",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Promote user
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [promoteRole, setPromoteRole] = useState("MODERATOR");

  const fetchAdmins = async () => {
    setIsLoading(true);
    try {
      const response = await adminApi.getAll();
      if (response.success) {
        setAdmins(response.data || []);
      }
    } catch (error) {
      console.error("Failed to fetch admins:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAdmins();
  }, []);

  const handleCreateAdmin = async () => {
    if (!newAdmin.email || !newAdmin.name || !newAdmin.password) return;

    setIsSubmitting(true);
    try {
      await adminApi.create({ ...newAdmin, fullName: newAdmin.name });
      setCreateModalOpen(false);
      setNewAdmin({ email: "", name: "", password: "", role: "MODERATOR" });
      fetchAdmins();
    } catch (error) {
      console.error("Failed to create admin:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSearchUsers = async () => {
    if (!searchQuery.trim()) return;

    setIsSearching(true);
    try {
      const response = await usersApi.getAll({
        search: searchQuery,
        role: "STUDENT",
        limit: 10,
      });
      if (response.success) {
        setSearchResults(response.data || []);
      }
    } catch (error) {
      console.error("Failed to search users:", error);
    } finally {
      setIsSearching(false);
    }
  };

  const handlePromoteUser = async () => {
    if (!selectedUser) return;

    setIsSubmitting(true);
    try {
      // Since promoteUser doesn't exist, use updateRole to change role
      await usersApi.updateRole(selectedUser.id, promoteRole);
      setPromoteModalOpen(false);
      setSelectedUser(null);
      setPromoteRole("MODERATOR");
      setSearchResults([]);
      setSearchQuery("");
      fetchAdmins();
    } catch (error) {
      console.error("Failed to promote user:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDemoteAdmin = async (adminId: string) => {
    if (!confirm("Are you sure you want to remove admin privileges from this user?")) {
      return;
    }

    try {
      await usersApi.updateRole(adminId, "STUDENT");
      fetchAdmins();
    } catch (error) {
      console.error("Failed to demote admin:", error);
    }
  };

  const handleDeleteAdmin = async (adminId: string) => {
    if (!confirm("Are you sure you want to delete this admin account? This cannot be undone.")) {
      return;
    }

    try {
      await adminApi.delete(adminId);
      fetchAdmins();
    } catch (error) {
      console.error("Failed to delete admin:", error);
    }
  };

  // Only admins can access this page
  if (currentUser?.role !== "ADMIN") {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <Card className="max-w-md">
          <CardContent className="p-6 text-center">
            <Shield className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <h2 className="text-xl font-semibold mb-2">Access Restricted</h2>
            <p className="text-muted-foreground">
              Only administrators can manage the admin team.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Admin Team</h1>
          <p className="text-muted-foreground">
            Manage administrators and moderators
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setPromoteModalOpen(true)}>
            <UserPlus className="mr-2 h-4 w-4" />
            Promote User
          </Button>
          <Button onClick={() => setCreateModalOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Create Admin
          </Button>
        </div>
      </div>

      {/* Admin Stats */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Admins</p>
                <p className="text-3xl font-bold">
                  {admins.filter((a) => a.role === "ADMIN").length}
                </p>
              </div>
              <div className="p-3 rounded-full bg-purple-100">
                <ShieldCheck className="h-6 w-6 text-purple-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Moderators</p>
                <p className="text-3xl font-bold">
                  {admins.filter((a) => a.role === "MODERATOR").length}
                </p>
              </div>
              <div className="p-3 rounded-full bg-blue-100">
                <Shield className="h-6 w-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Team</p>
                <p className="text-3xl font-bold">{admins.length}</p>
              </div>
              <div className="p-3 rounded-full bg-green-100">
                <UserCog className="h-6 w-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Admins Table */}
      <Card>
        <CardHeader>
          <CardTitle>Team Members</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Joined</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8">
                    <div className="flex items-center justify-center gap-2">
                      <RefreshCw className="h-4 w-4 animate-spin" />
                      Loading team...
                    </div>
                  </TableCell>
                </TableRow>
              ) : admins.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8">
                    <UserCog className="h-12 w-12 mx-auto mb-3 text-muted-foreground" />
                    <p className="text-muted-foreground">No team members found</p>
                  </TableCell>
                </TableRow>
              ) : (
                admins.map((admin) => (
                  <TableRow key={admin.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar>
                          <AvatarFallback className={getRoleColor(admin.role)}>
                            {getInitials(admin.fullName)}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium">
                            {admin.fullName}
                            {admin.id === currentUser?.id && (
                              <span className="text-muted-foreground ml-2">(You)</span>
                            )}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {admin.email}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge className={getRoleColor(admin.role)}>
                        {admin.role}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="success">Active</Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {formatDate(admin.createdAt)}
                    </TableCell>
                    <TableCell className="text-right">
                      {admin.id !== currentUser?.id && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                              onClick={() => {
                                setSelectedUser(admin);
                                setPromoteRole(admin.role === "ADMIN" ? "MODERATOR" : "ADMIN");
                                setPromoteModalOpen(true);
                              }}
                            >
                              <Shield className="mr-2 h-4 w-4" />
                              {admin.role === "ADMIN" ? "Demote to Moderator" : "Promote to Admin"}
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() => handleDemoteAdmin(admin.id)}
                              className="text-orange-600"
                            >
                              <UserCog className="mr-2 h-4 w-4" />
                              Remove Admin Role
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => handleDeleteAdmin(admin.id)}
                              className="text-red-600"
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              Delete Account
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Create Admin Modal */}
      <Dialog open={createModalOpen} onOpenChange={setCreateModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create New Admin Account</DialogTitle>
            <DialogDescription>
              Create a new administrator or moderator account.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Name</Label>
              <Input
                placeholder="Full name"
                value={newAdmin.name}
                onChange={(e) => setNewAdmin({ ...newAdmin, name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Email</Label>
              <Input
                type="email"
                placeholder="email@dcu.ie"
                value={newAdmin.email}
                onChange={(e) => setNewAdmin({ ...newAdmin, email: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Password</Label>
              <Input
                type="password"
                placeholder="Secure password"
                value={newAdmin.password}
                onChange={(e) => setNewAdmin({ ...newAdmin, password: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Role</Label>
              <Select
                value={newAdmin.role}
                onValueChange={(value) => setNewAdmin({ ...newAdmin, role: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="MODERATOR">Moderator</SelectItem>
                  <SelectItem value="ADMIN">Admin</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateModalOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleCreateAdmin}
              disabled={!newAdmin.email || !newAdmin.name || !newAdmin.password || isSubmitting}
            >
              {isSubmitting ? "Creating..." : "Create Account"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Promote User Modal */}
      <Dialog open={promoteModalOpen} onOpenChange={setPromoteModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Promote Existing User</DialogTitle>
            <DialogDescription>
              Search for a user and promote them to admin or moderator.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {!selectedUser ? (
              <>
                <div className="flex gap-2">
                  <Input
                    placeholder="Search by email or name..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleSearchUsers()}
                  />
                  <Button onClick={handleSearchUsers} disabled={isSearching}>
                    <Search className="h-4 w-4" />
                  </Button>
                </div>
                {searchResults.length > 0 && (
                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {searchResults.map((user) => (
                      <div
                        key={user.id}
                        onClick={() => setSelectedUser(user)}
                        className="flex items-center gap-3 p-3 rounded-lg border cursor-pointer hover:bg-accent"
                      >
                        <Avatar>
                          <AvatarFallback>{getInitials(user.fullName)}</AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium">{user.fullName}</p>
                          <p className="text-sm text-muted-foreground">{user.email}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <>
                <div className="flex items-center gap-3 p-3 rounded-lg border bg-muted">
                  <Avatar>
                    <AvatarFallback>{getInitials(selectedUser.fullName)}</AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-medium">{selectedUser.fullName}</p>
                    <p className="text-sm text-muted-foreground">{selectedUser.email}</p>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Promote to</Label>
                  <Select value={promoteRole} onValueChange={setPromoteRole}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="MODERATOR">Moderator</SelectItem>
                      <SelectItem value="ADMIN">Admin</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </>
            )}
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setPromoteModalOpen(false);
                setSelectedUser(null);
                setSearchResults([]);
                setSearchQuery("");
              }}
            >
              Cancel
            </Button>
            {selectedUser && (
              <Button onClick={handlePromoteUser} disabled={isSubmitting}>
                {isSubmitting ? "Promoting..." : "Promote User"}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
