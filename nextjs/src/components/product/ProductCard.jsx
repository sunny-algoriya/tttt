'use client';

import * as React from 'react';
import Link from 'next/link';
import { Card, CardContent, CardMedia, Typography, Button, Box, IconButton } from '@mui/material';
import { ShoppingCart, Eye } from 'lucide-react';
import useCartStore from '../../store/useCartStore';

export function getMediaUrl(path) {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }
  const baseUrl = process.env.NEXT_PUBLIC_BACKEND_URL?.replace('/api', '') || 'http://localhost:8000';
  return `${baseUrl}${path}`;
}

export default function ProductCard({ product }) {
  const { addItem } = useCartStore();
  const [adding, setAdding] = React.useState(false);

  const handleAddToCart = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    setAdding(true);
    // Add variant to cart
    await addItem(product.id, 1);
    setAdding(false);
  };

  const formattedPrice = parseFloat(product.price).toFixed(2);
  const formattedComparePrice = product.compare_price ? parseFloat(product.compare_price).toFixed(2) : null;

  return (
    <Card className="h-full bg-dark-card border border-dark-border hover:border-primary/50 transition-all duration-300 group flex flex-col rounded-2xl relative overflow-hidden hover:-translate-y-1.5 shadow-lg">
      {/* Compare price / Discount tag */}
      {formattedComparePrice && (
        <Box className="absolute top-3 left-3 z-10 bg-secondary text-dark-bg font-extrabold text-xs px-2.5 py-1 rounded-full uppercase">
          Sale
        </Box>
      )}

      {/* Image container */}
      <Box className="relative pt-[100%] overflow-hidden bg-dark-bg shrink-0">
        <CardMedia
          component="img"
          image={getMediaUrl(product.image) || '/placeholder-product.png'}
          alt={product.product_name}
          className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
        />
        {/* Hover overlay icons */}
        <Box className="absolute inset-0 bg-dark-bg/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex justify-center items-center gap-3">
          <IconButton
            component={Link}
            href={`/products/${product.product_slug}?variant=${product.id}`}
            className="bg-white text-dark-bg hover:bg-primary hover:text-white transition-all shadow-md p-2.5"
          >
            <Eye size={18} />
          </IconButton>
          <IconButton
            onClick={handleAddToCart}
            disabled={adding}
            className="bg-white text-dark-bg hover:bg-primary hover:text-white transition-all shadow-md p-2.5"
          >
            <ShoppingCart size={18} />
          </IconButton>
        </Box>
      </Box>

      {/* Card Details */}
      <CardContent className="p-4 flex-grow flex flex-col justify-between">
        <Box>
          {product.brand && (
            <Typography variant="caption" className="text-primary-light font-bold uppercase tracking-wider text-[10px] mb-1 block">
              {product.brand}
            </Typography>
          )}
          <Typography
            component={Link}
            href={`/products/${product.product_slug}?variant=${product.id}`}
            variant="subtitle1"
            className="font-bold text-white hover:text-primary-light transition-colors no-underline block line-clamp-1 mb-1.5"
          >
            {product.product_name}
          </Typography>
          <Typography variant="caption" className="text-gray-400 block mb-2 line-clamp-2">
            {product.variant_label || product.sku}
          </Typography>
        </Box>

        <Box className="mt-auto">
          {/* Prices */}
          <Box className="flex items-baseline gap-2 mb-3">
            <Typography variant="h6" className="text-white font-extrabold text-lg">
              ${formattedPrice}
            </Typography>
            {formattedComparePrice && (
              <Typography variant="body2" className="text-gray-500 line-through">
                ${formattedComparePrice}
              </Typography>
            )}
          </Box>

          <Button
            fullWidth
            onClick={handleAddToCart}
            disabled={adding}
            variant="contained"
            size="small"
            startIcon={<ShoppingCart size={14} />}
            className="bg-primary/10 border border-primary/20 text-primary-light hover:bg-primary hover:text-white hover:border-transparent transition-all rounded-full py-2 font-bold"
            sx={{ boxShadow: 'none' }}
          >
            {adding ? 'Adding...' : 'Add to Cart'}
          </Button>
        </Box>
      </CardContent>
    </Card>
  );
}
