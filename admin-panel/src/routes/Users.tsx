import React, { useEffect, useState } from "react"
import { api } from "@/lib/api"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Loader2, Search, Edit, Trash2, UserPlus } from "lucide-react"
import toast from "react-hot-toast"

interface User {
  id: number
  email: string
  first_name: string
  last_name: string
  full_name: string
  mobile_no: string | null
  is_active: boolean
  is_staff: boolean
  date_joined: string
}

export const Users: React.FC = () => {
  const [users, setUsers] = useState<User[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)
  const [totalCount, setTotalCount] = useState(0)

  // Dialog States
  const [isOpen, setIsOpen] = useState(false)
  const [selectedUser, setSelectedUser] = useState<User | null>(null)
  const [firstName, setFirstName] = useState("")
  const [lastName, setLastName] = useState("")
  const [email, setEmail] = useState("")
  const [mobileNo, setMobileNo] = useState("")
  const [password, setPassword] = useState("")
  const [isActive, setIsActive] = useState(true)
  const [isStaff, setIsStaff] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const fetchUsers = async () => {
    try {
      setIsLoading(true)
      const res = await api.get("/users/", {
        params: {
          search,
          page,
        },
      })
      setUsers(res.data.results || [])
      setTotalCount(res.data.count || 0)
    } catch (err) {
      console.error("Error fetching users", err)
      toast.error("Failed to load users")
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchUsers()
  }, [page, search])

  const handleOpenDialog = (u: User | null = null) => {
    setSelectedUser(u)
    if (u) {
      setFirstName(u.first_name)
      setLastName(u.last_name)
      setEmail(u.email)
      setMobileNo(u.mobile_no || "")
      setIsActive(u.is_active)
      setIsStaff(u.is_staff)
      setPassword("")
    } else {
      setFirstName("")
      setLastName("")
      setEmail("")
      setMobileNo("")
      setIsActive(true)
      setIsStaff(false)
      setPassword("")
    }
    setIsOpen(true)
  }

  const handleCloseDialog = () => {
    setIsOpen(false)
    setSelectedUser(null)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email || !firstName || !lastName) return

    setIsSubmitting(true)
    try {
      const payload: any = {
        email,
        first_name: firstName,
        last_name: lastName,
        mobile_no: mobileNo === "" ? null : mobileNo,
        is_active: isActive,
        is_staff: isStaff,
      }

      if (password) {
        payload.password = password
      }

      if (selectedUser) {
        await api.put(`/users/${selectedUser.id}/`, payload)
        toast.success("User updated successfully!")
      } else {
        if (!password) {
          toast.error("Password is required for new users.")
          setIsSubmitting(false)
          return
        }
        await api.post("/users/", payload)
        toast.success("User created successfully!")
      }
      fetchUsers()
      handleCloseDialog()
    } catch (err: any) {
      console.error("Error saving user", err)
      const errorMsg = err.response?.data?.detail || err.response?.data?.email?.[0] || "Failed to save user."
      toast.error(errorMsg)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this user account?")) return

    try {
      await api.delete(`/users/${id}/`)
      toast.success("User deleted successfully!")
      fetchUsers()
    } catch (err: any) {
      console.error("Error deleting user", err)
      const errorMsg = err.response?.data?.detail || "Failed to delete user."
      toast.error(errorMsg)
    }
  }

  const totalPages = Math.ceil(totalCount / 10)

  return (
    <div className="space-y-6 text-left">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h2 className="text-2xl font-bold tracking-tight text-foreground">Users</h2>
        <Button onClick={() => handleOpenDialog(null)} className="flex items-center gap-2">
          <UserPlus className="w-4 h-4" /> Add User
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-4">
          <div className="flex items-center gap-2 max-w-sm">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search users by name or email..."
                className="pl-9"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value)
                  setPage(1)
                }}
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="py-12 flex justify-center">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : users.length === 0 ? (
            <div className="py-12 text-center text-muted-foreground">No users found.</div>
          ) : (
            <div className="space-y-4">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Mobile</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Joined</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.map((u) => (
                    <TableRow key={u.id}>
                      <TableCell className="font-semibold text-foreground">{u.full_name}</TableCell>
                      <TableCell>{u.email}</TableCell>
                      <TableCell>{u.mobile_no || "-"}</TableCell>
                      <TableCell>
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${
                            u.is_staff ? "bg-purple-500/10 text-purple-600" : "bg-blue-500/10 text-blue-600"
                          }`}
                        >
                          {u.is_staff ? "Staff / Admin" : "Customer"}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${
                            u.is_active ? "bg-green-500/10 text-green-600" : "bg-red-500/10 text-red-600"
                          }`}
                        >
                          {u.is_active ? "Active" : "Disabled"}
                        </span>
                      </TableCell>
                      <TableCell>{new Date(u.date_joined).toLocaleDateString()}</TableCell>
                      <TableCell className="text-right space-x-2">
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => handleOpenDialog(u)}
                          className="h-8 w-8 hover:bg-muted"
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => handleDelete(u.id)}
                          className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              {totalPages > 1 && (
                <div className="flex items-center justify-between py-4">
                  <div className="text-sm text-muted-foreground">
                    Showing page {page} of {totalPages} ({totalCount} total users)
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page === 1}
                      onClick={() => setPage(page - 1)}
                    >
                      Previous
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page === totalPages}
                      onClick={() => setPage(page + 1)}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add / Edit User Dialog */}
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="sm:max-w-md text-left">
          <form onSubmit={handleSubmit}>
            <DialogHeader>
              <DialogTitle>{selectedUser ? "Edit User Account" : "Create User Account"}</DialogTitle>
              <DialogDescription>
                Configure credentials and administrative roles for this user.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="first-name">First Name</Label>
                  <Input
                    id="first-name"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="John"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="last-name">Last Name</Label>
                  <Input
                    id="last-name"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder="Doe"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="user-email">Email Address</Label>
                <Input
                  id="user-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="john.doe@example.com"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="user-mobile">Mobile Number (Optional)</Label>
                <Input
                  id="user-mobile"
                  value={mobileNo}
                  onChange={(e) => setMobileNo(e.target.value)}
                  placeholder="e.g. +1234567890"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="user-password">
                  {selectedUser ? "New Password (Leave blank to keep current)" : "Password"}
                </Label>
                <Input
                  id="user-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required={!selectedUser}
                />
              </div>

              <div className="flex flex-col gap-2 pt-2">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="user-active"
                    checked={isActive}
                    onCheckedChange={(checked) => setIsActive(checked === true)}
                  />
                  <Label htmlFor="user-active" className="cursor-pointer">Active Account (Allow sign in)</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="user-staff"
                    checked={isStaff}
                    onCheckedChange={(checked) => setIsStaff(checked === true)}
                  />
                  <Label htmlFor="user-staff" className="cursor-pointer">Is Staff / Administrator (Access to admin panel)</Label>
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={handleCloseDialog} disabled={isSubmitting}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Saving..." : "Save User"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
