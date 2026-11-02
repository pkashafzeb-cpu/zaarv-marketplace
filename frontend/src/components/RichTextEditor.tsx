"use client";

import { useState } from "react";
import { 
  Bold, 
  Italic, 
  Underline, 
  Heading1, 
  Heading2, 
  List, 
  ListOrdered, 
  Link as LinkIcon, 
  Eye, 
  Edit3 
} from "lucide-react";

interface RichTextEditorProps {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  maxLength?: number;
}

export default function RichTextEditor({
  value,
  onChange,
  placeholder = "Describe your item in detail (materials, sizing, history, condition)...",
  maxLength = 10000
}: RichTextEditorProps) {
  const [isPreview, setIsPreview] = useState(false);

  const applyFormat = (prefix: string, suffix: string = "") => {
    const textarea = document.getElementById("rich-desc-textarea") as HTMLTextAreaElement;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = value.substring(start, end);
    const replacement = `${prefix}${selected || "text"}${suffix}`;
    const nextVal = value.substring(0, start) + replacement + value.substring(end);
    onChange(nextVal);

    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + prefix.length, start + prefix.length + (selected ? selected.length : 4));
    }, 10);
  };

  return (
    <div className="border border-gray-200 rounded-sm bg-white overflow-hidden shadow-sm focus-within:border-green-800 transition-colors">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between px-3 py-2 border-b border-gray-100 bg-gray-50/70 text-gray-700">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => applyFormat("**", "**")}
            className="p-1.5 hover:bg-gray-200 rounded text-gray-700 hover:text-black transition-colors"
            title="Bold"
          >
            <Bold className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => applyFormat("*", "*")}
            className="p-1.5 hover:bg-gray-200 rounded text-gray-700 hover:text-black transition-colors"
            title="Italic"
          >
            <Italic className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => applyFormat("<u>", "</u>")}
            className="p-1.5 hover:bg-gray-200 rounded text-gray-700 hover:text-black transition-colors"
            title="Underline"
          >
            <Underline className="w-4 h-4" />
          </button>
          <div className="h-4 w-px bg-gray-300 mx-1" />
          <button
            type="button"
            onClick={() => applyFormat("### ")}
            className="p-1.5 hover:bg-gray-200 rounded text-gray-700 hover:text-black transition-colors"
            title="Heading"
          >
            <Heading1 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => applyFormat("#### ")}
            className="p-1.5 hover:bg-gray-200 rounded text-gray-700 hover:text-black transition-colors"
            title="Subheading"
          >
            <Heading2 className="w-4 h-4" />
          </button>
          <div className="h-4 w-px bg-gray-300 mx-1" />
          <button
            type="button"
            onClick={() => applyFormat("- ")}
            className="p-1.5 hover:bg-gray-200 rounded text-gray-700 hover:text-black transition-colors"
            title="Bullet List"
          >
            <List className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => applyFormat("1. ")}
            className="p-1.5 hover:bg-gray-200 rounded text-gray-700 hover:text-black transition-colors"
            title="Numbered List"
          >
            <ListOrdered className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => applyFormat("[Link Title](https://", ")")}
            className="p-1.5 hover:bg-gray-200 rounded text-gray-700 hover:text-black transition-colors"
            title="Insert Link"
          >
            <LinkIcon className="w-4 h-4" />
          </button>
        </div>

        {/* View Toggle */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsPreview(!isPreview)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded bg-white border border-gray-200 hover:bg-gray-100 text-gray-700 transition-colors"
          >
            {isPreview ? (
              <>
                <Edit3 className="w-3.5 h-3.5" /> Edit
              </>
            ) : (
              <>
                <Eye className="w-3.5 h-3.5" /> Preview
              </>
            )}
          </button>
        </div>
      </div>

      {/* Content Area */}
      {isPreview ? (
        <div className="p-4 min-h-[160px] max-h-[320px] overflow-y-auto text-sm text-gray-800 prose prose-sm max-w-none whitespace-pre-wrap">
          {value ? (
            value
          ) : (
            <p className="text-gray-400 italic">No description provided yet.</p>
          )}
        </div>
      ) : (
        <textarea
          id="rich-desc-textarea"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          maxLength={maxLength}
          rows={7}
          placeholder={placeholder}
          className="w-full p-4 text-sm text-gray-900 placeholder-gray-400 focus:outline-none resize-y min-h-[160px]"
        />
      )}

      {/* Footer Info */}
      <div className="flex items-center justify-between px-4 py-1.5 bg-gray-50/50 border-t border-gray-100 text-[11px] text-gray-400 font-mono">
        <span>Markdown supported</span>
        <span>
          {value.length} / {maxLength.toLocaleString()} characters
        </span>
      </div>
    </div>
  );
}
