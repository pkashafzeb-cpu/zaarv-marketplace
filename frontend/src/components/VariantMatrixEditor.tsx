"use client";

import { useState } from "react";
import { Plus, Trash2, Layers, Check, Copy } from "lucide-react";

export interface VariantItem {
  id?: string;
  sku: string;
  priceDollars: string;
  stock: string;
  options: Record<string, string>;
  imageUrl?: string;
  isActive: boolean;
}

interface Props {
  variants: VariantItem[];
  basePriceDollars: string;
  onChange: (updated: VariantItem[]) => void;
}

export default function VariantMatrixEditor({ variants, basePriceDollars, onChange }: Props) {
  const [optionName, setOptionName] = useState("");
  const [optionValues, setOptionValues] = useState("");
  const [optionsList, setOptionsList] = useState<{ name: string; values: string[] }[]>([]);

  // Add an option type (e.g. "Color" with values "Red, Blue, Black")
  const handleAddOption = () => {
    if (!optionName.trim() || !optionValues.trim()) return;

    const values = optionValues
      .split(",")
      .map((v) => v.trim())
      .filter((v) => v.length > 0);

    if (values.length === 0) return;

    const newOptionsList = [...optionsList, { name: optionName.trim(), values }];
    setOptionsList(newOptionsList);
    setOptionName("");
    setOptionValues("");

    // Generate cartesian product
    generateMatrix(newOptionsList);
  };

  const generateMatrix = (opts: { name: string; values: string[] }[]) => {
    if (opts.length === 0) {
      onChange([]);
      return;
    }

    const cartesian = (arrays: any[][]): any[][] => {
      return arrays.reduce((acc, curr) => acc.flatMap((c) => curr.map((n) => [...c, n])), [[]]);
    };

    const arraysToCombine = opts.map((opt) => opt.values.map((val) => ({ [opt.name]: val })));
    const combinations = cartesian(arraysToCombine);

    const newVariants: VariantItem[] = combinations.map((comb, idx) => {
      const mergedOptions = Object.assign({}, ...comb);
      const skuSuffix = Object.values(mergedOptions).join("-").toUpperCase().replace(/\s+/g, "");

      return {
        sku: `VAR-${skuSuffix}`,
        priceDollars: basePriceDollars || "0.00",
        stock: "10",
        options: mergedOptions,
        isActive: true,
      };
    });

    onChange(newVariants);
  };

  const handleUpdateVariant = (index: number, field: keyof VariantItem, val: any) => {
    const updated = [...variants];
    updated[index] = { ...updated[index], [field]: val };
    onChange(updated);
  };

  const handleRemoveVariant = (index: number) => {
    const updated = variants.filter((_, i) => i !== index);
    onChange(updated);
  };

  const handleBulkPrice = (price: string) => {
    if (!price) return;
    const updated = variants.map((v) => ({ ...v, priceDollars: price }));
    onChange(updated);
  };

  const handleBulkStock = (stock: string) => {
    if (!stock) return;
    const updated = variants.map((v) => ({ ...v, stock: stock }));
    onChange(updated);
  };

  return (
    <div className="space-y-4">
      {/* Option Generator Bar */}
      <div className="p-4 bg-gray-50 border border-gray-200 rounded-sm">
        <p className="text-xs font-semibold text-gray-700 mb-2">
          Step 1: Add Variant Attributes (e.g. Size, Color, Material)
        </p>
        <div className="flex flex-col sm:flex-row items-center gap-2">
          <input
            type="text"
            value={optionName}
            onChange={(e) => setOptionName(e.target.value)}
            placeholder="Option Name (e.g. Size)"
            className="w-full sm:w-1/3 py-2 px-3 text-xs border border-gray-200 rounded bg-white focus:outline-none focus:ring-1 focus:ring-green-800"
          />
          <input
            type="text"
            value={optionValues}
            onChange={(e) => setOptionValues(e.target.value)}
            placeholder="Values comma-separated (e.g. S, M, L, XL)"
            className="w-full sm:w-1/2 py-2 px-3 text-xs border border-gray-200 rounded bg-white focus:outline-none focus:ring-1 focus:ring-green-800"
          />
          <button
            type="button"
            onClick={handleAddOption}
            className="w-full sm:w-auto inline-flex items-center justify-center px-4 py-2 bg-gray-900 hover:bg-black text-white text-xs font-semibold rounded whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5 mr-1" /> Add Option
          </button>
        </div>

        {optionsList.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 mt-3 pt-3 border-t border-gray-200">
            {optionsList.map((opt, i) => (
              <span
                key={i}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white border border-gray-200 text-xs font-medium text-gray-800 rounded shadow-2xs"
              >
                <strong>{opt.name}:</strong> {opt.values.join(", ")}
              </span>
            ))}
            <button
              type="button"
              onClick={() => {
                setOptionsList([]);
                onChange([]);
              }}
              className="text-[11px] text-red-600 hover:underline ml-auto"
            >
              Reset all options
            </button>
          </div>
        )}
      </div>

      {/* Variant Table & Bulk Actions */}
      {variants.length > 0 && (
        <div className="border border-gray-200 rounded-sm overflow-hidden bg-white">
          <div className="flex flex-wrap items-center justify-between p-3 bg-gray-50/70 border-b border-gray-200 gap-2 text-xs">
            <span className="font-semibold text-gray-900">
              Generated Matrix ({variants.length} combinations)
            </span>
            <div className="flex items-center gap-2">
              <span className="text-gray-500">Bulk Apply:</span>
              <button
                type="button"
                onClick={() => handleBulkPrice(basePriceDollars)}
                className="px-2 py-1 bg-white border border-gray-200 rounded text-gray-700 hover:bg-gray-100"
              >
                Sync Base Price (${basePriceDollars || "0.00"})
              </button>
              <button
                type="button"
                onClick={() => handleBulkStock("25")}
                className="px-2 py-1 bg-white border border-gray-200 rounded text-gray-700 hover:bg-gray-100"
              >
                Set All Stock: 25
              </button>
            </div>
          </div>

          <div className="overflow-x-auto max-h-[380px]">
            <table className="min-w-full divide-y divide-gray-200 text-xs">
              <thead className="bg-gray-50 sticky top-0 z-10">
                <tr>
                  <th className="px-4 py-2.5 text-left font-semibold text-gray-600">Variant Details</th>
                  <th className="px-4 py-2.5 text-left font-semibold text-gray-600">Variant SKU</th>
                  <th className="px-4 py-2.5 text-left font-semibold text-gray-600">Price ($ USD)</th>
                  <th className="px-4 py-2.5 text-left font-semibold text-gray-600">Stock Qty</th>
                  <th className="px-4 py-2.5 text-center font-semibold text-gray-600">Active</th>
                  <th className="px-4 py-2.5 text-right font-semibold text-gray-600">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {variants.map((v, idx) => (
                  <tr key={idx} className="hover:bg-gray-50/60">
                    <td className="px-4 py-2 font-medium text-gray-900">
                      {Object.entries(v.options).map(([k, val]) => (
                        <span key={k} className="mr-2">
                          <span className="text-gray-500">{k}:</span> {val}
                        </span>
                      ))}
                    </td>
                    <td className="px-4 py-2">
                      <input
                        type="text"
                        value={v.sku}
                        onChange={(e) => handleUpdateVariant(idx, "sku", e.target.value)}
                        className="py-1 px-2 border border-gray-200 rounded text-xs w-36 font-mono"
                      />
                    </td>
                    <td className="px-4 py-2">
                      <div className="relative w-28">
                        <span className="absolute left-2 top-1.5 text-gray-400">$</span>
                        <input
                          type="number"
                          step="0.01"
                          value={v.priceDollars}
                          onChange={(e) => handleUpdateVariant(idx, "priceDollars", e.target.value)}
                          className="pl-5 py-1 pr-2 border border-gray-200 rounded text-xs w-full"
                        />
                      </div>
                    </td>
                    <td className="px-4 py-2">
                      <input
                        type="number"
                        min="0"
                        value={v.stock}
                        onChange={(e) => handleUpdateVariant(idx, "stock", e.target.value)}
                        className="py-1 px-2 border border-gray-200 rounded text-xs w-20"
                      />
                    </td>
                    <td className="px-4 py-2 text-center">
                      <input
                        type="checkbox"
                        checked={v.isActive}
                        onChange={(e) => handleUpdateVariant(idx, "isActive", e.target.checked)}
                        className="rounded text-green-800 focus:ring-green-800 h-4 w-4"
                      />
                    </td>
                    <td className="px-4 py-2 text-right">
                      <button
                        type="button"
                        onClick={() => handleRemoveVariant(idx)}
                        className="text-gray-400 hover:text-red-600 p-1"
                        title="Remove combination"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
