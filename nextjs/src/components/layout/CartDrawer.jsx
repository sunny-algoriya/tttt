'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Drawer, IconButton, Typography, Button, Box, Divider, List, ListItem, Avatar } from '@mui/material';
import { X, Plus, Minus, Trash2, ShoppingBag } from 'lucide-react';
import useCartStore from '../../store/useCartStore';

export default function CartDrawer({ open, onClose }) {
  const router = useRouter();
  const { cart, updateItemQuantity, removeItem, loading } = useCartStore();

  const handleQuantityChange = async (itemId, quantity) => {
    if (quantity < 1) {
      await removeItem(itemId);
    } else {
      await updateItemQuantity(itemId, quantity);
    }
  };

  const cartItems = cart?.items || [];
  const subtotal = cartItems.reduce((sum, item) => sum + parseFloat(item.price) * item.quantity, 0);

  const handleCheckoutClick = () => {
    onClose();
    router.push('/checkout');
  };

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      slotProps={{
        paper: {
          className: 'bg-dark-card border-l border-dark-border text-gray-200 w-full max-w-[450px]',
        },
      }}
    >
      <Box className="flex flex-col h-full">
        {/* Header */}
        <Box className="p-4 flex justify-between items-center border-b border-dark-border">
          <div className="flex items-center gap-2">
            <ShoppingBag size={20} className="text-primary-light" />
            <Typography variant="h6" className="font-bold text-white">Your Cart</Typography>
          </div>
          <IconButton onClick={onClose} color="inherit" className="hover:bg-dark-bg/50">
            <X size={20} />
          </IconButton>
        </Box>

        {/* Contents */}
        <Box className="flex-1 overflow-y-auto p-4">
          {cartItems.length === 0 ? (
            <Box className="flex flex-col items-center justify-center h-64 text-center">
              <ShoppingBag size={48} className="text-gray-600 mb-4" />
              <Typography variant="subtitle1" className="font-semibold text-gray-400">Your cart is empty</Typography>
              <Typography variant="body2" className="text-gray-500 mb-6 max-w-[250px] mt-1">
                Looks like you haven't added any products to your cart yet.
              </Typography>
              <Button
                variant="contained"
                onClick={() => { onClose(); router.push('/products'); }}
                className="bg-primary hover:bg-primary-dark rounded-full px-6 py-2"
              >
                Start Shopping
              </Button>
            </Box>
          ) : (
            <List className="divide-y divide-dark-border p-0">
              {cartItems.map((item) => (
                <ListItem key={item.id} className="flex gap-4 py-4 px-0 items-start">
                  <Avatar
                    src={item.image ? `${process.env.NEXT_PUBLIC_BACKEND_URL?.replace('/api', '')}${item.image}` : undefined}
                    variant="rounded"
                    sx={{ width: 80, height: 80 }}
                    className="border border-dark-border shrink-0 bg-dark-bg"
                  />
                  <Box className="flex-1 min-w-0">
                    <Typography
                      component={Link}
                      href={`/products/${item.product_slug}?variant=${item.variant_id}`}
                      onClick={onClose}
                      variant="subtitle2"
                      className="font-bold text-white hover:text-primary-light transition-colors block truncate no-underline"
                    >
                      {item.product_name}
                    </Typography>
                    <Typography variant="caption" className="text-gray-400 block mb-1">
                      {item.variant_label || `SKU: ${item.sku}`}
                    </Typography>
                    <Typography variant="body2" className="font-bold text-white">
                      ${parseFloat(item.price).toFixed(2)}
                    </Typography>

                    {/* Quantity Controls */}
                    <Box className="flex items-center gap-2 mt-2">
                      <Box className="flex items-center border border-dark-border rounded-full bg-dark-bg px-1">
                        <IconButton
                          size="small"
                          color="inherit"
                          onClick={() => handleQuantityChange(item.id, item.quantity - 1)}
                          className="p-1 hover:text-white"
                        >
                          <Minus size={14} />
                        </IconButton>
                        <span className="px-2.5 text-sm font-semibold text-white">{item.quantity}</span>
                        <IconButton
                          size="small"
                          color="inherit"
                          onClick={() => handleQuantityChange(item.id, item.quantity + 1)}
                          className="p-1 hover:text-white"
                        >
                          <Plus size={14} />
                        </IconButton>
                      </Box>

                      {/* Remove Button */}
                      <IconButton
                        size="small"
                        color="error"
                        onClick={() => removeItem(item.id)}
                        className="hover:bg-red-500/10 ml-auto"
                      >
                        <Trash2 size={16} />
                      </IconButton>
                    </Box>
                  </Box>
                </ListItem>
              ))}
            </List>
          )}
        </Box>

        {/* Footer */}
        {cartItems.length > 0 && (
          <Box className="p-4 border-t border-dark-border bg-dark-bg/30">
            <Box className="flex justify-between items-center mb-4">
              <Typography variant="subtitle1" className="text-gray-400 font-semibold">Subtotal</Typography>
              <Typography variant="h6" className="text-white font-extrabold">${subtotal.toFixed(2)}</Typography>
            </Box>
            <Divider className="border-dark-border mb-4" />
            <Box className="flex flex-col gap-2">
              <Button
                fullWidth
                variant="contained"
                onClick={handleCheckoutClick}
                disabled={loading}
                className="bg-primary hover:bg-primary-dark text-white rounded-full py-3 font-semibold text-base transition-colors"
              >
                Proceed to Checkout
              </Button>
              <Button
                fullWidth
                variant="text"
                onClick={() => { onClose(); router.push('/cart'); }}
                className="text-gray-400 hover:text-white text-sm"
              >
                View Full Cart
              </Button>
            </Box>
          </Box>
        )}
      </Box>
    </Drawer>
  );
}
