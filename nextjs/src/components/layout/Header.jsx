'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AppBar,
  Toolbar,
  Typography,
  Button,
  IconButton,
  Badge,
  Menu,
  MenuItem,
  Avatar,
  Box,
  Container,
} from '@mui/material';
import { ShoppingCart, User as UserIcon, Menu as MenuIcon, LogOut, Package, Settings } from 'lucide-react';
import useAuthStore from '../../store/useAuthStore';
import useCartStore from '../../store/useCartStore';
import API from '../../services/api';

export default function Header({ onCartOpen }) {
  const router = useRouter();
  const { user, isAuthenticated, logout } = useAuthStore();
  const { cart, fetchCart } = useCartStore();

  const [categories, setCategories] = React.useState([]);
  const [siteSettings, setSiteSettings] = React.useState(null);
  const [anchorEl, setAnchorEl] = React.useState(null);

  // Load categories and site settings
  React.useEffect(() => {
    API.get('/categories/?is_active=true')
      .then((res) => {
        const catData = res.data?.results || res.data || [];
        const topLevel = catData.filter((cat) => !cat.parent);
        setCategories(topLevel);
      })
      .catch((err) => console.error('Error fetching categories:', err));

    API.get('/site-settings/?is_active=true')
      .then((res) => {
        const settingsData = res.data?.results || res.data || [];
        if (settingsData.length > 0) {
          setSiteSettings(settingsData[0]);
        }
      })
      .catch((err) => console.error('Error fetching site settings:', err));
  }, []);

  // Fetch cart initially
  React.useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  // Handle logout event from interceptor
  React.useEffect(() => {
    const handleLogout = () => logout();
    window.addEventListener('auth_logout', handleLogout);
    return () => window.removeEventListener('auth_logout', handleLogout);
  }, [logout]);

  const handleMenuOpen = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const handleLogoutClick = () => {
    logout();
    handleMenuClose();
    router.push('/');
  };

  const cartItemsCount = cart?.items?.reduce((sum, item) => sum + item.quantity, 0) || 0;

  return (
    <AppBar position="sticky" className="glass border-b border-dark-border" sx={{ boxShadow: 'none' }}>
      <Container maxWidth="xl">
        <Toolbar disableGutters className="flex justify-between items-center h-16">
          {/* Logo */}
          <Link href="/" passHref className="flex items-center gap-2 text-inherit no-underline">
            <Typography
              variant="h6"
              noWrap
              className="font-extrabold text-2xl tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-primary-light via-primary to-secondary"
            >
              {siteSettings?.site_name || 'Sunny'}
            </Typography>
          </Link>

          {/* Navigation Links */}
          <Box className="hidden md:flex items-center gap-6">
            <Link href="/products" passHref className="text-gray-300 hover:text-white no-underline text-sm font-semibold transition-colors">
              Shop All
            </Link>
            {categories.slice(0, 4).map((cat) => (
              <Link
                key={cat.id}
                href={`/products?category=${cat.slug}`}
                passHref
                className="text-gray-300 hover:text-white no-underline text-sm font-semibold transition-colors"
              >
                {cat.name}
              </Link>
            ))}
          </Box>

          {/* Right Side Icons */}
          <Box className="flex items-center gap-2">
            {/* Cart Trigger */}
            <IconButton onClick={onCartOpen} color="inherit" className="hover:bg-dark-card transition-colors">
              <Badge badgeContent={cartItemsCount} color="primary">
                <ShoppingCart size={20} />
              </Badge>
            </IconButton>

            {/* Profile Dropdown */}
            {isAuthenticated ? (
              <>
                <IconButton onClick={handleMenuOpen} color="inherit" className="p-1 ml-1 hover:bg-dark-card transition-colors">
                  <Avatar
                    src={user?.avatar || undefined}
                    sx={{ width: 32, height: 32, bgcolor: 'primary.main' }}
                    className="border border-primary-light"
                  >
                    {!user?.avatar && user?.first_name ? user.first_name[0].toUpperCase() : <UserIcon size={16} />}
                  </Avatar>
                </IconButton>
                <Menu
                  anchorEl={anchorEl}
                  open={Boolean(anchorEl)}
                  onClose={handleMenuClose}
                  slotProps={{
                    paper: {
                      className: 'bg-dark-card border border-dark-border text-gray-200 mt-2 min-w-[200px]',
                    },
                  }}
                  transformOrigin={{ horizontal: 'right', vertical: 'top' }}
                  anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
                >
                  <Box className="px-4 py-2 border-b border-dark-border mb-1">
                    <Typography variant="subtitle2" className="font-bold text-white">
                      {user?.full_name || `${user?.first_name || ''} ${user?.last_name || ''}`}
                    </Typography>
                    <Typography variant="body2" className="text-gray-400 text-xs truncate">
                      {user?.email}
                    </Typography>
                  </Box>
                  <MenuItem onClick={() => { handleMenuClose(); router.push('/orders'); }} className="flex gap-2 items-center hover:bg-primary/10 py-2.5">
                    <Package size={16} />
                    <span>My Orders</span>
                  </MenuItem>
                  <MenuItem onClick={handleLogoutClick} className="flex gap-2 items-center hover:bg-red-500/10 text-red-400 py-2.5">
                    <LogOut size={16} />
                    <span>Logout</span>
                  </MenuItem>
                </Menu>
              </>
            ) : (
              <Button
                component={Link}
                href="/login"
                variant="outlined"
                size="small"
                color="primary"
                startIcon={<UserIcon size={14} />}
                className="ml-2 hover:bg-primary hover:text-white transition-all rounded-full px-4 border-primary/50"
              >
                Login
              </Button>
            )}
          </Box>
        </Toolbar>
      </Container>
    </AppBar>
  );
}
