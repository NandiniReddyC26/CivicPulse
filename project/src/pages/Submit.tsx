/**
 * Submit.tsx — File a new complaint with live AI analysis + duplicate check.
 *
 * Flow:
 *  1. User fills title, description, address, optional name/phone, images.
 *  2. As they type, we run the AI pipeline live so they see the predicted
 *     category, department, sentiment, priority, and summary BEFORE submitting.
 *  3. They can capture GPS coordinates (and auto reverse-geocode the address).
 *  4. Images are compressed client-side before being attached.
 *  5. On submit, we run duplicate detection first. If an exact or similar
 *     match is found, we offer to "Support existing" instead of creating a dup.
 */
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  MapPin, Upload, X, Sparkles, AlertTriangle, Loader2,
  CheckCircle2, ArrowRight, FileText, Bot,
} from 'lucide-react';
import { analyzeComplaint } from '../lib/ai';
import { compressImage, dataUrlBytes, formatBytes } from '../lib/image';
import { classifyComplaint, type Category } from '../lib/classifier';
import { detectDuplicates, submitComplaint, supportComplaint } from '../lib/db';
import type { Complaint } from '../lib/types';
import { PriorityBadge, SentimentBadge, CategoryBadge } from '../components/Badges';
import { formatDistance } from '../lib/geo';
import { MapPicker } from '../components/MapPicker';

interface DupResult {
  loading: boolean;
  matches: { complaint: Complaint; textSimilarity: number; distanceMeters: number | null; isExact: boolean; isSimilar: boolean; reasons: string[] }[];
}

export function Submit() {
  const navigate = useNavigate();

  // Form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [address, setAddress] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [anonymous, setAnonymous] = useState(false);
  const [images, setImages] = useState<string[]>([]);
  const [lat, setLat] = useState<number | null>(null);
  const [lng, setLng] = useState<number | null>(null);
  const [locality, setLocality] = useState('');

  // Submission state
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [dup, setDup] = useState<DupResult>({ loading: false, matches: [] });
  const [dupChecked, setDupChecked] = useState(false);
  const [supportedId, setSupportedId] = useState<string | null>(null);

  // Live AI preview (recomputed as the user types, debounced via useEffect).
  const [aiPreview, setAiPreview] = useState<ReturnType<typeof analyzeComplaint> | null>(null);
  useEffect(() => {
    if (!title.trim() && !description.trim()) { setAiPreview(null); return; }
    const t = setTimeout(() => {
      setAiPreview(analyzeComplaint({ title, description, hasImages: images.length > 0 }));
    }, 300);
    return () => clearTimeout(t);
  }, [title, description, images.length]);

  // Image upload + compress.
  async function handleFiles(files: FileList | null) {
    if (!files) return;
    for (const file of Array.from(files)) {
      try {
        const dataUrl = await compressImage(file, 1024, 0.7);
        setImages((prev) => [...prev, dataUrl]);
      } catch (e) {
        setError((e as Error).message);
      }
    }
  }

  // Handle map picker selection.
  function handleMapPick(r: { lat: number; lng: number; address: string; locality: string }) {
    if (r.lat === 0 && r.lng === 0 && !r.address) {
      setLat(null); setLng(null); setLocality('');
    } else {
      setLat(r.lat); setLng(r.lng); setLocality(r.locality);
      if (r.address) setAddress(r.address);
    }
  }

  // Run duplicate detection before submitting.
  async function runDuplicateCheck(category: Category): Promise<boolean> {
    setDup({ loading: true, matches: [] });
    setDupChecked(false);
    try {
      const matches = await detectDuplicates(
        title, description, category, lat, lng
      );
      // Hydrate each match into a full Complaint by fetching — but detectDuplicates
      // already returns CandidateComplaint; we just cast for display purposes.
      const enriched = matches.map((m) => ({
        ...m,
        complaint: m.complaint as unknown as Complaint,
      }));
      setDup({ loading: false, matches: enriched });
      setDupChecked(true);
      return matches.some((m) => m.isExact);
    } catch {
      setDup({ loading: false, matches: [] });
      setDupChecked(true);
      return false;
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !description.trim()) { setError('Title and description are required.'); return; }
    setError('');
    const category = aiPreview?.category ?? classifyComplaint(`${title} ${description}`).category;

    // 1. Duplicate check first.
    const hasExact = await runDuplicateCheck(category);
    if (hasExact) {
      // Stop — user must decide to support the existing complaint instead.
      window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
      return;
    }

    // 2. Submit.
    setSubmitting(true);
    try {
      const created = await submitComplaint({
        title, description,
        address: address || '',
        lat: lat,
        lng: lng,
        locality: locality,
        image_urls: images,
        submitted_by: anonymous ? null : (name || null),
        phone: anonymous ? null : (phone || null),
        anonymous,
      });
      navigate(`/complaint/${created.id}`);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSupport(complaintId: string) {
    setSubmitting(true);
    setError('');
    try {
      await supportComplaint(complaintId, anonymous ? null : (name || null));
      setSupportedId(complaintId);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  const canSubmit = title.trim() && description.trim() && !submitting;

  return (
    <div className="grid lg:grid-cols-3 gap-6">
      {/* Form */}
      <form onSubmit={handleSubmit} className="lg:col-span-2 space-y-5">
        <div className="glass p-6 space-y-5">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-brand-300" />
            <h2 className="section-title">Report a Complaint</h2>
          </div>

          <div>
            <label className="label">Complaint Title *</label>
            <input className="input" placeholder="e.g. Large pothole near the school gate"
              value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} />
          </div>

          <div>
            <label className="label">Description *</label>
            <textarea className="input min-h-[120px] resize-y" placeholder="Describe the problem in detail. When did it start? Who is affected? What is the impact?"
              value={description} onChange={(e) => setDescription(e.target.value)} maxLength={2000} />
            <div className="text-xs text-slate-500 mt-1">{description.length}/2000</div>
          </div>

          {/* Location picker */}
          <div>
            <label className="label">Complaint Location</label>
            <input className="input mb-3" placeholder="Address (auto-filled from map, or type manually)"
              value={address} onChange={(e) => setAddress(e.target.value)} />
            <MapPicker lat={lat} lng={lng} onChange={handleMapPick} />
            {lat != null && lng != null && (
              <div className="mt-2 flex items-center gap-2 text-xs text-accent-300">
                <MapPin className="w-3.5 h-3.5" />
                Pinned: {lat.toFixed(5)}, {lng.toFixed(5)}{locality ? ` — ${locality}` : ''}
              </div>
            )}
          </div>

          {/* Images */}
          <div>
            <label className="label">Evidence Images (compressed automatically)</label>
            <div className="flex flex-wrap gap-3">
              {images.map((img, i) => (
                <div key={i} className="relative group">
                  <img src={img} alt="" className="w-24 h-24 rounded-lg object-cover border border-white/10" />
                  <button type="button" onClick={() => setImages((p) => p.filter((_, idx) => idx !== i))}
                    className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-rose-500 text-white flex items-center justify-center text-xs opacity-0 group-hover:opacity-100 transition">
                    <X className="w-3.5 h-3.5" />
                  </button>
                  <div className="text-[10px] text-slate-500 mt-1 text-center">{formatBytes(dataUrlBytes(img))}</div>
                </div>
              ))}
              <label className="w-24 h-24 rounded-lg border-2 border-dashed border-white/15 hover:border-brand-500/50 flex flex-col items-center justify-center cursor-pointer text-slate-400 hover:text-brand-300 transition">
                <Upload className="w-5 h-5 mb-1" />
                <span className="text-[10px]">Upload</span>
                <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => handleFiles(e.target.files)} />
              </label>
            </div>
          </div>

          {/* Contact */}
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Your Name (optional)</label>
              <input className="input" placeholder="Anonymous allowed" value={name}
                onChange={(e) => setName(e.target.value)} disabled={anonymous} />
            </div>
            <div>
              <label className="label">Phone (optional)</label>
              <input className="input" placeholder="For updates" value={phone}
                onChange={(e) => setPhone(e.target.value)} disabled={anonymous} />
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
            <input type="checkbox" checked={anonymous} onChange={(e) => setAnonymous(e.target.checked)}
              className="rounded accent-brand-500" />
            File anonymously (no contact info stored)
          </label>

          {error && <div className="rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-200 text-sm p-3">{error}</div>}

          <button type="submit" className="btn-primary w-full" disabled={!canSubmit}>
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            {submitting ? 'Processing…' : 'Analyze & Submit'}
          </button>
        </div>
      </form>

      {/* Live AI preview + duplicate results */}
      <div className="space-y-5">
        <div className="glass p-5 sticky top-4">
          <div className="flex items-center gap-2 mb-4">
            <Bot className="w-5 h-5 text-accent-400" />
            <h3 className="section-title text-base">Live AI Analysis</h3>
          </div>
          {!aiPreview ? (
            <div className="text-sm text-slate-400 py-8 text-center">
              Start typing a title and description to see the AI predict category, department, sentiment, and priority in real time.
            </div>
          ) : (
            <div className="space-y-3 animate-fade-in">
              <Row label="Category"><CategoryBadge category={aiPreview.category} /></Row>
              <Row label="Department"><span className="text-sm text-white">{aiPreview.department}</span></Row>
              <Row label="Sentiment"><SentimentBadge label={aiPreview.sentiment} /></Row>
              <Row label="Severity"><span className="chip capitalize bg-amber-500/15 text-amber-300 border border-amber-500/30">{aiPreview.severity}</span></Row>
              <Row label="Priority"><PriorityBadge level={aiPreview.priority} score={aiPreview.priority_score} /></Row>
              <Row label="Intent"><span className="chip capitalize bg-violet-500/15 text-violet-300 border border-violet-500/30">{aiPreview.intent}</span></Row>
              <Row label="Confidence"><span className="text-sm text-white">{Math.round(aiPreview.confidence * 100)}%</span></Row>
              {aiPreview.summary && (
                <div>
                  <div className="label">AI Summary</div>
                  <div className="text-sm text-slate-200 bg-white/[0.03] rounded-xl p-3 border border-white/5">{aiPreview.summary}</div>
                </div>
              )}
              {aiPreview.keywords.length > 0 && (
                <div>
                  <div className="label">Keywords</div>
                  <div className="flex flex-wrap gap-1.5">
                    {aiPreview.keywords.map((k) => (
                      <span key={k} className="chip bg-white/5 text-slate-300 border border-white/10">{k}</span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Duplicate detection results */}
        {dupChecked && dup.matches.length > 0 && (
          <div className="glass p-5 border-amber-500/30 animate-slide-up">
            <div className="flex items-center gap-2 mb-3 text-amber-300">
              <AlertTriangle className="w-5 h-5" />
              <h3 className="font-semibold">Similar complaint already exists</h3>
            </div>
            <p className="text-xs text-slate-400 mb-3">
              Instead of creating a duplicate, support the existing complaint. Each support increases its priority and helps officers see the real impact.
            </p>
            <div className="space-y-3">
              {dup.matches.map((m) => (
                <div key={m.complaint.id} className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-semibold text-white text-sm truncate">{m.complaint.title}</div>
                      <div className="text-xs text-slate-400 mt-0.5">{m.complaint.category} · {formatDistance(m.distanceMeters)}</div>
                    </div>
                    {m.isExact && <span className="chip bg-rose-500/20 text-rose-300 border border-rose-500/40">Exact match</span>}
                  </div>
                  <div className="flex flex-wrap gap-1 mt-2">
                    {m.reasons.map((r) => <span key={r} className="chip bg-white/5 text-slate-400 border border-white/10">{r}</span>)}
                  </div>
                  {supportedId === m.complaint.id ? (
                    <div className="mt-3 flex items-center gap-2 text-accent-300 text-sm">
                      <CheckCircle2 className="w-4 h-4" /> Supported! <button onClick={() => navigate(`/complaint/${m.complaint.id}`)} className="ml-auto text-brand-300 hover:underline flex items-center gap-1">View <ArrowRight className="w-3.5 h-3.5" /></button>
                    </div>
                  ) : (
                    <button onClick={() => handleSupport(m.complaint.id)} disabled={submitting}
                      className="btn-accent w-full mt-3 !py-2 text-xs">
                      <Sparkles className="w-3.5 h-3.5" /> Support this complaint ({m.complaint.support_count})
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {dupChecked && dup.matches.length === 0 && !submitting && (
          <div className="glass p-4 flex items-center gap-2 text-accent-300 text-sm animate-fade-in">
            <CheckCircle2 className="w-4 h-4" /> No duplicates found — safe to submit.
          </div>
        )}
      </div>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-xs text-slate-400">{label}</span>
      {children}
    </div>
  );
}
