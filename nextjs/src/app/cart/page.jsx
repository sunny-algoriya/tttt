'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Container, Typography, Grid, Button, Paper, Box, IconButton, Divider, Avatar } from '@mui/material';
import { ShoppingBag, Trash2, Plus, Minus, ArrowLeft, ArrowRight } from 'lucide-react';
import useCartStore from '../../store/useCartStore';

export default function CartPage() {
  const router = useRouter();
  const { cart, updateItemQuantity, removeItem, loading } = useCartStore();

  const cartItems = cart?.items || [];
  const subtotal = cartItems.reduce((sum, item) => sum + parseFloat(item.price) * item.quantity, 0);
  const shipping = subtotal > 100 || subtotal === 0 ? 0 : 10;
  const total = subtotal + shipping;

  const handleQuantityChange = async (itemId, quantity) => {
    if (quantity < 1) {
      await removeItem(itemId);
    } else {
      await updateItemQuantity(itemId, quantity);
    }
  };

  return (
    <Container maxWidth="xl" className="py-12">
      <Box className="flex items-center gap-3 mb-8">
        <Typography variant="h4" className="font-extrabold text-white tracking-tight">Shopping Cart</Typography>
        <span className="text-sm bg-primary/20 text-primary-light px-3 py-0.5 rounded-full font-bold">
          {cartItems.reduce((sum, item) => sum + item.quantity, 0)} Items
        </span>
      </Box>

      {cartItems.length === 0 ? (
        <Paper className="flex flex-col items-center justify-center p-12 text-center bg-dark-card border border-dark-border rounded-3xl min-h-[400px]">
          <ShoppingBag size={64} className="text-gray-600 mb-6" />
          <Typography variant="h5" className="font-bold text-white mb-2">Your cart is empty</Typography>
          <Typography variant="body2" className="text-gray-400 mb-8 max-w-sm leading-relaxed">
            You have not added any products to your cart yet. Head back to the store to find our best collections.
          </Typography>
          <Button
            component={Link}
            href="/products"
            variant="contained"
            startIcon={<ArrowLeft size={18} />}
            className="bg-primary hover:bg-primary-dark rounded-full px-8 py-3 font-bold"
          >
            Go Shopping
          </Button>
        </Paper>
      ) : (
        <Grid container spacing={4}>
          {/* Cart Items List */}
          <Grid item xs={12} lg={8}>
            <Paper className="p-6 bg-dark-card border border-dark-border rounded-3xl flex flex-col gap-6">
              {cartItems.map((item, index) => (
                <React.Fragment key={item.id}>
                  {index > 0 && <Divider className="border-dark-border" />}
                  <Box className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
                    {/* Product Image */}
                    <Avatar
                      src={item.image ? `${process.env.NEXT_PUBLIC_BACKEND_URL?.replace('/api', '')}${item.image}` : undefined}
                      variant="rounded"
                      sx={{ width: 90, height: 90 }}
                      className="border border-dark-border shrink-0 bg-dark-bg"
                    />

                    {/* Product Metadata */}
                    <Box className="flex-1 min-w-0">
                      <Typography
                        component={Link}
                        href={`/products/${item.product_slug}?variant=${item.variant_id}`}
                        variant="subtitle1"
                        className="font-bold text-white hover:text-primary-light transition-colors no-underline block truncate"
                      >
                        {item.product_name}
                      </Typography>
                      <Typography variant="caption" className="text-gray-400 block mb-1">
                        {item.variant_label || `SKU: ${item.sku}`}
                      </Typography>
                      <Typography variant="body2" className="text-primary-light font-bold sm:hidden">
                        ${parseFloat(item.price).toFixed(2)}
                      </Typography>
                    </Box>

                    {/* Quantity Selector */}
                    <Box className="flex items-center gap-2 border border-dark-border rounded-full bg-dark-bg p-1 shrink-0">
                      <IconButton
                        size="small"
                        color="inherit"
                        onClick={() => handleQuantityChange(item.id, item.quantity - 1)}
                        className="p-1 hover:text-white"
                      >
                        <Minus size={14} />
                      </IconButton>
                      <span className="px-3 text-sm font-bold text-white min-w-[20px] text-center">{item.quantity}</span>
                      <IconButton
                        size="small"
                        color="inherit"
                        onClick={() => handleQuantityChange(item.id, item.quantity + 1)}
                        className="p-1 hover:text-white"
                      >
                        <Plus size={14} />
                      </IconButton>
                    </Box>

                    {/* Unit Price (Desktop only) */}
                    <Box className="hidden sm:block text-right shrink-0 min-w-[80px]">
                      <Typography variant="body1" className="font-extrabold text-white">
                        ${(parseFloat(item.price) * item.quantity).toFixed(2)}
                      </Typography>
                      {item.quantity > 1 && (
                        <Typography variant="caption" className="text-gray-500">
                          (${parseFloat(item.price).toFixed(2)} each)
                        </Typography>
                      )}
                    </Box>

                    {/* Delete Action */}
                    <IconButton
                      color="error"
                      onClick={() => removeItem(item.id)}
                      className="hover:bg-red-500/10 shrink-0 p-2"
                    >
                      <Trash2 size={18} />
                    </IconButton>
                  </Box>
                </React.Fragment>
              ))}
            </Paper>

            <Button
              component={Link}
              href="/products"
              variant="text"
              startIcon={<ArrowLeft size={16} />}
              className="mt-6 text-gray-400 hover:text-white normal-case font-bold"
            >
              Continue Shopping
            </Button>
          </Grid>

          {/* Cart Summary Card */}
          <Grid item xs={12} lg={4}>
            <Paper className="p-6 bg-dark-card border border-dark-border rounded-3xl shadow-lg sticky top-24">
              <Typography variant="h6" className="font-bold text-white mb-6">Order Summary</Typography>

              <Box className="flex flex-col gap-4">
                <Box className="flex justify-between items-center text-sm text-gray-400">
                  <span>Subtotal</span>
                  <span className="text-white font-bold">${subtotal.toFixed(2)}</span>
                </Box>
                <Box className="flex justify-between items-center text-sm text-gray-400">
                  <span>Shipping</span>
                  <span className="text-white font-bold">{shipping === 0 ? 'FREE' : `$${shipping.toFixed(2)}`}</span>
                </Box>
                {shipping > 0 && (
                  <Typography variant="caption" className="text-primary-light font-medium block">
                    Spend ${(100 - subtotal).toFixed(2)} more for FREE shipping!
                  </Typography>
                )}
                <Box className="flex justify-between items-center text-sm text-gray-400">
                  <span>Estimated Tax</span>
                  <span className="text-white font-bold">$0.00</span>
                </Box>
                <Divider className="border-dark-border my-2" />
                <Box className="flex justify-between items-center">
                  <Typography variant="subtitle1" className="font-bold text-white">Total</Typography>
                  <Typography variant="h5" className="font-extrabold text-white">${total.toFixed(2)}</Typography>
                </Box>
              </Box>

              <Button
                fullWidth
                variant="contained"
                onClick={() => router.push('/checkout')}
                disabled={loading}
                endIcon={<ArrowRight size={18} />}
                className="bg-primary hover:bg-primary-dark rounded-full py-4 text-white font-extrabold text-base transition-colors mt-8"
                sx={{ boxShadow: 'none' }}
              >
                Proceed to Checkout
              </Button>
            </Paper>
          </Grid>
        </Grid>
      )}
    </Container>
  );
}
