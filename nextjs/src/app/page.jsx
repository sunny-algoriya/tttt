'use client';

import * as React from 'react';
import Link from 'next/link';
import { Container, Grid, Typography, Button, Box, IconButton, Paper, Skeleton } from '@mui/material';
import { ArrowRight, ChevronLeft, ChevronRight, Percent, Award, ShieldCheck, Truck } from 'lucide-react';
import API from '../services/api';
import ProductCard, { getMediaUrl } from '../components/product/ProductCard';

export default function HomePage() {
  const [heroData, setHeroData] = React.useState({ slides: [], promo_cards: [], promo_banners: [] });
  const [categories, setCategories] = React.useState([]);
  const [featuredProducts, setFeaturedProducts] = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const [currentSlide, setCurrentSlide] = React.useState(0);

  React.useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [heroRes, catRes, prodRes] = await Promise.all([
          API.get('/storefront/hero/'),
          API.get('/categories/?is_active=true'),
          API.get('/products_all/'),
        ]);

        setHeroData(heroRes.data || { slides: [], promo_cards: [], promo_banners: [] });
        const catData = catRes.data?.results || catRes.data || [];
        setCategories(catData.filter((cat) => !cat.parent) || []);
        // Take first 8 products for featured section
        setFeaturedProducts(prodRes.data.slice(0, 8) || []);
      } catch (err) {
        console.error('Error fetching homepage data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // Slide rotation logic
  React.useEffect(() => {
    if (heroData.slides.length <= 1) return;
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % heroData.slides.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [heroData.slides]);

  const handlePrevSlide = () => {
    setCurrentSlide((prev) => (prev - 1 + heroData.slides.length) % heroData.slides.length);
  };

  const handleNextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % heroData.slides.length);
  };

  if (loading) {
    return (
      <Container maxWidth="xl" className="py-12">
        <Skeleton variant="rectangular" height={450} className="rounded-3xl mb-8 bg-dark-card" />
        <Grid container spacing={3} className="mb-12">
          {[1, 2, 3].map((i) => (
            <Grid item xs={12} md={4} key={i}>
              <Skeleton variant="rectangular" height={150} className="rounded-2xl bg-dark-card" />
            </Grid>
          ))}
        </Grid>
        <Skeleton variant="text" width="30%" height={40} className="mb-6 bg-dark-card" />
        <Grid container spacing={3}>
          {[1, 2, 3, 4].map((i) => (
            <Grid item xs={12} sm={6} md={3} key={i}>
              <Skeleton variant="rectangular" height={320} className="rounded-2xl bg-dark-card" />
            </Grid>
          ))}
        </Grid>
      </Container>
    );
  }

  const slide = heroData.slides[currentSlide];

  return (
    <Box className="pb-16">
      {/* Hero Section */}
      <Container maxWidth="xl" className="pt-6">
        <Grid container spacing={3}>
          {/* Main Hero Slider */}
          <Grid item xs={12} lg={heroData.promo_cards.length > 0 ? 8 : 12}>
            {slide ? (
              <Paper
                className="relative overflow-hidden h-[350px] md:h-[480px] rounded-3xl border border-dark-border"
                style={{
                  backgroundImage: `linear-gradient(to right, rgba(11, 15, 25, 0.9) 30%, rgba(11, 15, 25, 0.4) 100%), url(${getMediaUrl(slide.image)})`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                }}
              >
                {/* Content */}
                <Box className="absolute inset-0 flex flex-col justify-center px-8 md:px-16 max-w-xl z-10">
                  {slide.discount_percent && (
                    <Box className="inline-flex items-center gap-1.5 bg-primary/20 border border-primary-light/30 text-primary-light px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider mb-4 w-fit">
                      <Percent size={12} />
                      <span>{slide.discount_percent}% Off Entire Range</span>
                    </Box>
                  )}
                  <Typography variant="h3" className="font-extrabold text-white mb-3 text-3xl md:text-5xl leading-tight">
                    {slide.title}
                  </Typography>
                  <Typography variant="body1" className="text-gray-300 mb-6 text-sm md:text-base leading-relaxed">
                    {slide.description}
                  </Typography>
                  <Button
                    component={Link}
                    href={slide.link_url || '/products'}
                    variant="contained"
                    endIcon={<ArrowRight size={16} />}
                    className="bg-primary hover:bg-primary-dark rounded-full px-8 py-3 w-fit font-bold"
                  >
                    {slide.button_text || 'Shop Now'}
                  </Button>
                </Box>

                {/* Slider Controls */}
                {heroData.slides.length > 1 && (
                  <>
                    <IconButton
                      onClick={handlePrevSlide}
                      className="absolute left-4 top-1/2 -translate-y-1/2 bg-dark-bg/60 hover:bg-primary text-white border border-dark-border/40 p-2 z-20"
                    >
                      <ChevronLeft size={20} />
                    </IconButton>
                    <IconButton
                      onClick={handleNextSlide}
                      className="absolute right-4 top-1/2 -translate-y-1/2 bg-dark-bg/60 hover:bg-primary text-white border border-dark-border/40 p-2 z-20"
                    >
                      <ChevronRight size={20} />
                    </IconButton>
                    {/* Bullet Indicators */}
                    <Box className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2 z-20">
                      {heroData.slides.map((_, index) => (
                        <button
                          key={index}
                          onClick={() => setCurrentSlide(index)}
                          className={`w-2.5 h-2.5 rounded-full transition-all ${
                            currentSlide === index ? 'bg-primary w-6' : 'bg-gray-600'
                          }`}
                        />
                      ))}
                    </Box>
                  </>
                )}
              </Paper>
            ) : (
              <Paper className="flex items-center justify-center h-[350px] md:h-[480px] rounded-3xl border border-dark-border bg-dark-card">
                <Typography className="text-gray-500">Welcome to Sunny storefront</Typography>
              </Paper>
            )}
          </Grid>

          {/* Mini Promo Cards */}
          {heroData.promo_cards.length > 0 && (
            <Grid item xs={12} lg={4} className="flex flex-col gap-3 h-full">
              {heroData.promo_cards.map((card) => (
                <Paper
                  key={card.id}
                  component={Link}
                  href={card.link_url || '/products'}
                  className="flex-1 min-h-[160px] md:min-h-[228px] relative overflow-hidden rounded-3xl border border-dark-border group cursor-pointer no-underline"
                  style={{
                    backgroundImage: `linear-gradient(to right, rgba(11, 15, 25, 0.85) 45%, rgba(11, 15, 25, 0.2) 100%), url(${getMediaUrl(card.image)})`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                  }}
                >
                  <Box className="absolute inset-y-0 left-0 flex flex-col justify-center p-6 max-w-[200px] md:max-w-[240px]">
                    <Typography variant="subtitle2" className="text-primary-light font-bold uppercase tracking-wider text-xs mb-1">
                      {card.subtitle}
                    </Typography>
                    <Typography variant="h6" className="text-white font-extrabold text-lg md:text-xl mb-2 group-hover:text-primary-light transition-colors line-clamp-2">
                      {card.title}
                    </Typography>
                    <Typography variant="body2" className="text-white font-bold text-base">
                      From ${parseFloat(card.price).toFixed(2)}
                    </Typography>
                  </Box>
                </Paper>
              ))}
            </Grid>
          )}
        </Grid>
      </Container>

      {/* Selling Points Bar */}
      <Container maxWidth="xl" className="mt-12">
        <Grid container spacing={3} className="bg-dark-card border border-dark-border py-6 px-4 rounded-3xl text-center">
          <Grid item xs={6} md={3} className="flex flex-col sm:flex-row items-center gap-3 justify-center">
            <Truck className="text-primary" size={24} />
            <div className="text-left">
              <Typography variant="subtitle2" className="text-white font-bold">Free Delivery</Typography>
              <Typography variant="caption" className="text-gray-500">Orders over $100</Typography>
            </div>
          </Grid>
          <Grid item xs={6} md={3} className="flex flex-col sm:flex-row items-center gap-3 justify-center">
            <ShieldCheck className="text-primary" size={24} />
            <div className="text-left">
              <Typography variant="subtitle2" className="text-white font-bold">Secure Checkout</Typography>
              <Typography variant="caption" className="text-gray-500">100% Secure Payments</Typography>
            </div>
          </Grid>
          <Grid item xs={6} md={3} className="flex flex-col sm:flex-row items-center gap-3 justify-center">
            <Award className="text-primary" size={24} />
            <div className="text-left">
              <Typography variant="subtitle2" className="text-white font-bold">Official Warranty</Typography>
              <Typography variant="caption" className="text-gray-500">Genuine items only</Typography>
            </div>
          </Grid>
          <Grid item xs={6} md={3} className="flex flex-col sm:flex-row items-center gap-3 justify-center">
            <Percent className="text-primary" size={24} />
            <div className="text-left">
              <Typography variant="subtitle2" className="text-white font-bold">COD Option Available</Typography>
              <Typography variant="caption" className="text-gray-500">Pay on delivery</Typography>
            </div>
          </Grid>
        </Grid>
      </Container>

      {/* Categories Section */}
      {categories.length > 0 && (
        <Container maxWidth="xl" className="mt-16">
          <Box className="flex justify-between items-center mb-8">
            <Typography variant="h4" className="font-extrabold text-white tracking-tight">
              Shop by Category
            </Typography>
            <Button component={Link} href="/products" endIcon={<ArrowRight size={16} />} className="text-primary-light hover:text-white rounded-full">
              View Shop
            </Button>
          </Box>
          <Grid container spacing={3}>
            {categories.slice(0, 6).map((cat) => (
              <Grid item xs={6} sm={4} md={2} key={cat.id}>
                <Paper
                  component={Link}
                  href={`/products?category=${cat.slug}`}
                  className="flex flex-col items-center justify-center p-6 bg-dark-card border border-dark-border hover:border-primary/50 transition-all rounded-3xl cursor-pointer group no-underline text-center"
                >
                  <Box className="w-16 h-16 rounded-2xl bg-dark-bg flex items-center justify-center mb-4 overflow-hidden border border-dark-border group-hover:border-primary-light transition-all">
                    {cat.image ? (
                      <img src={getMediaUrl(cat.image)} alt={cat.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform" />
                    ) : (
                      <Percent className="text-primary" size={24} />
                    )}
                  </Box>
                  <Typography variant="subtitle2" className="text-white font-bold group-hover:text-primary-light transition-colors line-clamp-1">
                    {cat.name}
                  </Typography>
                </Paper>
              </Grid>
            ))}
          </Grid>
        </Container>
      )}

      {/* Featured Products */}
      {featuredProducts.length > 0 && (
        <Container maxWidth="xl" className="mt-16">
          <Box className="flex justify-between items-center mb-8">
            <Typography variant="h4" className="font-extrabold text-white tracking-tight">
              Featured Arrivals
            </Typography>
            <Button component={Link} href="/products" endIcon={<ArrowRight size={16} />} className="text-primary-light hover:text-white rounded-full">
              Shop All
            </Button>
          </Box>
          <Grid container spacing={3}>
            {featuredProducts.map((prod) => (
              <Grid item xs={12} sm={6} md={4} lg={3} key={prod.id}>
                <ProductCard product={prod} />
              </Grid>
            ))}
          </Grid>
        </Container>
      )}

      {/* Dynamic Promotion Banner */}
      {heroData.promo_banners.length > 0 && (
        <Container maxWidth="xl" className="mt-16">
          {heroData.promo_banners.slice(0, 1).map((banner) => (
            <Paper
              key={banner.id}
              className="relative overflow-hidden rounded-3xl border border-dark-border min-h-[300px] flex items-center p-8 md:p-16"
              style={{
                backgroundImage: `linear-gradient(to right, rgba(11, 15, 25, 0.9) 40%, rgba(11, 15, 25, 0.2) 100%), url(${getMediaUrl(banner.image)})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
              }}
            >
              <Box className="max-w-xl z-10">
                {banner.eyebrow && (
                  <Typography variant="caption" className="text-secondary font-extrabold uppercase tracking-widest text-xs mb-2 block">
                    {banner.eyebrow}
                  </Typography>
                )}
                <Typography variant="h4" className="text-white font-black text-2xl md:text-4xl mb-3 leading-tight">
                  {banner.headline} <span className="text-primary-light">{banner.headline_highlight}</span>
                </Typography>
                <Typography variant="body2" className="text-gray-300 mb-6 leading-relaxed max-w-md">
                  {banner.description}
                </Typography>
                {banner.button_text && (
                  <Button
                    component={Link}
                    href={banner.link_url || '/products'}
                    variant="contained"
                    className="bg-primary hover:bg-primary-dark rounded-full px-6 py-2.5 font-bold"
                  >
                    {banner.button_text}
                  </Button>
                )}
              </Box>
            </Paper>
          ))}
        </Container>
      )}
    </Box>
  );
}
