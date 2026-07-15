'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Container, Typography, Paper, Grid, Button, Box, Divider, Alert, Skeleton } from '@mui/material';
import { Eye, ArrowLeft, ShoppingBag } from 'lucide-react';
import useAuthStore from '../../store/useAuthStore';
import API from '../../services/api';

export default function OrderHistoryPage() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const [orders, setOrders] = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState('');

  React.useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login?redirect=/orders');
      return;
    }

    const fetchOrders = async () => {
      try {
        const res = await API.get('/storefront/orders/');
        setOrders(res.data || []);
      } catch (err) {
        console.error('Error fetching orders:', err);
        setError('Failed to fetch order history.');
      } finally {
        setLoading(false);
      }
    };
    fetchOrders();
  }, [isAuthenticated, router]);

  const getStatusColorClass = (status) => {
    switch (status?.toLowerCase()) {
      case 'completed':
        return 'bg-green-500/10 text-green-400 border border-green-500/20';
      case 'shipped':
        return 'bg-blue-500/10 text-blue-400 border border-blue-500/20';
      case 'pending':
        return 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20';
      case 'cancelled':
        return 'bg-red-500/10 text-red-400 border border-red-500/20';
      default:
        return 'bg-gray-500/10 text-gray-400 border border-gray-500/20';
    }
  };

  if (loading) {
    return (
      <Container maxWidth="xl" className="py-12">
        <Skeleton variant="text" width="20%" height={40} className="mb-6 bg-dark-card" />
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} variant="rectangular" height={100} className="rounded-3xl bg-dark-card mb-4" />
        ))}
      </Container>
    );
  }

  return (
    <Container maxWidth="xl" className="py-12">
      <Box className="flex items-center gap-3 mb-8">
        <Typography variant="h4" className="font-extrabold text-white tracking-tight">Order History</Typography>
      </Box>

      {error && (
        <Alert severity="error" className="bg-red-500/10 text-red-400 border border-red-500/20 mb-8 rounded-2xl">
          {error}
        </Alert>
      )}

      {orders.length === 0 ? (
        <Paper className="flex flex-col items-center justify-center p-12 text-center bg-dark-card border border-dark-border rounded-3xl min-h-[350px]">
          <ShoppingBag size={48} className="text-gray-600 mb-4" />
          <Typography variant="h6" className="text-white font-bold mb-1">No orders found</Typography>
          <Typography variant="body2" className="text-gray-400 mb-6 max-w-xs mx-auto">
            You haven't placed any orders yet. Once you make a purchase, it will appear here.
          </Typography>
          <Button component={Link} href="/products" variant="contained" className="bg-primary rounded-full px-6">
            Shop Products
          </Button>
        </Paper>
      ) : (
        <Grid container spacing={3}>
          {orders.map((order) => (
            <Grid item xs={12} key={order.id}>
              <Paper className="p-6 bg-dark-card border border-dark-border rounded-3xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4 hover:border-primary/30 transition-all">
                <Box>
                  <Typography variant="subtitle2" className="text-primary-light font-bold mb-1.5">
                    Order #{order.id}
                  </Typography>
                  <Typography variant="caption" className="text-gray-400 block mb-2 font-semibold">
                    Placed on: {new Date(order.created_at).toLocaleDateString()} at {new Date(order.created_at).toLocaleTimeString()}
                  </Typography>
                  <Box className="flex gap-3 items-center">
                    <Typography variant="body1" className="text-white font-extrabold text-lg">
                      ${parseFloat(order.total_amount).toFixed(2)}
                    </Typography>
                    <span className="text-xs text-gray-500">|</span>
                    <Typography variant="body2" className="text-gray-400">
                      Payment: {order.payment_method?.toUpperCase()}
                    </Typography>
                  </Box>
                </Box>

                <Box className="flex items-center gap-3 w-full md:w-auto justify-between md:justify-end">
                  <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${getStatusColorClass(order.status)}`}>
                    {order.status}
                  </span>
                  <Button
                    component={Link}
                    href={`/orders/${order.id}`}
                    variant="outlined"
                    startIcon={<Eye size={14} />}
                    className="border-dark-border text-gray-300 hover:border-primary hover:text-primary-light rounded-full px-5"
                  >
                    Details
                  </Button>
                </Box>
              </Paper>
            </Grid>
          ))}
        </Grid>
      )}

      <Button
        component={Link}
        href="/products"
        variant="text"
        startIcon={<ArrowLeft size={16} />}
        className="mt-8 text-gray-400 hover:text-white normal-case font-bold"
      >
        Back to Shop
      </Button>
    </Container>
  );
}
