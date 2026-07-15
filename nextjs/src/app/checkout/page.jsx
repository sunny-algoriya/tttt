'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Container,
  Grid,
  Typography,
  Paper,
  TextField,
  FormControlLabel,
  Checkbox,
  Button,
  Box,
  Divider,
  RadioGroup,
  Radio,
  Alert,
  Skeleton,
} from '@mui/material';
import { ShoppingBag, ArrowLeft, ShieldCheck } from 'lucide-react';
import useAuthStore from '../../store/useAuthStore';
import useCartStore from '../../store/useCartStore';
import API from '../../services/api';

export default function CheckoutPage() {
  const router = useRouter();
  const { isAuthenticated, user } = useAuthStore();
  const { cart, fetchCart } = useCartStore();

  const [loading, setLoading] = React.useState(true);
  const [placingOrder, setPlacingOrder] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState('');

  const [sameAsBilling, setSameAsBilling] = React.useState(true);
  const [notes, setNotes] = React.useState('');

  // Form states
  const [billingAddress, setBillingAddress] = React.useState({
    first_name: '',
    last_name: '',
    company_name: '',
    email: '',
    phone: '',
    country: '',
    city: '',
    address_line1: '',
    address_line2: '',
    postal_code: '',
  });

  const [shippingAddress, setShippingAddress] = React.useState({
    first_name: '',
    last_name: '',
    company_name: '',
    email: '',
    phone: '',
    country: '',
    city: '',
    address_line1: '',
    address_line2: '',
    postal_code: '',
  });

  // Verify auth
  React.useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login?redirect=/checkout');
    } else {
      setLoading(false);
      // Autofill user email/name if available
      if (user) {
        setBillingAddress((prev) => ({
          ...prev,
          first_name: user.first_name || '',
          last_name: user.last_name || '',
          email: user.email || '',
        }));
        setShippingAddress((prev) => ({
          ...prev,
          first_name: user.first_name || '',
          last_name: user.last_name || '',
          email: user.email || '',
        }));
      }
    }
  }, [isAuthenticated, router, user]);

  const handleInputChange = (section, field, value) => {
    if (section === 'billing') {
      setBillingAddress((prev) => ({ ...prev, [field]: value }));
    } else {
      setShippingAddress((prev) => ({ ...prev, [field]: value }));
    }
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    setPlacingOrder(true);
    setErrorMessage('');

    const payload = {
      payment_method: 'cod',
      notes: notes,
      billing_address: billingAddress,
      shipping_address: sameAsBilling ? billingAddress : shippingAddress,
    };

    try {
      const res = await API.post('/storefront/checkout/', payload);
      // Backend automatically clears cart, let's sync store cart
      await fetchCart();
      // Redirect to order confirmation page
      router.push(`/orders/${res.data.id}?success=true`);
    } catch (err) {
      console.error('Error placing order:', err);
      const errDetail = err.response?.data?.detail || 'An error occurred while placing your order. Please check all address fields.';
      setErrorMessage(errDetail);
    } finally {
      setPlacingOrder(false);
    }
  };

  const cartItems = cart?.items || [];
  const subtotal = cartItems.reduce((sum, item) => sum + parseFloat(item.price) * item.quantity, 0);
  const shipping = subtotal > 100 ? 0 : 10;
  const total = subtotal + shipping;

  if (loading) {
    return (
      <Container maxWidth="xl" className="py-12">
        <Skeleton variant="text" width="30%" height={40} className="mb-8 bg-dark-card" />
        <Grid container spacing={4}>
          <Grid item xs={12} lg={8}>
            <Skeleton variant="rectangular" height={300} className="rounded-3xl bg-dark-card" />
          </Grid>
          <Grid item xs={12} lg={4}>
            <Skeleton variant="rectangular" height={200} className="rounded-3xl bg-dark-card" />
          </Grid>
        </Grid>
      </Container>
    );
  }

  if (cartItems.length === 0) {
    return (
      <Container maxWidth="md" className="py-16 text-center">
        <ShoppingBag size={48} className="text-gray-500 mb-4 mx-auto" />
        <Typography variant="h5" className="text-white font-bold mb-2">Checkout is unavailable</Typography>
        <Typography variant="body2" className="text-gray-400 mb-6">
          Your cart is currently empty. Add products before checking out.
        </Typography>
        <Button component={Link} href="/products" variant="contained" className="bg-primary rounded-full px-6 py-2.5">
          Start Shopping
        </Button>
      </Container>
    );
  }

  const renderAddressForm = (section, data) => (
    <Grid container spacing={2}>
      <Grid item xs={12} sm={6}>
        <TextField
          required
          label="First Name"
          value={data.first_name}
          onChange={(e) => handleInputChange(section, 'first_name', e.target.value)}
          size="small"
        />
      </Grid>
      <Grid item xs={12} sm={6}>
        <TextField
          required
          label="Last Name"
          value={data.last_name}
          onChange={(e) => handleInputChange(section, 'last_name', e.target.value)}
          size="small"
        />
      </Grid>
      <Grid item xs={12}>
        <TextField
          label="Company Name (Optional)"
          value={data.company_name}
          onChange={(e) => handleInputChange(section, 'company_name', e.target.value)}
          size="small"
        />
      </Grid>
      <Grid item xs={12} sm={6}>
        <TextField
          required
          type="email"
          label="Email Address"
          value={data.email}
          onChange={(e) => handleInputChange(section, 'email', e.target.value)}
          size="small"
        />
      </Grid>
      <Grid item xs={12} sm={6}>
        <TextField
          required
          label="Phone Number"
          value={data.phone}
          onChange={(e) => handleInputChange(section, 'phone', e.target.value)}
          size="small"
        />
      </Grid>
      <Grid item xs={12} sm={6}>
        <TextField
          required
          label="Country"
          value={data.country}
          onChange={(e) => handleInputChange(section, 'country', e.target.value)}
          size="small"
        />
      </Grid>
      <Grid item xs={12} sm={6}>
        <TextField
          required
          label="City"
          value={data.city}
          onChange={(e) => handleInputChange(section, 'city', e.target.value)}
          size="small"
        />
      </Grid>
      <Grid item xs={12}>
        <TextField
          required
          label="Address Line 1"
          value={data.address_line1}
          onChange={(e) => handleInputChange(section, 'address_line1', e.target.value)}
          size="small"
        />
      </Grid>
      <Grid item xs={12}>
        <TextField
          label="Address Line 2 (Optional)"
          value={data.address_line2}
          onChange={(e) => handleInputChange(section, 'address_line2', e.target.value)}
          size="small"
        />
      </Grid>
      <Grid item xs={12}>
        <TextField
          label="Postal / ZIP Code"
          value={data.postal_code}
          onChange={(e) => handleInputChange(section, 'postal_code', e.target.value)}
          size="small"
        />
      </Grid>
    </Grid>
  );

  return (
    <Container maxWidth="xl" className="py-12">
      <Box className="flex items-center gap-2 mb-8">
        <Typography variant="h4" className="font-extrabold text-white tracking-tight">Checkout</Typography>
      </Box>

      {errorMessage && (
        <Alert severity="error" className="bg-red-500/10 text-red-400 border border-red-500/20 mb-8 rounded-2xl">
          {errorMessage}
        </Alert>
      )}

      <form onSubmit={handlePlaceOrder}>
        <Grid container spacing={4}>
          {/* Checkout forms */}
          <Grid item xs={12} lg={8} className="flex flex-col gap-6">
            {/* Billing details */}
            <Paper className="p-6 bg-dark-card border border-dark-border rounded-3xl">
              <Typography variant="h6" className="font-bold text-white mb-6">Billing Details</Typography>
              {renderAddressForm('billing', billingAddress)}
            </Paper>

            {/* Shipping details checkbox */}
            <Paper className="p-6 bg-dark-card border border-dark-border rounded-3xl">
              <FormControlLabel
                control={
                  <Checkbox
                    checked={sameAsBilling}
                    onChange={(e) => setSameAsBilling(e.target.checked)}
                    color="primary"
                  />
                }
                label={<span className="text-gray-300 font-medium text-sm">Shipping address is the same as billing address</span>}
                className="mb-0"
              />

              {!sameAsBilling && (
                <Box className="mt-6">
                  <Typography variant="h6" className="font-bold text-white mb-6">Shipping Details</Typography>
                  {renderAddressForm('shipping', shippingAddress)}
                </Box>
              )}
            </Paper>

            {/* Additional details */}
            <Paper className="p-6 bg-dark-card border border-dark-border rounded-3xl">
              <Typography variant="h6" className="font-bold text-white mb-4">Order Notes</Typography>
              <TextField
                multiline
                rows={3}
                placeholder="Notes about your order, e.g. special delivery instructions..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </Paper>
          </Grid>

          {/* Checkout Order summary */}
          <Grid item xs={12} lg={4}>
            <Box className="sticky top-24 flex flex-col gap-6">
              {/* Order Items */}
              <Paper className="p-6 bg-dark-card border border-dark-border rounded-3xl shadow-lg">
                <Typography variant="h6" className="font-bold text-white mb-4">Your Order</Typography>

                <Box className="flex flex-col gap-3 max-h-[220px] overflow-y-auto pr-1 mb-4">
                  {cartItems.map((item) => (
                    <Box key={item.id} className="flex justify-between items-center text-sm">
                      <div className="flex flex-col min-w-0 pr-2">
                        <span className="text-white font-bold truncate">{item.product_name}</span>
                        <span className="text-gray-500 text-xs">{item.variant_label || `Qty: ${item.quantity}`}</span>
                      </div>
                      <span className="text-white font-bold shrink-0">
                        ${(parseFloat(item.price) * item.quantity).toFixed(2)}
                      </span>
                    </Box>
                  ))}
                </Box>

                <Divider className="border-dark-border mb-4" />

                <Box className="flex flex-col gap-3">
                  <Box className="flex justify-between items-center text-sm text-gray-400">
                    <span>Subtotal</span>
                    <span className="text-white font-bold">${subtotal.toFixed(2)}</span>
                  </Box>
                  <Box className="flex justify-between items-center text-sm text-gray-400">
                    <span>Shipping</span>
                    <span className="text-white font-bold">{shipping === 0 ? 'FREE' : `$${shipping.toFixed(2)}`}</span>
                  </Box>
                  <Divider className="border-dark-border my-1" />
                  <Box className="flex justify-between items-center">
                    <Typography variant="subtitle2" className="font-bold text-white">Total</Typography>
                    <Typography variant="h6" className="font-extrabold text-white">${total.toFixed(2)}</Typography>
                  </Box>
                </Box>
              </Paper>

              {/* Payment Methods */}
              <Paper className="p-6 bg-dark-card border border-dark-border rounded-3xl shadow-lg">
                <Typography variant="h6" className="font-bold text-white mb-4">Payment Method</Typography>
                <RadioGroup defaultValue="cod">
                  <FormControlLabel
                    value="cod"
                    control={<Radio color="primary" />}
                    label={
                      <div className="flex flex-col text-sm ml-1">
                        <span className="text-white font-bold">Cash on Delivery (COD)</span>
                        <span className="text-gray-500 text-xs">Pay in cash upon delivery of your parcel.</span>
                      </div>
                    }
                  />
                </RadioGroup>

                <Box className="flex items-center gap-2.5 text-xs text-gray-400 bg-dark-bg/60 border border-dark-border p-3.5 rounded-2xl mt-4">
                  <ShieldCheck size={18} className="text-primary-light shrink-0" />
                  <span>Secure Checkout: Only Cash on Delivery is currently supported.</span>
                </Box>

                <Button
                  fullWidth
                  type="submit"
                  variant="contained"
                  disabled={placingOrder}
                  className="bg-primary hover:bg-primary-dark rounded-full py-4 text-white font-extrabold text-base transition-colors mt-6"
                  sx={{ boxShadow: 'none' }}
                >
                  {placingOrder ? 'Placing Order...' : 'Place Order'}
                </Button>
              </Paper>

              <Button
                component={Link}
                href="/cart"
                variant="text"
                startIcon={<ArrowLeft size={16} />}
                className="text-gray-400 hover:text-white normal-case font-bold self-center"
              >
                Back to Cart
              </Button>
            </Box>
          </Grid>
        </Grid>
      </form>
    </Container>
  );
}
