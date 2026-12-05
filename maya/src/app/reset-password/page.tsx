'use client';

import { useState } from 'react';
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
import { Sparkles, ArrowLeft } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function ResetPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const { resetPassword, loading, error } = useAuth();
  const { toast } = useToast();

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = await resetPassword(email);
    if (result.success) {
      setSubmitted(true);
      toast({
        title: "Reset Link Sent",
        description: "Please check your inbox for instructions to reset your password.",
      });
    } else {
      toast({
        variant: "destructive",
        title: "Error Sending Link",
        description: result.error || "Please verify the email address is correct and try again.",
      });
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen">
      <Card className="w-full max-w-sm bg-slate-900/80 border-cyan-400/30 text-white">
        <CardHeader className="text-center">
          <div className="w-16 h-16 bg-gradient-to-br from-cyan-400 to-teal-500 rounded-2xl flex items-center justify-center shadow-lg shadow-cyan-500/50 mx-auto mb-4">
            <Sparkles className="w-8 h-8 text-white" />
          </div>
          <CardTitle className="text-2xl">Reset Password</CardTitle>
          <CardDescription className="text-cyan-300/80">
            {submitted 
              ? "We've sent you a password reset link." 
              : "Enter your email to receive a password reset link."}
          </CardDescription>
        </CardHeader>
        
        {submitted ? (
          <CardContent className="space-y-4 text-center">
            <p className="text-sm text-cyan-200/90 leading-relaxed">
              If an account exists for <strong>{email}</strong>, you will receive an email shortly with link instructions.
            </p>
            <div className="pt-2">
              <Button asChild className="w-full bg-gradient-to-r from-cyan-500 to-teal-600">
                <Link href="/login">
                  <ArrowLeft className="mr-2 h-4 w-4" /> Back to Sign In
                </Link>
              </Button>
            </div>
          </CardContent>
        ) : (
          <form onSubmit={handleReset}>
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
            </CardContent>
            <CardFooter className="flex flex-col gap-4">
              <Button type="submit" className="w-full bg-gradient-to-r from-cyan-500 to-teal-600" disabled={loading}>
                {loading ? 'Sending Link...' : 'Send Reset Link'}
              </Button>
              <p className="text-sm text-cyan-300/80">
                Remember your password?{' '}
                <Link href="/login" className="font-semibold text-cyan-300 hover:text-cyan-200">
                  Sign In
                </Link>
              </p>
            </CardFooter>
          </form>
        )}
      </Card>
    </div>
  );
}
