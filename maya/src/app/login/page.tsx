'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/hooks/use-auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Sparkles, Eye, EyeOff } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const { signIn: login, signInWithApple, loading, error } = useAuth();
  const router = useRouter();
  const { toast } = useToast();

  const handleAppleSignIn = async () => {
    const result = await signInWithApple();
    if (!result.success) {
      toast({
        variant: 'destructive',
        title: 'Apple Sign-In Failed',
        description: result.error || 'Could not start Sign in with Apple.',
      });
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = await login(email, password);
    if (result.success) {
      router.push('/');
    } else {
        toast({
            variant: "destructive",
            title: "Login Failed",
            description: result.error || "Please check your email and password and try again.",
        })
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen">
      <Card className="w-full max-w-sm bg-slate-900/80 border-cyan-400/30 text-white">
        <CardHeader className="text-center">
            <div className="w-16 h-16 bg-gradient-to-br from-cyan-400 to-teal-500 rounded-2xl flex items-center justify-center shadow-lg shadow-cyan-500/50 mx-auto mb-4">
                <Sparkles className="w-8 h-8 text-white" />
            </div>
          <CardTitle className="text-2xl">Welcome Back</CardTitle>
          <CardDescription className="text-cyan-300/80">
            Sign in to continue to your Maya Assistant.
          </CardDescription>
        </CardHeader>
        <form onSubmit={handleLogin}>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="m@example.com"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="bg-slate-800/80 border-cyan-400/30"
              />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">Password</Label>
                <Link href="/reset-password" className="text-xs text-cyan-300 hover:text-cyan-200 hover:underline">
                  Forgot Password?
                </Link>
              </div>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="bg-slate-800/80 border-cyan-400/30 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 flex items-center pr-3 text-cyan-300/80 hover:text-cyan-200"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
            </div>
          </CardContent>
          <CardFooter className="flex flex-col gap-4">
            <Button type="submit" className="w-full bg-gradient-to-r from-cyan-500 to-teal-600" disabled={loading}>
              {loading ? 'Signing In...' : 'Sign In'}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={handleAppleSignIn}
              disabled={loading}
              className="w-full bg-black text-white border-white/25 hover:bg-zinc-900"
            >
               Continue with Apple
            </Button>
            <p className="text-sm text-cyan-300/80">
              Don&apos;t have an account?{' '}
              <Link href="/signup" className="font-semibold text-cyan-300 hover:text-cyan-200">
                Sign Up
              </Link>
            </p>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
