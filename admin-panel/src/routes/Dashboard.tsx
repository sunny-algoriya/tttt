import React, { useEffect, useState } from "react"
import { api } from "@/lib/api"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Package, FolderTree, Tags, ShoppingCart, Loader2, ArrowRight } from "lucide-react"
import { Link } from "react-router-dom"

interface StatCardProps {
  title: string
  value: number | string
  icon: React.ComponentType<{ className?: string }>
  description: string
}

const StatCard: React.FC<StatCardProps> = ({ title, value, icon: Icon, description }) => (
  <Card>
    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
      <CardTitle className="text-sm font-medium">{title}</CardTitle>
      <Icon className="h-5 w-5 text-muted-foreground" />
    </CardHeader>
    <CardContent className="text-left">
      <div className="text-2xl font-bold">{value}</div>
      <p className="text-xs text-muted-foreground mt-1">{description}</p>
    </CardContent>
  </Card>
)

export const Dashboard: React.FC = () => {
  const [stats, setStats] = useState({
    products: 0,
    categories: 0,
    brands: 0,
    orders: 0,
  })
  const [recentOrders, setRecentOrders] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setIsLoading(true)
        const [prodRes, catRes, brandRes, orderRes] = await Promise.all([
          api.get("/products/?page_size=1"),
          api.get("/categories/?page_size=1"),
          api.get("/brands/?page_size=1"),
          api.get("/orders/?page_size=5"), // Fetch top 5 orders
        ])

        setStats({
          products: prodRes.data.count || 0,
          categories: catRes.data.count || 0,
          brands: brandRes.data.count || 0,
          orders: orderRes.data.count || 0,
        })

        setRecentOrders(orderRes.data.results || [])
      } catch (err) {
        console.error("Error fetching dashboard statistics", err)
      } finally {
        setIsLoading(false)
      }
    }

    fetchDashboardData()
  }, [])

  if (isLoading) {
    return (
      <div className="h-[60vh] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    )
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

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Products"
          value={stats.products}
          icon={Package}
          description="Active products in catalog"
        />
        <StatCard
          title="Categories"
          value={stats.categories}
          icon={FolderTree}
          description="Category tree nodes"
        />
        <StatCard
          title="Brands"
          value={stats.brands}
          icon={Tags}
          description="Registered brands"
        />
        <StatCard
          title="Total Orders"
          value={stats.orders}
          icon={ShoppingCart}
          description="Customer orders received"
        />
      </div>

      <div className="grid gap-4 md:grid-cols-1">
        <Card className="col-span-1">
          <CardHeader className="flex flex-row items-center justify-between pb-4">
            <CardTitle className="text-lg font-bold">Recent Orders</CardTitle>
            <Link to="/orders" className="text-sm text-primary flex items-center gap-1 hover:underline">
              View All <ArrowRight className="w-4 h-4" />
            </Link>
          </CardHeader>
          <CardContent>
            {recentOrders.length === 0 ? (
              <div className="py-6 text-center text-muted-foreground">No orders found.</div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Order ID</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Total Amount</TableHead>
                    <TableHead>Payment Method</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recentOrders.map((order) => (
                    <TableRow key={order.id}>
                      <TableCell className="font-semibold">#{order.id}</TableCell>
                      <TableCell>
                        {order.user?.first_name || ""} {order.user?.last_name || order.user?.email || "Guest"}
                      </TableCell>
                      <TableCell className="font-medium">${order.total_amount}</TableCell>
                      <TableCell className="uppercase">{order.payment_method}</TableCell>
                      <TableCell>{getOrderStatusBadge(order.status)}</TableCell>
                      <TableCell>{new Date(order.created_at).toLocaleDateString()}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
