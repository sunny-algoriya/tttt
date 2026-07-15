import React, { useEffect, useState } from "react"
import { api } from "@/lib/api"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import { Loader2, Save, Image as ImageIcon, Upload } from "lucide-react"
import toast from "react-hot-toast"

interface SiteSetting {
  id: number
  site_name: string
  logo: string | null
  favicon: string | null
  contact_email: string
  enquiry_email: string | null
  phone_number: string | null
  address: string
  facebook_url: string
  instagram_url: string
  twitter_url: string
  linkedin_url: string
  is_active: boolean
}

export const Settings: React.FC = () => {
  const [setting, setSetting] = useState<SiteSetting | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)

  // Form Fields
  const [siteName, setSiteName] = useState("")
  const [contactEmail, setContactEmail] = useState("")
  const [enquiryEmail, setEnquiryEmail] = useState("")
  const [phoneNumber, setPhoneNumber] = useState("")
  const [address, setAddress] = useState("")
  const [fbUrl, setFbUrl] = useState("")
  const [igUrl, setIgUrl] = useState("")
  const [twUrl, setTwUrl] = useState("")
  const [liUrl, setLiUrl] = useState("")
  const [isActive, setIsActive] = useState(true)

  const [logoUrl, setLogoUrl] = useState<string | null>(null)
  const [faviconUrl, setFaviconUrl] = useState<string | null>(null)
  const [isLogoUploading, setIsLogoUploading] = useState(false)
  const [isFaviconUploading, setIsFaviconUploading] = useState(false)

  const fetchSettings = async () => {
    try {
      setIsLoading(true)
      const res = await api.get("/site-settings/")
      const results = res.data.results || []

      if (results.length > 0) {
        const item = results[0]
        setSetting(item)
        setSiteName(item.site_name)
        setContactEmail(item.contact_email)
        setEnquiryEmail(item.enquiry_email || "")
        setPhoneNumber(item.phone_number || "")
        setAddress(item.address || "")
        setFbUrl(item.facebook_url || "")
        setIgUrl(item.instagram_url || "")
        setTwUrl(item.twitter_url || "")
        setLiUrl(item.linkedin_url || "")
        setIsActive(item.is_active)
        setLogoUrl(item.logo)
        setFaviconUrl(item.favicon)
      } else {
        setSetting(null)
      }
    } catch (err) {
      console.error("Error loading settings", err)
      toast.error("Failed to load storefront settings.")
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchSettings()
  }, [])

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>, fieldName: "logo" | "favicon") => {
    const file = e.target.files?.[0]
    if (!file) return

    const formData = new FormData()
    formData.append("file", file)
    formData.append("field", `settings_app.SiteSetting.${fieldName}`)

    if (fieldName === "logo") setIsLogoUploading(true)
    else setIsFaviconUploading(true)

    try {
      const res = await api.post("/file-upload/", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      if (fieldName === "logo") {
        setLogoUrl(res.data.file_url)
      } else {
        setFaviconUrl(res.data.file_url)
      }
      toast.success(`${fieldName === "logo" ? "Logo" : "Favicon"} uploaded successfully!`)
    } catch (err: any) {
      console.error("Error uploading image", err)
      toast.error("Failed to upload image.")
    } finally {
      setIsLogoUploading(false)
      setIsFaviconUploading(false)
    }
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSaving(true)

    const payload = {
      site_name: siteName,
      contact_email: contactEmail,
      enquiry_email: enquiryEmail === "" ? null : enquiryEmail,
      phone_number: phoneNumber === "" ? null : phoneNumber,
      address,
      facebook_url: fbUrl,
      instagram_url: igUrl,
      twitter_url: twUrl,
      linkedin_url: liUrl,
      is_active: isActive,
      logo: logoUrl,
      favicon: faviconUrl,
    }

    try {
      if (setting) {
        // Edit settings
        await api.put(`/site-settings/${setting.id}/`, payload)
        toast.success("Settings updated successfully!")
      } else {
        // Create new settings
        const res = await api.post("/site-settings/", payload)
        setSetting(res.data)
        toast.success("Storefront settings configured!")
      }
      fetchSettings()
    } catch (err: any) {
      console.error("Error saving settings", err)
      const errorMsg = err.response?.data?.detail || "Failed to save storefront settings."
      toast.error(errorMsg)
    } finally {
      setIsSaving(false)
    }
  }

  if (isLoading) {
    return (
      <div className="h-[60vh] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="space-y-6 text-left max-w-4xl">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-foreground">Site Settings</h2>
        <p className="text-sm text-muted-foreground">Configure storefront headers, contact information, and assets</p>
      </div>

      <form onSubmit={handleSave}>
        <div className="grid gap-6 md:grid-cols-3">
          {/* Main Info */}
          <Card className="md:col-span-2">
            <CardHeader>
              <CardTitle>Global Configuration</CardTitle>
              <CardDescription>General storefront and contact parameters.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="site-name">Store Name</Label>
                <Input
                  id="site-name"
                  value={siteName}
                  onChange={(e) => setSiteName(e.target.value)}
                  placeholder="e.g. Sunny Store"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="contact-email">Contact Email</Label>
                  <Input
                    id="contact-email"
                    type="email"
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    placeholder="support@sunnystore.com"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="enquiry-email">Enquiry Email</Label>
                  <Input
                    id="enquiry-email"
                    type="email"
                    value={enquiryEmail}
                    onChange={(e) => setEnquiryEmail(e.target.value)}
                    placeholder="sales@sunnystore.com"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone">Contact Phone Number</Label>
                <Input
                  id="phone"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="e.g. +1 (555) 123-4567"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="address">Physical Address</Label>
                <Textarea
                  id="address"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Enter store office address..."
                  rows={3}
                />
              </div>

              <div className="flex items-center space-x-2 pt-2">
                <Checkbox
                  id="setting-active"
                  checked={isActive}
                  onCheckedChange={(checked) => setIsActive(checked === true)}
                />
                <Label htmlFor="setting-active" className="cursor-pointer">Enable storefront settings configuration</Label>
              </div>
            </CardContent>
          </Card>

          {/* Socials & Assets */}
          <div className="space-y-6">
            {/* Asset Images */}
            <Card>
              <CardHeader>
                <CardTitle>Site Assets</CardTitle>
                <CardDescription>Upload store branding assets.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Logo Upload */}
                <div className="space-y-2">
                  <Label>Store Logo</Label>
                  <div className="flex items-center gap-4">
                    <div className="relative w-14 h-14 bg-muted rounded border border-border flex items-center justify-center overflow-hidden">
                      {logoUrl ? (
                        <img src={logoUrl} alt="Logo" className="w-full h-full object-contain p-1" />
                      ) : (
                        <ImageIcon className="w-5 h-5 text-muted-foreground" />
                      )}
                      {isLogoUploading && (
                        <div className="absolute inset-0 bg-background/70 flex items-center justify-center">
                          <Loader2 className="w-4 h-4 animate-spin text-primary" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1">
                      <Input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        id="logo-upload-input"
                        onChange={(e) => handleImageUpload(e, "logo")}
                        disabled={isLogoUploading}
                      />
                      <Label
                        htmlFor="logo-upload-input"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-border text-xs cursor-pointer hover:bg-muted transition-colors font-medium"
                      >
                        <Upload className="w-3.5 h-3.5" /> Upload Logo
                      </Label>
                    </div>
                  </div>
                </div>

                {/* Favicon Upload */}
                <div className="space-y-2">
                  <Label>Favicon Icon</Label>
                  <div className="flex items-center gap-4">
                    <div className="relative w-14 h-14 bg-muted rounded border border-border flex items-center justify-center overflow-hidden">
                      {faviconUrl ? (
                        <img src={faviconUrl} alt="Favicon" className="w-full h-full object-contain p-2" />
                      ) : (
                        <ImageIcon className="w-5 h-5 text-muted-foreground" />
                      )}
                      {isFaviconUploading && (
                        <div className="absolute inset-0 bg-background/70 flex items-center justify-center">
                          <Loader2 className="w-4 h-4 animate-spin text-primary" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1">
                      <Input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        id="favicon-upload-input"
                        onChange={(e) => handleImageUpload(e, "favicon")}
                        disabled={isFaviconUploading}
                      />
                      <Label
                        htmlFor="favicon-upload-input"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-border text-xs cursor-pointer hover:bg-muted transition-colors font-medium"
                      >
                        <Upload className="w-3.5 h-3.5" /> Upload Favicon
                      </Label>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Social Links */}
            <Card>
              <CardHeader>
                <CardTitle>Social Links</CardTitle>
                <CardDescription>Social media page linkages.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-1">
                  <Label htmlFor="fb" className="text-xs">Facebook</Label>
                  <Input
                    id="fb"
                    value={fbUrl}
                    onChange={(e) => setFbUrl(e.target.value)}
                    placeholder="https://facebook.com/..."
                    className="h-8 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="ig" className="text-xs">Instagram</Label>
                  <Input
                    id="ig"
                    value={igUrl}
                    onChange={(e) => setIgUrl(e.target.value)}
                    placeholder="https://instagram.com/..."
                    className="h-8 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="tw" className="text-xs">Twitter</Label>
                  <Input
                    id="tw"
                    value={twUrl}
                    onChange={(e) => setTwUrl(e.target.value)}
                    placeholder="https://twitter.com/..."
                    className="h-8 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="li" className="text-xs">LinkedIn</Label>
                  <Input
                    id="li"
                    value={liUrl}
                    onChange={(e) => setLiUrl(e.target.value)}
                    placeholder="https://linkedin.com/in/..."
                    className="h-8 text-xs"
                  />
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <Button type="submit" disabled={isSaving || isLogoUploading || isFaviconUploading} className="w-full md:w-40 flex items-center gap-2">
            {isSaving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="w-4 h-4" /> Save Settings
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  )
}
