import React, { useEffect, useState } from "react"
import { api } from "@/lib/api"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Loader2, Plus, Edit, Trash2, Search } from "lucide-react"
import toast from "react-hot-toast"

interface Brand {
  id: number
  name: string
  slug: string
}

export const Brands: React.FC = () => {
  const [brands, setBrands] = useState<Brand[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)
  const [totalCount, setTotalCount] = useState(0)

  // Dialog states
  const [isOpen, setIsOpen] = useState(false)
  const [selectedBrand, setSelectedBrand] = useState<Brand | null>(null)
  const [name, setName] = useState("")
  const [slug, setSlug] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)

  const fetchBrands = async () => {
    try {
      setIsLoading(true)
      const res = await api.get("/brands/", {
        params: {
          search,
          page,
        },
      })
      setBrands(res.data.results || [])
      setTotalCount(res.data.count || 0)
    } catch (err) {
      console.error("Error fetching brands", err)
      toast.error("Failed to load brands")
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchBrands()
  }, [page, search])

  const handleOpenDialog = (brand: Brand | null = null) => {
    setSelectedBrand(brand)
    if (brand) {
      setName(brand.name)
      setSlug(brand.slug)
    } else {
      setName("")
      setSlug("")
    }
    setIsOpen(true)
  }

  const handleCloseDialog = () => {
    setIsOpen(false)
    setSelectedBrand(null)
    setName("")
    setSlug("")
  }

  // Auto-generate slug from name
  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value
    setName(val)
    if (!selectedBrand) {
      setSlug(
        val
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/(^-|-$)/g, "")
      )
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name || !slug) return

    setIsSubmitting(true)
    try {
      if (selectedBrand) {
        // Edit Brand
        await api.put(`/brands/${selectedBrand.id}/`, { name, slug })
        toast.success("Brand updated successfully!")
      } else {
        // Create Brand
        await api.post("/brands/", { name, slug })
        toast.success("Brand created successfully!")
      }
      fetchBrands()
      handleCloseDialog()
    } catch (err: any) {
      console.error("Error saving brand", err)
      const errorMsg = err.response?.data?.detail || err.response?.data?.slug?.[0] || "Failed to save brand."
      toast.error(errorMsg)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this brand?")) return

    try {
      await api.delete(`/brands/${id}/`)
      toast.success("Brand deleted successfully!")
      fetchBrands()
    } catch (err: any) {
      console.error("Error deleting brand", err)
      const errorMsg = err.response?.data?.detail || "Failed to delete brand."
      toast.error(errorMsg)
    }
  }

  const totalPages = Math.ceil(totalCount / 10)

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h2 className="text-2xl font-bold tracking-tight text-foreground">Brands</h2>
        <Button onClick={() => handleOpenDialog(null)} className="flex items-center gap-2">
          <Plus className="w-4 h-4" /> Add Brand
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-4">
          <div className="flex items-center gap-2 max-w-sm">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search brands..."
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
          ) : brands.length === 0 ? (
            <div className="py-12 text-center text-muted-foreground">No brands found.</div>
          ) : (
            <div className="space-y-4">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ID</TableHead>
                    <TableHead>Brand Name</TableHead>
                    <TableHead>Slug</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {brands.map((brand) => (
                    <TableRow key={brand.id}>
                      <TableCell className="font-medium">#{brand.id}</TableCell>
                      <TableCell className="font-semibold">{brand.name}</TableCell>
                      <TableCell>{brand.slug}</TableCell>
                      <TableCell className="text-right space-x-2">
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => handleOpenDialog(brand)}
                          className="h-8 w-8 text-primary hover:text-primary"
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => handleDelete(brand.id)}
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
                    Showing page {page} of {totalPages} ({totalCount} total brands)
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

      {/* Add / Edit Dialog */}
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="sm:max-w-md text-left">
          <form onSubmit={handleSubmit}>
            <DialogHeader>
              <DialogTitle>{selectedBrand ? "Edit Brand" : "Add Brand"}</DialogTitle>
              <DialogDescription>
                Provide details of the brand. Slugs are automatically generated from the name.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="brand-name">Brand Name</Label>
                <Input
                  id="brand-name"
                  value={name}
                  onChange={handleNameChange}
                  placeholder="e.g. Nike, Apple"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="brand-slug">Slug</Label>
                <Input
                  id="brand-slug"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="e.g. nike, apple"
                  required
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={handleCloseDialog} disabled={isSubmitting}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                    Saving...
                  </>
                ) : (
                  "Save Brand"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
