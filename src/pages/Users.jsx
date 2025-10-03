import React, { useState, useEffect } from "react";
import { User } from "@/api/entities";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { UserCog, Shield, Trash2, UserPlus, AlertCircle, Key, Lock } from "lucide-react";
import { format } from "date-fns";

const availablePages = [
  { id: "Dashboard", label: "Dashboard" },
  { id: "MyWork", label: "My Work" },
  { id: "Repairs", label: "Repairs" },
  { id: "Customers", label: "Customers" },
  { id: "Inventory", label: "Inventory" },
  { id: "Invoices", label: "Invoices" },
  { id: "Users", label: "Users" },
  { id: "Settings", label: "Settings" }
];

export default function UsersPage() {
  const [currentUser, setCurrentUser] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [selectedPermissions, setSelectedPermissions] = useState([]);
  const [createOpen, setCreateOpen] = useState(false);
  const [newUser, setNewUser] = useState({ full_name: "", password: "", role: "user" });
  const [passwordDialogOpen, setPasswordDialogOpen] = useState(false);
  const [passwordUser, setPasswordUser] = useState(null);
  const [newPassword, setNewPassword] = useState("");

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    const user = await User.me();
    setCurrentUser(user);
    
    if (user.role === 'admin') {
      const allUsers = await User.list();
      setUsers(allUsers);
    }
    setLoading(false);
  };

  const handleRoleChange = async (userId, newRole) => {
    setUpdating(true);
    await User.update(userId, { role: newRole });
    await loadData();
    setUpdating(false);
  };

  const handleDeleteUser = async (userId) => {
    setUpdating(true);
    await User.delete(userId);
    await loadData();
    setUpdating(false);
  };

  const handleOpenPermissions = (user) => {
    setEditingUser(user);
    setSelectedPermissions(user.permissions || ["Dashboard", "MyWork"]);
  };

  const handleTogglePermission = (pageId) => {
    setSelectedPermissions(prev => {
      if (prev.includes(pageId)) {
        return prev.filter(p => p !== pageId);
      } else {
        return [...prev, pageId];
      }
    });
  };

  const handleSavePermissions = async () => {
    if (!editingUser) return;
    setUpdating(true);
    await User.update(editingUser.id, { permissions: selectedPermissions });
    await loadData();
    setEditingUser(null);
    setUpdating(false);
  };

  const handleCreateUser = async () => {
    if (!newUser.full_name || !newUser.password) return;
    setUpdating(true);
    await User.create({
      full_name: newUser.full_name,
      password: newUser.password,
      role: newUser.role,
      permissions: ["Dashboard", "MyWork"],
    });
    setNewUser({ full_name: "", password: "", role: "user" });
    setCreateOpen(false);
    await loadData();
    setUpdating(false);
  };

  const handleOpenPasswordDialog = (user) => {
    setPasswordUser(user);
    setNewPassword("");
    setPasswordDialogOpen(true);
  };

  const handleChangePassword = async () => {
    if (!passwordUser || !newPassword) return;
    setUpdating(true);
    try {
      await User.update(passwordUser.id, { password: newPassword });
      setPasswordDialogOpen(false);
      setPasswordUser(null);
      setNewPassword("");
      alert("Password updated successfully!");
    } catch (error) {
      console.error("Error updating password:", error);
      alert("Failed to update password. Please try again.");
    }
    setUpdating(false);
  };

  if (loading) {
    return (
      <div className="p-8">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </div>
    );
  }

  if (currentUser?.role !== 'admin') {
    return (
      <div className="p-6 md:p-8 max-w-2xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900 mb-2">Users</h1>
          <p className="text-slate-600">Manage system users</p>
        </div>

        <Card className="border-none shadow-sm border-2 border-red-200">
          <CardContent className="p-12 text-center">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertCircle className="w-8 h-8 text-red-600" />
            </div>
            <h3 className="text-lg font-semibold text-slate-900 mb-2">Access Denied</h3>
            <p className="text-slate-600 mb-6">Only administrators can manage users</p>
            <p className="text-sm text-slate-500">Contact your system administrator if you need access</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8 max-w-6xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900 mb-2">Users</h1>
        <p className="text-slate-600">Manage system users and permissions</p>
      </div>

      <Card className="border-none shadow-sm mb-6 bg-blue-50 border-2 border-blue-200">
        <CardContent className="p-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                <UserPlus className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <h3 className="font-semibold text-blue-900 mb-2">Add New User</h3>
                <p className="text-sm text-blue-800 mb-2">Create a user and set their role.</p>
              </div>
            </div>
            <Dialog open={createOpen} onOpenChange={setCreateOpen}>
              <DialogTrigger asChild>
                <Button variant="default">New User</Button>
              </DialogTrigger>
              <DialogContent className="max-w-md">
                <DialogHeader>
                  <DialogTitle>New User</DialogTitle>
                  <DialogDescription>Create a user with name and role.</DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label htmlFor="nu-name">Full name</Label>
                    <Input id="nu-name" value={newUser.full_name} onChange={e => setNewUser(v => ({ ...v, full_name: e.target.value }))} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="nu-password">Password</Label>
                    <Input id="nu-password" type="password" value={newUser.password} onChange={e => setNewUser(v => ({ ...v, password: e.target.value }))} />
                  </div>
                  <div className="space-y-2">
                    <Label>Role</Label>
                    <Select value={newUser.role} onValueChange={value => setNewUser(v => ({ ...v, role: value }))}>
                      <SelectTrigger className="w-32">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="admin">Admin</SelectItem>
                        <SelectItem value="user">Technician</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="flex justify-end gap-3">
                  <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
                  <Button onClick={handleCreateUser} disabled={updating || !newUser.full_name || !newUser.password}>Create</Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4">
        {users.map((user) => {
          const isCurrentUser = user.id === currentUser.id;
          return (
            <Card key={user.id} className="border-none shadow-sm hover:shadow-md transition-shadow">
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-4 flex-1">
                    <div className="w-14 h-14 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-full flex items-center justify-center text-white font-bold text-xl flex-shrink-0">
                      {user.full_name?.[0]?.toUpperCase() || 'U'}
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="font-bold text-slate-900 text-lg">{user.full_name}</h3>
                        {isCurrentUser && (
                          <Badge variant="outline" className="text-blue-600 border-blue-300">
                            You
                          </Badge>
                        )}
                      </div>
                      
                      <div className="flex items-center gap-2 text-slate-600 mb-3"></div>

                      <div className="flex items-center gap-4 text-sm text-slate-500 mb-3">
                        <div>
                          Joined {format(new Date(user.created_date), "MMM d, yyyy")}
                        </div>
                      </div>

                      {user.permissions && user.permissions.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {user.permissions.map(permission => (
                            <Badge key={permission} variant="outline" className="text-xs">
                              {permission}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2">
                      <Shield className="w-4 h-4 text-slate-500" />
                      <Select
                        value={user.role}
                        onValueChange={(value) => handleRoleChange(user.id, value)}
                        disabled={updating || isCurrentUser}
                      >
                        <SelectTrigger className="w-32">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="admin">Admin</SelectItem>
                          <SelectItem value="user">Technician</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleOpenPasswordDialog(user)}
                      disabled={updating}
                    >
                      <Lock className="w-4 h-4 mr-2" />
                      Change Password
                    </Button>

                    <Dialog open={editingUser?.id === user.id} onOpenChange={(open) => !open && setEditingUser(null)}>
                      <DialogTrigger asChild>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleOpenPermissions(user)}
                          disabled={updating}
                        >
                          <Key className="w-4 h-4 mr-2" />
                          Permissions
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="max-w-md">
                        <DialogHeader>
                          <DialogTitle>Manage Permissions</DialogTitle>
                          <DialogDescription>
                            Select which parts of the app {user.full_name} can access
                          </DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4 py-4">
                          {availablePages.map((page) => (
                            <div key={page.id} className="flex items-center space-x-3">
                              <Checkbox
                                id={`perm-${page.id}`}
                                checked={selectedPermissions.includes(page.id)}
                                onCheckedChange={() => handleTogglePermission(page.id)}
                              />
                              <Label htmlFor={`perm-${page.id}`} className="cursor-pointer flex-1">
                                {page.label}
                              </Label>
                            </div>
                          ))}
                        </div>
                        <div className="flex justify-end gap-3">
                          <Button variant="outline" onClick={() => setEditingUser(null)}>
                            Cancel
                          </Button>
                          <Button onClick={handleSavePermissions} disabled={updating}>
                            Save Permissions
                          </Button>
                        </div>
                      </DialogContent>
                    </Dialog>

                    {!isCurrentUser && (
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            disabled={updating}
                            className="hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Delete User</AlertDialogTitle>
                            <AlertDialogDescription>
                              Are you sure you want to delete {user.full_name}? This action cannot be undone.
                              All their data and repair assignments will be removed.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => handleDeleteUser(user.id)}
                              className="bg-red-600 hover:bg-red-700"
                            >
                              Delete User
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}

        {users.length === 0 && (
          <Card className="border-none shadow-sm">
            <CardContent className="p-12 text-center">
              <UserCog className="w-16 h-16 mx-auto mb-4 text-slate-300" />
              <p className="text-slate-600">No users found</p>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Password Change Dialog */}
      <Dialog open={passwordDialogOpen} onOpenChange={setPasswordDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Change Password</DialogTitle>
            <DialogDescription>
              Set a new password for {passwordUser?.full_name}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="new-password">New Password</Label>
              <Input
                id="new-password"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter new password"
              />
            </div>
            <div className="text-sm text-slate-600">
              <p className="font-medium mb-1">Password requirements:</p>
              <ul className="list-disc list-inside space-y-1 text-xs">
                <li>At least 6 characters long</li>
                <li>Will be encrypted securely</li>
              </ul>
            </div>
          </div>
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => setPasswordDialogOpen(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleChangePassword} 
              disabled={updating || !newPassword || newPassword.length < 6}
            >
              {updating ? "Updating..." : "Update Password"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}