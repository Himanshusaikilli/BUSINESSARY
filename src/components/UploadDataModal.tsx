import { ChangeEvent, useRef, useState } from 'react';
import { FileText, RotateCcw, Upload, X } from 'lucide-react';
import { parseUploadedReviews } from '../utils/reviewSynthesis';
import { ReviewItem } from '../types';

interface UploadDataModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportReviews: (businessName: string, reviews: ReviewItem[], sourceLabel: string) => void;
  onResetToSample: () => void;
  isDemo: boolean;
  currentBusinessName: string;
}

const SAMPLE_CSV = `platform,author,rating,date,text
Google,Rohan K.,5,2026-12-17,"Rich butter chicken and soft garlic butter naan with warm hospitality."
Zomato,Mira S.,3,2026-12-17,"Hyderabadi biryani tasted great, but the curry lid leaked slightly in transit."
Swiggy,Vikram D.,4,2026-12-16,"Reasonable lunch thali pricing and generous curry portions."`;

export function UploadDataModal({
  isOpen,
  onClose,
  onImportReviews,
  onResetToSample,
  isDemo,
  currentBusinessName,
}: UploadDataModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [businessName, setBusinessName] = useState(currentBusinessName);
  const [rawText, setRawText] = useState('');
  const [fileName, setFileName] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setFileName(file.name);
    try {
      const content = await file.text();
      setRawText(content);
    } catch {
      setError('Could not read the selected file.');
    }
  };

  const handleApply = () => {
    setError(null);
    if (!rawText.trim()) {
      setError('Upload a CSV or JSON file, or paste your reviews below.');
      return;
    }

    try {
      const parsed = parseUploadedReviews(rawText, fileName ?? 'pasted.csv');
      if (parsed.length === 0) {
        setError('No valid review entries were found. Check the CSV/JSON format.');
        return;
      }
      const labelName = businessName.trim() || 'Uploaded Business';
      onImportReviews(
        labelName,
        parsed,
        `Uploaded Data · ${fileName ?? 'Manual Paste'} (${parsed.length} reviews)`
      );
      onClose();
    } catch {
      setError('Could not parse your file. Use valid CSV columns or a JSON array of reviews.');
    }
  };

  const handleDownloadTemplate = () => {
    const blob = new Blob([SAMPLE_CSV], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'businessary-reviews-template.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#0D1B2A]/45 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="upload-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl bg-white border border-[#E8DFCE] shadow-2xl overflow-hidden animate-soft-in">
        <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-[#F1E9DB]">
          <div>
            <h2 id="upload-modal-title" className="font-display text-lg font-bold text-[#0D1B2A]">
              Import Review Data
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Google, Zomato, and Swiggy are not auto-connected. Upload exported reviews as CSV or JSON to update insights.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div>
            <label htmlFor="business-name-input" className="block text-xs font-medium text-slate-700 mb-1.5">
              Business name
            </label>
            <input
              id="business-name-input"
              type="text"
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              placeholder="e.g. Masala & Hearth"
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#E3D8C5] bg-white text-[#0D1B2A] focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/15 focus:outline-none transition-all"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-medium text-slate-700">CSV or JSON file</span>
              <button
                type="button"
                onClick={handleDownloadTemplate}
                className="text-xs font-medium text-[#0F766E] hover:underline cursor-pointer"
              >
                Download CSV template
              </button>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.json,text/csv,application/json"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full flex items-center justify-center gap-2 px-4 py-4 rounded-xl border border-dashed border-[#D6C9B3] bg-[#FAF6EE]/70 hover:bg-[#FAF6EE] hover:border-[#0D9488] text-sm font-medium text-slate-700 transition-colors cursor-pointer"
            >
              {fileName ? (
                <>
                  <FileText className="w-4 h-4 text-[#0D9488]" />
                  <span className="truncate">{fileName}</span>
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4 text-slate-500" />
                  <span>Choose CSV or JSON export</span>
                </>
              )}
            </button>
          </div>

          <div>
            <label htmlFor="paste-reviews" className="block text-xs font-medium text-slate-700 mb-1.5">
              Or paste CSV / JSON rows
            </label>
            <textarea
              id="paste-reviews"
              rows={4}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder={SAMPLE_CSV}
              className="w-full px-3.5 py-2.5 text-xs font-mono rounded-xl border border-[#E3D8C5] bg-white text-[#0D1B2A] placeholder:text-slate-400 focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/15 focus:outline-none resize-none transition-all"
            />
          </div>

          {error && (
            <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
              {error}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 bg-[#FAF6EE] border-t border-[#F1E9DB]">
          {!isDemo ? (
            <button
              type="button"
              onClick={() => {
                onResetToSample();
                onClose();
              }}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-[#0D1B2A] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Restore sample data</span>
            </button>
          ) : (
            <span className="text-xs text-slate-400">Stored locally in your browser</span>
          )}

          <div className="flex items-center gap-2.5 ml-auto">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-[#0D1B2A] transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleApply}
              className="px-4 py-2 text-xs font-medium rounded-lg bg-[#0D1B2A] text-white hover:bg-[#16283D] transition-colors cursor-pointer"
            >
              Apply Data
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
