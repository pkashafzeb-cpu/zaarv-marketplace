"use client";

import { useState } from "react";
import { 
  X, 
  Smartphone, 
  Monitor, 
  Star, 
  ShieldCheck, 
  Truck, 
  Package, 
  Heart,
  ChevronRight 
} from "lucide-react";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  data: {
    title: string;
    description: string;
    priceDollars: string;
    originalPriceDollars?: string;
    categoryName?: string;
    condition: string;
    brand?: string;
    stock: string;
    images: { url: string; isFile?: boolean }[];
    shippingProcessing?: string;
    domesticShippingCost?: string;
    returnPolicyText?: string;
    variants?: any[];
  };
}

export default function LiveListingPreviewModal({ isOpen, onClose, data }: Props) {
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [activeImg, setActiveImg] = useState(0);

  if (!isOpen) return null;

  const priceNum = parseFloat(data.priceDollars || "0");
  const originalPriceNum = parseFloat(data.originalPriceDollars || "0");

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-gray-100 rounded-lg shadow-2xl w-full max-w-5xl h-[92vh] flex flex-col overflow-hidden border border-gray-300">
        {/* Top Control Bar */}
        <div className="px-6 py-3 bg-white border-b border-gray-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-xs font-bold uppercase tracking-wider text-green-900 bg-green-100 px-2 py-0.5 rounded">
              Live Preview Mode
            </span>
            <span className="text-xs text-gray-500 hidden sm:inline">
              Simulating actual customer storefront view
            </span>
          </div>

          {/* Device Switcher */}
          <div className="flex items-center gap-2">
            <div className="flex items-center bg-gray-100 p-0.5 rounded border border-gray-200">
              <button
                type="button"
                onClick={() => setDevice("desktop")}
                className={`p-1.5 rounded flex items-center gap-1 text-xs font-semibold ${
                  device === "desktop" ? "bg-white text-gray-900 shadow-2xs" : "text-gray-500 hover:text-gray-900"
                }`}
              >
                <Monitor className="w-3.5 h-3.5" /> Desktop
              </button>
              <button
                type="button"
                onClick={() => setDevice("mobile")}
                className={`p-1.5 rounded flex items-center gap-1 text-xs font-semibold ${
                  device === "mobile" ? "bg-white text-gray-900 shadow-2xs" : "text-gray-500 hover:text-gray-900"
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" /> Mobile
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-full"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Viewport Area */}
        <div className="flex-1 overflow-y-auto p-4 flex justify-center items-start">
          <div
            className={`transition-all duration-300 bg-white rounded-sm shadow-sm border border-gray-200 overflow-hidden ${
              device === "mobile" ? "w-[390px] min-h-[700px] border-x border-gray-300 my-4" : "w-full max-w-4xl"
            }`}
          >
            {/* Breadcrumb */}
            <div className="px-6 py-2.5 bg-gray-50/70 border-b border-gray-100 text-xs text-gray-500 flex items-center gap-1">
              <span>Home</span>
              <ChevronRight className="w-3 h-3 text-gray-400" />
              <span>{data.categoryName || "Category"}</span>
              <ChevronRight className="w-3 h-3 text-gray-400" />
              <span className="text-gray-800 font-medium truncate max-w-[200px]">
                {data.title || "Untitled Product"}
              </span>
            </div>

            {/* Product Body */}
            <div className={`p-6 ${device === "desktop" ? "grid grid-cols-2 gap-8" : "space-y-6"}`}>
              {/* Media Column */}
              <div className="space-y-3">
                <div className="aspect-square bg-[#f8f8f8] border border-gray-200 rounded flex items-center justify-center overflow-hidden p-3 relative group">
                  {data.images.length > 0 ? (
                    <img
                      src={data.images[activeImg]?.url}
                      alt="Product preview"
                      className="max-h-full max-w-full object-contain"
                    />
                  ) : (
                    <Package className="w-20 h-20 text-gray-300" />
                  )}
                  <span className="absolute top-2 right-2 p-1.5 bg-white/80 rounded-full text-gray-400 shadow-2xs">
                    <Heart className="w-4 h-4" />
                  </span>
                </div>

                {/* Thumbnails */}
                {data.images.length > 1 && (
                  <div className="flex items-center gap-2 overflow-x-auto pb-1">
                    {data.images.map((img, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setActiveImg(i)}
                        className={`w-14 h-14 rounded border-2 overflow-hidden flex-shrink-0 p-0.5 bg-[#fafafa] flex items-center justify-center ${
                          activeImg === i ? "border-green-800 ring-1 ring-green-800" : "border-gray-200 opacity-70"
                        }`}
                      >
                        <img src={img.url} alt={`thumb ${i}`} className="max-h-full max-w-full object-contain" />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Information Column */}
              <div className="space-y-4 flex flex-col">
                <div>
                  <div className="flex items-center gap-2 text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">
                    {data.brand && <span>{data.brand}</span>}
                    {data.brand && <span>•</span>}
                    <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded font-bold">
                      {data.condition.replace(/_/g, " ")}
                    </span>
                  </div>
                  <h1 className="text-xl sm:text-2xl font-bold text-gray-900 leading-snug">
                    {data.title || "Your Item Listing Title Goes Here"}
                  </h1>
                </div>

                {/* Rating mock */}
                <div className="flex items-center gap-1.5 text-xs text-gray-600">
                  <div className="flex text-amber-400">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star key={s} className="w-3.5 h-3.5 fill-current" />
                    ))}
                  </div>
                  <span className="font-semibold text-gray-900">5.0</span>
                  <span className="text-gray-400">(Top Rated Seller)</span>
                </div>

                {/* Price Display */}
                <div className="pt-2 border-t border-gray-100">
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-extrabold text-green-900">
                      ${priceNum.toFixed(2)}
                    </span>
                    {originalPriceNum > priceNum && (
                      <span className="text-sm text-gray-400 line-through">
                        ${originalPriceNum.toFixed(2)}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    {parseInt(data.stock || "0") > 0 ? (
                      <span className="text-emerald-700 font-medium">In Stock ({data.stock} units)</span>
                    ) : (
                      <span className="text-red-600 font-medium">Out of Stock</span>
                    )}
                  </p>
                </div>

                {/* Variations Preview if any */}
                {data.variants && data.variants.length > 0 && (
                  <div className="p-3 bg-gray-50 rounded border border-gray-200 text-xs space-y-1.5">
                    <p className="font-semibold text-gray-700">Available Variations:</p>
                    <div className="flex flex-wrap gap-1.5">
                      {data.variants.slice(0, 8).map((v, idx) => (
                        <span key={idx} className="px-2 py-1 bg-white border border-gray-200 rounded text-[11px]">
                          {Object.values(v.options).join(" / ")} (${parseFloat(v.priceDollars).toFixed(2)})
                        </span>
                      ))}
                      {data.variants.length > 8 && (
                        <span className="text-[11px] text-gray-400 py-1">+{data.variants.length - 8} more</span>
                      )}
                    </div>
                  </div>
                )}

                {/* Shipping info */}
                <div className="space-y-2 pt-2 border-t border-gray-100 text-xs text-gray-600">
                  <div className="flex items-center gap-2">
                    <Truck className="w-4 h-4 text-green-800 flex-shrink-0" />
                    <span>
                      Delivery: <strong>{data.domesticShippingCost || "Free Standard Shipping"}</strong> ({data.shippingProcessing || "Ships in 1-2 business days"})
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                    <span>{data.returnPolicyText || "14-day return window. Buyer protection guaranteed."}</span>
                  </div>
                </div>

                {/* Action Buttons Mock */}
                <div className="pt-4 mt-auto space-y-2">
                  <button
                    type="button"
                    disabled
                    className="w-full py-3 bg-green-800 text-white font-bold rounded-sm text-sm opacity-90 cursor-not-allowed"
                  >
                    Add to Cart
                  </button>
                  <button
                    type="button"
                    disabled
                    className="w-full py-2.5 bg-gray-900 text-white font-semibold rounded-sm text-xs opacity-80 cursor-not-allowed"
                  >
                    Buy It Now
                  </button>
                </div>
              </div>
            </div>

            {/* Description Tab */}
            <div className="p-6 border-t border-gray-100 bg-gray-50/40">
              <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider mb-2">
                Item Description
              </h3>
              <div className="text-xs text-gray-700 whitespace-pre-wrap leading-relaxed">
                {data.description || "No full description entered."}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
