"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { 
  ArrowLeft, 
  Shield, 
  HelpCircle, 
  FileText, 
  CheckCircle2, 
  Truck, 
  Scale, 
  Lock, 
  Mail, 
  DollarSign, 
  Clock, 
  AlertTriangle,
  ChevronRight
} from "lucide-react";

type InfoTab = 
  | "overview" 
  | "guarantee" 
  | "terms" 
  | "privacy" 
  | "shipping" 
  | "resolution" 
  | "selling" 
  | "contact";

function InfoContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const initialTab = (searchParams.get("tab") as InfoTab) || "overview";
  const [activeTab, setActiveTab] = useState<InfoTab>(initialTab);

  useEffect(() => {
    const tabFromUrl = searchParams.get("tab") as InfoTab;
    if (tabFromUrl && tabFromUrl !== activeTab) {
      setActiveTab(tabFromUrl);
    }
  }, [searchParams]);

  const handleTabChange = (tab: InfoTab) => {
    setActiveTab(tab);
    router.push(`/info?tab=${tab}`, { scroll: false });
  };

  const navItems = [
    { id: "overview" as InfoTab, label: "Overview & Help Center", icon: HelpCircle },
    { id: "guarantee" as InfoTab, label: "Money Back Guarantee", icon: Shield },
    { id: "terms" as InfoTab, label: "User Agreement & Terms", icon: FileText },
    { id: "privacy" as InfoTab, label: "Privacy & Data Security", icon: Lock },
    { id: "shipping" as InfoTab, label: "Shipping, Rates & Times", icon: Truck },
    { id: "resolution" as InfoTab, label: "Disputes & Resolution", icon: Scale },
    { id: "selling" as InfoTab, label: "Seller Policies & Fees", icon: DollarSign },
    { id: "contact" as InfoTab, label: "Contact & Escalations", icon: Mail },
  ];

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col font-sans">
      {/* Top Header */}
      <header className="bg-white border-b border-gray-200 py-4 sticky top-0 z-30 shadow-xs">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/" className="text-2xl font-black text-green-800 tracking-tighter">
              ZAARVE
            </Link>
            <span className="text-xs text-gray-400 border-l border-gray-200 pl-3 font-medium hidden sm:inline">
              Policy & Trust Center
            </span>
          </div>
          <Link href="/" className="text-xs font-semibold text-green-800 hover:text-green-900 flex items-center gap-1.5 transition-colors">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Storefront
          </Link>
        </div>
      </header>

      {/* Hero Banner */}
      <div className="bg-green-900 text-white py-10 px-4">
        <div className="max-w-6xl mx-auto text-center sm:text-left">
          <span className="text-xs font-bold uppercase tracking-wider text-green-300 bg-white/10 px-2.5 py-1 rounded-sm">
            Trust, Safety & Governance
          </span>
          <h1 className="text-2xl sm:text-4xl font-extrabold mt-3 tracking-tight">
            ZAARVE Legal, Help & Policy Center
          </h1>
          <p className="text-green-100 text-sm sm:text-base mt-2 max-w-2xl">
            Everything you need to know about secure multi-vendor transactions, buyer protection, international shipping, escrow settlement, and privacy standards.
          </p>
        </div>
      </div>

      {/* Main Content Layout */}
      <main className="max-w-7xl 2xl:max-w-[1536px] mx-auto px-4 sm:px-6 py-6 sm:py-8 flex-1 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 lg:gap-8">
          {/* Sidebar Nav */}
          <aside className="lg:col-span-1">
            <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider px-1 sm:px-3 mb-2">
              Browse Policies
            </p>
            <div className="flex lg:flex-col gap-1.5 overflow-x-auto no-scrollbar pb-2 lg:pb-0">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleTabChange(item.id)}
                    className={`flex-shrink-0 lg:w-full flex items-center justify-between px-3.5 py-2.5 text-xs font-semibold rounded-sm transition-all text-left whitespace-nowrap lg:whitespace-normal ${
                      isActive
                        ? "bg-green-800 text-white shadow-xs"
                        : "text-gray-600 bg-white lg:bg-transparent border border-gray-100 lg:border-transparent hover:bg-gray-100 hover:text-gray-900"
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <Icon className={`w-4 h-4 ${isActive ? "text-green-200" : "text-gray-400"}`} />
                      <span>{item.label}</span>
                    </div>
                    <ChevronRight className={`hidden lg:block w-3.5 h-3.5 ${isActive ? "text-white" : "text-gray-300"}`} />
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Content Pane */}
          <section className="lg:col-span-3 bg-white border border-gray-200 rounded-sm p-4 sm:p-8 lg:p-10 shadow-xs">
            {/* OVERVIEW TAB */}
            {activeTab === "overview" && (
              <div className="space-y-8 animate-in fade-in duration-300">
                <div>
                  <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-2">Welcome to the ZAARVE Trust Center</h2>
                  <p className="text-sm text-gray-600 leading-relaxed">
                    ZAARVE connects global buyers with independent, verified Pakistani sellers and artisans. We enforce escrow-protected transactions, multi-vendor order integrity, and automated platform governance to ensure every purchase is dependable and transparent.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                  <div 
                    onClick={() => handleTabChange("guarantee")}
                    className="p-5 border border-gray-100 rounded-sm bg-gray-50 hover:border-green-800/30 hover:bg-green-50/20 cursor-pointer transition-all"
                  >
                    <div className="w-9 h-9 rounded-full bg-green-100 text-green-800 flex items-center justify-center mb-3">
                      <Shield className="w-5 h-5" />
                    </div>
                    <h3 className="font-bold text-gray-900 text-sm mb-1">Money Back Guarantee</h3>
                    <p className="text-xs text-gray-500 leading-relaxed">
                      Funds are held in escrow until carrier tracking confirms delivery or the return window closes.
                    </p>
                  </div>

                  <div 
                    onClick={() => handleTabChange("shipping")}
                    className="p-5 border border-gray-100 rounded-sm bg-gray-50 hover:border-green-800/30 hover:bg-green-50/20 cursor-pointer transition-all"
                  >
                    <div className="w-9 h-9 rounded-full bg-blue-100 text-blue-800 flex items-center justify-center mb-3">
                      <Truck className="w-5 h-5" />
                    </div>
                    <h3 className="font-bold text-gray-900 text-sm mb-1">Shipping & Tracking</h3>
                    <p className="text-xs text-gray-500 leading-relaxed">
                      Pakistan-to-US and international shipping rules, express courier milestones, and delivery estimates.
                    </p>
                  </div>

                  <div 
                    onClick={() => handleTabChange("resolution")}
                    className="p-5 border border-gray-100 rounded-sm bg-gray-50 hover:border-green-800/30 hover:bg-green-50/20 cursor-pointer transition-all"
                  >
                    <div className="w-9 h-9 rounded-full bg-purple-100 text-purple-800 flex items-center justify-center mb-3">
                      <Scale className="w-5 h-5" />
                    </div>
                    <h3 className="font-bold text-gray-900 text-sm mb-1">Disputes & Returns</h3>
                    <p className="text-xs text-gray-500 leading-relaxed">
                      Full dispute arbitration framework with admin intervention, return labels, and immediate refund processing.
                    </p>
                  </div>

                  <div 
                    onClick={() => handleTabChange("privacy")}
                    className="p-5 border border-gray-100 rounded-sm bg-gray-50 hover:border-green-800/30 hover:bg-green-50/20 cursor-pointer transition-all"
                  >
                    <div className="w-9 h-9 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center mb-3">
                      <Lock className="w-5 h-5" />
                    </div>
                    <h3 className="font-bold text-gray-900 text-sm mb-1">Privacy & KYC Security</h3>
                    <p className="text-xs text-gray-500 leading-relaxed">
                      Zero data selling. National identity (CNIC) and bank records are stored in encrypted, private compartments.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* MONEY BACK GUARANTEE TAB */}
            {activeTab === "guarantee" && (
              <div className="space-y-6 animate-in fade-in duration-300">
                <div className="border-b border-gray-100 pb-4">
                  <span className="text-[11px] font-bold text-green-800 uppercase tracking-wider">Buyer Protection</span>
                  <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mt-1">ZAARVE Money Back Guarantee</h2>
                </div>

                <div className="prose prose-sm text-gray-600 max-w-none space-y-4 text-xs sm:text-sm leading-relaxed">
                  <p>
                    The <strong>ZAARVE Money Back Guarantee</strong> covers virtually all items purchased on the marketplace. When you purchase from an independent seller on ZAARVE, your transaction is protected by our automated platform escrow.
                  </p>

                  <h3 className="text-base font-bold text-gray-900 pt-2">1. What is Covered?</h3>
                  <ul className="list-disc pl-5 space-y-1">
                    <li><strong>Item Not Received:</strong> If tracking indicates your parcel was never delivered within the estimated window.</li>
                    <li><strong>Faulty, Damaged, or Incomplete:</strong> If the product arrives broken, missing parts, or differing substantially from the listing.</li>
                    <li><strong>Counterfeit or Prohibited:</strong> If an item violates verified authenticity standards.</li>
                  </ul>

                  <h3 className="text-base font-bold text-gray-900 pt-2">2. How Escrow Protection Works</h3>
                  <p>
                    When a buyer checks out, payment is captured securely. However, the seller is <em>not credited immediately</em>. The seller amount remains in <strong>PENDING ESCROW</strong>. Funds are only moved to <strong>AVAILABLE</strong> balance after the courier confirms successful delivery and the 14-day dispute window concludes.
                  </p>

                  <h3 className="text-base font-bold text-gray-900 pt-2">3. Claim Resolution Timeline</h3>
                  <p>
                    Buyers have up to 14 days post-delivery to open a return or dispute request via their <Link href="/profile/orders" className="text-green-800 font-semibold underline">My Orders</Link> dashboard. Sellers are provided 48 business hours to respond. If unresolved, ZAARVE Admin arbitration steps in to issue an instant full or partial refund.
                  </p>
                </div>
              </div>
            )}

            {/* USER AGREEMENT & TERMS TAB */}
            {activeTab === "terms" && (
              <div className="space-y-6 animate-in fade-in duration-300">
                <div className="border-b border-gray-100 pb-4">
                  <span className="text-[11px] font-bold text-green-800 uppercase tracking-wider">Legal Framework</span>
                  <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mt-1">User Agreement & Terms of Service</h2>
                </div>

                <div className="prose prose-sm text-gray-600 max-w-none space-y-4 text-xs sm:text-sm leading-relaxed">
                  <p>
                    Welcome to ZAARVE. By registering, browsing, listing, or purchasing on this platform, you agree to these terms between yourself and ZAARVE Marketplace Inc.
                  </p>

                  <h3 className="text-base font-bold text-gray-900 pt-2">1. The Role of ZAARVE</h3>
                  <p>
                    ZAARVE operates a multi-vendor marketplace technology platform. Sellers maintain independent commercial ownership over their listings, prices, fulfillment profiles, and customer communication. ZAARVE acts as the platform orchestrator, escrow holder, and dispute arbitrator.
                  </p>

                  <h3 className="text-base font-bold text-gray-900 pt-2">2. Account Integrity & Security</h3>
                  <p>
                    Users must provide accurate, lawful information. Passwords must meet minimum security thresholds. Any unauthorized account access, credential stuffing, or abuse of the escrow release system will result in immediate suspension and notification to law enforcement authorities.
                  </p>

                  <h3 className="text-base font-bold text-gray-900 pt-2">3. Currency & Integer Precision</h3>
                  <p>
                    All marketplace pricing and ledger balances are computed strictly in US Dollars ($ USD) with integer-cent accuracy on the backend to eliminate currency floating-point errors.
                  </p>

                  <h3 className="text-base font-bold text-gray-900 pt-2">4. Prohibited Goods & Services</h3>
                  <p>
                    Sellers may not list counterfeit items, weapons, narcotics, hazardous chemicals, or adult content. All product listings are subject to automated audit checks and human administrator moderation.
                  </p>
                </div>
              </div>
            )}

            {/* PRIVACY & DATA SECURITY TAB */}
            {activeTab === "privacy" && (
              <div className="space-y-6 animate-in fade-in duration-300">
                <div className="border-b border-gray-100 pb-4">
                  <span className="text-[11px] font-bold text-green-800 uppercase tracking-wider">Information Security</span>
                  <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mt-1">Privacy Policy & KYC Safeguards</h2>
                </div>

                <div className="prose prose-sm text-gray-600 max-w-none space-y-4 text-xs sm:text-sm leading-relaxed">
                  <p>
                    ZAARVE is committed to safeguarding personal and transactional privacy for all users.
                  </p>

                  <h3 className="text-base font-bold text-gray-900 pt-2">1. Seller Identity & KYC Documents</h3>
                  <p>
                    Under Pakistan and international financial compliance regulations, sellers must submit verifiable National Identity (CNIC / Passport) and bank statement documentation. <strong>These files are never publicly hosted.</strong> They are held in isolated, private, access-controlled storage accessible strictly by authorized ZAARVE compliance auditors.
                  </p>

                  <h3 className="text-base font-bold text-gray-900 pt-2">2. Payment Card Security</h3>
                  <p>
                    ZAARVE <strong>never</strong> receives, processes, or stores raw payment card numbers or CVV codes. All payments are tokenized and processed via certified PCI-DSS compliant payment gateways.
                  </p>

                  <h3 className="text-base font-bold text-gray-900 pt-2">3. Zero Data Monetization</h3>
                  <p>
                    We never sell, rent, or lease buyer or seller data to advertising brokers or third-party marketers. Customer contact details are shared with sellers strictly for shipping label creation and customs clearance.
                  </p>
                </div>
              </div>
            )}

            {/* SHIPPING & RATES TAB */}
            {activeTab === "shipping" && (
              <div className="space-y-6 animate-in fade-in duration-300">
                <div className="border-b border-gray-100 pb-4">
                  <span className="text-[11px] font-bold text-green-800 uppercase tracking-wider">Logistics & Transit</span>
                  <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mt-1">Cross-Border Shipping, Rates & Times</h2>
                </div>

                <div className="prose prose-sm text-gray-600 max-w-none space-y-4 text-xs sm:text-sm leading-relaxed">
                  <p>
                    ZAARVE powers cross-border e-commerce connecting manufacturing hubs and craft artisans in Pakistan directly with buyers across the United States, United Kingdom, and globally.
                  </p>

                  <div className="bg-gray-50 border border-gray-200 rounded-sm p-4 my-3">
                    <h4 className="font-bold text-gray-900 text-xs mb-2">Standard Transit Expectations</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div>
                        <span className="font-semibold text-gray-700">Express Courier (DHL/FedEx):</span>
                        <p className="text-gray-500">4 – 7 business days door-to-door</p>
                      </div>
                      <div>
                        <span className="font-semibold text-gray-700">Standard Tracked EMS:</span>
                        <p className="text-gray-500">8 – 14 business days door-to-door</p>
                      </div>
                    </div>
                  </div>

                  <h3 className="text-base font-bold text-gray-900 pt-2">1. Tracking Milestones</h3>
                  <p>
                    Every shipment is assigned an international tracking number with status updates:
                    <br />
                    <code>CONFIRMED ➔ PROCESSING ➔ DISPATCHED ➔ IN_TRANSIT ➔ DELIVERED</code>
                  </p>

                  <h3 className="text-base font-bold text-gray-900 pt-2">2. Customs, Import Duties & Taxes</h3>
                  <p>
                    Orders under Section 321 de minimis threshold ($800 USD into the United States) enter duty-free. For destinations with VAT or local duties, charges are clearly itemized during checkout where applicable.
                  </p>
                </div>
              </div>
            )}

            {/* DISPUTES & RESOLUTION TAB */}
            {activeTab === "resolution" && (
              <div className="space-y-6 animate-in fade-in duration-300">
                <div className="border-b border-gray-100 pb-4">
                  <span className="text-[11px] font-bold text-green-800 uppercase tracking-wider">Fair Arbitration</span>
                  <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mt-1">Disputes, Returns & Arbitration</h2>
                </div>

                <div className="prose prose-sm text-gray-600 max-w-none space-y-4 text-xs sm:text-sm leading-relaxed">
                  <p>
                    Our automated Resolution Engine guarantees fair outcomes between customers and independent sellers without lengthy phone queues.
                  </p>

                  <div className="space-y-3">
                    <div className="border border-gray-100 p-3.5 rounded bg-gray-50">
                      <span className="text-xs font-bold text-green-800">Step 1: File Request</span>
                      <p className="text-xs text-gray-600 mt-0.5">
                        Open your order in <Link href="/profile/orders" className="text-green-800 underline">My Orders</Link> and select &ldquo;Open Dispute / Return&rdquo;. Upload photos and specify your reason.
                      </p>
                    </div>

                    <div className="border border-gray-100 p-3.5 rounded bg-gray-50">
                      <span className="text-xs font-bold text-green-800">Step 2: Seller Direct Negotiation</span>
                      <p className="text-xs text-gray-600 mt-0.5">
                        The seller has 48 hours to accept return, offer a replacement, or issue an immediate refund.
                      </p>
                    </div>

                    <div className="border border-gray-100 p-3.5 rounded bg-gray-50">
                      <span className="text-xs font-bold text-green-800">Step 3: Admin Arbitration</span>
                      <p className="text-xs text-gray-600 mt-0.5">
                        If no agreement is reached, the dispute escalates to ZAARVE Support. Admin review is final and refund is automatically credited back to your original payment method.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* SELLER POLICIES TAB */}
            {activeTab === "selling" && (
              <div className="space-y-6 animate-in fade-in duration-300">
                <div className="border-b border-gray-100 pb-4">
                  <span className="text-[11px] font-bold text-green-800 uppercase tracking-wider">Merchant Governance</span>
                  <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mt-1">Seller Policies, Fees & Payouts</h2>
                </div>

                <div className="prose prose-sm text-gray-600 max-w-none space-y-4 text-xs sm:text-sm leading-relaxed">
                  <p>
                    Selling on ZAARVE allows independent merchants to build direct global export relationships.
                  </p>

                  <h3 className="text-base font-bold text-gray-900 pt-2">1. Onboarding Requirements</h3>
                  <p>
                    All sellers must complete KYC verification at <Link href="/seller/kyc" className="text-green-800 font-semibold underline">Seller KYC Center</Link>. Requirements include valid CNIC / National Tax Number (NTN) and local commercial bank account in good standing.
                  </p>

                  <h3 className="text-base font-bold text-gray-900 pt-2">2. Fee Schedule & Ledger Accounting</h3>
                  <p>
                    ZAARVE charges a transparent platform commission (typically 5% – 10% configurable by administration) and a nominal per-order handling fee. Commissions are deducted automatically at time of order creation and recorded transparently in the <Link href="/seller/ledger" className="text-green-800 font-semibold underline">Seller Ledger</Link>.
                  </p>

                  <h3 className="text-base font-bold text-gray-900 pt-2">3. Payout Cycles</h3>
                  <p>
                    Payouts are disbursed to verified seller bank accounts or digital wallets upon request once available funds exceed the minimum payout threshold ($25.00 USD).
                  </p>
                </div>
              </div>
            )}

            {/* CONTACT & SUPPORT TAB */}
            {activeTab === "contact" && (
              <div className="space-y-6 animate-in fade-in duration-300">
                <div className="border-b border-gray-100 pb-4">
                  <span className="text-[11px] font-bold text-green-800 uppercase tracking-wider">Support Center</span>
                  <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mt-1">Contact ZAARVE Support & Escalations</h2>
                </div>

                <div className="space-y-4 text-xs sm:text-sm text-gray-600 leading-relaxed">
                  <p>
                    Need assistance with an existing order, seller verification, or technical question? Our operations desk is available 24/7.
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                    <div className="p-4 border border-gray-200 rounded-sm">
                      <h4 className="font-bold text-gray-900 text-sm mb-1">Customer & Buyer Support</h4>
                      <p className="text-xs text-gray-500 mb-2">Order tracking, return assistance, guarantee claims</p>
                      <span className="text-xs font-semibold text-green-800">support@zaarve.com</span>
                    </div>

                    <div className="p-4 border border-gray-200 rounded-sm">
                      <h4 className="font-bold text-gray-900 text-sm mb-1">Seller & Merchant Desk</h4>
                      <p className="text-xs text-gray-500 mb-2">KYC verification, payout issues, store setup</p>
                      <span className="text-xs font-semibold text-green-800">merchants@zaarve.com</span>
                    </div>
                  </div>

                  <div className="mt-6 p-4 bg-gray-50 border border-gray-100 rounded-sm text-xs text-gray-500">
                    <strong>Response Guarantee:</strong> Inquiries submitted through our resolution portal receive an initial response within 12 business hours.
                  </div>
                </div>
              </div>
            )}
          </section>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-gray-200 bg-white py-6 text-center text-xs text-gray-500">
        &copy; {new Date().getFullYear()} ZAARVE Marketplace Inc. All rights reserved. English Edition.
      </footer>
    </div>
  );
}

export default function InfoPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-gray-50 flex items-center justify-center text-xs text-gray-400">Loading policy center...</div>}>
      <InfoContent />
    </Suspense>
  );
}
