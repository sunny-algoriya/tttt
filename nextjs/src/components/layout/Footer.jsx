'use client';

import * as React from 'react';
import Link from 'next/link';
import { Container, Grid, Typography, Box, IconButton } from '@mui/material';
import { Mail, Phone, MapPin, Facebook, Instagram, Twitter, Linkedin } from 'lucide-react';
import API from '../../services/api';

export default function Footer() {
  const [footerColumns, setFooterColumns] = React.useState([]);
  const [siteSettings, setSiteSettings] = React.useState(null);

  React.useEffect(() => {
    API.get('/storefront/footer/')
      .then((res) => {
        if (res.data?.columns) {
          setFooterColumns(res.data.columns);
        }
      })
      .catch((err) => console.error('Error fetching footer:', err));

    API.get('/site-settings/?is_active=true')
      .then((res) => {
        const settingsData = res.data?.results || res.data || [];
        if (settingsData.length > 0) {
          setSiteSettings(settingsData[0]);
        }
      })
      .catch((err) => console.error('Error fetching site settings:', err));
  }, []);

  const getLinkHref = (link) => {
    if (link.page?.slug) {
      return `/pages/${link.page.slug}`;
    }
    return link.url || '#';
  };

  return (
    <footer className="bg-[#070b12] border-t border-dark-border text-gray-400 py-12 mt-auto">
      <Container maxWidth="xl">
        <Grid container spacing={4}>
          {/* Brand and contact info */}
          <Grid item xs={12} md={4}>
            <Typography variant="h6" className="text-white font-extrabold mb-4 text-xl tracking-wide">
              {siteSettings?.site_name || 'Sunny'}
            </Typography>
            <Typography variant="body2" className="text-gray-400 mb-6 leading-relaxed max-w-sm">
              Explore our premium collection of products, designed to deliver high performance, style, and unmatched value.
            </Typography>

            <Box className="flex flex-col gap-3">
              {siteSettings?.address && (
                <div className="flex items-start gap-3">
                  <MapPin size={18} className="text-primary mt-0.5 shrink-0" />
                  <Typography variant="body2">{siteSettings.address}</Typography>
                </div>
              )}
              {siteSettings?.phone_number && (
                <div className="flex items-center gap-3">
                  <Phone size={18} className="text-primary shrink-0" />
                  <Typography variant="body2">{siteSettings.phone_number}</Typography>
                </div>
              )}
              {(siteSettings?.contact_email || siteSettings?.enquiry_email) && (
                <div className="flex items-center gap-3">
                  <Mail size={18} className="text-primary shrink-0" />
                  <Typography variant="body2">{siteSettings.contact_email || siteSettings.enquiry_email}</Typography>
                </div>
              )}
            </Box>
          </Grid>

          {/* Dynamic footer columns */}
          {footerColumns.map((col) => (
            <Grid item xs={6} sm={4} md={2} key={col.id}>
              <Typography variant="subtitle1" className="text-white font-bold mb-4 uppercase tracking-wider text-sm">
                {col.title}
              </Typography>
              <Box component="ul" className="list-none p-0 m-0 flex flex-col gap-2.5">
                {col.links?.map((link) => (
                  <li key={link.id}>
                    <Link
                      href={getLinkHref(link)}
                      className="text-gray-400 hover:text-white text-sm no-underline transition-colors duration-200"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </Box>
            </Grid>
          ))}

          {/* Social Icons column if no columns or for spacing */}
          {footerColumns.length < 4 && (
            <Grid item xs={6} sm={4} md={2}>
              <Typography variant="subtitle1" className="text-white font-bold mb-4 uppercase tracking-wider text-sm">
                Follow Us
              </Typography>
              <Box className="flex gap-2">
                {siteSettings?.facebook_url && (
                  <IconButton href={siteSettings.facebook_url} target="_blank" color="inherit" className="hover:bg-primary/20 hover:text-primary transition-all">
                    <Facebook size={18} />
                  </IconButton>
                )}
                {siteSettings?.instagram_url && (
                  <IconButton href={siteSettings.instagram_url} target="_blank" color="inherit" className="hover:bg-primary/20 hover:text-primary transition-all">
                    <Instagram size={18} />
                  </IconButton>
                )}
                {siteSettings?.twitter_url && (
                  <IconButton href={siteSettings.twitter_url} target="_blank" color="inherit" className="hover:bg-primary/20 hover:text-primary transition-all">
                    <Twitter size={18} />
                  </IconButton>
                )}
                {siteSettings?.linkedin_url && (
                  <IconButton href={siteSettings.linkedin_url} target="_blank" color="inherit" className="hover:bg-primary/20 hover:text-primary transition-all">
                    <Linkedin size={18} />
                  </IconButton>
                )}
              </Box>
            </Grid>
          )}
        </Grid>

        <Box className="border-t border-dark-border mt-12 pt-6 text-center flex flex-col sm:flex-row justify-between items-center gap-4">
          <Typography variant="body2" className="text-gray-500 text-sm">
            © {new Date().getFullYear()} {siteSettings?.site_name || 'Sunny'}. All rights reserved.
          </Typography>
          <Box className="flex gap-4">
            <Link href="/pwa-status" className="text-gray-500 hover:text-gray-300 text-xs no-underline">
              PWA Support
            </Link>
            <span className="text-gray-600">|</span>
            <Link href="/privacy" className="text-gray-500 hover:text-gray-300 text-xs no-underline">
              Privacy Policy
            </Link>
          </Box>
        </Box>
      </Container>
    </footer>
  );
}
