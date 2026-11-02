"use client";

import { useEffect, useState } from "react";
import api from "@/lib/api";
import { Sparkles, HelpCircle } from "lucide-react";

interface CategoryAttribute {
  id: string;
  name: string;
  type: "TEXT" | "NUMBER" | "DROPDOWN" | "MULTI_SELECT" | "BOOLEAN";
  options: string[];
  isRequired: boolean;
  displayOrder: number;
}

interface Props {
  categoryId: string;
  values: Record<string, any>;
  onChange: (key: string, val: any) => void;
}

export default function CategoryAttributeSelector({ categoryId, values, onChange }: Props) {
  const [attributes, setAttributes] = useState<CategoryAttribute[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!categoryId) {
      setAttributes([]);
      return;
    }

    const fetchAttributes = async () => {
      setLoading(true);
      try {
        const res = await api.get(`/categories/${categoryId}/attributes`);
        if (res.data.success) {
          setAttributes(res.data.data);
        }
      } catch (err) {
        console.error("Failed to load category attributes", err);
      } finally {
        setLoading(false);
      }
    };

    fetchAttributes();
  }, [categoryId]);

  if (!categoryId) {
    return (
      <div className="p-4 bg-gray-50 border border-dashed border-gray-200 rounded text-center text-xs text-gray-500">
        Select a category above to load specific item attributes (e.g. Brand, Size, Storage, Material).
      </div>
    );
  }

  if (loading) {
    return (
      <div className="py-6 flex items-center justify-center gap-2 text-xs text-gray-500">
        <div className="w-4 h-4 border-2 border-green-800 border-t-transparent rounded-full animate-spin" />
        Loading category specifications...
      </div>
    );
  }

  if (attributes.length === 0) {
    return (
      <div className="p-3 bg-amber-50/60 border border-amber-200/60 rounded text-xs text-amber-800 flex items-center gap-2">
        <Sparkles className="w-4 h-4 text-amber-600 flex-shrink-0" />
        Standard category attributes apply. You can also specify custom dimensions and brand details below.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {attributes.map((attr) => {
        const val = values[attr.name] || "";

        return (
          <div key={attr.id} className="space-y-1">
            <label className="block text-xs font-semibold text-gray-700">
              {attr.name}
              {attr.isRequired && <span className="text-red-500 ml-1">*</span>}
            </label>

            {attr.type === "DROPDOWN" ? (
              <select
                value={val}
                onChange={(e) => onChange(attr.name, e.target.value)}
                className="w-full py-2 px-3 text-xs border border-gray-200 rounded bg-white focus:outline-none focus:ring-1 focus:ring-green-800"
              >
                <option value="">Select {attr.name}...</option>
                {attr.options.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            ) : attr.type === "NUMBER" ? (
              <input
                type="number"
                value={val}
                onChange={(e) => onChange(attr.name, e.target.value)}
                placeholder={`Enter ${attr.name}`}
                className="w-full py-2 px-3 text-xs border border-gray-200 rounded bg-white focus:outline-none focus:ring-1 focus:ring-green-800"
              />
            ) : attr.type === "BOOLEAN" ? (
              <div className="flex items-center gap-4 py-1.5">
                <label className="flex items-center gap-1.5 text-xs text-gray-700 cursor-pointer">
                  <input
                    type="radio"
                    name={`attr-${attr.id}`}
                    checked={val === true || val === "true"}
                    onChange={() => onChange(attr.name, true)}
                    className="text-green-800 focus:ring-green-800"
                  />
                  Yes
                </label>
                <label className="flex items-center gap-1.5 text-xs text-gray-700 cursor-pointer">
                  <input
                    type="radio"
                    name={`attr-${attr.id}`}
                    checked={val === false || val === "false"}
                    onChange={() => onChange(attr.name, false)}
                    className="text-green-800 focus:ring-green-800"
                  />
                  No
                </label>
              </div>
            ) : (
              <input
                type="text"
                value={val}
                onChange={(e) => onChange(attr.name, e.target.value)}
                placeholder={`e.g. ${attr.name}`}
                className="w-full py-2 px-3 text-xs border border-gray-200 rounded bg-white focus:outline-none focus:ring-1 focus:ring-green-800"
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
