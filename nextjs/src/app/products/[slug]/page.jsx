'use client';

import * as React from 'react';
import { useParams, useSearchParams, useRouter } from 'next/navigation';
import {
  Container,
  Grid,
  Typography,
  Button,
  Box,
  IconButton,
  Divider,
  Paper,
  Alert,
  Skeleton,
} from '@mui/material';
import { ShoppingCart, Heart, ShieldCheck, RefreshCcw, Truck, Minus, Plus } from 'lucide-react';
import API from '../../../services/api';
import useCartStore from '../../../store/useCartStore';
import { getMediaUrl } from '../../../components/product/ProductCard';

function ProductDetailPageContent() {
  const { slug } = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();

  const variantParam = searchParams.get('variant') || '';

  // API states
  const [product, setProduct] = React.useState(null);
  const [selectedVariant, setSelectedVariant] = React.useState(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState(null);

  // Interaction states
  const [quantity, setQuantity] = React.useState(1);
  const [activeImage, setActiveImage] = React.useState('');
  const [selectedOptions, setSelectedOptions] = React.useState({});
  const [adding, setAdding] = React.useState(false);

  const { addItem } = useCartStore();

  // Load product details
  React.useEffect(() => {
    const fetchProductDetails = async () => {
      setLoading(true);
      setError(null);
      try {
        let url = `/products_all/detail/?slug=${slug}`;
        if (variantParam) {
          url += `&variant=${variantParam}`;
        }
        const res = await API.get(url);
        const data = res.data;

        setProduct(data);

        // Find selected variant
        const variants = data.variants || [];
        const selectedId = data.selected_variant_id;
        const currentVar = variants.find((v) => v.id === selectedId) || variants[0];

        setSelectedVariant(currentVar);

        if (currentVar) {
          setActiveImage(currentVar.image || (currentVar.images?.length > 0 ? currentVar.images[0] : ''));
          setSelectedOptions(currentVar.attributes || {});
        }
      } catch (err) {
        console.error('Error fetching PDP details:', err);
        setError(err.response?.data?.detail || 'Product not found.');
      } finally {
        setLoading(false);
      }
    };

    if (slug) {
      fetchProductDetails();
    }
  }, [slug, variantParam]);

  // Unique attribute options list
  const attributeOptions = React.useMemo(() => {
    if (!product?.variants) return {};
    const options = {};
    product.variants.forEach((v) => {
      Object.entries(v.attributes || {}).forEach(([key, val]) => {
        if (!options[key]) {
          options[key] = new Set();
        }
        options[key].add(val);
      });
    });

    // Convert Sets to Arrays
    Object.keys(options).forEach((key) => {
      options[key] = Array.from(options[key]);
    });
    return options;
  }, [product]);

  // Handle option click (updating selected variant)
  const handleOptionClick = (attrName, attrValue) => {
    const newOptions = { ...selectedOptions, [attrName]: attrValue };
    setSelectedOptions(newOptions);

    // Find matching variant
    const matched = product.variants.find((v) => {
      return Object.entries(newOptions).every(([k, val]) => v.attributes[k] === val);
    });

    if (matched) {
      setSelectedVariant(matched);
      setActiveImage(matched.image || (matched.images?.length > 0 ? matched.images[0] : ''));
      router.replace(`/products/${slug}?variant=${matched.id}`);
    } else {
      // Find fallback variant that matches clicked option
      const fallback = product.variants.find((v) => v.attributes[attrName] === attrValue);
      if (fallback) {
        setSelectedVariant(fallback);
        setSelectedOptions(fallback.attributes || {});
        setActiveImage(fallback.image || (fallback.images?.length > 0 ? fallback.images[0] : ''));
        router.replace(`/products/${slug}?variant=${fallback.id}`);
      }
    }
  };

  const handleAddToCart = async () => {
    if (!selectedVariant) return;
    setAdding(true);
    const success = await addItem(selectedVariant.id, quantity);
    setAdding(false);
    if (success) {
      setQuantity(1);
    }
  };

  if (loading) {
    return (
      <Container maxWidth="xl" className="py-12">
        <Grid container spacing={6}>
          <Grid item xs={12} md={6}>
            <Skeleton variant="rectangular" height={400} className="rounded-3xl bg-dark-card mb-4" />
            <Box className="flex gap-2">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} variant="rectangular" width={80} height={80} className="rounded-xl bg-dark-card" />
              ))}
            </Box>
          </Grid>
          <Grid item xs={12} md={6}>
            <Skeleton variant="text" width="40%" height={30} className="bg-dark-card mb-2" />
            <Skeleton variant="text" width="80%" height={50} className="bg-dark-card mb-4" />
            <Skeleton variant="text" width="30%" height={40} className="bg-dark-card mb-6" />
            <Skeleton variant="rectangular" height={150} className="rounded-2xl bg-dark-card" />
          </Grid>
        </Grid>
      </Container>
    );
  }

  if (error || !product) {
    return (
      <Container maxWidth="md" className="py-16">
        <Alert severity="error" className="bg-red-500/10 text-red-400 border border-red-500/20">
          {error || 'Unable to load product detail.'}
        </Alert>
        <Button component={Link} href="/products" variant="contained" className="mt-6 bg-primary rounded-full">
          Back to Shop
        </Button>
      </Container>
    );
  }

  const isOutOfStock = !selectedVariant || selectedVariant.stock <= 0;
  const discountPercent =
    selectedVariant?.compare_price && parseFloat(selectedVariant.compare_price) > parseFloat(selectedVariant.price)
      ? Math.round(
          ((parseFloat(selectedVariant.compare_price) - parseFloat(selectedVariant.price)) /
            parseFloat(selectedVariant.compare_price)) *
            100
        )
      : null;

  return (
    <Container maxWidth="xl" className="py-12">
      <Grid container spacing={6}>
        {/* Left Column: Image Gallery */}
        <Grid item xs={12} md={6}>
          <Box className="sticky top-24">
            <Paper className="overflow-hidden bg-dark-card border border-dark-border rounded-3xl relative pt-[100%]">
              <img
                src={getMediaUrl(activeImage) || '/placeholder-product.png'}
                alt={product.name}
                className="absolute inset-0 w-full h-full object-cover"
              />
            </Paper>

            {/* Thumbnails */}
            {selectedVariant?.images && selectedVariant.images.length > 1 && (
              <Box className="flex gap-3 mt-4 overflow-x-auto pb-2">
                {selectedVariant.images.map((imgUrl, idx) => (
                  <Paper
                    key={idx}
                    onClick={() => setActiveImage(imgUrl)}
                    className={`w-20 h-20 overflow-hidden rounded-2xl border cursor-pointer shrink-0 bg-dark-card transition-all ${
                      activeImage === imgUrl ? 'border-primary shadow-lg scale-105' : 'border-dark-border hover:border-gray-500'
                    }`}
                  >
                    <img src={getMediaUrl(imgUrl)} alt="" className="w-full h-full object-cover" />
                  </Paper>
                ))}
              </Box>
            )}
          </Box>
        </Grid>

        {/* Right Column: Information & Controls */}
        <Grid item xs={12} md={6}>
          <Box className="flex flex-col gap-5">
            <div>
              {product.brand && (
                <Typography variant="subtitle2" className="text-primary-light font-extrabold uppercase tracking-widest text-xs mb-1">
                  {product.brand}
                </Typography>
              )}
              <Typography variant="h4" className="font-extrabold text-white leading-tight mb-2">
                {product.name}
              </Typography>
              <Typography variant="caption" className="text-gray-400 font-medium">
                SKU: {selectedVariant?.sku}
              </Typography>
            </div>

            {/* Price section */}
            {selectedVariant && (
              <Box className="flex items-center gap-4">
                <Typography variant="h4" className="text-white font-extrabold">
                  ${parseFloat(selectedVariant.price).toFixed(2)}
                </Typography>
                {selectedVariant.compare_price && parseFloat(selectedVariant.compare_price) > parseFloat(selectedVariant.price) && (
                  <>
                    <Typography variant="h6" className="text-gray-500 line-through">
                      ${parseFloat(selectedVariant.compare_price).toFixed(2)}
                    </Typography>
                    <Box className="bg-secondary text-dark-bg font-extrabold text-xs px-3 py-1 rounded-full uppercase">
                      Save {discountPercent}%
                    </Box>
                  </>
                )}
              </Box>
            )}

            <Divider className="border-dark-border" />

            {/* Description */}
            <Typography variant="body2" className="text-gray-300 leading-relaxed">
              {product.description || 'No description available for this product.'}
            </Typography>

            <Divider className="border-dark-border" />

            {/* Dynamic Swatches Option Selectors */}
            {Object.entries(attributeOptions).map(([attrName, values]) => (
              <Box key={attrName} className="flex flex-col gap-2">
                <Typography variant="subtitle2" className="text-white font-bold">
                  {attrName}: <span className="text-primary-light font-semibold">{selectedOptions[attrName]}</span>
                </Typography>
                <Box className="flex flex-wrap gap-2">
                  {values.map((val) => {
                    const isSelected = selectedOptions[attrName] === val;
                    return (
                      <Button
                        key={val}
                        onClick={() => handleOptionClick(attrName, val)}
                        variant={isSelected ? 'contained' : 'outlined'}
                        className={`rounded-full px-5 py-1.5 text-xs font-bold transition-all ${
                          isSelected
                            ? 'bg-primary text-white'
                            : 'border-dark-border text-gray-300 hover:border-gray-500 hover:bg-dark-card'
                        }`}
                      >
                        {val}
                      </Button>
                    );
                  })}
                </Box>
              </Box>
            ))}

            {/* Stock status indicator */}
            <Box className="flex items-center gap-2">
              <span className={`w-2.5 h-2.5 rounded-full ${isOutOfStock ? 'bg-red-500' : 'bg-green-500'}`} />
              <Typography variant="body2" className={isOutOfStock ? 'text-red-400 font-semibold' : 'text-green-400 font-semibold'}>
                {isOutOfStock ? 'Out of Stock' : `In Stock (${selectedVariant.stock} available)`}
              </Typography>
            </Box>

            {/* Add to Cart Actions */}
            <Box className="flex flex-col sm:flex-row gap-4 items-stretch mt-4">
              {!isOutOfStock && (
                <Box className="flex items-center border border-dark-border rounded-full bg-dark-card px-2 shrink-0 justify-between min-w-[130px]">
                  <IconButton
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    color="inherit"
                    className="hover:text-white"
                  >
                    <Minus size={16} />
                  </IconButton>
                  <span className="px-4 font-bold text-white text-base">{quantity}</span>
                  <IconButton
                    onClick={() => setQuantity((q) => Math.min(selectedVariant.stock, q + 1))}
                    color="inherit"
                    className="hover:text-white"
                  >
                    <Plus size={16} />
                  </IconButton>
                </Box>
              )}

              <Button
                onClick={handleAddToCart}
                disabled={isOutOfStock || adding}
                variant="contained"
                size="large"
                startIcon={<ShoppingCart size={18} />}
                className={`flex-grow rounded-full py-4 font-extrabold text-base transition-all ${
                  isOutOfStock ? 'bg-gray-800 text-gray-500' : 'bg-primary hover:bg-primary-dark text-white'
                }`}
                sx={{ boxShadow: 'none' }}
              >
                {isOutOfStock ? 'Out of Stock' : adding ? 'Adding to Cart...' : 'Add to Cart'}
              </Button>
            </Box>

            <Divider className="border-dark-border mt-4" />

            {/* Reassurance Info */}
            <Box className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-2">
              <div className="flex items-center gap-2.5 text-xs text-gray-400">
                <Truck size={16} className="text-primary-light" />
                <span>Fast Shipping Available</span>
              </div>
              <div className="flex items-center gap-2.5 text-xs text-gray-400">
                <RefreshCcw size={16} className="text-primary-light" />
                <span>14 Days Return Window</span>
              </div>
              <div className="flex items-center gap-2.5 text-xs text-gray-400">
                <ShieldCheck size={16} className="text-primary-light" />
                <span>COD Payment Allowed</span>
              </div>
            </Box>
          </Box>
        </Grid>
      </Grid>
    </Container>
  );
}

export default function ProductDetailPage() {
  return (
    <React.Suspense fallback={
      <Container maxWidth="xl" className="py-12">
        <Grid container spacing={6}>
          <Grid item xs={12} md={6}>
            <Skeleton variant="rectangular" height={400} className="rounded-3xl bg-dark-card" />
          </Grid>
          <Grid item xs={12} md={6}>
            <Skeleton variant="text" width="60%" height={30} className="bg-dark-card mb-4" />
            <Skeleton variant="rectangular" height={200} className="rounded-2xl bg-dark-card" />
          </Grid>
        </Grid>
      </Container>
    }>
      <ProductDetailPageContent />
    </React.Suspense>
  );
}

