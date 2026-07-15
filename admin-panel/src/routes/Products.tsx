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
import { Textarea } from "@/components/ui/textarea"
import { Loader2, Plus, Edit, Trash2, Search, ArrowRight, Package } from "lucide-react"
import { Link, useNavigate } from "react-router-dom"
import toast from "react-hot-toast"

interface Product {
  id: number
  name: string
  slug: string
  brand: number | null
  categories: number[]
  description: string
  is_active: boolean
  created_at: string
}

interface Brand {
  id: number
  name: string
}

interface Category {
  id: number
  name: string
}

export const Products: React.FC = () => {
  const navigate = useNavigate()
  const [products, setProducts] = useState<Product[]>([])
  const [brands, setBrands] = useState<Brand[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)
  const [totalCount, setTotalCount] = useState(0)

  // Dialog states
  const [isOpen, setIsOpen] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
  const [name, setName] = useState("")
  const [slug, setSlug] = useState("")
  const [brandId, setBrandId] = useState<string>("null")
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<number[]>([])
  const [description, setDescription] = useState("")
  const [isActive, setIsActive] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const fetchProducts = async () => {
    try {
      setIsLoading(true)
      const res = await api.get("/products/", {
        params: {
          search,
          page,
          expand: "brand,categories", // expands foreign key and m2m relations
        },
      })
      setProducts(res.data.results || [])
      setTotalCount(res.data.count || 0)
    } catch (err) {
      console.error("Error fetching products", err)
      toast.error("Failed to load products")
    } finally {
      setIsLoading(false)
    }
  }

  const fetchFilters = async () => {
    try {
      const [brandRes, catRes] = await Promise.all([
        api.get("/brands/", { params: { page_size: 100 } }),
        api.get("/categories/", { params: { page_size: 100 } }),
      ])
      setBrands(brandRes.data.results || [])
      setCategories(catRes.data.results || [])
    } catch (err) {
      console.error("Error fetching filter options", err)
    }
  }

  useEffect(() => {
    fetchProducts()
  }, [page, search])

  useEffect(() => {
    fetchFilters()
  }, [])

  const handleOpenDialog = (product: Product | null = null) => {
    setSelectedProduct(product)
    if (product) {
      setName(product.name)
      setSlug(product.slug)
      setBrandId(product.brand ? String(product.brand) : "null")
      // product.categories might be list of numbers or list of expanded objects
      const catIds = product.categories.map((c: any) => typeof c === "object" ? c.id : c)
      setSelectedCategoryIds(catIds)
      setDescription(product.description || "")
      setIsActive(product.is_active)
    } else {
      setName("")
      setSlug("")
      setBrandId("null")
      setSelectedCategoryIds([])
      setDescription("")
      setIsActive(true)
    }
    setIsOpen(true)
  }

  const handleCloseDialog = () => {
    setIsOpen(false)
    setSelectedProduct(null)
    setName("")
    setSlug("")
    setBrandId("null")
    setSelectedCategoryIds([])
    setDescription("")
    setIsActive(true)
  }

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value
    setName(val)
    if (!selectedProduct) {
      setSlug(
        val
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/(^-|-$)/g, "")
      )
    }
  }

  const handleCategoryToggle = (id: number) => {
    setSelectedCategoryIds((prev) =>
      prev.includes(id) ? prev.filter((catId) => catId !== id) : [...prev, id]
    )
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name || !slug) return

    setIsSubmitting(true)
    try {
      const payload: any = {
        name,
        slug,
        brand: brandId === "null" ? null : Number(brandId),
        categories: selectedCategoryIds,
        description,
        is_active: isActive,
      }

      if (selectedProduct) {
        await api.put(`/products/${selectedProduct.id}/`, payload)
        toast.success("Product updated successfully!")
      } else {
        await api.post("/products/", payload)
        toast.success("Product created successfully!")
      }
      fetchProducts()
      handleCloseDialog()
    } catch (err: any) {
      console.error("Error saving product", err)
      const errorMsg = err.response?.data?.detail || "Failed to save product."
      toast.error(errorMsg)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this product? (This will delete all its variants and related images)")) return

    try {
      await api.delete(`/products/${id}/`)
      toast.success("Product deleted successfully!")
      fetchProducts()
    } catch (err: any) {
      console.error("Error deleting product", err)
      const errorMsg = err.response?.data?.detail || "Failed to delete product."
      toast.error(errorMsg)
    }
  }

  const getBrandName = (brand: any) => {
    if (!brand) return "-"
    if (typeof brand === "object") return brand.name
    const found = brands.find((b) => b.id === brand)
    return found ? found.name : `ID: ${brand}`
  }

  const getCategoriesText = (cats: any[]) => {
    if (!cats || cats.length === 0) return "-"
    return cats.map((c) => (typeof c === "object" ? c.name : c)).join(", ")
  }

  const totalPages = Math.ceil(totalCount / 10)

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h2 className="text-2xl font-bold tracking-tight text-foreground">Products</h2>
        <Button onClick={() => handleOpenDialog(null)} className="flex items-center gap-2">
          <Plus className="w-4 h-4" /> Add Product
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-4">
          <div className="flex items-center gap-2 max-w-sm">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search products..."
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
          ) : products.length === 0 ? (
            <div className="py-12 text-center text-muted-foreground">No products found.</div>
          ) : (
            <div className="space-y-4">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Product Name</TableHead>
                    <TableHead>Slug</TableHead>
                    <TableHead>Brand</TableHead>
                    <TableHead>Categories</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {products.map((product) => (
                    <TableRow key={product.id}>
                      <TableCell className="font-semibold text-foreground">
                        <Link to={`/products/${product.id}`} className="hover:underline flex items-center gap-2">
                          <Package className="w-4 h-4 text-muted-foreground" />
                          {product.name}
                        </Link>
                      </TableCell>
                      <TableCell className="font-mono text-xs">{product.slug}</TableCell>
                      <TableCell>{getBrandName(product.brand)}</TableCell>
                      <TableCell className="max-w-[200px] truncate">
                        {getCategoriesText(product.categories)}
                      </TableCell>
                      <TableCell>
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${
                            product.is_active
                              ? "bg-green-500/10 text-green-600"
                              : "bg-red-500/10 text-red-600"
                          }`}
                        >
                          {product.is_active ? "Active" : "Inactive"}
                        </span>
                      </TableCell>
                      <TableCell className="text-right space-x-2">
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => navigate(`/products/${product.id}`)}
                          className="h-8 w-8 text-primary hover:text-primary"
                          title="Manage Variants & Images"
                        >
                          <ArrowRight className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => handleOpenDialog(product)}
                          className="h-8 w-8 hover:bg-muted"
                          title="Edit Details"
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => handleDelete(product.id)}
                          className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                          title="Delete Product"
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
                    Showing page {page} of {totalPages} ({totalCount} total products)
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

      {/* Add / Edit Product Dialog */}
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="sm:max-w-lg text-left max-h-[85vh] overflow-y-auto">
          <form onSubmit={handleSubmit}>
            <DialogHeader>
              <DialogTitle>{selectedProduct ? "Edit Product" : "Add Product"}</DialogTitle>
              <DialogDescription>
                Set the main product properties here. Variants are managed from the product detail page.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="prod-name">Product Name</Label>
                <Input
                  id="prod-name"
                  value={name}
                  onChange={handleNameChange}
                  placeholder="e.g. iPhone 15 Pro Max"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="prod-slug">Slug</Label>
                <Input
                  id="prod-slug"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="e.g. iphone-15-pro-max"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="prod-brand">Brand</Label>
                <Select value={brandId} onValueChange={(val) => setBrandId(val || "null")}>
                  <SelectTrigger id="prod-brand">
                    <SelectValue placeholder="Select Brand" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="null">No Brand</SelectItem>
                    {brands.map((b) => (
                      <SelectItem key={b.id} value={String(b.id)}>
                        {b.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Categories</Label>
                <div className="border border-border rounded-md p-3 max-h-40 overflow-y-auto space-y-2 bg-card">
                  {categories.map((c) => (
                    <div key={c.id} className="flex items-center space-x-2">
                      <Checkbox
                        id={`cat-${c.id}`}
                        checked={selectedCategoryIds.includes(c.id)}
                        onCheckedChange={() => handleCategoryToggle(c.id)}
                      />
                      <label htmlFor={`cat-${c.id}`} className="text-sm font-medium leading-none cursor-pointer">
                        {c.name}
                      </label>
                    </div>
                  ))}
                  {categories.length === 0 && (
                    <p className="text-xs text-muted-foreground">No categories available.</p>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="prod-desc">Description</Label>
                <Textarea
                  id="prod-desc"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Brief description of the product..."
                  rows={4}
                />
              </div>

              <div className="flex items-center space-x-2 pt-2">
                <Checkbox
                  id="prod-active"
                  checked={isActive}
                  onCheckedChange={(checked) => setIsActive(checked === true)}
                />
                <Label htmlFor="prod-active" className="cursor-pointer">Active product (visible in lists)</Label>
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
                  "Save Product"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
