"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import api from "@/lib/api";
import { useAuthStore } from "@/store/useAuthStore";
import { 
  ShoppingCart, 
  Star, 
  Truck, 
  ShieldCheck, 
  ArrowLeft, 
  Package, 
  Tag, 
  Award, 
  RotateCcw, 
  Heart,
  BadgeCheck,
  PackageCheck,
  Lock,
  Store
} from "lucide-react";
import Link from "next/link";
import ReviewSection from "@/components/ReviewSection";

const CONDITION_LABELS: Record<string, { label: string; color: string }> = {
  NEW:           { label: "New",               color: "bg-green-100 text-green-800" },
  OPEN_BOX:      { label: "Open Box",           color: "bg-blue-100 text-blue-800" },
  USED_LIKE_NEW: { label: "Used – Like New",    color: "bg-sky-100 text-sky-800" },
  USED_GOOD:     { label: "Used – Good",        color: "bg-yellow-100 text-yellow-800" },
  USED_FAIR:     { label: "Used – Fair",        color: "bg-orange-100 text-orange-800" },
  REFURBISHED:   { label: "Refurbished",        color: "bg-purple-100 text-purple-800" },
  FOR_PARTS:     { label: "For Parts / Not Working", color: "bg-red-100 text-red-700" },
};

export default function ProductDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const { isAuthenticated, logout } = useAuthStore();

  const [product, setProduct] = useState<any>(null);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [addingToCart, setAddingToCart] = useState(false);
  const [cartSuccess, setCartSuccess] = useState(false);
  const [inWishlist, setInWishlist] = useState(false);
  const [wishlistLoading, setWishlistLoading] = useState(false);

  // Variant selection
  const [selectedVariant, setSelectedVariant] = useState<any>(null);

  useEffect(() => {
    const fetchProduct = async () => {
      try {
        const res = await api.get(`/catalog/products/${id}`);
        if (res.data.success) {
          const p = res.data.data;
          setProduct(p);
          // Pre-select first active variant if product has variants
          if (p.hasVariants && p.variants?.length > 0) {
            const firstActive = p.variants.find((v: any) => v.isActive !== false);
            if (firstActive) setSelectedVariant(firstActive);
          }
        }
      } catch (err) {
        console.error("Failed to load product", err);
      } finally {
        setLoading(false);
      }
    };
    if (id) {
      fetchProduct();
      if (isAuthenticated) {
        checkWishlist();
      }
    }
  }, [id, isAuthenticated]);

  const checkWishlist = async () => {
    try {
      const res = await api.get(`/wishlist/check/${id}`);
      if (res.data.success) {
        setInWishlist(res.data.inWishlist);
      }
    } catch (err: any) {
      if (err.response?.status === 401) {
        logout();
      }
    }
  };

  const handleToggleWishlist = async () => {
    if (!isAuthenticated) {
      router.push(`/login?redirect=/product/${id}`);
      return;
    }
    setWishlistLoading(true);
    try {
      if (inWishlist) {
        await api.delete(`/wishlist/${id}`);
        setInWishlist(false);
      } else {
        await api.post('/wishlist/add', { productId: id });
        setInWishlist(true);
      }
    } catch (err: any) {
      if (err.response?.status === 401) {
        logout();
        router.push(`/login?redirect=/product/${id}&expired=1`);
        return;
      }
      alert(err.response?.data?.error || "Wishlist action failed");
    } finally {
      setWishlistLoading(false);
    }
  };

  const handleAddToCart = async () => {
    if (!isAuthenticated) {
      if (typeof window !== "undefined") {
        localStorage.setItem(
          "zaarve_pending_cart",
          JSON.stringify({
            productId: id,
            variantId: selectedVariant?.id || null,
            quantity: 1,
          })
        );
      }
      router.push(`/login?redirect=/cart`);
      return;
    }

    setAddingToCart(true);
    try {
      const payload: any = { productId: id, quantity: 1 };
      if (selectedVariant) payload.variantId = selectedVariant.id;

      const res = await api.post('/cart/add', payload);
      if (res.data.success) {
        setCartSuccess(true);
        setTimeout(() => setCartSuccess(false), 3000);
      }
    } catch (err: any) {
      if (err.response?.status === 401) {
        logout();
        router.push(`/login?redirect=/product/${id}&expired=1`);
        return;
      }
      if (err?.response?.status === 403) {
        alert("Only customers can add items to cart. Please log in with a customer account.");
      } else {
        alert(err.response?.data?.error || "Failed to add to cart");
      }
    } finally {
      setAddingToCart(false);
    }
  };

  // Determine displayed price & stock (variant overrides base)
  const displayPrice = selectedVariant
    ? selectedVariant.priceCents
    : product?.priceCents;
  const displayStock = selectedVariant
    ? selectedVariant.stock
    : product?.stock;
  const originalPrice = product?.originalPriceCents;

  const imageBase = process.env.NEXT_PUBLIC_BACKEND_URL || 'https://zaarv-marketplace.onrender.com';

  const getDeliveryETA = () => {
    const now = new Date();
    const minDate = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    const maxDate = new Date(now.getTime() + 12 * 24 * 60 * 60 * 1000);
    const opts: Intl.DateTimeFormatOptions = { weekday: 'short', month: 'short', day: 'numeric' };
    return `${minDate.toLocaleDateString('en-US', opts)} – ${maxDate.toLocaleDateString('en-US', opts)}`;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-800"></div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center">
        <h1 className="text-2xl font-bold text-gray-900 mb-4">Product Not Found</h1>
        <Link href="/" className="text-green-800 hover:underline">Return to Storefront</Link>
      </div>
    );
  }

  const conditionInfo = product.condition ? CONDITION_LABELS[product.condition] : null;

  return (
    <div className="min-h-screen bg-gray-50 py-4 sm:py-8 lg:py-12">
      <div className="max-w-7xl 2xl:max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8">

        <Link href="/" className="inline-flex items-center text-xs sm:text-sm font-medium text-gray-500 hover:text-gray-900 mb-4 sm:mb-6 transition-colors">
          <ArrowLeft className="w-4 h-4 mr-2" /> Back to Catalog
        </Link>

        <div className="bg-white rounded-sm shadow-sm border border-gray-100 overflow-hidden flex flex-col lg:flex-row">

          {/* ── Image Gallery ── */}
          <div className="lg:w-1/2 p-4 sm:p-6 lg:p-8 flex flex-col items-center justify-between border-b lg:border-b-0 lg:border-r border-gray-100 bg-white">
            {/* Main Stage (1:1 fixed-ratio) */}
            <div className="w-full max-w-[480px] aspect-square bg-[#f8f8f8] rounded border border-gray-200 relative flex items-center justify-center overflow-hidden p-3 sm:p-4 group">
              {product.images && product.images.length > 0 ? (
                <img
                  src={(() => {
                    const url = product.images[activeImageIndex] || product.images[0];
                    return url.startsWith('http') ? url : `${imageBase}${url}`;
                  })()}
                  alt={product.title}
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&auto=format&fit=crop&q=70";
                  }}
                  className="max-h-full max-w-full object-contain transition-transform duration-300 group-hover:scale-105"
                />
              ) : (
                <Package className="w-24 h-24 text-gray-300" />
              )}
              {/* Condition badge overlay */}
              {conditionInfo && (
                <span className={`absolute top-3 left-3 px-2 py-1 rounded text-xs font-semibold ${conditionInfo.color}`}>
                  {conditionInfo.label}
                </span>
              )}
            </div>

            {/* Thumbnail Row */}
            {product.images && product.images.length > 1 && (
              <div className="w-full max-w-[480px] flex items-center gap-2 sm:gap-3 mt-3 sm:mt-4 overflow-x-auto pb-2 no-scrollbar">
                {product.images.map((img: string, idx: number) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveImageIndex(idx)}
                    onMouseEnter={() => setActiveImageIndex(idx)}
                    className={`relative w-14 h-14 sm:w-20 sm:h-20 flex-shrink-0 aspect-square rounded border-2 overflow-hidden bg-[#fafafa] flex items-center justify-center p-1 transition-all ${
                      activeImageIndex === idx
                        ? 'border-green-800 shadow-sm ring-1 ring-green-800'
                        : 'border-gray-200 hover:border-gray-400 opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={img.startsWith('http') ? img : `${imageBase}${img}`}
                      alt={`${product.title} thumbnail ${idx + 1}`}
                      className="max-h-full max-w-full object-contain"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* ── Product Details ── */}
          <div className="lg:w-1/2 p-4 sm:p-6 lg:p-10 flex flex-col">

            {/* Badges row */}
            <div className="flex flex-wrap items-center gap-2 mb-4">
              {conditionInfo && (
                <span className={`inline-flex items-center px-2.5 py-1 rounded text-xs font-semibold ${conditionInfo.color}`}>
                  <Award className="w-3.5 h-3.5 mr-1" />
                  {conditionInfo.label}
                </span>
              )}
              {product.brand && (
                <span className="inline-flex items-center px-2.5 py-1 rounded text-xs font-semibold bg-gray-100 text-gray-700">
                  <Tag className="w-3.5 h-3.5 mr-1" />
                  {product.brand}
                </span>
              )}
              {product.category?.name && (
                <span className="text-xs text-gray-400">{product.category.name}</span>
              )}
            </div>

            {/* Rating */}
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="flex text-amber-400">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      className={`w-4 h-4 ${
                        product.averageRating && i < Math.round(product.averageRating)
                          ? "fill-current"
                          : "text-gray-200"
                      }`}
                    />
                  ))}
                </div>
                <span className="text-sm font-medium text-gray-600">
                  {product.averageRating > 0 ? product.averageRating.toFixed(1) : "No reviews yet"}{" "}
                  ({product.reviewCount || 0} reviews)
                </span>
              </div>

              {/* Wishlist Button */}
              <button
                onClick={handleToggleWishlist}
                disabled={wishlistLoading}
                className="p-2 rounded-full border border-gray-200 hover:border-red-300 text-gray-400 hover:text-red-500 transition-colors"
                title={inWishlist ? "Remove from Wishlist" : "Save to Wishlist"}
              >
                <Heart className={`w-5 h-5 ${inWishlist ? "fill-red-500 text-red-500" : ""}`} />
              </button>
            </div>

            {/* Title */}
            <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight mb-2">
              {product.title}
            </h1>
            <div className="flex flex-wrap items-center gap-2 text-sm text-gray-500 mb-6">
              <span>Sold by</span>
              <Link href={`/store/${product.sellerId}`} className="text-green-800 font-bold hover:underline flex items-center gap-1">
                <Store className="w-4 h-4 text-gray-400" />
                {product.seller?.store?.name || 'Independent Maker'}
              </Link>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200/80 px-2 py-0.5 rounded-full shadow-2xs">
                <BadgeCheck className="w-3.5 h-3.5 text-emerald-600 fill-emerald-100" />
                KYC Verified Seller
              </span>
            </div>

            {/* Price */}
            <div className="flex items-baseline gap-3 mb-6">
              <span className="text-4xl font-black text-green-800">
                ${(displayPrice / 100).toFixed(2)}
              </span>
              {originalPrice && originalPrice > displayPrice && (
                <>
                  <span className="text-lg text-gray-400 line-through">
                    ${(originalPrice / 100).toFixed(2)}
                  </span>
                  <span className="text-sm font-bold text-red-600 bg-red-50 px-2 py-0.5 rounded">
                    {Math.round((1 - displayPrice / originalPrice) * 100)}% OFF
                  </span>
                </>
              )}
            </div>

            {/* ── Variant Selector ── */}
            {product.hasVariants && product.variants?.length > 0 && (
              <div className="mb-6">
                <p className="text-sm font-semibold text-gray-700 mb-2">Select Option</p>
                <div className="flex flex-wrap gap-2">
                  {product.variants
                    .filter((v: any) => v.isActive !== false)
                    .map((variant: any) => {
                      const opts = typeof variant.options === 'string'
                        ? JSON.parse(variant.options)
                        : variant.options;
                      const label = opts
                        ? Object.values(opts).join(' / ')
                        : variant.sku || `Option ${variant.id.slice(-4)}`;
                      const isSelected = selectedVariant?.id === variant.id;
                      const outOfStock = variant.stock === 0;

                      return (
                        <button
                          key={variant.id}
                          onClick={() => !outOfStock && setSelectedVariant(variant)}
                          disabled={outOfStock}
                          className={`px-4 py-2 rounded-sm border text-sm font-medium transition-all ${
                            isSelected
                              ? 'border-green-800 bg-green-50 text-green-900 ring-1 ring-green-800'
                              : outOfStock
                              ? 'border-gray-200 bg-gray-50 text-gray-300 cursor-not-allowed line-through'
                              : 'border-gray-200 text-gray-700 hover:border-green-700 hover:bg-green-50'
                          }`}
                        >
                          {label}
                          {outOfStock && <span className="ml-1 text-xs">(out)</span>}
                        </button>
                      );
                    })}
                </div>
                {selectedVariant && (
                  <p className="text-xs text-gray-500 mt-2">
                    SKU: {selectedVariant.sku || "N/A"} &middot; {selectedVariant.stock} in stock
                  </p>
                )}
              </div>
            )}

            {/* Description */}
            {product.description && (
              <p className="text-gray-600 leading-relaxed mb-6">
                {product.description}
              </p>
            )}

            {/* Cross-Border Pakistan-to-US / Global Logistics & Delivery ETA Card */}
            <div className="bg-gray-50/80 border border-gray-200 rounded-sm p-4 mb-6 space-y-3">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-green-100 text-green-800 flex items-center justify-center shrink-0 mt-0.5">
                  <Truck className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <p className="text-xs font-bold text-gray-900">Estimated Delivery: {getDeliveryETA()}</p>
                    <span className="text-[10px] font-bold text-green-800 bg-green-100/60 px-2 py-0.5 rounded">Free Tracked</span>
                  </div>
                  <p className="text-[11px] text-gray-500 mt-0.5">
                    Ships directly from artisan workshop in Pakistan via Tracked International Priority (7–12 business days).
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2.5 border-t border-gray-200/60 text-[11px]">
                <div className="flex items-center gap-1.5 text-gray-600">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>Escrow Hold: Seller paid on delivery</span>
                </div>
                <div className="flex items-center gap-1.5 text-gray-600">
                  <RotateCcw className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  <span>14-day dispute & return window</span>
                </div>
              </div>
            </div>

            {/* Trust Badges */}
            <div className="grid grid-cols-2 gap-3 mb-8">
              <div className="flex items-center text-gray-700 bg-[#fbfbfa] p-3 rounded-lg border border-gray-200 shadow-2xs">
                <PackageCheck className="w-5 h-5 mr-2.5 text-blue-600 shrink-0" />
                <div>
                  <p className="text-xs font-bold text-gray-900">Tracked Priority</p>
                  <p className="text-[10px] text-gray-500">Live courier checkpoints</p>
                </div>
              </div>
              <div className="flex items-center text-gray-700 bg-[#fbfbfa] p-3 rounded-lg border border-gray-200 shadow-2xs">
                <ShieldCheck className="w-5 h-5 mr-2.5 text-emerald-600 shrink-0" />
                <div>
                  <p className="text-xs font-bold text-gray-900 flex items-center gap-1">
                    Escrow Protection
                    <BadgeCheck className="w-3 h-3 text-emerald-600 fill-emerald-100" />
                  </p>
                  <p className="text-[10px] text-gray-500">Zero-risk release</p>
                </div>
              </div>
              <div className="flex items-center text-gray-700 bg-[#fbfbfa] p-3 rounded-lg border border-gray-200 shadow-2xs">
                <Lock className="w-5 h-5 mr-2.5 text-indigo-600 shrink-0" />
                <div>
                  <p className="text-xs font-bold text-gray-900">256-Bit SSL</p>
                  <p className="text-[10px] text-gray-500">Encrypted checkout</p>
                </div>
              </div>
              <div className="flex items-center text-gray-700 bg-[#fbfbfa] p-3 rounded-lg border border-gray-200 shadow-2xs">
                <RotateCcw className="w-5 h-5 mr-2.5 text-amber-600 shrink-0" />
                <div>
                  <p className="text-xs font-bold text-gray-900">14-Day Guarantee</p>
                  <p className="text-[10px] text-gray-500">Full dispute refund</p>
                </div>
              </div>
            </div>

            {/* Product identifiers */}
            {(product.brand || product.manufacturer || product.mpn || product.upc) && (
              <div className="mb-6 text-xs text-gray-500 space-y-1 border-t border-gray-100 pt-4">
                {product.brand && <p><span className="font-semibold text-gray-600">Brand:</span> {product.brand}</p>}
                {product.manufacturer && <p><span className="font-semibold text-gray-600">Manufacturer:</span> {product.manufacturer}</p>}
                {product.mpn && <p><span className="font-semibold text-gray-600">MPN:</span> {product.mpn}</p>}
                {product.upc && <p><span className="font-semibold text-gray-600">UPC:</span> {product.upc}</p>}
              </div>
            )}

            {/* Safety warnings */}
            {product.safetyWarnings && (
              <div className="mb-6 bg-yellow-50 border border-yellow-200 rounded-sm p-3 text-xs text-yellow-800">
                ⚠️ <strong>Safety Warning:</strong> {product.safetyWarnings}
              </div>
            )}

            {/* CTA */}
            <div className="mt-auto space-y-4">
              <button
                onClick={handleAddToCart}
                disabled={addingToCart || displayStock === 0 || (product.hasVariants && !selectedVariant)}
                className="w-full py-4 px-8 bg-gray-900 hover:bg-gray-800 text-white font-bold rounded-sm transition-all flex items-center justify-center disabled:opacity-50 shadow-sm hover:shadow-md"
              >
                {addingToCart ? (
                  "Adding..."
                ) : cartSuccess ? (
                  "✓ Added to Cart!"
                ) : displayStock === 0 ? (
                  "Out of Stock"
                ) : (product.hasVariants && !selectedVariant) ? (
                  "Select an option above"
                ) : (
                  <>
                    <ShoppingCart className="w-5 h-5 mr-2" /> Add to Cart
                  </>
                )}
              </button>

              {cartSuccess && (
                <Link href="/cart" className="block text-center w-full py-4 px-8 bg-green-50 text-green-900 font-bold rounded-sm hover:bg-green-100 transition-colors">
                  View Cart & Checkout →
                </Link>
              )}

              <p className="text-center text-sm font-medium text-gray-500">
                {displayStock > 0 ? `${displayStock} units left in stock` : 'Currently unavailable'}
              </p>
            </div>
          </div>
        </div>

        {/* Reviews */}
        <ReviewSection productId={id as string} />

      </div>
    </div>
  );
}
