"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import api from "@/lib/api";
import { useAuthStore } from "@/store/useAuthStore";
import { Lock, Mail, ArrowRight, ShoppingBag } from "lucide-react";
import Link from "next/link";

export default function LoginPage() {
  const [email, setEmail] = useState("admin@zaarv.com");
  const [password, setPassword] = useState("Admin123!");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [slowLoad, setSlowLoad] = useState(false);
  
  const router = useRouter();
  const setAuth = useAuthStore((state) => state.setAuth);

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
        
        if (user.role === "ADMIN") router.push("/admin");
        else if (user.role === "SELLER") router.push("/seller");
        else router.push("/");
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
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left side: Premium Branding */}
      <div className="hidden lg:flex lg:w-1/2 relative bg-gray-900 overflow-hidden items-center justify-center">
        {/* Abstract background elements */}
        <div className="absolute top-0 left-0 w-full h-full opacity-50 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-green-800 via-gray-900 to-black"></div>
        <div className="absolute w-96 h-96 bg-green-700 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob"></div>
        <div className="absolute top-1/2 left-1/4 w-96 h-96 bg-green-700 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-2000"></div>
        
        <div className="relative z-10 flex flex-col items-center text-center px-12">
          <div className="inline-flex items-center justify-center p-4 bg-white/10 rounded-sm backdrop-blur-md mb-8 border border-white/20">
            <ShoppingBag className="h-12 w-12 text-green-600" />
          </div>
          <h1 className="text-5xl font-extrabold text-white tracking-tight mb-4">
            Welcome to <span className="text-transparent bg-clip-text bg-gradient-to-r from-green-400 to-green-300">ZAARV</span>
          </h1>
          <p className="text-lg text-gray-300 max-w-md">
            The next-generation multi-vendor marketplace. Sign in to manage your store, track your orders, or oversee the platform.
          </p>
        </div>
      </div>

      {/* Right side: Modern Login Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center bg-white p-8 sm:p-12 lg:p-24">
        <div className="w-full max-w-md space-y-8">
          <div>
            <div className="flex items-center gap-2 lg:hidden mb-8 text-2xl font-bold tracking-tight text-gray-900">
              <ShoppingBag className="h-8 w-8 text-green-800" />
              ZAARV
            </div>
            <h2 className="text-3xl font-bold tracking-tight text-gray-900">
              Sign in to your account
            </h2>
            <p className="mt-2 text-sm text-gray-500">
              Don't have an account?{" "}
              <Link href="/register" className="font-medium text-green-800 hover:text-green-700 transition-colors">
                Register as a seller or customer
              </Link>
            </p>
          </div>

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
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="block w-full pl-11 py-3 border border-gray-200 rounded-sm text-gray-900 bg-gray-50/50 focus:bg-white focus:ring-2 focus:ring-green-800 focus:border-transparent transition-all sm:text-sm"
                    placeholder="••••••••"
                  />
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
                <a href="#" className="font-medium text-green-800 hover:text-green-700">
                  Forgot password?
                </a>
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
    </div>
  );
}
