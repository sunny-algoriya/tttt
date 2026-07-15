'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Container, Paper, Typography, TextField, Button, Box, Divider, Alert } from '@mui/material';
import { User as UserIcon, Mail, Lock, Phone, UserPlus } from 'lucide-react';
import useAuthStore from '../../../store/useAuthStore';

export default function RegisterPage() {
  const router = useRouter();
  const { register, error, loading, isAuthenticated } = useAuthStore();

  const [firstName, setFirstName] = React.useState('');
  const [lastName, setLastName] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [mobileNo, setMobileNo] = React.useState('');

  const [localError, setLocalError] = React.useState('');
  const [success, setSuccess] = React.useState(false);

  // If already authenticated, redirect immediately
  React.useEffect(() => {
    if (isAuthenticated) {
      router.push('/');
    }
  }, [isAuthenticated, router]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalError('');
    setSuccess(false);

    if (!firstName || !lastName || !email || !password) {
      setLocalError('Please fill in all required fields.');
      return;
    }

    const res = await register({
      first_name: firstName,
      last_name: lastName,
      email: email,
      password: password,
      mobile_no: mobileNo || null,
    });

    if (res.success) {
      setSuccess(true);
      // Wait 1.5 seconds and redirect to home page
      setTimeout(() => {
        router.push('/');
      }, 1500);
    }
  };

  return (
    <Container maxWidth="xs" className="py-16">
      <Paper className="p-8 bg-dark-card border border-dark-border rounded-3xl shadow-xl flex flex-col items-center">
        <Typography variant="h5" className="font-extrabold text-white mb-2 text-center">
          Create Account
        </Typography>
        <Typography variant="body2" className="text-gray-400 mb-6 text-center">
          Join us for a premium e-commerce shopping experience.
        </Typography>

        {success && (
          <Alert severity="success" className="bg-green-500/10 text-green-400 border border-green-500/20 mb-6 rounded-2xl w-full">
            Registration successful! Redirecting to login...
          </Alert>
        )}

        {(error || localError) && (
          <Alert severity="error" className="bg-red-500/10 text-red-400 border border-red-500/20 mb-6 rounded-2xl w-full">
            {localError || error}
          </Alert>
        )}

        <form onSubmit={handleSubmit} className="w-full flex flex-col gap-4">
          <Box className="flex gap-2 w-full">
            <TextField
              required
              label="First Name"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              size="small"
              InputProps={{
                startAdornment: <UserIcon size={14} className="text-gray-500 mr-1.5 shrink-0" />,
              }}
            />
            <TextField
              required
              label="Last Name"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              size="small"
              InputProps={{
                startAdornment: <UserIcon size={14} className="text-gray-500 mr-1.5 shrink-0" />,
              }}
            />
          </Box>

          <TextField
            required
            type="email"
            label="Email Address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            size="small"
            InputProps={{
              startAdornment: <Mail size={14} className="text-gray-500 mr-2 shrink-0" />,
            }}
          />

          <TextField
            required
            type="password"
            label="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            size="small"
            InputProps={{
              startAdornment: <Lock size={14} className="text-gray-500 mr-2 shrink-0" />,
            }}
          />

          <TextField
            label="Mobile Number (Optional)"
            value={mobileNo}
            onChange={(e) => setMobileNo(e.target.value)}
            size="small"
            InputProps={{
              startAdornment: <Phone size={14} className="text-gray-500 mr-2 shrink-0" />,
            }}
          />

          <Button
            type="submit"
            fullWidth
            variant="contained"
            disabled={loading || success}
            startIcon={<UserPlus size={18} />}
            className="bg-primary hover:bg-primary-dark py-3 rounded-full text-white font-extrabold text-sm transition-colors mt-4"
            sx={{ boxShadow: 'none' }}
          >
            {loading ? 'Creating Account...' : 'Register'}
          </Button>
        </form>

        <Box className="w-full my-6 flex items-center justify-center gap-3">
          <Divider className="border-dark-border flex-grow" />
        </Box>

        <Typography variant="body2" className="text-gray-400 text-center">
          Already have an account?{' '}
          <Link href="/login" className="text-primary-light hover:text-white no-underline font-bold transition-colors">
            Login Here
          </Link>
        </Typography>
      </Paper>
    </Container>
  );
}
