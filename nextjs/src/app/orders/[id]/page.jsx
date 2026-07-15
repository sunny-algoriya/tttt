'use client';

import * as React from 'react';
import { useParams, useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Container, Typography, Paper, Grid, Button, Box, Divider, Alert, Skeleton } from '@mui/material';
import { CheckCircle2, ArrowLeft, Calendar, FileText, MapPin, CreditCard } from 'lucide-react';
import useAuthStore from '../../../store/useAuthStore';
import API from '../../../services/api';

function OrderDetailPageContent() {
  const { id } = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();

  const isSuccess = searchParams.get('success') === 'true';
  const { isAuthenticated } = useAuthStore();

  const [order, setOrder] = React.useState(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState('');

  React.useEffect(() => {
    if (!isAuthenticated) {
      router.push(`/login?redirect=/orders/${id}`);
      return;
    }

    const fetchOrderDetail = async () => {
      try {
        const res = await API.get(`/storefront/orders/${id}/`);
        setOrder(res.data);
      } catch (err) {
        console.error('Error fetching order detail:', err);
        setError('Order not found or you do not have permission to view it.');
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      fetchOrderDetail();
    }
  }, [id, isAuthenticated, router]);

  if (loading) {
    return (
      <Container maxWidth="xl" className="py-12">
        <Skeleton variant="text" width="40%" height={50} className="mb-6 bg-dark-card" />
        <Grid container spacing={4}>
          <Grid item xs={12} md={8}>
            <Skeleton variant="rectangular" height={300} className="rounded-3xl bg-dark-card mb-4" />
          </Grid>
          <Grid item xs={12} md={4}>
            <Skeleton variant="rectangular" height={200} className="rounded-3xl bg-dark-card" />
          </Grid>
        </Grid>
      </Container>
    );
  }

  if (error || !order) {
    return (
      <Container maxWidth="md" className="py-16 text-center">
        <Alert severity="error" className="bg-red-500/10 text-red-400 border border-red-500/20 mb-6 rounded-2xl">
          {error || 'Unable to load order detail.'}
        </Alert>
        <Button component={Link} href="/orders" variant="contained" className="bg-primary rounded-full px-6">
          Back to Orders
        </Button>
      </Container>
    );
  }

  const renderAddressCard = (title, address) => {
    if (!address) return null;
    return (
      <Paper className="p-5 bg-dark-card border border-dark-border rounded-2xl h-full">
        <Box className="flex items-center gap-2 mb-3 text-primary-light">
          <MapPin size={18} />
          <Typography variant="subtitle2" className="font-bold text-white uppercase tracking-wider text-xs">
            {title}
          </Typography>
        </Box>
        <Typography variant="body2" className="font-bold text-white mb-1.5">
          {address.first_name} {address.last_name}
        </Typography>
        {address.company_name && (
          <Typography variant="body2" className="text-gray-400 text-xs mb-1">
            {address.company_name}
          </Typography>
        )}
        <Typography variant="body2" className="text-gray-300 text-sm mb-1">
          {address.address_line1}
        </Typography>
        {address.address_line2 && (
          <Typography variant="body2" className="text-gray-300 text-sm mb-1">
            {address.address_line2}
          </Typography>
        )}
        <Typography variant="body2" className="text-gray-300 text-sm mb-2">
          {address.city}, {address.country} {address.postal_code}
        </Typography>
        <Divider className="border-dark-border mb-2.5" />
        <Typography variant="caption" className="text-gray-500 block">
          Phone: {address.phone}
        </Typography>
        <Typography variant="caption" className="text-gray-500 block">
          Email: {address.email}
        </Typography>
      </Paper>
    );
  };

  return (
    <Container maxWidth="xl" className="py-12">
      {/* Success banner */}
      {isSuccess && (
        <Paper className="p-8 bg-green-500/10 border border-green-500/20 rounded-3xl mb-8 flex flex-col md:flex-row items-center gap-4 text-center md:text-left shadow-lg">
          <CheckCircle2 size={48} className="text-green-400 shrink-0 animate-pulse" />
          <div>
            <Typography variant="h5" className="text-white font-extrabold mb-1">Order Placed Successfully!</Typography>
            <Typography variant="body2" className="text-gray-300 max-w-xl">
              Thank you for shopping with us. Your order #{order.id} has been received and is currently being processed. A confirmation has been sent to your email.
            </Typography>
          </div>
          <Button
            component={Link}
            href="/orders"
            variant="contained"
            color="success"
            className="bg-green-500 hover:bg-green-600 rounded-full px-6 py-2 ml-auto font-bold text-xs uppercase tracking-wider"
          >
            View History
          </Button>
        </Paper>
      )}

      {/* Title */}
      <Box className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-8">
        <div>
          <Typography variant="h4" className="font-extrabold text-white tracking-tight">Order Details</Typography>
          <Typography variant="subtitle2" className="text-primary-light font-bold mt-1">
            Order ID: #{order.id}
          </Typography>
        </div>
        <span className={`px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider border self-start sm:self-auto ${
          order.status?.toLowerCase() === 'completed'
            ? 'bg-green-500/10 text-green-400 border-green-500/20'
            : order.status?.toLowerCase() === 'pending'
            ? 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20'
            : 'bg-primary/10 text-primary-light border-primary/20'
        }`}>
          {order.status}
        </span>
      </Box>

      <Grid container spacing={4}>
        {/* Left Side: Items & Summary */}
        <Grid item xs={12} lg={8} className="flex flex-col gap-6">
          {/* Order Meta Panel */}
          <Paper className="p-6 bg-dark-card border border-dark-border rounded-3xl grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="flex items-center gap-3">
              <Calendar className="text-primary" size={20} />
              <div>
                <Typography variant="caption" className="text-gray-500 font-bold block">Date Placed</Typography>
                <Typography variant="body2" className="text-white font-semibold">
                  {new Date(order.created_at).toLocaleDateString()}
                </Typography>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <CreditCard className="text-primary" size={20} />
              <div>
                <Typography variant="caption" className="text-gray-500 font-bold block">Payment Method</Typography>
                <Typography variant="body2" className="text-white font-semibold uppercase">
                  {order.payment_method}
                </Typography>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <FileText className="text-primary" size={20} />
              <div>
                <Typography variant="caption" className="text-gray-500 font-bold block">Items Count</Typography>
                <Typography variant="body2" className="text-white font-semibold">
                  {order.items?.length || 0} Products
                </Typography>
              </div>
            </div>
          </Paper>

          {/* Items List */}
          <Paper className="p-6 bg-dark-card border border-dark-border rounded-3xl">
            <Typography variant="h6" className="font-bold text-white mb-6">Items Purchased</Typography>
            <Box className="flex flex-col gap-4">
              {order.items?.map((item, idx) => (
                <div key={item.id}>
                  {idx > 0 && <Divider className="border-dark-border my-4" />}
                  <Box className="flex justify-between items-center text-sm">
                    <Box>
                      <Typography variant="subtitle2" className="text-white font-bold">
                        {item.variant?.product?.name || `Product ID: ${item.variant?.product}`}
                      </Typography>
                      <Typography variant="caption" className="text-gray-400 block font-semibold mt-0.5">
                        SKU: {item.variant?.sku} | Qty: {item.quantity}
                      </Typography>
                    </Box>
                    <Typography variant="subtitle2" className="text-white font-bold">
                      ${(parseFloat(item.price) * item.quantity).toFixed(2)}
                    </Typography>
                  </Box>
                </div>
              ))}
            </Box>
          </Paper>

          {/* Address Cards */}
          <Grid container spacing={3}>
            <Grid item xs={12} sm={6}>
              {renderAddressCard('Billing Address', order.billing_address)}
            </Grid>
            <Grid item xs={12} sm={6}>
              {renderAddressCard('Shipping Address', order.shipping_address)}
            </Grid>
          </Grid>
        </Grid>

        {/* Right Side: Total Summary */}
        <Grid item xs={12} lg={4}>
          <Paper className="p-6 bg-dark-card border border-dark-border rounded-3xl sticky top-24">
            <Typography variant="h6" className="font-bold text-white mb-6">Invoice Summary</Typography>
            <Box className="flex flex-col gap-4">
              <Box className="flex justify-between items-center text-sm text-gray-400">
                <span>Items Subtotal</span>
                <span className="text-white font-bold">${parseFloat(order.total_amount).toFixed(2)}</span>
              </Box>
              <Box className="flex justify-between items-center text-sm text-gray-400">
                <span>Shipping Fees</span>
                <span className="text-white font-bold">$0.00</span>
              </Box>
              <Box className="flex justify-between items-center text-sm text-gray-400">
                <span>Taxes & Duties</span>
                <span className="text-white font-bold">$0.00</span>
              </Box>
              <Divider className="border-dark-border my-2" />
              <Box className="flex justify-between items-center">
                <Typography variant="subtitle1" className="font-bold text-white">Total Amount</Typography>
                <Typography variant="h5" className="font-extrabold text-white">
                  ${parseFloat(order.total_amount).toFixed(2)}
                </Typography>
              </Box>
            </Box>

            {order.notes && (
              <Box className="mt-6 p-4 bg-dark-bg/50 border border-dark-border rounded-2xl">
                <Typography variant="caption" className="text-gray-500 font-bold block mb-1">Customer Notes</Typography>
                <Typography variant="body2" className="text-gray-300 italic">{order.notes}</Typography>
              </Box>
            )}
          </Paper>
        </Grid>
      </Grid>

      <Button
        component={Link}
        href="/orders"
        variant="text"
        startIcon={<ArrowLeft size={16} />}
        className="mt-8 text-gray-400 hover:text-white normal-case font-bold"
      >
        Back to Order History
      </Button>
    </Container>
  );
}

export default function OrderDetailPage() {
  return (
    <React.Suspense fallback={
      <Container maxWidth="xl" className="py-12">
        <Skeleton variant="text" width="30%" height={40} className="mb-6 bg-dark-card" />
        <Skeleton variant="rectangular" height={200} className="rounded-3xl bg-dark-card" />
      </Container>
    }>
      <OrderDetailPageContent />
    </React.Suspense>
  );
}

