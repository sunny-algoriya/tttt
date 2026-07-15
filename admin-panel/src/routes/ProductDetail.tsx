import React, { useEffect, useState } from "react"
import { useParams, Link } from "react-router-dom"
import { api } from "@/lib/api"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"

import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Loader2, Plus, Edit, Trash2, ArrowLeft, Image as ImageIcon, Upload, X, Tags } from "lucide-react"
import toast from "react-hot-toast"

interface Product {
  id: number
  name: string
  slug: string
  brand: any
  categories: any[]
  description: string
  is_active: boolean
}

interface Variant {
  id: number
  sku: string
  price: string
  compare_price: string | null
  stock: number
  is_active: boolean
}

interface VariantImage {
  id: number
  variant: number
  image: string
}

interface VariantAttribute {
  id: number
  variant: number
  attribute: {
    id: number
    name: string
  }
  value: {
    id: number
    value: string
  }
}

interface Attribute {
  id: number
  name: string
}

interface AttributeValue {
  id: number
  attribute: number
  value: string
}

export const ProductDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>()
  const [product, setProduct] = useState<Product | null>(null)
  const [variants, setVariants] = useState<Variant[]>([])
  const [selectedVariant, setSelectedVariant] = useState<Variant | null>(null)
  const [variantImages, setVariantImages] = useState<Record<number, VariantImage[]>>({})
  const [variantAttributes, setVariantAttributes] = useState<Record<number, VariantAttribute[]>>({})
  const [allAttributes, setAllAttributes] = useState<Attribute[]>([])

  const [isLoading, setIsLoading] = useState(true)

  // Variant Dialog States
  const [isVariantOpen, setIsVariantOpen] = useState(false)
  const [sku, setSku] = useState("")
  const [price, setPrice] = useState("")
  const [comparePrice, setComparePrice] = useState("")
  const [stock, setStock] = useState("0")
  const [isVariantActive, setIsVariantActive] = useState(true)
  const [isVariantSubmitting, setIsVariantSubmitting] = useState(false)

  // Attribute Dialog States
  const [isAttrOpen, setIsAttrOpen] = useState(false)
  const [activeVariantId, setActiveVariantId] = useState<number | null>(null)
  const [selectedAttrId, setSelectedAttrId] = useState<string>("new")
  const [newAttrName, setNewAttrName] = useState("")
  const [selectedValueId, setSelectedValueId] = useState<string>("new")
  const [newValueText, setNewValueText] = useState("")
  const [attrValues, setAttrValues] = useState<AttributeValue[]>([])
  const [isAttrSubmitting, setIsAttrSubmitting] = useState(false)

  // Image Uploading States
  const [uploadingVariantId, setUploadingVariantId] = useState<number | null>(null)

  const fetchProductDetails = async () => {
    try {
      setIsLoading(true)
      const prodRes = await api.get(`/products/${id}/`, {
        params: { expand: "brand,categories" },
      })
      setProduct(prodRes.data)

      const varRes = await api.get(`/product-variants/`, {
        params: { product: id },
      })
      const vars = varRes.data.results || []
      setVariants(vars)

      // Fetch images and attributes for all variants
      await Promise.all(
        vars.map(async (v: Variant) => {
          await fetchVariantImages(v.id)
          await fetchVariantAttributes(v.id)
        })
      )
    } catch (err) {
      console.error("Error fetching product details", err)
      toast.error("Failed to load product details")
    } finally {
      setIsLoading(false)
    }
  }

  const fetchVariantImages = async (varId: number) => {
    try {
      const imgRes = await api.get("/product-images/", {
        params: { variant: varId },
      })
      setVariantImages((prev) => ({
        ...prev,
        [varId]: imgRes.data.results || [],
      }))
    } catch (err) {
      console.error(`Error fetching images for variant ${varId}`, err)
    }
  }

  const fetchVariantAttributes = async (varId: number) => {
    try {
      const attrRes = await api.get("/variant-attributes/", {
        params: { variant: varId, expand: "attribute,value" },
      })
      setVariantAttributes((prev) => ({
        ...prev,
        [varId]: attrRes.data.results || [],
      }))
    } catch (err) {
      console.error(`Error fetching attributes for variant ${varId}`, err)
    }
  }

  const fetchAllAttributes = async () => {
    try {
      const res = await api.get("/attributes/", { params: { page_size: 100 } })
      setAllAttributes(res.data.results || [])
    } catch (err) {
      console.error("Error loading attributes list", err)
    }
  }

  useEffect(() => {
    fetchProductDetails()
    fetchAllAttributes()
  }, [id])

  // Load Attribute Values when attribute changes
  useEffect(() => {
    const fetchValues = async () => {
      if (selectedAttrId === "new") {
        setAttrValues([])
        return
      }
      try {
        const res = await api.get("/attribute-values/", {
          params: { attribute: selectedAttrId, page_size: 100 },
        })
        setAttrValues(res.data.results || [])
      } catch (err) {
        console.error("Error loading values", err)
      }
    }
    fetchValues()
  }, [selectedAttrId])

  // Manage Variant CRUD
  const handleOpenVariantDialog = (v: Variant | null = null) => {
    setSelectedVariant(v)
    if (v) {
      setSku(v.sku)
      setPrice(v.price)
      setComparePrice(v.compare_price || "")
      setStock(String(v.stock))
      setIsVariantActive(v.is_active)
    } else {
      setSku("")
      setPrice("")
      setComparePrice("")
      setStock("0")
      setIsVariantActive(true)
    }
    setIsVariantOpen(true)
  }

  const handleCloseVariantDialog = () => {
    setIsVariantOpen(false)
    setSelectedVariant(null)
  }

  const handleVariantSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!sku || !price || !stock) return

    setIsVariantSubmitting(true)
    try {
      const payload = {
        product: Number(id),
        sku,
        price,
        compare_price: comparePrice === "" ? null : comparePrice,
        stock: Number(stock),
        is_active: isVariantActive,
      }

      if (selectedVariant) {
        await api.put(`/product-variants/${selectedVariant.id}/`, payload)
        toast.success("Variant updated successfully!")
      } else {
        const res = await api.post("/product-variants/", payload)
        toast.success("Variant created successfully!")
        // Init empty mappings
        setVariantImages((prev) => ({ ...prev, [res.data.id]: [] }))
        setVariantAttributes((prev) => ({ ...prev, [res.data.id]: [] }))
      }
      fetchProductDetails()
      handleCloseVariantDialog()
    } catch (err: any) {
      console.error("Error saving variant", err)
      const errorMsg = err.response?.data?.detail || err.response?.data?.sku?.[0] || "Failed to save variant."
      toast.error(errorMsg)
    } finally {
      setIsVariantSubmitting(false)
    }
  }

  const handleDeleteVariant = async (varId: number) => {
    if (!confirm("Are you sure you want to delete this variant?")) return

    try {
      await api.delete(`/product-variants/${varId}/`)
      toast.success("Variant deleted successfully!")
      fetchProductDetails()
    } catch (err: any) {
      console.error("Error deleting variant", err)
      toast.error("Failed to delete variant.")
    }
  }

  // Manage Variant Image uploads
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>, varId: number) => {
    const files = e.target.files
    if (!files || files.length === 0) return

    setUploadingVariantId(varId)
    let successCount = 0
    let failCount = 0

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i]
        const formData = new FormData()
        formData.append("variant", String(varId))
        formData.append("image", file)

        try {
          await api.post("/product-images/", formData, {
            headers: { "Content-Type": "multipart/form-data" },
          })
          successCount++
        } catch (err) {
          console.error("Error uploading image", err)
          failCount++
        }
      }

      if (successCount > 0) {
        toast.success(`Successfully uploaded ${successCount} image(s).`)
      }
      if (failCount > 0) {
        toast.error(`Failed to upload ${failCount} image(s).`)
      }

      await fetchVariantImages(varId)
    } catch (err) {
      console.error("Error in image upload batch", err)
      toast.error("Failed to complete image upload batch.")
    } finally {
      setUploadingVariantId(null)
      e.target.value = "" // Reset input
    }
  }

  const handleDeleteImage = async (imageId: number, varId: number) => {
    if (!confirm("Delete this image?")) return
    try {
      await api.delete(`/product-images/${imageId}/`)
      toast.success("Image deleted!")
      await fetchVariantImages(varId)
    } catch (err) {
      console.error("Error deleting image", err)
      toast.error("Failed to delete image.")
    }
  }

  // Manage Variant Attributes
  const handleOpenAttrDialog = (varId: number) => {
    setActiveVariantId(varId)
    setSelectedAttrId("new")
    setNewAttrName("")
    setSelectedValueId("new")
    setNewValueText("")
    setIsAttrOpen(true)
  }

  const handleAttrSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeVariantId) return

    setIsAttrSubmitting(true)
    try {
      let attributeId = selectedAttrId === "new" ? null : Number(selectedAttrId)
      let valueId = selectedValueId === "new" ? null : Number(selectedValueId)

      // 1. Create Attribute if new
      if (selectedAttrId === "new") {
        if (!newAttrName) throw new Error("Attribute name is required.")
        const attrRes = await api.post("/attributes/", { name: newAttrName })
        attributeId = attrRes.data.id
        // Refresh global list
        fetchAllAttributes()
      }

      // 2. Create Value if new
      if (selectedValueId === "new") {
        if (!newValueText) throw new Error("Value text is required.")
        const valRes = await api.post("/attribute-values/", {
          attribute: attributeId,
          value: newValueText,
        })
        valueId = valRes.data.id
      }

      // 3. Create Variant Link
      await api.post("/variant-attributes/", {
        variant: activeVariantId,
        attribute: attributeId,
        value: valueId,
      })

      toast.success("Attribute attached!")
      fetchVariantAttributes(activeVariantId)
      setIsAttrOpen(false)
    } catch (err: any) {
      console.error("Error saving attribute", err)
      const errorMsg = err.response?.data?.detail || err.message || "Failed to link attribute."
      toast.error(errorMsg)
    } finally {
      setIsAttrSubmitting(false)
    }
  }

  const handleDeleteVariantAttribute = async (linkId: number, varId: number) => {
    if (!confirm("Remove this attribute link?")) return
    try {
      await api.delete(`/variant-attributes/${linkId}/`)
      toast.success("Attribute unlinked!")
      fetchVariantAttributes(varId)
    } catch (err) {
      console.error("Error deleting attribute link", err)
      toast.error("Failed to delete link.")
    }
  }

  if (isLoading) {
    return (
      <div className="h-[60vh] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    )
  }

  if (!product) {
    return <div className="text-center py-12 text-destructive">Product not found.</div>
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link
          to="/products"
          className="inline-flex items-center justify-center rounded-md text-sm font-medium border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 w-9"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">{product.name}</h2>
          <p className="text-sm text-muted-foreground">Manage variants, specifications, and gallery</p>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Card className="md:col-span-1 text-left">
          <CardHeader>
            <CardTitle>Product Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label className="text-xs text-muted-foreground uppercase">Slug</Label>
              <div className="font-mono text-sm">{product.slug}</div>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground uppercase">Brand</Label>
              <div className="text-sm font-medium">{product.brand?.name || "-"}</div>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground uppercase">Categories</Label>
              <div className="text-sm font-medium">
                {product.categories?.map((c) => c.name).join(", ") || "-"}
              </div>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground uppercase">Description</Label>
              <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                {product.description || "No description provided."}
              </p>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground uppercase">Status</Label>
              <div>
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${
                    product.is_active ? "bg-green-500/10 text-green-600" : "bg-red-500/10 text-red-600"
                  }`}
                >
                  {product.is_active ? "Active" : "Inactive"}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Variants Section */}
        <div className="md:col-span-2 space-y-6 text-left">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-4">
              <div>
                <CardTitle>Product Variants</CardTitle>
                <CardDescription>Configure distinct sizes, colors, prices, and stock units.</CardDescription>
              </div>
              <Button onClick={() => handleOpenVariantDialog(null)} size="sm" className="flex items-center gap-1">
                <Plus className="w-4 h-4" /> Add Variant
              </Button>
            </CardHeader>
            <CardContent>
              {variants.length === 0 ? (
                <div className="py-12 text-center text-muted-foreground">No variants created yet.</div>
              ) : (
                <div className="space-y-8">
                  {variants.map((v) => (
                    <div key={v.id} className="border border-border rounded-lg p-4 space-y-4 bg-muted/10">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-3">
                        <div>
                          <span className="font-semibold text-lg">{v.sku}</span>
                          <div className="flex gap-4 mt-1 text-sm">
                            <span className="text-foreground font-semibold">${v.price}</span>
                            {v.compare_price && (
                              <span className="text-muted-foreground line-through">${v.compare_price}</span>
                            )}
                            <span className="text-muted-foreground">Stock: {v.stock}</span>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <Button variant="outline" size="sm" onClick={() => handleOpenVariantDialog(v)}>
                            <Edit className="w-4 h-4 mr-1" /> Edit
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleDeleteVariant(v.id)}
                            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                          >
                            <Trash2 className="w-4 h-4 mr-1" /> Delete
                          </Button>
                        </div>
                      </div>

                      {/* Sub-grid for Images and Attributes */}
                      <div className="grid gap-6 md:grid-cols-2">
                        {/* Variant Gallery */}
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <Label className="text-sm font-semibold flex items-center gap-1.5">
                              <ImageIcon className="w-4 h-4" /> Media Gallery
                            </Label>
                            <div className="relative">
                              <Input
                                type="file"
                                accept="image/*"
                                multiple
                                className="hidden"
                                id={`upload-img-${v.id}`}
                                onChange={(e) => handleImageUpload(e, v.id)}
                                disabled={uploadingVariantId === v.id}
                              />
                              <Label
                                htmlFor={`upload-img-${v.id}`}
                                className="inline-flex items-center gap-1 text-xs cursor-pointer text-primary hover:underline"
                              >
                                {uploadingVariantId === v.id ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <Upload className="w-3.5 h-3.5" />
                                )}
                                Upload Image
                              </Label>
                            </div>
                          </div>

                          <div className="flex flex-wrap gap-2">
                            {variantImages[v.id]?.map((img) => (
                              <div key={img.id} className="relative w-16 h-16 rounded border border-border group overflow-hidden bg-card">
                                <img src={img.image} alt="Variant" className="w-full h-full object-cover" />
                                <button
                                  type="button"
                                  onClick={() => handleDeleteImage(img.id, v.id)}
                                  className="absolute top-1 right-1 p-0.5 rounded-full bg-background/80 text-destructive opacity-0 group-hover:opacity-100 transition-opacity"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ))}
                            {(!variantImages[v.id] || variantImages[v.id].length === 0) && (
                              <p className="text-xs text-muted-foreground italic">No images. Upload one above.</p>
                            )}
                          </div>
                        </div>

                        {/* Variant Attributes */}
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <Label className="text-sm font-semibold flex items-center gap-1.5">
                              <Tags className="w-4 h-4" /> Specifications
                            </Label>
                            <button
                              onClick={() => handleOpenAttrDialog(v.id)}
                              className="text-xs text-primary hover:underline flex items-center gap-0.5"
                            >
                              <Plus className="w-3 h-3" /> Add Spec
                            </button>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {variantAttributes[v.id]?.map((attr) => (
                              <span
                                key={attr.id}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-accent text-accent-foreground text-xs font-medium border border-border"
                              >
                                {attr.attribute.name}: {attr.value.value}
                                <button
                                  onClick={() => handleDeleteVariantAttribute(attr.id, v.id)}
                                  className="text-muted-foreground hover:text-destructive"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </span>
                            ))}
                            {(!variantAttributes[v.id] || variantAttributes[v.id].length === 0) && (
                              <p className="text-xs text-muted-foreground italic">No specifications. Add one above.</p>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Variant Dialog */}
      <Dialog open={isVariantOpen} onOpenChange={setIsVariantOpen}>
        <DialogContent className="sm:max-w-md text-left">
          <form onSubmit={handleVariantSubmit}>
            <DialogHeader>
              <DialogTitle>{selectedVariant ? "Edit Variant" : "Add Variant"}</DialogTitle>
              <DialogDescription>Set pricing, SKU identifier, and stock level.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="sku">SKU Code</Label>
                <Input
                  id="sku"
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  placeholder="e.g. IPH15PM-BLK-256"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="price">Price ($)</Label>
                  <Input
                    id="price"
                    type="number"
                    step="0.01"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="999.99"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="compare-price">Compare Price ($)</Label>
                  <Input
                    id="compare-price"
                    type="number"
                    step="0.01"
                    value={comparePrice}
                    onChange={(e) => setComparePrice(e.target.value)}
                    placeholder="1199.99"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="stock">Inventory Stock</Label>
                <Input
                  id="stock"
                  type="number"
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                  placeholder="e.g. 50"
                  required
                />
              </div>
              <div className="flex items-center space-x-2 pt-2">
                <Checkbox
                  id="var-active"
                  checked={isVariantActive}
                  onCheckedChange={(checked) => setIsVariantActive(checked === true)}
                />
                <Label htmlFor="var-active" className="cursor-pointer">Active and purchasable</Label>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={handleCloseVariantDialog}>
                Cancel
              </Button>
              <Button type="submit" disabled={isVariantSubmitting}>
                {isVariantSubmitting ? "Saving..." : "Save Variant"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Attribute Dialog */}
      <Dialog open={isAttrOpen} onOpenChange={setIsAttrOpen}>
        <DialogContent className="sm:max-w-md text-left">
          <form onSubmit={handleAttrSubmit}>
            <DialogHeader>
              <DialogTitle>Add Specification</DialogTitle>
              <DialogDescription>Attach metadata attributes (e.g., Color: Midnight Blue).</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="attr-select">Attribute Key</Label>
                <Select value={selectedAttrId} onValueChange={(val) => setSelectedAttrId(val || "new")}>
                  <SelectTrigger id="attr-select">
                    <SelectValue placeholder="Select attribute" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="new">+ Create New Attribute</SelectItem>
                    {allAttributes.map((attr) => (
                      <SelectItem key={attr.id} value={String(attr.id)}>
                        {attr.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {selectedAttrId === "new" && (
                <div className="space-y-2">
                  <Label htmlFor="new-attr">New Attribute Name</Label>
                  <Input
                    id="new-attr"
                    value={newAttrName}
                    onChange={(e) => setNewAttrName(e.target.value)}
                    placeholder="e.g. Color, Size, Storage"
                    required
                  />
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="val-select">Attribute Value</Label>
                <Select value={selectedValueId} onValueChange={(val) => setSelectedValueId(val || "new")}>
                  <SelectTrigger id="val-select">
                    <SelectValue placeholder="Select value" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="new">+ Create New Value</SelectItem>
                    {attrValues.map((v) => (
                      <SelectItem key={v.id} value={String(v.id)}>
                        {v.value}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {selectedValueId === "new" && (
                <div className="space-y-2">
                  <Label htmlFor="new-val">New Value Text</Label>
                  <Input
                    id="new-val"
                    value={newValueText}
                    onChange={(e) => setNewValueText(e.target.value)}
                    placeholder="e.g. Midnight Blue, XL, 256GB"
                    required
                  />
                </div>
              )}
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsAttrOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isAttrSubmitting}>
                {isAttrSubmitting ? "Linking..." : "Attach Specification"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
