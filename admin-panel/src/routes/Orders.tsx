import React, { useEffect, useState } from "react"
import { api } from "@/lib/api"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Loader2, Search, Eye, ShoppingBag } from "lucide-react"
import toast from "react-hot-toast"

interface Order {
  id: number
  user: any
  total_amount: string
  status: string
  payment_method: string
  notes: string
  billing_address: any
  shipping_address: any
  created_at: string
}

export const Orders: React.FC = () => {
  const [orders, setOrders] = useState<Order[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [page, setPage] = useState(1)
  const [totalCount, setTotalCount] = useState(0)

  // Details dialog states
  const [isOpen, setIsOpen] = useState(false)
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null)
  const [expandedOrderDetails, setExpandedOrderDetails] = useState<any>(null)
  const [isDetailsLoading, setIsDetailsLoading] = useState(false)
  const [statusVal, setStatusVal] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)

  const fetchOrders = async () => {
    try {
      setIsLoading(true)
      const params: any = {
        page,
        expand: "user",
      }
      if (search) params.search = search
      if (statusFilter !== "all") params.status = statusFilter

      const res = await api.get("/orders/", { params })
      setOrders(res.data.results || [])
      setTotalCount(res.data.count || 0)
    } catch (err) {
      console.error("Error fetching orders", err)
      toast.error("Failed to load orders")
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchOrders()
  }, [page, search, statusFilter])

  const handleOpenDetails = async (order: Order) => {
    setSelectedOrder(order)
    setStatusVal(order.status)
    setIsOpen(true)
    setIsDetailsLoading(true)
    try {
      const res = await api.get(`/orders/${order.id}/`, {
        params: {
          expand: "user,billing_address,shipping_address,items,items.variant,items.variant.product",
        },
      })
      setExpandedOrderDetails(res.data)
    } catch (err) {
      console.error("Error fetching order details", err)
      toast.error("Failed to load detailed order information.")
    } finally {
      setIsDetailsLoading(false)
    }
  }

  const handleCloseDetails = () => {
    setIsOpen(false)
    setSelectedOrder(null)
    setExpandedOrderDetails(null)
    setStatusVal("")
  }

  const handleUpdateStatus = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedOrder) return

    setIsSubmitting(true)
    try {
      await api.patch(`/orders/${selectedOrder.id}/`, { status: statusVal })
      toast.success("Order status updated successfully!")
      fetchOrders()
      handleCloseDetails()
    } catch (err) {
      console.error("Error updating order status", err)
      toast.error("Failed to update order status.")
    } finally {
      setIsSubmitting(false)
    }
  }

  const getOrderStatusBadge = (status: string) => {
    switch (status.toLowerCase()) {
      case "pending":
        return <Badge variant="secondary">Pending</Badge>
      case "confirmed":
        return <Badge className="bg-blue-500 hover:bg-blue-600 text-white">Confirmed</Badge>
      case "shipped":
        return <Badge className="bg-orange-500 hover:bg-orange-600 text-white">Shipped</Badge>
      case "delivered":
        return <Badge className="bg-green-500 hover:bg-green-600 text-white">Delivered</Badge>
      case "cancelled":
        return <Badge variant="destructive">Cancelled</Badge>
      default:
        return <Badge>{status}</Badge>
    }
  }

  const totalPages = Math.ceil(totalCount / 10)

  return (
    <div className="space-y-6 text-left">
      <h2 className="text-2xl font-bold tracking-tight text-foreground">Orders</h2>

      <Card>
        <CardHeader className="pb-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-2 max-w-sm flex-1">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by order ID..."
                  className="pl-9"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value)
                    setPage(1)
                  }}
                />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">Status:</span>
              <Select
                value={statusFilter}
                onValueChange={(val) => {
                  setStatusFilter(val || "all")
                  setPage(1)
                }}
              >
                <SelectTrigger className="w-[150px]">
                  <SelectValue placeholder="All status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Orders</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="confirmed">Confirmed</SelectItem>
                  <SelectItem value="shipped">Shipped</SelectItem>
                  <SelectItem value="delivered">Delivered</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="py-12 flex justify-center">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : orders.length === 0 ? (
            <div className="py-12 text-center text-muted-foreground">No orders found.</div>
          ) : (
            <div className="space-y-4">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Order ID</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Total Amount</TableHead>
                    <TableHead>Payment</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Created At</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {orders.map((order) => (
                    <TableRow key={order.id}>
                      <TableCell className="font-semibold">#{order.id}</TableCell>
                      <TableCell>
                        {order.user?.first_name || ""} {order.user?.last_name || order.user?.email || "Guest"}
                      </TableCell>
                      <TableCell className="font-medium">${order.total_amount}</TableCell>
                      <TableCell className="uppercase">{order.payment_method}</TableCell>
                      <TableCell>{getOrderStatusBadge(order.status)}</TableCell>
                      <TableCell>{new Date(order.created_at).toLocaleString()}</TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => handleOpenDetails(order)}
                          className="h-8 w-8 hover:bg-muted"
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              {totalPages > 1 && (
                <div className="flex items-center justify-between py-4">
                  <div className="text-sm text-muted-foreground">
                    Showing page {page} of {totalPages} ({totalCount} total orders)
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

      {/* Order Details Dialog */}
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="sm:max-w-xl text-left max-h-[85vh] overflow-y-auto">
          {isDetailsLoading ? (
            <div className="py-20 flex justify-center">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : expandedOrderDetails ? (
            <div className="space-y-6">
              <DialogHeader>
                <div className="flex items-center justify-between">
                  <DialogTitle className="text-xl font-bold">
                    Order #{expandedOrderDetails.id}
                  </DialogTitle>
                  {getOrderStatusBadge(expandedOrderDetails.status)}
                </div>
                <DialogDescription>
                  Placed on {new Date(expandedOrderDetails.created_at).toLocaleString()}
                </DialogDescription>
              </DialogHeader>

              {/* Status Update Section */}
              <form onSubmit={handleUpdateStatus} className="border border-border rounded-md p-4 bg-muted/20 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div className="space-y-2 flex-1">
                  <Label htmlFor="order-status-select" className="text-sm font-semibold">Change Order Status</Label>
                  <Select value={statusVal} onValueChange={(val) => setStatusVal(val || "")}>
                    <SelectTrigger id="order-status-select">
                      <SelectValue placeholder="Select Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="confirmed">Confirmed</SelectItem>
                      <SelectItem value="shipped">Shipped</SelectItem>
                      <SelectItem value="delivered">Delivered</SelectItem>
                      <SelectItem value="cancelled">Cancelled</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button type="submit" disabled={isSubmitting} className="sm:w-32">
                  {isSubmitting ? "Updating..." : "Update"}
                </Button>
              </form>

              {/* Customer Info */}
              <div className="grid grid-cols-2 gap-4 text-sm border-b border-border pb-4">
                <div>
                  <h4 className="font-semibold text-muted-foreground uppercase text-xs">Customer</h4>
                  <p className="mt-1 font-medium">
                    {expandedOrderDetails.user?.full_name || expandedOrderDetails.user?.email || "Guest"}
                  </p>
                  <p className="text-xs text-muted-foreground">{expandedOrderDetails.user?.email}</p>
                </div>
                <div>
                  <h4 className="font-semibold text-muted-foreground uppercase text-xs">Payment</h4>
                  <p className="mt-1 font-mono uppercase text-xs">{expandedOrderDetails.payment_method}</p>
                  {expandedOrderDetails.notes && (
                    <p className="text-xs text-muted-foreground mt-1 font-sans italic">
                      " {expandedOrderDetails.notes} "
                    </p>
                  )}
                </div>
              </div>

              {/* Addresses */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm border-b border-border pb-4">
                {expandedOrderDetails.shipping_address && (
                  <div>
                    <h4 className="font-semibold text-muted-foreground uppercase text-xs mb-1">Shipping Address</h4>
                    <p className="font-medium">
                      {expandedOrderDetails.shipping_address.first_name} {expandedOrderDetails.shipping_address.last_name}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {expandedOrderDetails.shipping_address.address_line1}
                      {expandedOrderDetails.shipping_address.address_line2 && `, ${expandedOrderDetails.shipping_address.address_line2}`}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {expandedOrderDetails.shipping_address.city}, {expandedOrderDetails.shipping_address.country}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Code: {expandedOrderDetails.shipping_address.postal_code}
                    </p>
                    <p className="text-xs text-muted-foreground">Ph: {expandedOrderDetails.shipping_address.phone}</p>
                  </div>
                )}
                {expandedOrderDetails.billing_address && (
                  <div>
                    <h4 className="font-semibold text-muted-foreground uppercase text-xs mb-1">Billing Address</h4>
                    <p className="font-medium">
                      {expandedOrderDetails.billing_address.first_name} {expandedOrderDetails.billing_address.last_name}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {expandedOrderDetails.billing_address.address_line1}
                      {expandedOrderDetails.billing_address.address_line2 && `, ${expandedOrderDetails.billing_address.address_line2}`}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {expandedOrderDetails.billing_address.city}, {expandedOrderDetails.billing_address.country}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Code: {expandedOrderDetails.billing_address.postal_code}
                    </p>
                    <p className="text-xs text-muted-foreground">Ph: {expandedOrderDetails.billing_address.phone}</p>
                  </div>
                )}
              </div>

              {/* Order Items */}
              <div className="space-y-3">
                <h4 className="font-semibold text-muted-foreground uppercase text-xs">Ordered Items</h4>
                <div className="border border-border rounded-md divide-y divide-border">
                  {expandedOrderDetails.items?.map((item: any) => (
                    <div key={item.id} className="p-3 flex justify-between items-center text-sm">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded border border-border bg-muted flex items-center justify-center">
                          <ShoppingBag className="w-5 h-5 text-muted-foreground" />
                        </div>
                        <div>
                          <p className="font-medium">{item.variant?.product?.name || "Product Name"}</p>
                          <p className="text-xs text-muted-foreground font-mono">SKU: {item.variant?.sku}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-medium">${item.price}</p>
                        <p className="text-xs text-muted-foreground">Qty: {item.quantity}</p>
                      </div>
                    </div>
                  ))}
                  <div className="p-3 flex justify-between items-center bg-muted/20 font-bold text-sm">
                    <span>Total Amount</span>
                    <span className="text-lg">${expandedOrderDetails.total_amount}</span>
                  </div>
                </div>
              </div>

              <DialogFooter>
                <Button type="button" variant="outline" onClick={handleCloseDetails}>
                  Close Details
                </Button>
              </DialogFooter>
            </div>
          ) : (
            <div className="text-center py-6 text-destructive">Failed to fetch order details.</div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
