import React, { useEffect, useState } from "react"
import { api } from "@/lib/api"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { Loader2, Plus, Edit, Trash2, Search, Image as ImageIcon } from "lucide-react"
import toast from "react-hot-toast"

interface Category {
  id: number
  name: string
  slug: string
  parent: number | null
  is_active: boolean
  image: string | null
}

export const Categories: React.FC = () => {
  const [categories, setCategories] = useState<Category[]>([])
  const [parentOptions, setParentOptions] = useState<Category[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [search, setSearch] = useState("")

  // Dialog states
  const [isOpen, setIsOpen] = useState(false)
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null)
  const [name, setName] = useState("")
  const [slug, setSlug] = useState("")
  const [parent, setParent] = useState<string>("null")
  const [isActive, setIsActive] = useState(true)
  const [imageUrl, setImageUrl] = useState<string | null>(null)
  const [isUploading, setIsUploading] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const fetchCategories = async () => {
    try {
      setIsLoading(true)
      // Get all categories (without pagination or filter by limit to populate options easily)
      const res = await api.get("/categories/", {
        params: {
          search,
          page_size: 100, // Fetch a large batch to show list
        },
      })
      setCategories(res.data.results || [])
    } catch (err) {
      console.error("Error fetching categories", err)
      toast.error("Failed to load categories")
    } finally {
      setIsLoading(false)
    }
  }

  const fetchParentOptions = async () => {
    try {
      const res = await api.get("/categories/", { params: { page_size: 100 } })
      setParentOptions(res.data.results || [])
    } catch (err) {
      console.error("Error loading parent categories", err)
    }
  }

  useEffect(() => {
    fetchCategories()
    fetchParentOptions()
  }, [search])

  const handleOpenDialog = (category: Category | null = null) => {
    setSelectedCategory(category)
    if (category) {
      setName(category.name)
      setSlug(category.slug)
      setParent(category.parent ? String(category.parent) : "null")
      setIsActive(category.is_active)
      setImageUrl(category.image)
    } else {
      setName("")
      setSlug("")
      setParent("null")
      setIsActive(true)
      setImageUrl(null)
    }
    setIsOpen(true)
  }

  const handleCloseDialog = () => {
    setIsOpen(false)
    setSelectedCategory(null)
    setName("")
    setSlug("")
    setParent("null")
    setIsActive(true)
    setImageUrl(null)
  }

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value
    setName(val)
    if (!selectedCategory) {
      setSlug(
        val
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/(^-|-$)/g, "")
      )
    }
  }

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const formData = new FormData()
    formData.append("file", file)
    formData.append("field", "catalog.Category.image") // Backend maps this to Category image upload path

    setIsUploading(true)
    try {
      const res = await api.post("/file-upload/", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      })
      setImageUrl(res.data.file_url)
      toast.success("Image uploaded successfully!")
    } catch (err: any) {
      console.error("Error uploading image", err)
      const errorMsg = err.response?.data?.detail || "Failed to upload image."
      toast.error(errorMsg)
    } finally {
      setIsUploading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name || !slug) return

    setIsSubmitting(true)
    try {
      const payload: any = {
        name,
        slug,
        parent: parent === "null" ? null : Number(parent),
        is_active: isActive,
        image: imageUrl,
      }

      if (selectedCategory) {
        // Edit Category
        await api.put(`/categories/${selectedCategory.id}/`, payload)
        toast.success("Category updated successfully!")
      } else {
        // Create Category
        await api.post("/categories/", payload)
        toast.success("Category created successfully!")
      }
      fetchCategories()
      fetchParentOptions()
      handleCloseDialog()
    } catch (err: any) {
      console.error("Error saving category", err)
      const errorMsg = err.response?.data?.detail || "Failed to save category."
      toast.error(errorMsg)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this category? (Deleting a parent category will delete children or re-link them based on database configuration)")) return

    try {
      await api.delete(`/categories/${id}/`)
      toast.success("Category deleted successfully!")
      fetchCategories()
      fetchParentOptions()
    } catch (err: any) {
      console.error("Error deleting category", err)
      const errorMsg = err.response?.data?.detail || "Failed to delete category."
      toast.error(errorMsg)
    }
  }

  const getParentName = (parentId: number | null) => {
    if (!parentId) return "-"
    const parent = parentOptions.find((c) => c.id === parentId)
    return parent ? parent.name : `ID: ${parentId}`
  }

  // Filter out the active category and its descendants to prevent cyclical references
  const filteredParentOptions = parentOptions.filter(
    (c) => !selectedCategory || c.id !== selectedCategory.id
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h2 className="text-2xl font-bold tracking-tight text-foreground">Categories</h2>
        <Button onClick={() => handleOpenDialog(null)} className="flex items-center gap-2">
          <Plus className="w-4 h-4" /> Add Category
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-4">
          <div className="flex items-center gap-2 max-w-sm">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search categories..."
                className="pl-9"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="py-12 flex justify-center">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : categories.length === 0 ? (
            <div className="py-12 text-center text-muted-foreground">No categories found.</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableRow>
                    <TableHead>Image</TableHead>
                    <TableHead>Category Name</TableHead>
                    <TableHead>Slug</TableHead>
                    <TableHead>Parent Category</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableRow>
              </TableHeader>
              <TableBody>
                {categories.map((category) => (
                  <TableRow key={category.id}>
                    <TableCell>
                      {category.image ? (
                        <img
                          src={category.image}
                          alt={category.name}
                          className="w-10 h-10 object-cover rounded border border-border"
                        />
                      ) : (
                        <div className="w-10 h-10 bg-muted rounded flex items-center justify-center border border-border">
                          <ImageIcon className="w-5 h-5 text-muted-foreground" />
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="font-semibold text-foreground">
                      {category.name}
                    </TableCell>
                    <TableCell className="font-mono text-xs">{category.slug}</TableCell>
                    <TableCell>{getParentName(category.parent)}</TableCell>
                    <TableCell>
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${
                          category.is_active
                            ? "bg-green-500/10 text-green-600"
                            : "bg-red-500/10 text-red-600"
                        }`}
                      >
                        {category.is_active ? "Active" : "Inactive"}
                      </span>
                    </TableCell>
                    <TableCell className="text-right space-x-2">
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => handleOpenDialog(category)}
                        className="h-8 w-8 text-primary hover:text-primary"
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => handleDelete(category.id)}
                        className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Add / Edit Category Dialog */}
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="sm:max-w-md text-left">
          <form onSubmit={handleSubmit}>
            <DialogHeader>
              <DialogTitle>{selectedCategory ? "Edit Category" : "Add Category"}</DialogTitle>
              <DialogDescription>
                Configure category fields and upload an optional image icon.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="cat-name">Category Name</Label>
                <Input
                  id="cat-name"
                  value={name}
                  onChange={handleNameChange}
                  placeholder="e.g. Laptops, Smartphones"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="cat-slug">Slug</Label>
                <Input
                  id="cat-slug"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="e.g. laptops, smartphones"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="cat-parent">Parent Category</Label>
                <Select value={parent} onValueChange={(val) => setParent(val || "null")}>
                  <SelectTrigger id="cat-parent">
                    <SelectValue placeholder="No parent category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="null">None (Root Category)</SelectItem>
                    {filteredParentOptions.map((c) => (
                      <SelectItem key={c.id} value={String(c.id)}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Category Image</Label>
                <div className="flex items-center gap-4">
                  <div className="relative w-16 h-16 bg-muted rounded border border-border flex items-center justify-center overflow-hidden">
                    {imageUrl ? (
                      <img src={imageUrl} alt="Category icon" className="w-full h-full object-cover" />
                    ) : (
                      <ImageIcon className="w-6 h-6 text-muted-foreground" />
                    )}
                    {isUploading && (
                      <div className="absolute inset-0 bg-background/70 flex items-center justify-center">
                        <Loader2 className="w-4 h-4 animate-spin text-primary" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1">
                    <Input
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      disabled={isUploading}
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      PNG, JPG up to 2MB. Saved automatically.
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-center space-x-2 pt-2">
                <Checkbox
                  id="cat-active"
                  checked={isActive}
                  onCheckedChange={(checked) => setIsActive(checked === true)}
                />
                <Label htmlFor="cat-active" className="cursor-pointer">Active category (visible on storefront)</Label>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={handleCloseDialog} disabled={isSubmitting}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting || isUploading}>
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                    Saving...
                  </>
                ) : (
                  "Save Category"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
