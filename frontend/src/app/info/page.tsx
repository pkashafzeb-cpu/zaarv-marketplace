"use client";

import Link from "next/link";
import { ArrowLeft, Shield, HelpCircle, FileText, CheckCircle2 } from "lucide-react";

export default function InfoPage() {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col font-sans">
      <header className="bg-white border-b border-gray-200 py-4">
        <div className="max-w-5xl mx-auto px-4 flex items-center justify-between">
          <Link href="/" className="text-2xl font-black text-green-800 tracking-tighter">
            ZAARV
          </Link>
          <Link href="/" className="text-sm font-medium text-green-800 hover:underline flex items-center gap-1">
            <ArrowLeft className="w-4 h-4" /> Back to Store
          </Link>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-12 flex-1 w-full">
        <div className="bg-white rounded-sm border border-gray-200 p-8 sm:p-12 shadow-sm space-y-8">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-green-800 bg-green-50 px-2.5 py-1 rounded-sm">
              ZAARV Information Center
            </span>
            <h1 className="text-3xl font-bold text-gray-900 mt-3">Help, Policies & Legal</h1>
            <p className="text-gray-500 text-sm mt-1">Everything you need to know about buying, selling, security, and policies on ZAARV.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
            <div className="border border-gray-100 p-6 rounded-sm bg-gray-50 hover:border-gray-200 transition-colors">
              <div className="w-10 h-10 bg-green-100 text-green-800 rounded-sm flex items-center justify-center mb-4">
                <Shield className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-gray-900 text-base mb-2">Money Back Guarantee</h3>
              <p className="text-gray-600 text-sm leading-relaxed">
                Get the item you ordered or your money back. We protect all buyers with escrow-style payment holds until orders are delivered and verified.
              </p>
            </div>

            <div className="border border-gray-100 p-6 rounded-sm bg-gray-50 hover:border-gray-200 transition-colors">
              <div className="w-10 h-10 bg-green-100 text-green-800 rounded-sm flex items-center justify-center mb-4">
                <FileText className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-gray-900 text-base mb-2">User Agreement & Privacy</h3>
              <p className="text-gray-600 text-sm leading-relaxed">
                We strictly adhere to data privacy laws. KYC records, identity cards, and personal contact info are stored privately with strict encryption.
              </p>
            </div>

            <div className="border border-gray-100 p-6 rounded-sm bg-gray-50 hover:border-gray-200 transition-colors">
              <div className="w-10 h-10 bg-green-100 text-green-800 rounded-sm flex items-center justify-center mb-4">
                <HelpCircle className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-gray-900 text-base mb-2">Resolution Center & Support</h3>
              <p className="text-gray-600 text-sm leading-relaxed">
                Have an issue with an order? Contact our support team or file a dispute directly through your order tracking portal.
              </p>
            </div>

            <div className="border border-gray-100 p-6 rounded-sm bg-gray-50 hover:border-gray-200 transition-colors">
              <div className="w-10 h-10 bg-green-100 text-green-800 rounded-sm flex items-center justify-center mb-4">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-gray-900 text-base mb-2">Selling on ZAARV</h3>
              <p className="text-gray-600 text-sm leading-relaxed">
                Join thousands of independent sellers. Complete KYC identity verification to open your storefront and start listing items.
              </p>
              <Link href="/seller" className="inline-block mt-3 text-xs font-bold text-green-800 hover:underline">
                Go to Seller Portal &rarr;
              </Link>
            </div>
          </div>
        </div>
      </main>

      <footer className="border-t border-gray-200 bg-white py-6 text-center text-xs text-gray-500">
        &copy; {new Date().getFullYear()} ZAARV Marketplace. All rights reserved.
      </footer>
    </div>
  );
}
