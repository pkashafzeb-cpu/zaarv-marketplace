"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import api from "@/lib/api";
import Link from "next/link";
import { 
  ArrowLeft, 
  Save, 
  Eye, 
  AlertCircle, 
  UploadCloud, 
  X, 
  Image as ImageIcon,
  FileText,
  Sliders,
  DollarSign,
  Truck,
  Hammer,
  ShieldCheck,
  Settings,
  Video
} from "lucide-react";

import RichTextEditor from "@/components/RichTextEditor";
import CategoryAttributeSelector from "@/components/CategoryAttributeSelector";
import VariantMatrixEditor, { VariantItem } from "@/components/VariantMatrixEditor";
import LiveListingPreviewModal from "@/components/LiveListingPreviewModal";

export default function EditProductPage() {
  const params = useParams();
  const editId = params.id as string;
  const router = useRouter();

  // Active Navigation Section
  const [activeSection, setActiveSection] = useState<number>(1);
  const [showPreviewModal, setShowPreviewModal] = useState(false);

  // Categories & Profiles from Backend
  const [categories, setCategories] = useState<any[]>([]);
  const [shippingProfiles, setShippingProfiles] = useState<any[]>([]);
  const [returnProfiles, setReturnProfiles] = useState<any[]>([]);

  // Media
  const [images, setImages] = useState<{ file?: File; url: string; altText: string }[]>([]);
  const [videos, setVideos] = useState<{ file?: File; url: string }[]>([]);
  const [primaryImageIndex, setPrimaryImageIndex] = useState(0);

  // Form State
  const [formData, setFormData] = useState({
    title: "",
    categoryId: "",
    description: "",
    condition: "NEW",
    conditionDescription: "",
    brand: "",
    manufacturer: "",
    mpn: "",
    upc: "",
    ean: "",
    isbn: "",
    seoTitle: "",
    seoDescription: "",
    slug: "",
    tagsInput: "",
    hasVariants: false,
    allowPersonalization: false,
    personalizationInstructions: "",
    personalizationRequired: false,
    priceDollars: "",
    originalPriceDollars: "",
    costPerItemDollars: "",
    stock: "1",
    sku: "",
    weight: "",
    dimensions: "",
    shippingProfileId: "",
    returnProfileId: "",
    processingTime: "1-2 business days",
    sourceType: "I_DID",
    isFinishedGood: true,
    productionYear: "2026",
    countryOfOrigin: "PK",
    productionPartner: "",
    safetyWarnings: "",
    certifications: "",
    complianceNotes: "",
    shopSection: "",
    isFeatured: false,
    autoRenew: true,
    allowOffers: false,
    minimumOfferDollars: "",
    internalSellerNotes: "",
  });

  const [attributesMap, setAttributesMap] = useState<Record<string, any>>({});
  const [variantsList, setVariantsList] = useState<VariantItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [error, setError] = useState("");
  const [autoSaveStatus, setAutoSaveStatus] = useState("Saved");

  useEffect(() => {
    fetchInitialData();
  }, [editId]);

  const fetchInitialData = async () => {
    try {
      const [catRes, shipRes, retRes, prodRes] = await Promise.all([
        api.get("/categories"),
        api.get("/seller/shipping-profiles").catch(() => ({ data: { success: false, data: [] } })),
        api.get("/seller/return-profiles").catch(() => ({ data: { success: false, data: [] } })),
        api.get(`/products/my-products/${editId}`)
      ]);

      if (catRes.data.success) setCategories(catRes.data.data);
      if (shipRes.data.success) setShippingProfiles(shipRes.data.data);
      if (retRes.data.success) setReturnProfiles(retRes.data.data);

      if (prodRes.data.success) {
        const p = prodRes.data.data;
        setFormData({
          title: p.title || "",
          categoryId: p.categoryId || "",
          description: p.description || "",
          condition: p.condition || "NEW",
          conditionDescription: p.conditionDescription || "",
          brand: p.brand || "",
          manufacturer: p.manufacturer || "",
          mpn: p.mpn || "",
          upc: p.upc || "",
          ean: p.ean || "",
          isbn: p.isbn || "",
          seoTitle: p.seoTitle || "",
          seoDescription: p.seoDescription || "",
          slug: p.slug || "",
          tagsInput: (p.tags || []).join(", "),
          hasVariants: Boolean(p.hasVariants),
          allowPersonalization: Boolean(p.allowPersonalization),
          personalizationInstructions: p.personalizationInstructions || "",
          personalizationRequired: Boolean(p.personalizationRequired),
          priceDollars: (p.priceCents / 100).toFixed(2),
          originalPriceDollars: p.originalPriceCents ? (p.originalPriceCents / 100).toFixed(2) : "",
          costPerItemDollars: p.costPerItemCents ? (p.costPerItemCents / 100).toFixed(2) : "",
          stock: p.stock.toString(),
          sku: p.sku || "",
          weight: p.weight ? p.weight.toString() : "",
          dimensions: p.dimensions || "",
          shippingProfileId: p.shippingProfileId || "",
          returnProfileId: p.returnProfileId || "",
          processingTime: p.processingTime || "1-2 business days",
          sourceType: p.sourceType || "I_DID",
          isFinishedGood: p.isFinishedGood !== false,
          productionYear: p.productionYear ? p.productionYear.toString() : "2026",
          countryOfOrigin: p.countryOfOrigin || "PK",
          productionPartner: p.productionPartner || "",
          safetyWarnings: p.safetyWarnings || "",
          certifications: p.certifications || "",
          complianceNotes: p.complianceNotes || "",
          shopSection: p.shopSection || "",
          isFeatured: Boolean(p.isFeatured),
          autoRenew: p.autoRenew !== false,
          allowOffers: Boolean(p.allowOffers),
          minimumOfferDollars: p.minimumOfferCents ? (p.minimumOfferCents / 100).toFixed(2) : "",
          internalSellerNotes: p.internalSellerNotes || "",
        });

        if (p.attributes) setAttributesMap(p.attributes);
        if (p.images) {
          setImages(p.images.map((img: string) => ({ url: `${process.env.NEXT_PUBLIC_BACKEND_URL || "https://zaarv-marketplace.onrender.com"}${img}`, altText: "" })));
        }
        if (p.variants) {
          setVariantsList(
            p.variants.map((v: any) => ({
              id: v.id,
              sku: v.sku || "",
              priceDollars: (v.priceCents / 100).toFixed(2),
              stock: v.stock.toString(),
              options: v.options || {},
              isActive: v.isActive !== false,
            }))
          );
        }
      }
    } catch (err) {
      console.error("Initialization error", err);
    } finally {
      setInitialLoading(false);
    }
  };

  const handleInputChange = (field: string, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setAutoSaveStatus("Unsaved changes");
  };

  const handleAddPhotos = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const files = Array.from(e.target.files);
    const newItems = files.map((file) => ({
      file,
      url: URL.createObjectURL(file),
      altText: "",
    }));
    setImages((prev) => [...prev, ...newItems].slice(0, 12));
    setAutoSaveStatus("Unsaved changes");
  };

  const handleAddVideos = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const files = Array.from(e.target.files);
    const newItems = files.map((file) => ({
      file,
      url: URL.createObjectURL(file),
    }));
    setVideos((prev) => [...prev, ...newItems].slice(0, 2));
    setAutoSaveStatus("Unsaved changes");
  };

  const handleRemoveImage = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
    if (primaryImageIndex >= index && primaryImageIndex > 0) {
      setPrimaryImageIndex(primaryImageIndex - 1);
    }
  };

  const handleReorderImage = (from: number, to: number) => {
    if (to < 0 || to >= images.length) return;
    const reordered = [...images];
    const [moved] = reordered.splice(from, 1);
    reordered.splice(to, 0, moved);
    setImages(reordered);
  };

  const handleSubmit = async (targetStatus: "DRAFT" | "PUBLISHED") => {
    setError("");

    if (!formData.title.trim()) {
      setError("Product title is required.");
      setActiveSection(2);
      return;
    }
    if (!formData.categoryId) {
      setError("Please select a product category.");
      setActiveSection(2);
      return;
    }
    if (!formData.priceDollars || parseFloat(formData.priceDollars) <= 0) {
      setError("A valid base price greater than $0.00 is required.");
      setActiveSection(4);
      return;
    }
    if (images.length === 0 && targetStatus === "PUBLISHED") {
      setError("At least one primary product photo is required to publish.");
      setActiveSection(1);
      return;
    }

    setLoading(true);

    try {
      const priceCents = Math.round(parseFloat(formData.priceDollars) * 100);
      const originalPriceCents = formData.originalPriceDollars ? Math.round(parseFloat(formData.originalPriceDollars) * 100) : undefined;
      const costPerItemCents = formData.costPerItemDollars ? Math.round(parseFloat(formData.costPerItemDollars) * 100) : undefined;
      const stock = parseInt(formData.stock || "0", 10);
      const weight = parseFloat(formData.weight);

      const payload = new FormData();
      payload.append("id", editId);
      payload.append("title", formData.title);
      payload.append("categoryId", formData.categoryId);
      payload.append("description", formData.description);
      payload.append("priceCents", priceCents.toString());
      if (originalPriceCents) payload.append("originalPriceCents", originalPriceCents.toString());
      if (costPerItemCents) payload.append("costPerItemCents", costPerItemCents.toString());
      payload.append("stock", stock.toString());
      if (formData.sku) payload.append("sku", formData.sku);
      if (!isNaN(weight)) payload.append("weight", weight.toString());
      if (formData.dimensions) payload.append("dimensions", formData.dimensions);
      payload.append("status", targetStatus);

      payload.append("condition", formData.condition);
      if (formData.conditionDescription) payload.append("conditionDescription", formData.conditionDescription);
      if (formData.brand) payload.append("brand", formData.brand);
      if (formData.manufacturer) payload.append("manufacturer", formData.manufacturer);
      if (formData.mpn) payload.append("mpn", formData.mpn);
      if (formData.upc) payload.append("upc", formData.upc);
      if (formData.ean) payload.append("ean", formData.ean);
      if (formData.isbn) payload.append("isbn", formData.isbn);
      payload.append("attributes", JSON.stringify(attributesMap));

      if (formData.seoTitle) payload.append("seoTitle", formData.seoTitle);
      if (formData.seoDescription) payload.append("seoDescription", formData.seoDescription);
      if (formData.slug) payload.append("slug", formData.slug);
      const tagsArray = formData.tagsInput.split(",").map((t) => t.trim()).filter((t) => t.length > 0);
      payload.append("tags", JSON.stringify(tagsArray));

      payload.append("hasVariants", formData.hasVariants.toString());
      if (formData.hasVariants && variantsList.length > 0) {
        const formattedVariants = variantsList.map((v) => ({
          sku: v.sku,
          priceCents: Math.round(parseFloat(v.priceDollars || formData.priceDollars) * 100),
          stock: parseInt(v.stock || "0"),
          options: v.options,
          isActive: v.isActive,
        }));
        payload.append("variants", JSON.stringify(formattedVariants));
      }
      payload.append("allowPersonalization", formData.allowPersonalization.toString());
      if (formData.personalizationInstructions) payload.append("personalizationInstructions", formData.personalizationInstructions);
      payload.append("personalizationRequired", formData.personalizationRequired.toString());

      if (formData.shippingProfileId) payload.append("shippingProfileId", formData.shippingProfileId);
      if (formData.returnProfileId) payload.append("returnProfileId", formData.returnProfileId);
      payload.append("processingTime", formData.processingTime);

      payload.append("sourceType", formData.sourceType);
      payload.append("isFinishedGood", formData.isFinishedGood.toString());
      if (formData.productionYear) payload.append("productionYear", formData.productionYear);
      payload.append("countryOfOrigin", formData.countryOfOrigin);
      if (formData.productionPartner) payload.append("productionPartner", formData.productionPartner);

      if (formData.safetyWarnings) payload.append("safetyWarnings", formData.safetyWarnings);
      if (formData.certifications) payload.append("certifications", formData.certifications);
      if (formData.complianceNotes) payload.append("complianceNotes", formData.complianceNotes);

      if (formData.shopSection) payload.append("shopSection", formData.shopSection);
      payload.append("isFeatured", formData.isFeatured.toString());
      payload.append("autoRenew", formData.autoRenew.toString());
      payload.append("allowOffers", formData.allowOffers.toString());
      if (formData.internalSellerNotes) payload.append("internalSellerNotes", formData.internalSellerNotes);

      const existingMediaUrls: string[] = [];
      images.forEach((img) => {
        if (img.file) {
          payload.append("images", img.file);
        } else {
          const clean = img.url.replace(process.env.NEXT_PUBLIC_BACKEND_URL || "https://zaarv-marketplace.onrender.com", "");
          existingMediaUrls.push(clean);
        }
      });
      payload.append("existingImages", JSON.stringify(existingMediaUrls));

      videos.forEach((vid) => {
        if (vid.file) payload.append("images", vid.file);
      });

      const res = await api.post("/products/upsert", payload, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      if (res.data.success) {
        router.push("/seller/products");
      }
    } catch (err: any) {
      setError(err.response?.data?.error || "Failed to update listing.");
    } finally {
      setLoading(false);
    }
  };

  const sections = [
    { id: 1, name: "Photos & Video", icon: ImageIcon, desc: "Add up to 12 photos and 1 product video" },
    { id: 2, name: "Item Details", icon: FileText, desc: "Title, Category, Condition, Attributes & SEO" },
    { id: 3, name: "Item Options", icon: Sliders, desc: "Variations (Size, Color), Personalization" },
    { id: 4, name: "Pricing & Delivery", icon: DollarSign, desc: "Pricing, Inventory & Reusable Shipping Profiles" },
    { id: 5, name: "Product Source", icon: Hammer, desc: "Who made it, Country of Origin, Vintage/New" },
    { id: 6, name: "Legal & Compliance", icon: ShieldCheck, desc: "Safety warnings, Certifications & Approvals" },
    { id: 7, name: "Settings", icon: Settings, desc: "Shop section, Featured listing, Auto-renew" },
  ];

  if (initialLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-3 border-green-800 border-t-transparent rounded-full animate-spin" />
          <p className="text-xs font-semibold text-gray-500">Loading Product Details...</p>
        </div>
      </div>
    );
  }

  const selectedCategoryObj = categories.find((c) => c.id === formData.categoryId);

  return (
    <div className="min-h-screen bg-[#f7f7f8] pb-28 text-gray-900 font-sans">
      <div className="sticky top-0 z-40 bg-white border-b border-gray-200 px-4 sm:px-8 py-3 shadow-2xs">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              href="/seller/products"
              className="p-1.5 text-gray-400 hover:text-gray-900 hover:bg-gray-100 rounded-sm transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <h1 className="text-base sm:text-lg font-bold text-gray-900 tracking-tight flex items-center gap-2">
                Edit Listing #{editId.slice(0, 8)}
                <span className="text-[11px] font-medium text-gray-500 bg-gray-100 px-2 py-0.5 rounded">
                  {autoSaveStatus}
                </span>
              </h1>
              <p className="text-xs text-gray-500 hidden sm:block">
                Professional multi-vendor listing manager • eBay & Etsy Standards
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowPreviewModal(true)}
              className="inline-flex items-center px-3.5 py-2 bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 text-xs font-semibold rounded-sm transition-colors shadow-2xs"
            >
              <Eye className="w-3.5 h-3.5 mr-1.5" /> Preview
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => handleSubmit("DRAFT")}
              className="inline-flex items-center px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs font-semibold rounded-sm transition-colors disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5 mr-1.5" /> Save as Draft
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => handleSubmit("PUBLISHED")}
              className="inline-flex items-center px-5 py-2 bg-green-800 hover:bg-green-900 text-white text-xs font-bold rounded-sm transition-colors shadow-sm disabled:opacity-50"
            >
              {loading ? "Saving..." : "Update & Publish"}
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-6">
        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-sm text-xs font-medium flex items-center justify-between shadow-2xs">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
              <span>{error}</span>
            </div>
            <button onClick={() => setError("")} className="text-red-400 hover:text-red-700">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <aside className="lg:col-span-3 sticky top-20 bg-white border border-gray-200 rounded-sm p-3 shadow-2xs space-y-1">
            <p className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-gray-400">
              Listing Sections
            </p>
            {sections.map((sec) => {
              const Icon = sec.icon;
              const isActive = activeSection === sec.id;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setActiveSection(sec.id)}
                  className={`w-full flex items-start gap-3 p-3 text-left rounded-sm transition-all ${
                    isActive
                      ? "bg-green-50/80 text-green-950 font-semibold border-l-4 border-green-800 shadow-2xs"
                      : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                  }`}
                >
                  <Icon className={`w-4 h-4 mt-0.5 flex-shrink-0 ${isActive ? "text-green-800" : "text-gray-400"}`} />
                  <div>
                    <div className="text-xs font-semibold leading-tight">{sec.name}</div>
                    <div className="text-[10px] text-gray-400 line-clamp-1 mt-0.5">{sec.desc}</div>
                  </div>
                </button>
              );
            })}
          </aside>

          <main className="lg:col-span-9 space-y-6">
            {activeSection === 1 && (
              <div className="bg-white border border-gray-200 rounded-sm p-6 space-y-6 shadow-2xs">
                <div>
                  <h2 className="text-base font-bold text-gray-900">Photos & Videos</h2>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Add up to 12 photos and 1 video. Recommended ratio is 1:1 square.
                  </p>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-3 text-xs">
                    <span className="font-semibold text-gray-700">Photos ({images.length} / 12)</span>
                    <span className="text-gray-400">First image is the Primary thumbnail</span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3">
                    {images.map((img, idx) => (
                      <div
                        key={idx}
                        className="relative aspect-square rounded-sm border-2 border-gray-200 bg-[#f9f9f9] flex items-center justify-center overflow-hidden group p-1 shadow-2xs"
                      >
                        <img src={img.url} alt={`Upload ${idx}`} className="max-h-full max-w-full object-contain" />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5">
                          {idx > 0 && (
                            <button
                              type="button"
                              onClick={() => handleReorderImage(idx, idx - 1)}
                              className="p-1 bg-white/90 text-gray-800 rounded hover:bg-white text-[10px]"
                            >
                              ←
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleRemoveImage(idx)}
                            className="p-1 bg-red-600 text-white rounded hover:bg-red-700 text-[10px]"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                          {idx < images.length - 1 && (
                            <button
                              type="button"
                              onClick={() => handleReorderImage(idx, idx + 1)}
                              className="p-1 bg-white/90 text-gray-800 rounded hover:bg-white text-[10px]"
                            >
                              →
                            </button>
                          )}
                        </div>
                        {idx === 0 && (
                          <span className="absolute bottom-1 left-1 right-1 text-center bg-gray-900/90 text-white text-[10px] font-bold py-0.5 rounded-sm">
                            Primary
                          </span>
                        )}
                      </div>
                    ))}

                    {images.length < 12 && (
                      <label className="aspect-square border-2 border-dashed border-gray-300 hover:border-green-800 rounded-sm flex flex-col items-center justify-center cursor-pointer bg-gray-50/50 hover:bg-green-50/30 transition-colors p-2 text-center group">
                        <UploadCloud className="w-6 h-6 text-gray-400 group-hover:text-green-800 mb-1 transition-colors" />
                        <span className="text-xs font-semibold text-gray-700 group-hover:text-green-900">
                          + Add Photos
                        </span>
                        <span className="text-[10px] text-gray-400 mt-0.5">Square 1:1</span>
                        <input type="file" multiple accept="image/*" onChange={handleAddPhotos} className="hidden" />
                      </label>
                    )}
                  </div>
                </div>

                <div className="pt-4 border-t border-gray-100">
                  <div className="flex items-center justify-between mb-3 text-xs">
                    <span className="font-semibold text-gray-700 flex items-center gap-1.5">
                      <Video className="w-4 h-4 text-green-800" /> Listing Video (MP4 / WebM, max 50MB)
                    </span>
                    <span className="text-gray-400">{videos.length} / 1</span>
                  </div>

                  {videos.length > 0 ? (
                    <div className="relative w-48 aspect-video rounded border border-gray-300 overflow-hidden bg-black flex items-center justify-center">
                      <video src={videos[0].url} controls className="max-h-full max-w-full" />
                      <button
                        type="button"
                        onClick={() => setVideos([])}
                        className="absolute top-1 right-1 p-1 bg-red-600 text-white rounded-full hover:bg-red-700 shadow"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ) : (
                    <label className="w-full sm:w-64 h-28 border-2 border-dashed border-gray-300 hover:border-green-800 rounded flex flex-col items-center justify-center cursor-pointer bg-gray-50/50 text-center p-3">
                      <Video className="w-5 h-5 text-gray-400 mb-1" />
                      <span className="text-xs font-medium text-gray-700">Upload Product Video</span>
                      <span className="text-[10px] text-gray-400 mt-0.5">3-60 seconds, max 50MB</span>
                      <input type="file" accept="video/mp4,video/webm" onChange={handleAddVideos} className="hidden" />
                    </label>
                  )}
                </div>
              </div>
            )}

            {activeSection === 2 && (
              <div className="bg-white border border-gray-200 rounded-sm p-6 space-y-6 shadow-2xs">
                <div>
                  <h2 className="text-base font-bold text-gray-900">Item Details & Specifications</h2>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Provide complete information so buyers can find and evaluate your item.
                  </p>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-bold text-gray-700">
                      Product Title <span className="text-red-500">*</span>
                    </label>
                    <span className="text-[11px] font-mono text-gray-400">{formData.title.length} / 140</span>
                  </div>
                  <input
                    type="text"
                    maxLength={140}
                    value={formData.title}
                    onChange={(e) => handleInputChange("title", e.target.value)}
                    className="w-full py-2.5 px-3 border border-gray-200 rounded-sm text-sm focus:outline-none focus:ring-1 focus:ring-green-800"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Category <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formData.categoryId}
                    onChange={(e) => handleInputChange("categoryId", e.target.value)}
                    className="w-full py-2.5 px-3 border border-gray-200 rounded-sm text-xs bg-white focus:outline-none focus:ring-1 focus:ring-green-800"
                  >
                    <option value="">Select a Category...</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-2">Item Condition</label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {[
                      { val: "NEW", label: "Brand New" },
                      { val: "OPEN_BOX", label: "Open Box" },
                      { val: "USED_LIKE_NEW", label: "Used - Like New" },
                      { val: "USED_GOOD", label: "Used - Good" },
                      { val: "USED_FAIR", label: "Used - Fair" },
                      { val: "REFURBISHED", label: "Refurbished" },
                      { val: "FOR_PARTS", label: "For Parts / Not Working" },
                    ].map((cond) => (
                      <label
                        key={cond.val}
                        className={`p-2.5 border rounded cursor-pointer text-xs font-medium flex items-center gap-2 transition-colors ${
                          formData.condition === cond.val
                            ? "bg-green-50 border-green-800 text-green-950 font-bold"
                            : "border-gray-200 hover:bg-gray-50 text-gray-700"
                        }`}
                      >
                        <input
                          type="radio"
                          name="condition"
                          value={cond.val}
                          checked={formData.condition === cond.val}
                          onChange={(e) => handleInputChange("condition", e.target.value)}
                          className="text-green-800 focus:ring-green-800"
                        />
                        {cond.label}
                      </label>
                    ))}
                  </div>

                  {formData.condition !== "NEW" && (
                    <div className="mt-3">
                      <label className="block text-xs font-semibold text-gray-700 mb-1">
                        Condition Notes & Defect Description
                      </label>
                      <input
                        type="text"
                        value={formData.conditionDescription}
                        onChange={(e) => handleInputChange("conditionDescription", e.target.value)}
                        className="w-full py-2 px-3 border border-gray-200 rounded text-xs"
                      />
                    </div>
                  )}
                </div>

                <div className="pt-4 border-t border-gray-100">
                  <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider mb-3">
                    Category Specifications ({selectedCategoryObj?.name || "Standard"})
                  </h3>
                  <CategoryAttributeSelector
                    categoryId={formData.categoryId}
                    values={attributesMap}
                    onChange={(k, v) => setAttributesMap((prev) => ({ ...prev, [k]: v }))}
                  />
                </div>

                <div className="pt-4 border-t border-gray-100">
                  <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider mb-3">
                    Product Identifiers
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div>
                      <label className="block text-gray-600 mb-1">Brand</label>
                      <input
                        type="text"
                        value={formData.brand}
                        onChange={(e) => handleInputChange("brand", e.target.value)}
                        className="w-full py-1.5 px-2.5 border border-gray-200 rounded"
                      />
                    </div>
                    <div>
                      <label className="block text-gray-600 mb-1">MPN / Model #</label>
                      <input
                        type="text"
                        value={formData.mpn}
                        onChange={(e) => handleInputChange("mpn", e.target.value)}
                        className="w-full py-1.5 px-2.5 border border-gray-200 rounded"
                      />
                    </div>
                    <div>
                      <label className="block text-gray-600 mb-1">UPC (12 digits)</label>
                      <input
                        type="text"
                        value={formData.upc}
                        onChange={(e) => handleInputChange("upc", e.target.value)}
                        className="w-full py-1.5 px-2.5 border border-gray-200 rounded font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-gray-600 mb-1">EAN / ISBN</label>
                      <input
                        type="text"
                        value={formData.ean}
                        onChange={(e) => handleInputChange("ean", e.target.value)}
                        className="w-full py-1.5 px-2.5 border border-gray-200 rounded font-mono"
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-gray-100">
                  <label className="block text-xs font-bold text-gray-700 mb-2">
                    Detailed Product Description (Markdown Supported)
                  </label>
                  <RichTextEditor
                    value={formData.description}
                    onChange={(v) => handleInputChange("description", v)}
                  />
                </div>

                <div className="pt-4 border-t border-gray-100">
                  <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider mb-3">
                    SEO & Search Tags
                  </h3>
                  <div className="space-y-3 text-xs">
                    <div>
                      <label className="block text-gray-600 mb-1">Search Tags (Comma-separated)</label>
                      <input
                        type="text"
                        value={formData.tagsInput}
                        onChange={(e) => handleInputChange("tagsInput", e.target.value)}
                        className="w-full py-2 px-3 border border-gray-200 rounded"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-gray-600 mb-1">Custom SEO Meta Title</label>
                        <input
                          type="text"
                          value={formData.seoTitle}
                          onChange={(e) => handleInputChange("seoTitle", e.target.value)}
                          className="w-full py-2 px-3 border border-gray-200 rounded"
                        />
                      </div>
                      <div>
                        <label className="block text-gray-600 mb-1">Custom URL Slug</label>
                        <input
                          type="text"
                          value={formData.slug}
                          onChange={(e) => handleInputChange("slug", e.target.value)}
                          className="w-full py-2 px-3 border border-gray-200 rounded font-mono"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeSection === 3 && (
              <div className="bg-white border border-gray-200 rounded-sm p-6 space-y-6 shadow-2xs">
                <div>
                  <h2 className="text-base font-bold text-gray-900">Variations & Personalization</h2>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Offer items in multiple colors, sizes, or materials with individual prices and inventory.
                  </p>
                </div>

                <div className="p-4 bg-gray-50 border border-gray-200 rounded flex items-center justify-between">
                  <div>
                    <h3 className="text-xs font-bold text-gray-900">This product has multiple options / variations</h3>
                    <p className="text-[11px] text-gray-500 mt-0.5">
                      Enable if buyers can choose different sizes, colors, or materials.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={formData.hasVariants}
                    onChange={(e) => handleInputChange("hasVariants", e.target.checked)}
                    className="h-5 w-5 text-green-800 rounded focus:ring-green-800"
                  />
                </div>

                {formData.hasVariants && (
                  <VariantMatrixEditor
                    variants={variantsList}
                    basePriceDollars={formData.priceDollars}
                    onChange={(v) => setVariantsList(v)}
                  />
                )}

                <div className="pt-4 border-t border-gray-100 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-xs font-bold text-gray-900">Buyer Personalization</h3>
                    </div>
                    <input
                      type="checkbox"
                      checked={formData.allowPersonalization}
                      onChange={(e) => handleInputChange("allowPersonalization", e.target.checked)}
                      className="h-5 w-5 text-green-800 rounded focus:ring-green-800"
                    />
                  </div>

                  {formData.allowPersonalization && (
                    <div className="p-4 bg-gray-50 border border-gray-200 rounded space-y-3 text-xs">
                      <div>
                        <label className="block font-semibold text-gray-700 mb-1">
                          Instructions for Buyer
                        </label>
                        <input
                          type="text"
                          value={formData.personalizationInstructions}
                          onChange={(e) => handleInputChange("personalizationInstructions", e.target.value)}
                          className="w-full py-2 px-3 border border-gray-200 rounded bg-white"
                        />
                      </div>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={formData.personalizationRequired}
                          onChange={(e) => handleInputChange("personalizationRequired", e.target.checked)}
                          className="rounded text-green-800"
                        />
                        <span>Personalization is required to purchase</span>
                      </label>
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeSection === 4 && (
              <div className="bg-white border border-gray-200 rounded-sm p-6 space-y-6 shadow-2xs">
                <div>
                  <h2 className="text-base font-bold text-gray-900">Pricing & Delivery</h2>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Set competitive prices and link reusable shipping profiles to streamline fulfillment.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">
                      Selling Price ($ USD) <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-2.5 text-gray-400 text-xs">$</span>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={formData.priceDollars}
                        onChange={(e) => handleInputChange("priceDollars", e.target.value)}
                        className="w-full pl-7 py-2 px-3 border border-gray-200 rounded text-sm font-semibold text-gray-900"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">
                      Original / Strike Price ($)
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-2.5 text-gray-400 text-xs">$</span>
                      <input
                        type="number"
                        step="0.01"
                        value={formData.originalPriceDollars}
                        onChange={(e) => handleInputChange("originalPriceDollars", e.target.value)}
                        className="w-full pl-7 py-2 px-3 border border-gray-200 rounded text-xs text-gray-700"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">
                      Cost per Item (Private)
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-2.5 text-gray-400 text-xs">$</span>
                      <input
                        type="number"
                        step="0.01"
                        value={formData.costPerItemDollars}
                        onChange={(e) => handleInputChange("costPerItemDollars", e.target.value)}
                        className="w-full pl-7 py-2 px-3 border border-gray-200 rounded text-xs text-gray-700"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-gray-100">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">
                      Total Available Stock <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={formData.stock}
                      onChange={(e) => handleInputChange("stock", e.target.value)}
                      className="w-full py-2 px-3 border border-gray-200 rounded text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">
                      Internal Seller SKU
                    </label>
                    <input
                      type="text"
                      value={formData.sku}
                      onChange={(e) => handleInputChange("sku", e.target.value)}
                      className="w-full py-2 px-3 border border-gray-200 rounded text-xs font-mono"
                    />
                  </div>
                </div>

                <div className="pt-4 border-t border-gray-100 space-y-4">
                  <div>
                    <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider">
                      Shipping Profile & Courier Options
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div>
                      <label className="block font-semibold text-gray-700 mb-1">Shipping Profile</label>
                      <select
                        value={formData.shippingProfileId}
                        onChange={(e) => handleInputChange("shippingProfileId", e.target.value)}
                        className="w-full py-2 px-3 border border-gray-200 rounded bg-white"
                      >
                        <option value="">Default Standard Domestic (Free Shipping)</option>
                        {shippingProfiles.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} ({p.processingTime})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block font-semibold text-gray-700 mb-1">Handling & Processing Time</label>
                      <select
                        value={formData.processingTime}
                        onChange={(e) => handleInputChange("processingTime", e.target.value)}
                        className="w-full py-2 px-3 border border-gray-200 rounded bg-white"
                      >
                        <option value="1 business day">1 business day</option>
                        <option value="1-2 business days">1-2 business days</option>
                        <option value="3-5 business days">3-5 business days</option>
                        <option value="1-2 weeks">1-2 weeks (Made to Order)</option>
                      </select>
                    </div>
                  </div>

                  <div className="pt-2">
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Return Policy</label>
                    <select
                      value={formData.returnProfileId}
                      onChange={(e) => handleInputChange("returnProfileId", e.target.value)}
                      className="w-full sm:w-1/2 py-2 px-3 border border-gray-200 rounded bg-white text-xs"
                    >
                      <option value="">Standard 14-Day Free Returns</option>
                      {returnProfiles.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name} ({r.returnWindowDays} Days, Paid by {r.returnShippingPaidBy})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="pt-4 border-t border-gray-100">
                  <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider mb-2">
                    Package Measurements
                  </h3>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <label className="block text-gray-600 mb-1">Weight (kg)</label>
                      <input
                        type="number"
                        step="0.05"
                        value={formData.weight}
                        onChange={(e) => handleInputChange("weight", e.target.value)}
                        className="w-full py-2 px-3 border border-gray-200 rounded"
                      />
                    </div>
                    <div>
                      <label className="block text-gray-600 mb-1">Dimensions (L x W x H cm)</label>
                      <input
                        type="text"
                        value={formData.dimensions}
                        onChange={(e) => handleInputChange("dimensions", e.target.value)}
                        className="w-full py-2 px-3 border border-gray-200 rounded"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeSection === 5 && (
              <div className="bg-white border border-gray-200 rounded-sm p-6 space-y-6 shadow-2xs">
                <div>
                  <h2 className="text-base font-bold text-gray-900">How It's Made / Product Source</h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Who Made This Item?</label>
                    <select
                      value={formData.sourceType}
                      onChange={(e) => handleInputChange("sourceType", e.target.value)}
                      className="w-full py-2 px-3 border border-gray-200 rounded bg-white"
                    >
                      <option value="I_DID">I did (Handmade by me or my shop)</option>
                      <option value="COLLECTIVE">A member of my shop collective</option>
                      <option value="MANUFACTURER">Commercial Manufacturer / Brand</option>
                      <option value="VINTAGE">Vintage (20+ years old)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Country of Origin</label>
                    <select
                      value={formData.countryOfOrigin}
                      onChange={(e) => handleInputChange("countryOfOrigin", e.target.value)}
                      className="w-full py-2 px-3 border border-gray-200 rounded bg-white"
                    >
                      <option value="PK">Pakistan</option>
                      <option value="US">United States</option>
                      <option value="UK">United Kingdom</option>
                      <option value="CN">China</option>
                      <option value="TR">Turkey</option>
                      <option value="DE">Germany</option>
                      <option value="AE">United Arab Emirates</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">Production Year</label>
                    <input
                      type="number"
                      value={formData.productionYear}
                      onChange={(e) => handleInputChange("productionYear", e.target.value)}
                      className="w-full py-2 px-3 border border-gray-200 rounded"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">Production Partner (Optional)</label>
                    <input
                      type="text"
                      value={formData.productionPartner}
                      onChange={(e) => handleInputChange("productionPartner", e.target.value)}
                      className="w-full py-2 px-3 border border-gray-200 rounded"
                    />
                  </div>
                </div>
              </div>
            )}

            {activeSection === 6 && (
              <div className="bg-white border border-gray-200 rounded-sm p-6 space-y-6 shadow-2xs">
                <div>
                  <h2 className="text-base font-bold text-gray-900">Legal & Regulatory Compliance</h2>
                </div>

                <div className="space-y-4 text-xs">
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">
                      Safety Warnings & Choking Hazard Disclosures
                    </label>
                    <textarea
                      rows={3}
                      value={formData.safetyWarnings}
                      onChange={(e) => handleInputChange("safetyWarnings", e.target.value)}
                      className="w-full py-2 px-3 border border-gray-200 rounded"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-gray-700 mb-1">
                      Certifications & Regulatory Compliance (CE, FCC, RoHS)
                    </label>
                    <input
                      type="text"
                      value={formData.certifications}
                      onChange={(e) => handleInputChange("certifications", e.target.value)}
                      className="w-full py-2 px-3 border border-gray-200 rounded"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">
                      Additional Compliance Notes for Administrators
                    </label>
                    <textarea
                      rows={2}
                      value={formData.complianceNotes}
                      onChange={(e) => handleInputChange("complianceNotes", e.target.value)}
                      className="w-full py-2 px-3 border border-gray-200 rounded"
                    />
                  </div>
                </div>
              </div>
            )}

            {activeSection === 7 && (
              <div className="bg-white border border-gray-200 rounded-sm p-6 space-y-6 shadow-2xs">
                <div>
                  <h2 className="text-base font-bold text-gray-900">Listing Settings & Promotion</h2>
                </div>

                <div className="space-y-4 text-xs">
                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">Shop Section / Collection</label>
                    <input
                      type="text"
                      value={formData.shopSection}
                      onChange={(e) => handleInputChange("shopSection", e.target.value)}
                      className="w-full py-2 px-3 border border-gray-200 rounded"
                    />
                  </div>

                  <div className="p-3 bg-gray-50 border border-gray-200 rounded space-y-2">
                    <label className="flex items-center gap-2 cursor-pointer font-medium text-gray-900">
                      <input
                        type="checkbox"
                        checked={formData.allowOffers}
                        onChange={(e) => handleInputChange("allowOffers", e.target.checked)}
                        className="rounded text-green-800 focus:ring-green-800"
                      />
                      <span>Allow Buyer Offers (Best Offer)</span>
                    </label>
                  </div>

                  <div className="p-3 bg-gray-50 border border-gray-200 rounded space-y-2">
                    <label className="flex items-center gap-2 cursor-pointer font-medium text-gray-900">
                      <input
                        type="checkbox"
                        checked={formData.isFeatured}
                        onChange={(e) => handleInputChange("isFeatured", e.target.checked)}
                        className="rounded text-green-800 focus:ring-green-800"
                      />
                      <span>Feature this listing at the top of your store</span>
                    </label>
                  </div>

                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">
                      Private Seller Notes (Only visible to you)
                    </label>
                    <textarea
                      rows={2}
                      value={formData.internalSellerNotes}
                      onChange={(e) => handleInputChange("internalSellerNotes", e.target.value)}
                      className="w-full py-2 px-3 border border-gray-200 rounded"
                    />
                  </div>
                </div>
              </div>
            )}
          </main>
        </div>
      </div>

      <LiveListingPreviewModal
        isOpen={showPreviewModal}
        onClose={() => setShowPreviewModal(false)}
        data={{
          title: formData.title,
          description: formData.description,
          priceDollars: formData.priceDollars,
          originalPriceDollars: formData.originalPriceDollars,
          categoryName: selectedCategoryObj?.name,
          condition: formData.condition,
          brand: formData.brand,
          stock: formData.stock,
          images: images,
          shippingProcessing: formData.processingTime,
          domesticShippingCost: "Free Shipping",
          returnPolicyText: "14-Day Return Guarantee",
          variants: variantsList,
        }}
      />
    </div>
  );
}
