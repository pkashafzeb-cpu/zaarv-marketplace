"use client";

import { useState, useEffect } from "react";
import api from "@/lib/api";
import {
  Plus, Edit, Trash2, FolderTree, AlertCircle, Save, X,
  ChevronDown, ChevronRight, Tag, ToggleLeft, ToggleRight, ListFilter
} from "lucide-react";

type AttributeType = "TEXT" | "NUMBER" | "DROPDOWN" | "MULTI_SELECT" | "BOOLEAN";

interface CategoryAttribute {
  id: string;
  name: string;
  type: AttributeType;
  options: string[];
  isRequired: boolean;
  displayOrder: number;
  isFilterable: boolean;
}

interface Category {
  id: string;
  name: string;
  description?: string;
  _count?: { products: number };
  attributes?: CategoryAttribute[];
}

const ATTRIBUTE_TYPES: { value: AttributeType; label: string }[] = [
  { value: "TEXT", label: "Text" },
  { value: "NUMBER", label: "Number" },
  { value: "DROPDOWN", label: "Dropdown (single select)" },
  { value: "MULTI_SELECT", label: "Multi-select" },
  { value: "BOOLEAN", label: "Yes / No (Boolean)" },
];

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Category form
  const [showCatForm, setShowCatForm] = useState(false);
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [catFormData, setCatFormData] = useState({ name: "", description: "" });
  const [catSaving, setCatSaving] = useState(false);

  // Expanded category for attribute management
  const [expandedCatId, setExpandedCatId] = useState<string | null>(null);
  const [catAttributes, setCatAttributes] = useState<Record<string, CategoryAttribute[]>>({});
  const [loadingAttrs, setLoadingAttrs] = useState<Record<string, boolean>>({});

  // Attribute form
  const [showAttrForm, setShowAttrForm] = useState<Record<string, boolean>>({});
  const [attrFormData, setAttrFormData] = useState<Record<string, {
    name: string;
    type: AttributeType;
    options: string;
    isRequired: boolean;
    isFilterable: boolean;
    displayOrder: string;
  }>>({});
  const [attrSaving, setAttrSaving] = useState<Record<string, boolean>>({});

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      const res = await api.get('/categories');
      if (res.data.success) setCategories(res.data.data);
    } catch (err) {
      setError("Failed to load categories.");
    } finally {
      setLoading(false);
    }
  };

  const fetchAttributes = async (categoryId: string) => {
    setLoadingAttrs(prev => ({ ...prev, [categoryId]: true }));
    try {
      const res = await api.get(`/categories/${categoryId}/attributes`);
      if (res.data.success) {
        setCatAttributes(prev => ({ ...prev, [categoryId]: res.data.data }));
      }
    } catch (err) {
      console.error("Failed to load attributes");
    } finally {
      setLoadingAttrs(prev => ({ ...prev, [categoryId]: false }));
    }
  };

  const toggleExpand = (catId: string) => {
    if (expandedCatId === catId) {
      setExpandedCatId(null);
    } else {
      setExpandedCatId(catId);
      if (!catAttributes[catId]) {
        fetchAttributes(catId);
      }
    }
  };

  const handleCatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCatSaving(true);
    setError("");
    try {
      if (editingCatId) {
        const res = await api.put(`/categories/${editingCatId}`, catFormData);
        if (res.data.success) {
          setCategories(prev => prev.map(c => c.id === editingCatId ? { ...c, ...res.data.data } : c));
        }
      } else {
        const res = await api.post('/categories', catFormData);
        if (res.data.success) {
          setCategories(prev => [...prev, res.data.data]);
        }
      }
      resetCatForm();
    } catch (err: any) {
      setError(err.response?.data?.error || "Failed to save category.");
    } finally {
      setCatSaving(false);
    }
  };

  const handleCatEdit = (cat: Category) => {
    setEditingCatId(cat.id);
    setCatFormData({ name: cat.name, description: cat.description || "" });
    setShowCatForm(true);
  };

  const handleCatDelete = async (id: string) => {
    if (!confirm("Are you sure? Products in this category may be affected.")) return;
    try {
      await api.delete(`/categories/${id}`);
      setCategories(prev => prev.filter(c => c.id !== id));
    } catch (err: any) {
      alert(err.response?.data?.error || "Failed to delete category.");
    }
  };

  const resetCatForm = () => {
    setShowCatForm(false);
    setEditingCatId(null);
    setCatFormData({ name: "", description: "" });
  };

  const initAttrForm = (catId: string) => {
    setAttrFormData(prev => ({
      ...prev,
      [catId]: { name: "", type: "TEXT", options: "", isRequired: false, isFilterable: true, displayOrder: "0" }
    }));
    setShowAttrForm(prev => ({ ...prev, [catId]: true }));
  };

  const resetAttrForm = (catId: string) => {
    setShowAttrForm(prev => ({ ...prev, [catId]: false }));
  };

  const handleAttrSubmit = async (e: React.FormEvent, catId: string) => {
    e.preventDefault();
    const form = attrFormData[catId];
    if (!form) return;
    setAttrSaving(prev => ({ ...prev, [catId]: true }));
    try {
      const payload = {
        name: form.name,
        type: form.type,
        options: form.options ? form.options.split(",").map(o => o.trim()).filter(Boolean) : [],
        isRequired: form.isRequired,
        isFilterable: form.isFilterable,
        displayOrder: parseInt(form.displayOrder) || 0,
      };
      const res = await api.post(`/categories/${catId}/attributes`, payload);
      if (res.data.success) {
        setCatAttributes(prev => ({
          ...prev,
          [catId]: [...(prev[catId] || []), res.data.data]
        }));
        resetAttrForm(catId);
      }
    } catch (err: any) {
      alert(err.response?.data?.error || "Failed to create attribute.");
    } finally {
      setAttrSaving(prev => ({ ...prev, [catId]: false }));
    }
  };

  const handleAttrDelete = async (catId: string, attrId: string) => {
    if (!confirm("Delete this attribute? It will no longer appear in listing forms.")) return;
    try {
      await api.delete(`/categories/attributes/${attrId}`);
      setCatAttributes(prev => ({
        ...prev,
        [catId]: (prev[catId] || []).filter(a => a.id !== attrId)
      }));
    } catch (err: any) {
      alert(err.response?.data?.error || "Failed to delete attribute.");
    }
  };

  const attrTypeLabel = (type: AttributeType) =>
    ATTRIBUTE_TYPES.find(t => t.value === type)?.label || type;

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Categories</h1>
          <p className="mt-1 text-sm text-gray-500">Organize your product catalog and define listing attributes per category.</p>
        </div>
        <button
          onClick={() => { resetCatForm(); setShowCatForm(true); }}
          className="inline-flex items-center px-4 py-2.5 bg-green-800 hover:bg-green-900 text-white text-sm font-semibold rounded-sm transition-colors"
        >
          <Plus className="w-4 h-4 mr-2" /> Add Category
        </button>
      </div>

      {error && (
        <div className="bg-red-50 text-red-600 p-4 rounded-sm flex items-center">
          <AlertCircle className="w-5 h-5 mr-2 flex-shrink-0" /> {error}
        </div>
      )}

      {/* Category Create / Edit Form */}
      {showCatForm && (
        <form onSubmit={handleCatSubmit} className="bg-white rounded-sm border border-green-200 shadow-sm p-6 space-y-4">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-lg font-semibold text-gray-900">{editingCatId ? "Edit Category" : "New Category"}</h3>
            <button type="button" onClick={resetCatForm} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
              <input type="text" required value={catFormData.name}
                onChange={(e) => setCatFormData({ ...catFormData, name: e.target.value })}
                className="block w-full py-2.5 px-3 border border-gray-200 rounded-sm bg-gray-50 focus:bg-white focus:ring-2 focus:ring-green-800 focus:border-transparent transition-all sm:text-sm"
                placeholder="e.g. Home & Decor" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Description (optional)</label>
              <input type="text" value={catFormData.description}
                onChange={(e) => setCatFormData({ ...catFormData, description: e.target.value })}
                className="block w-full py-2.5 px-3 border border-gray-200 rounded-sm bg-gray-50 focus:bg-white focus:ring-2 focus:ring-green-800 focus:border-transparent transition-all sm:text-sm"
                placeholder="Brief description..." />
            </div>
          </div>
          <button type="submit" disabled={catSaving}
            className="inline-flex items-center px-6 py-2.5 bg-green-800 hover:bg-green-900 text-white font-semibold rounded-sm text-sm transition-colors disabled:opacity-50">
            <Save className="w-4 h-4 mr-2" /> {catSaving ? "Saving..." : editingCatId ? "Update Category" : "Create Category"}
          </button>
        </form>
      )}

      {/* Categories List */}
      {loading ? (
        <div className="flex justify-center py-16"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-800"></div></div>
      ) : categories.length === 0 ? (
        <div className="bg-white rounded-sm border border-gray-100 shadow-sm p-12 text-center">
          <FolderTree className="w-12 h-12 text-gray-200 mx-auto mb-4" />
          <h3 className="text-lg font-bold text-gray-900 mb-2">No categories</h3>
          <p className="text-gray-500">Create categories so sellers can organize their products.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {categories.map((cat) => (
            <div key={cat.id} className="bg-white rounded-sm border border-gray-100 shadow-sm overflow-hidden">
              {/* Category Row */}
              <div className="p-5 flex items-center justify-between gap-3">
                <button
                  onClick={() => toggleExpand(cat.id)}
                  className="flex items-center gap-3 flex-1 text-left group"
                >
                  <div className="p-2 bg-green-50 text-green-800 rounded-lg flex-shrink-0">
                    <FolderTree className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-gray-900 group-hover:text-green-800 transition-colors">{cat.name}</p>
                    <p className="text-xs text-gray-500 mt-0.5">{cat.description || "No description"}</p>
                    <p className="text-xs text-gray-400 mt-1">
                      {cat._count?.products || 0} products &middot;&nbsp;
                      <span className="text-green-700">
                        {catAttributes[cat.id]?.length ?? "?"} attributes
                      </span>
                    </p>
                  </div>
                  <span className="text-gray-400 ml-2">
                    {expandedCatId === cat.id ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                  </span>
                </button>
                <div className="flex gap-1 flex-shrink-0">
                  <button onClick={() => handleCatEdit(cat)}
                    className="p-2 text-gray-400 hover:text-green-800 hover:bg-green-50 rounded-lg transition-colors">
                    <Edit className="w-4 h-4" />
                  </button>
                  <button onClick={() => handleCatDelete(cat.id)}
                    className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Attributes Panel */}
              {expandedCatId === cat.id && (
                <div className="border-t border-gray-100 bg-gray-50 p-5">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <Tag className="w-4 h-4 text-green-700" />
                      <h4 className="text-sm font-semibold text-gray-800">Listing Attributes for "{cat.name}"</h4>
                    </div>
                    {!showAttrForm[cat.id] && (
                      <button
                        onClick={() => initAttrForm(cat.id)}
                        className="inline-flex items-center px-3 py-1.5 bg-green-800 hover:bg-green-900 text-white text-xs font-semibold rounded-sm transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5 mr-1" /> Add Attribute
                      </button>
                    )}
                  </div>

                  {/* Add Attribute Form */}
                  {showAttrForm[cat.id] && (
                    <form onSubmit={(e) => handleAttrSubmit(e, cat.id)}
                      className="bg-white rounded-sm border border-green-200 p-4 mb-4 space-y-3">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-semibold text-gray-700 uppercase tracking-wide">New Attribute</span>
                        <button type="button" onClick={() => resetAttrForm(cat.id)} className="text-gray-400 hover:text-gray-600">
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-gray-700 mb-1">Attribute Name *</label>
                          <input type="text" required
                            value={attrFormData[cat.id]?.name || ""}
                            onChange={e => setAttrFormData(prev => ({ ...prev, [cat.id]: { ...prev[cat.id], name: e.target.value } }))}
                            placeholder="e.g. Brand, Size, Color"
                            className="block w-full py-2 px-3 border border-gray-200 rounded-sm bg-gray-50 focus:bg-white focus:ring-2 focus:ring-green-800 focus:border-transparent text-sm" />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-gray-700 mb-1">Type *</label>
                          <select required
                            value={attrFormData[cat.id]?.type || "TEXT"}
                            onChange={e => setAttrFormData(prev => ({ ...prev, [cat.id]: { ...prev[cat.id], type: e.target.value as AttributeType } }))}
                            className="block w-full py-2 px-3 border border-gray-200 rounded-sm bg-gray-50 focus:bg-white focus:ring-2 focus:ring-green-800 text-sm">
                            {ATTRIBUTE_TYPES.map(t => (
                              <option key={t.value} value={t.value}>{t.label}</option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {/* Options field for DROPDOWN / MULTI_SELECT */}
                      {(attrFormData[cat.id]?.type === "DROPDOWN" || attrFormData[cat.id]?.type === "MULTI_SELECT") && (
                        <div>
                          <label className="block text-xs font-medium text-gray-700 mb-1">
                            Options <span className="text-gray-400 font-normal">(comma-separated)</span>
                          </label>
                          <input type="text"
                            value={attrFormData[cat.id]?.options || ""}
                            onChange={e => setAttrFormData(prev => ({ ...prev, [cat.id]: { ...prev[cat.id], options: e.target.value } }))}
                            placeholder="e.g. Red, Blue, Green"
                            className="block w-full py-2 px-3 border border-gray-200 rounded-sm bg-gray-50 focus:bg-white focus:ring-2 focus:ring-green-800 text-sm" />
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-gray-700 mb-1">Display Order</label>
                          <input type="number" min="0"
                            value={attrFormData[cat.id]?.displayOrder || "0"}
                            onChange={e => setAttrFormData(prev => ({ ...prev, [cat.id]: { ...prev[cat.id], displayOrder: e.target.value } }))}
                            className="block w-full py-2 px-3 border border-gray-200 rounded-sm bg-gray-50 focus:bg-white focus:ring-2 focus:ring-green-800 text-sm" />
                        </div>
                        <div className="flex items-end gap-2 pb-0.5">
                          <button type="button"
                            onClick={() => setAttrFormData(prev => ({ ...prev, [cat.id]: { ...prev[cat.id], isRequired: !prev[cat.id]?.isRequired } }))}
                            className={`flex items-center gap-1.5 text-xs font-medium px-3 py-2 rounded-sm border transition-colors ${attrFormData[cat.id]?.isRequired ? 'bg-green-50 border-green-300 text-green-800' : 'bg-gray-50 border-gray-200 text-gray-600'}`}
                          >
                            {attrFormData[cat.id]?.isRequired ? <ToggleRight className="w-4 h-4" /> : <ToggleLeft className="w-4 h-4" />}
                            Required
                          </button>
                        </div>
                        <div className="flex items-end gap-2 pb-0.5">
                          <button type="button"
                            onClick={() => setAttrFormData(prev => ({ ...prev, [cat.id]: { ...prev[cat.id], isFilterable: !prev[cat.id]?.isFilterable } }))}
                            className={`flex items-center gap-1.5 text-xs font-medium px-3 py-2 rounded-sm border transition-colors ${attrFormData[cat.id]?.isFilterable ? 'bg-green-50 border-green-300 text-green-800' : 'bg-gray-50 border-gray-200 text-gray-600'}`}
                          >
                            <ListFilter className="w-4 h-4" />
                            Filterable
                          </button>
                        </div>
                      </div>

                      <div className="flex gap-2 pt-1">
                        <button type="submit" disabled={attrSaving[cat.id]}
                          className="inline-flex items-center px-4 py-2 bg-green-800 hover:bg-green-900 text-white font-semibold rounded-sm text-xs transition-colors disabled:opacity-50">
                          <Save className="w-3.5 h-3.5 mr-1.5" /> {attrSaving[cat.id] ? "Saving..." : "Save Attribute"}
                        </button>
                        <button type="button" onClick={() => resetAttrForm(cat.id)}
                          className="px-4 py-2 border border-gray-200 text-gray-600 font-semibold rounded-sm text-xs hover:bg-gray-100 transition-colors">
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}

                  {/* Attributes Table */}
                  {loadingAttrs[cat.id] ? (
                    <div className="flex justify-center py-6"><div className="animate-spin rounded-full h-6 w-6 border-b-2 border-green-800"></div></div>
                  ) : !catAttributes[cat.id] || catAttributes[cat.id].length === 0 ? (
                    <div className="text-center py-8 text-gray-400">
                      <Tag className="w-8 h-8 mx-auto mb-2 opacity-30" />
                      <p className="text-sm">No attributes yet. Add some so sellers can fill in structured details when listing in this category.</p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto rounded-sm border border-gray-200">
                      <table className="w-full text-sm">
                        <thead className="bg-gray-100 text-xs font-semibold text-gray-600 uppercase tracking-wide">
                          <tr>
                            <th className="px-4 py-2.5 text-left">Name</th>
                            <th className="px-4 py-2.5 text-left">Type</th>
                            <th className="px-4 py-2.5 text-left">Options</th>
                            <th className="px-4 py-2.5 text-center">Required</th>
                            <th className="px-4 py-2.5 text-center">Filterable</th>
                            <th className="px-4 py-2.5 text-center">Order</th>
                            <th className="px-4 py-2.5 text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 bg-white">
                          {catAttributes[cat.id]
                            .sort((a, b) => a.displayOrder - b.displayOrder)
                            .map((attr) => (
                              <tr key={attr.id} className="hover:bg-gray-50 transition-colors">
                                <td className="px-4 py-3 font-medium text-gray-900">{attr.name}</td>
                                <td className="px-4 py-3 text-gray-600">
                                  <span className="inline-flex px-2 py-0.5 bg-blue-50 text-blue-700 text-xs rounded font-medium">
                                    {attrTypeLabel(attr.type)}
                                  </span>
                                </td>
                                <td className="px-4 py-3 text-gray-500 text-xs max-w-xs">
                                  {attr.options?.length > 0
                                    ? attr.options.slice(0, 4).join(", ") + (attr.options.length > 4 ? ` +${attr.options.length - 4} more` : "")
                                    : <span className="text-gray-300">—</span>}
                                </td>
                                <td className="px-4 py-3 text-center">
                                  {attr.isRequired
                                    ? <span className="inline-flex px-2 py-0.5 bg-red-50 text-red-700 text-xs rounded font-medium">Required</span>
                                    : <span className="text-gray-300 text-xs">Optional</span>}
                                </td>
                                <td className="px-4 py-3 text-center">
                                  {attr.isFilterable
                                    ? <span className="inline-flex px-2 py-0.5 bg-green-50 text-green-700 text-xs rounded font-medium">Yes</span>
                                    : <span className="text-gray-300 text-xs">No</span>}
                                </td>
                                <td className="px-4 py-3 text-center text-gray-500 text-xs">{attr.displayOrder}</td>
                                <td className="px-4 py-3 text-right">
                                  <button
                                    onClick={() => handleAttrDelete(cat.id, attr.id)}
                                    className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                                    title="Delete attribute"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </td>
                              </tr>
                            ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
