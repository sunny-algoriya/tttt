'use client';

import * as React from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import {
  Container,
  Grid,
  Typography,
  Box,
  Paper,
  Slider,
  Checkbox,
  FormControlLabel,
  FormGroup,
  Select,
  MenuItem,
  InputLabel,
  FormControl,
  Button,
  TextField,
  IconButton,
  Divider,
  Drawer,
  Skeleton,
} from '@mui/material';
import { Filter, RotateCcw, Search, Grid as GridIcon, List as ListIcon } from 'lucide-react';
import API from '../../services/api';
import ProductCard from '../../components/product/ProductCard';

function ProductListingPageContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  // Search parameters from URL
  const categoryParam = searchParams.get('category') || '';

  // API states
  const [products, setProducts] = React.useState([]);
  const [filterData, setFilterData] = React.useState(null);
  const [loadingProducts, setLoadingProducts] = React.useState(true);
  const [loadingFilters, setLoadingFilters] = React.useState(true);

  // User filter states
  const [selectedCategory, setSelectedCategory] = React.useState(categoryParam);
  const [priceRange, setPriceRange] = React.useState([0, 1000]);
  const [maxPriceLimit, setMaxPriceLimit] = React.useState(1000);
  const [selectedAttributes, setSelectedAttributes] = React.useState({});
  const [sortBy, setSortBy] = React.useState('');
  const [searchQuery, setSearchQuery] = React.useState('');
  const [mobileFilterOpen, setMobileFilterOpen] = React.useState(false);

  // Sync category param change
  React.useEffect(() => {
    setSelectedCategory(categoryParam);
  }, [categoryParam]);

  // Fetch filter metadata (categories, price stats, attributes)
  React.useEffect(() => {
    const fetchFilters = async () => {
      setLoadingFilters(true);
      try {
        // Build query string matching active filters
        let queryStr = selectedCategory ? `?category=${selectedCategory}` : '';
        const res = await API.get(`/products_all/filters/${queryStr}`);
        setFilterData(res.data);
        if (res.data?.price) {
          const max = Math.ceil(res.data.price.max) || 1000;
          setMaxPriceLimit(max);
          setPriceRange([Math.floor(res.data.price.min) || 0, max]);
        }
      } catch (err) {
        console.error('Error fetching filter options:', err);
      } finally {
        setLoadingFilters(false);
      }
    };
    fetchFilters();
  }, [selectedCategory]);

  // Fetch products matching filters
  const fetchProducts = React.useCallback(async () => {
    setLoadingProducts(true);
    try {
      const params = new URLSearchParams();
      if (selectedCategory) params.append('category', selectedCategory);
      if (priceRange[0] > 0) params.append('min_price', priceRange[0].toString());
      if (priceRange[1] < maxPriceLimit) params.append('max_price', priceRange[1].toString());
      if (sortBy) params.append('sort', sortBy);

      // Append custom attributes matching "attr_<slug>=value" format
      Object.entries(selectedAttributes).forEach(([attrSlug, values]) => {
        values.forEach((val) => {
          params.append(`attr_${attrSlug}`, val);
        });
      });

      const res = await API.get(`/products_all/?${params.toString()}`);
      setProducts(res.data || []);
    } catch (err) {
      console.error('Error fetching products:', err);
    } finally {
      setLoadingProducts(false);
    }
  }, [selectedCategory, priceRange, maxPriceLimit, sortBy, selectedAttributes]);

  React.useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  // Handle attribute selection
  const handleAttributeChange = (attrSlug, val, checked) => {
    setSelectedAttributes((prev) => {
      const existing = prev[attrSlug] || [];
      const updated = checked
        ? [...existing, val]
        : existing.filter((item) => item !== val);

      const copy = { ...prev };
      if (updated.length === 0) {
        delete copy[attrSlug];
      } else {
        copy[attrSlug] = updated;
      }
      return copy;
    });
  };

  // Reset all filters
  const handleResetFilters = () => {
    setSelectedCategory('');
    setPriceRange([0, maxPriceLimit]);
    setSelectedAttributes({});
    setSortBy('');
    setSearchQuery('');
    router.push('/products');
  };

  // Local client-side search filtering
  const filteredProducts = React.useMemo(() => {
    if (!searchQuery) return products;
    const q = searchQuery.toLowerCase();
    return products.filter(
      (p) =>
        p.product_name.toLowerCase().includes(q) ||
        p.brand?.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q)
    );
  }, [products, searchQuery]);

  // Draw loading placeholders for filters
  const renderFilterSkeletons = () => (
    <Box className="flex flex-col gap-6">
      <Skeleton variant="text" width="60%" height={30} className="bg-dark-card" />
      <Skeleton variant="rectangular" height={120} className="rounded-2xl bg-dark-card" />
      <Skeleton variant="text" width="40%" height={30} className="bg-dark-card" />
      <Skeleton variant="rectangular" height={150} className="rounded-2xl bg-dark-card" />
    </Box>
  );

  // Main Filter Content
  const renderFiltersContent = () => (
    <Box className="flex flex-col gap-6">
      <Box className="flex justify-between items-center">
        <Typography variant="h6" className="font-extrabold text-white">Filters</Typography>
        <Button
          size="small"
          onClick={handleResetFilters}
          startIcon={<RotateCcw size={14} />}
          className="text-primary-light hover:text-white normal-case font-bold"
        >
          Reset
        </Button>
      </Box>

      <Divider className="border-dark-border" />

      {/* Category Selection */}
      <Box>
        <Typography variant="subtitle2" className="text-white font-bold mb-3">Categories</Typography>
        <Box className="flex flex-col gap-2">
          <Button
            onClick={() => { setSelectedCategory(''); router.push('/products'); }}
            variant="text"
            className={`justify-start normal-case text-sm px-2 py-1 rounded-lg ${
              !selectedCategory ? 'bg-primary/20 text-primary-light font-bold' : 'text-gray-400 hover:text-white'
            }`}
          >
            All Products
          </Button>
          {filterData?.categories?.map((cat) => (
            <Button
              key={cat.id}
              onClick={() => { setSelectedCategory(cat.slug); router.push(`/products?category=${cat.slug}`); }}
              variant="text"
              className={`justify-start normal-case text-sm px-2 py-1 rounded-lg ${
                selectedCategory === cat.slug ? 'bg-primary/20 text-primary-light font-bold' : 'text-gray-400 hover:text-white'
              }`}
            >
              <span className="truncate flex-grow text-left">{cat.name}</span>
              <span className="text-xs bg-dark-bg px-2 py-0.5 rounded-full border border-dark-border group-hover:bg-primary/10">
                {cat.product_count}
              </span>
            </Button>
          ))}
        </Box>
      </Box>

      {/* Price Slider */}
      <Box className="px-1">
        <Typography variant="subtitle2" className="text-white font-bold mb-4">Price Range</Typography>
        <Slider
          value={priceRange}
          onChange={(e, newVal) => setPriceRange(newVal)}
          valueLabelDisplay="auto"
          min={0}
          max={maxPriceLimit}
          color="primary"
          valueLabelFormat={(val) => `$${val}`}
        />
        <Box className="flex justify-between mt-2">
          <Typography variant="caption" className="text-gray-400 font-semibold">${priceRange[0]}</Typography>
          <Typography variant="caption" className="text-gray-400 font-semibold">${priceRange[1]}</Typography>
        </Box>
      </Box>

      {/* Attribute Filters */}
      {filterData?.attributes?.map((attr) => (
        <Box key={attr.id}>
          <Typography variant="subtitle2" className="text-white font-bold mb-3">{attr.name}</Typography>
          <FormGroup className="max-h-[200px] overflow-y-auto pr-1">
            {attr.values?.map((val) => {
              const isChecked = selectedAttributes[attr.slug]?.includes(val.value) || false;
              return (
                <FormControlLabel
                  key={val.id}
                  control={
                    <Checkbox
                      checked={isChecked}
                      onChange={(e) => handleAttributeChange(attr.slug, val.value, e.target.checked)}
                      size="small"
                      sx={{ color: 'text.secondary', '&.Mui-checked': { color: 'primary.main' } }}
                    />
                  }
                  label={
                    <div className="flex justify-between items-center w-full text-sm">
                      <span className="text-gray-300">{val.value}</span>
                      <span className="text-xs text-gray-500 ml-2">({val.product_count})</span>
                    </div>
                  }
                  className="mb-1"
                />
              );
            })}
          </FormGroup>
        </Box>
      ))}
    </Box>
  );

  return (
    <Container maxWidth="xl" className="py-8">
      {/* Search and Sort Toolbar */}
      <Paper className="p-4 bg-dark-card border border-dark-border rounded-2xl mb-8 flex flex-col md:flex-row justify-between items-center gap-4 shadow-md">
        <div className="relative w-full md:max-w-md">
          <TextField
            fullWidth
            placeholder="Search by product name, brand or SKU..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            size="small"
            InputProps={{
              startAdornment: <Search size={18} className="text-gray-500 mr-2 shrink-0" />,
              className: 'bg-dark-bg text-gray-200 border-dark-border rounded-full',
            }}
          />
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto justify-end">
          {/* Sorting */}
          <FormControl size="small" className="min-w-[160px] bg-dark-bg rounded-lg">
            <InputLabel className="text-gray-400">Sort By</InputLabel>
            <Select
              value={sortBy}
              label="Sort By"
              onChange={(e) => setSortBy(e.target.value)}
              className="text-gray-200"
              sx={{ '.MuiOutlinedInput-notchedOutline': { borderColor: 'var(--border-color)' } }}
            >
              <MenuItem value="">Newest Arrivals</MenuItem>
              <MenuItem value="price_asc">Price: Low to High</MenuItem>
              <MenuItem value="price_desc">Price: High to Low</MenuItem>
              <MenuItem value="name">Product Name (A-Z)</MenuItem>
            </Select>
          </FormControl>

          {/* Mobile Filter Button */}
          <Button
            onClick={() => setMobileFilterOpen(true)}
            variant="outlined"
            className="md:hidden border-dark-border text-gray-300 rounded-lg hover:bg-dark-bg/50"
            startIcon={<Filter size={16} />}
          >
            Filters
          </Button>
        </div>
      </Paper>

      {/* Main Grid */}
      <Grid container spacing={4}>
        {/* Sidebar Filters - Desktop */}
        <Grid item xs={12} md={3} className="hidden md:block">
          <Paper className="p-6 bg-dark-card border border-dark-border rounded-3xl sticky top-24 max-h-[85vh] overflow-y-auto">
            {loadingFilters ? renderFilterSkeletons() : renderFiltersContent()}
          </Paper>
        </Grid>

        {/* Product Cards List */}
        <Grid item xs={12} md={9}>
          {loadingProducts ? (
            <Grid container spacing={3}>
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <Grid item xs={12} sm={6} lg={4} key={i}>
                  <Skeleton variant="rectangular" height={340} className="rounded-3xl bg-dark-card" />
                </Grid>
              ))}
            </Grid>
          ) : filteredProducts.length === 0 ? (
            <Box className="flex flex-col items-center justify-center py-20 text-center bg-dark-card border border-dark-border rounded-3xl">
              <Typography variant="h6" className="text-gray-400 mb-2">No products found</Typography>
              <Typography variant="body2" className="text-gray-500 mb-6 max-w-sm">
                Try adjusting your filters or search keywords to find what you are looking for.
              </Typography>
              <Button
                variant="outlined"
                color="primary"
                onClick={handleResetFilters}
                className="rounded-full px-6 py-2 border-primary/50"
              >
                Clear All Filters
              </Button>
            </Box>
          ) : (
            <Grid container spacing={3}>
              {filteredProducts.map((prod) => (
                <Grid item xs={12} sm={6} lg={4} key={prod.id}>
                  <ProductCard product={prod} />
                </Grid>
              ))}
            </Grid>
          )}
        </Grid>
      </Grid>

      {/* Mobile Filters Drawer */}
      <Drawer
        anchor="left"
        open={mobileFilterOpen}
        onClose={() => setMobileFilterOpen(false)}
        slotProps={{
          paper: {
            className: 'bg-dark-card text-gray-200 w-80 p-6 border-r border-dark-border',
          },
        }}
      >
        <Box className="flex justify-between items-center mb-6">
          <Typography variant="h6" className="font-extrabold text-white">Filters</Typography>
          <IconButton onClick={() => setMobileFilterOpen(false)} color="inherit">
            <RotateCcw size={18} onClick={handleResetFilters} />
          </IconButton>
        </Box>
        {loadingFilters ? renderFilterSkeletons() : renderFiltersContent()}
      </Drawer>
    </Container>
  );
}

export default function ProductListingPage() {
  return (
    <React.Suspense fallback={
      <Container maxWidth="xl" className="py-12">
        <Skeleton variant="rectangular" height={100} className="rounded-3xl bg-dark-card" />
      </Container>
    }>
      <ProductListingPageContent />
    </React.Suspense>
  );
}

