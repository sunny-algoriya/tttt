'use client';

import * as React from 'react';
import Header from './Header';
import Footer from './Footer';
import CartDrawer from './CartDrawer';
import InstallPill from '../pwa/InstallPill';
import { Box } from '@mui/material';

export default function LayoutWrapper({ children }) {
  const [cartOpen, setCartOpen] = React.useState(false);

  return (
    <Box className="flex flex-col min-h-screen bg-dark-bg text-gray-100">
      <Header onCartOpen={() => setCartOpen(true)} />
      <Box component="main" className="flex-grow flex flex-col">
        {children}
      </Box>
      <Footer />
      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
      <InstallPill />
    </Box>
  );
}
