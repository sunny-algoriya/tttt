'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Container, Paper, Typography, TextField, Button, Box, Divider, Alert } from '@mui/material';
import { GoogleLogin } from '@react-oauth/google';
import { Mail, Lock, LogIn } from 'lucide-react';
import useAuthStore from '../../../store/useAuthStore';

function LoginPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const redirectUrl = searchParams.get('redirect') || '/';
  const { login, googleLogin, error, loading, isAuthenticated } = useAuthStore();

  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [localError, setLocalError] = React.useState('');

  // If already authenticated, redirect immediately
  React.useEffect(() => {
    if (isAuthenticated) {
      router.push(redirectUrl);
    }
  }, [isAuthenticated, router, redirectUrl]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalError('');

    if (!email || !password) {
      setLocalError('Please enter both email and password.');
      return;
    }

    const res = await login(email, password);
    if (res.success) {
      router.push(redirectUrl);
    }
  };

  const handleGoogleSuccess = async (credentialResponse) => {
    setLocalError('');
    if (credentialResponse.credential) {
      const res = await googleLogin(credentialResponse.credential);
      if (res.success) {
        router.push(redirectUrl);
      }
    }
  };

  const handleGoogleFailure = () => {
    setLocalError('Google Sign-In failed. Please try again.');
  };

  return (
    <Container maxWidth="xs" className="py-20">
      <Paper className="p-8 bg-dark-card border border-dark-border rounded-3xl shadow-xl flex flex-col items-center">
        <Typography variant="h5" className="font-extrabold text-white mb-2 text-center">
          Welcome Back
        </Typography>
        <Typography variant="body2" className="text-gray-400 mb-8 text-center">
          Login to manage orders, track deliveries, and more.
        </Typography>

        {(error || localError) && (
          <Alert severity="error" className="bg-red-500/10 text-red-400 border border-red-500/20 mb-6 rounded-2xl w-full">
            {localError || error}
          </Alert>
        )}

        <form onSubmit={handleSubmit} className="w-full flex flex-col gap-4">
          <TextField
            required
            type="email"
            label="Email Address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            InputProps={{
              startAdornment: <Mail size={16} className="text-gray-500 mr-2 shrink-0" />,
            }}
          />

          <TextField
            required
            type="password"
            label="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            InputProps={{
              startAdornment: <Lock size={16} className="text-gray-500 mr-2 shrink-0" />,
            }}
          />

          <Button
            type="submit"
            fullWidth
            variant="contained"
            disabled={loading}
            startIcon={<LogIn size={18} />}
            className="bg-primary hover:bg-primary-dark py-3.5 rounded-full text-white font-extrabold text-sm transition-colors mt-2"
            sx={{ boxShadow: 'none' }}
          >
            {loading ? 'Logging in...' : 'Login with Credentials'}
          </Button>
        </form>

        <Box className="w-full my-6 flex items-center justify-center gap-3">
          <Divider className="border-dark-border flex-grow" />
          <span className="text-xs text-gray-500 font-semibold uppercase tracking-wider shrink-0">Or</span>
          <Divider className="border-dark-border flex-grow" />
        </Box>

        {/* Google Authentication Button */}
        <Box className="w-full flex justify-center mb-6">
          <GoogleLogin
            onSuccess={handleGoogleSuccess}
            onError={handleGoogleFailure}
            theme="filled_dark"
            shape="circle"
            text="signin_with"
            size="large"
            width="100%"
          />
        </Box>

        <Typography variant="body2" className="text-gray-400 text-center">
          Don't have an account?{' '}
          <Link href="/register" className="text-primary-light hover:text-white no-underline font-bold transition-colors">
            Register Here
          </Link>
        </Typography>
      </Paper>
    </Container>
  );
}

export default function LoginPage() {
  return (
    <React.Suspense fallback={
      <Container maxWidth="xs" className="py-20">
        <Paper className="p-8 bg-dark-card border border-dark-border rounded-3xl shadow-xl flex flex-col items-center">
          <Typography className="text-gray-400">Loading auth...</Typography>
        </Paper>
      </Container>
    }>
      <LoginPageContent />
    </React.Suspense>
  );
}

