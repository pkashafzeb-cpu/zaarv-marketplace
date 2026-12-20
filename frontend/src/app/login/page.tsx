"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import api from "@/lib/api";
import { useAuthStore } from "@/store/useAuthStore";
import { Lock, Mail, ArrowRight, ShoppingBag, KeyRound, X, CheckCircle2, AlertCircle, Eye, EyeOff } from "lucide-react";
import Link from "next/link";

export default function LoginPage() {
  const [email, setEmail] = useState("admin@zaarv.com");
  const [password, setPassword] = useState("Admin123!");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [slowLoad, setSlowLoad] = useState(false);

  // Password Recovery State
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [recoveryEmail, setRecoveryEmail] = useState("");
  const [recoveryToken, setRecoveryToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [recoveryStep, setRecoveryStep] = useState<"REQUEST" | "RESET" | "SUCCESS">("REQUEST");
  const [recoveryLoading, setRecoveryLoading] = useState(false);
  const [recoveryMessage, setRecoveryMessage] = useState("");
  const [recoveryError, setRecoveryError] = useState("");
  
  const router = useRouter();
  const setAuth = useAuthStore((state) => state.setAuth);

  const [sessionExpiredNotice, setSessionExpiredNotice] = useState(false);
  const [redirectPath, setRedirectPath] = useState("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("expired") === "1") {
        setSessionExpiredNotice(true);
      }
      const red = params.get("redirect");
      if (red && red.startsWith("/") && !red.startsWith("//")) {
        setRedirectPath(red);
      }
    }
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    setSlowLoad(false);

    // Show a "server waking up" hint after 5 seconds (Render free tier cold start)
    const slowTimer = setTimeout(() => setSlowLoad(true), 5000);

    try {
      const res = await api.post("/auth/login", { email, password });
      if (res.data.success) {
        const { user, token } = res.data.data;
        setAuth(user, token);

        // Merge pending guest cart item once if present
        if (user.role === "CUSTOMER" && typeof window !== "undefined") {
          const pendingRaw = localStorage.getItem("zaarve_pending_cart");
          if (pendingRaw) {
            localStorage.removeItem("zaarve_pending_cart");
            try {
              const pending = JSON.parse(pendingRaw);
              if (pending?.productId) {
                await api.post("/cart", {
                  productId: pending.productId,
                  quantity: pending.quantity || 1,
                  ...(pending.variantId ? { variantId: pending.variantId } : {}),
                });
              }
            } catch (mergeErr) {
              console.error("Failed to merge pending guest cart item", mergeErr);
            }
          }
        }
        
        if (redirectPath) {
          router.push(redirectPath);
        } else if (user.role === "ADMIN") {
          router.push("/admin");
        } else if (user.role === "SELLER") {
          router.push("/seller");
        } else {
          router.push("/");
        }
      }
    } catch (err: any) {
      if (err.response?.data?.error) {
        setError(err.response.data.error);
      } else if (err.code === 'ECONNABORTED' || err.message?.toLowerCase().includes('timeout')) {
        setError('The server is starting up (cold start). Please wait 20–30 seconds and try again.');
      } else if (!err.response) {
        setError('Cannot reach the server. Check your internet connection or try again in a moment.');
      } else {
        setError('Login failed. Please check your credentials and try again.');
      }
    } finally {
      clearTimeout(slowTimer);
      setSlowLoad(false);
      setLoading(false);
    }
  };

  const handleRequestRecovery = async (e: React.FormEvent) => {
    e.preventDefault();
    setRecoveryError("");
    setRecoveryMessage("");
    setRecoveryLoading(true);

    try {
      const res = await api.post("/auth/forgot-password", { email: recoveryEmail });
      if (res.data.success) {
        setRecoveryToken(res.data.resetToken || "");
        setRecoveryMessage(res.data.message || "Reset code generated. Enter your new password below.");
        setRecoveryStep("RESET");
      }
    } catch (err: any) {
      setRecoveryError(err.response?.data?.error || "Failed to process recovery request. Please try again.");
    } finally {
      setRecoveryLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setRecoveryError("");
    setRecoveryMessage("");
    setRecoveryLoading(true);

    try {
      const res = await api.post("/auth/reset-password", {
        email: recoveryEmail,
        token: recoveryToken,
        newPassword
      });
      if (res.data.success) {
        setRecoveryStep("SUCCESS");
        setEmail(recoveryEmail);
        setPassword(newPassword);
      }
    } catch (err: any) {
      setRecoveryError(err.response?.data?.error || "Failed to reset password. Please verify the code and try again.");
    } finally {
      setRecoveryLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-white">
      {/* Left side: Brand Image Panel (Desktop / Large Tablet) */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-white border-r border-gray-200 shadow-[2px_0_12px_rgba(0,0,0,0.06)]">
        <img
          src="/login-banner.jpg"
          alt="Welcome to ZAARVE — the next-generation multi-vendor marketplace"
          className="w-full h-full object-cover object-top"
        />
      </div>

      {/* Right side: Modern Login Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center bg-white px-4 py-8 sm:px-8 sm:py-12 md:p-12 lg:p-16 xl:p-24 overflow-y-auto min-h-screen">
        <div className="w-full max-w-md space-y-6 sm:space-y-8 my-auto">
          <div>
            <Link href="/" className="inline-flex items-center gap-2 mb-6 text-2xl font-bold tracking-tight text-gray-900">
              <ShoppingBag className="h-7 w-7 text-green-800" />
              <span>ZAARVE</span>
            </Link>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900">
              Sign in to your account
            </h2>
            <p className="mt-2 text-xs sm:text-sm text-gray-500">
              Don't have an account?{" "}
              <Link href="/register" className="font-semibold text-green-800 hover:text-green-700 transition-colors underline sm:no-underline">
                Register as a seller or customer
              </Link>
            </p>
          </div>

          {sessionExpiredNotice && (
            <div className="p-3.5 bg-amber-50 border border-amber-200 text-amber-900 rounded-sm text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Your previous session has expired. Please sign in again to continue.</span>
            </div>
          )}

          <form className="mt-8 space-y-6" onSubmit={handleLogin}>
            {error && (
              <div className="p-4 text-sm text-red-600 bg-red-50/50 border border-red-100 rounded-sm flex items-center backdrop-blur-sm">
                <div className="w-1.5 h-1.5 bg-red-500 rounded-full mr-2"></div>
                {error}
              </div>
            )}
            
            <div className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Email address
                </label>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none transition-colors group-focus-within:text-green-800">
                    <Mail className="h-5 w-5 text-gray-400 group-focus-within:text-green-800 transition-colors" />
                  </div>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="block w-full pl-11 py-3 border border-gray-200 rounded-sm text-gray-900 bg-gray-50/50 focus:bg-white focus:ring-2 focus:ring-green-800 focus:border-transparent transition-all sm:text-sm"
                    placeholder="you@example.com"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Password
                </label>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none transition-colors group-focus-within:text-green-800">
                    <Lock className="h-5 w-5 text-gray-400 group-focus-within:text-green-800 transition-colors" />
                  </div>
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="block w-full pl-11 pr-11 py-3 border border-gray-200 rounded-sm text-gray-900 bg-gray-50/50 focus:bg-white focus:ring-2 focus:ring-green-800 focus:border-transparent transition-all sm:text-sm"
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-gray-400 hover:text-gray-600 focus:outline-none"
                  >
                    {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <input
                  id="remember-me"
                  name="remember-me"
                  type="checkbox"
                  className="h-4 w-4 text-green-800 focus:ring-green-800 border-gray-300 rounded"
                />
                <label htmlFor="remember-me" className="ml-2 block text-sm text-gray-600">
                  Remember me
                </label>
              </div>

              <div className="text-sm">
                <button
                  type="button"
                  onClick={() => {
                    setRecoveryEmail(email);
                    setRecoveryStep("REQUEST");
                    setRecoveryError("");
                    setRecoveryMessage("");
                    setShowForgotPassword(true);
                  }}
                  className="font-medium text-green-800 hover:text-green-700 hover:underline"
                >
                  Forgot password?
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="group relative w-full flex justify-center py-3 px-4 border border-transparent text-sm font-semibold rounded-sm text-white bg-green-800 hover:bg-green-900 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-800 disabled:opacity-70 disabled:cursor-not-allowed transition-all shadow-sm hover:shadow-md"
            >
              {loading ? (
                slowLoad ? "Server waking up, please wait…" : "Authenticating..."
              ) : (
                <>
                  Sign in
                  <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
                </>
              )}
            </button>

            {/* Quick Test Links */}
            <div className="mt-8 pt-6 border-t border-gray-100">
              <p className="text-xs text-gray-500 mb-3 text-center uppercase tracking-wider font-semibold">Quick Test Accounts</p>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => { setEmail("seller@test.com"); setPassword("Seller123!"); }}
                  className="text-xs py-2 px-3 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors text-gray-600 font-medium"
                >
                  Load Seller
                </button>
                <button
                  type="button"
                  onClick={() => { setEmail("customer@test.com"); setPassword("Customer123!"); }}
                  className="text-xs py-2 px-3 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors text-gray-600 font-medium"
                >
                  Load Customer
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>

      {/* Forgot Password Recovery Modal */}
      {showForgotPassword && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-lg border border-gray-200 shadow-2xl max-w-md w-full p-6 relative">
            <button
              onClick={() => setShowForgotPassword(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-green-50 text-green-800 flex items-center justify-center">
                <KeyRound className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900">Reset Password</h3>
                <p className="text-xs text-gray-500">Recover your ZAARVE account access</p>
              </div>
            </div>

            {recoveryError && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded text-xs text-red-700 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
                <span>{recoveryError}</span>
              </div>
            )}

            {recoveryStep === "REQUEST" && (
              <form onSubmit={handleRequestRecovery} className="space-y-4">
                <p className="text-xs text-gray-600">
                  Enter the email address registered with your account. We will issue a password recovery reset code.
                </p>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Account Email</label>
                  <input
                    type="email"
                    required
                    value={recoveryEmail}
                    onChange={(e) => setRecoveryEmail(e.target.value)}
                    placeholder="e.g. seller@test.com"
                    className="w-full text-xs px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-green-800"
                  />
                </div>
                <div className="flex gap-2 justify-end pt-2">
                  <button
                    type="button"
                    onClick={() => setShowForgotPassword(false)}
                    className="px-3 py-2 text-xs font-medium text-gray-600 hover:bg-gray-100 rounded"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={recoveryLoading}
                    className="px-4 py-2 bg-green-800 text-white text-xs font-bold rounded hover:bg-green-900 disabled:opacity-50 transition-colors"
                  >
                    {recoveryLoading ? "Generating Code..." : "Get Reset Code"}
                  </button>
                </div>
              </form>
            )}

            {recoveryStep === "RESET" && (
              <form onSubmit={handleResetPassword} className="space-y-4">
                {recoveryMessage && (
                  <div className="p-3 bg-green-50 border border-green-200 rounded text-xs text-green-800 flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-green-700 flex-shrink-0 mt-0.5" />
                    <span>{recoveryMessage}</span>
                  </div>
                )}
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Reset Verification Code</label>
                  <input
                    type="text"
                    required
                    value={recoveryToken}
                    onChange={(e) => setRecoveryToken(e.target.value)}
                    className="w-full text-xs font-mono px-3 py-2 border border-gray-300 rounded bg-gray-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-green-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">New Password (min 6 characters)</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter strong new password"
                    className="w-full text-xs px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-green-800"
                  />
                </div>
                <div className="flex gap-2 justify-end pt-2">
                  <button
                    type="button"
                    onClick={() => setRecoveryStep("REQUEST")}
                    className="px-3 py-2 text-xs font-medium text-gray-600 hover:bg-gray-100 rounded"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={recoveryLoading}
                    className="px-4 py-2 bg-green-800 text-white text-xs font-bold rounded hover:bg-green-900 disabled:opacity-50 transition-colors"
                  >
                    {recoveryLoading ? "Updating Password..." : "Set New Password"}
                  </button>
                </div>
              </form>
            )}

            {recoveryStep === "SUCCESS" && (
              <div className="space-y-4 text-center py-4">
                <div className="w-12 h-12 bg-green-100 text-green-800 rounded-full flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="text-base font-bold text-gray-900">Password Updated!</h4>
                  <p className="text-xs text-gray-600 mt-1">
                    Your password has been successfully reset. Your email and new password have been loaded into the sign-in form.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowForgotPassword(false)}
                  className="w-full py-2.5 bg-green-800 text-white text-xs font-bold rounded hover:bg-green-900 transition-colors"
                >
                  Return to Sign In &rarr;
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
