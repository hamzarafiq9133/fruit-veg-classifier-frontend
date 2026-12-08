'use client';
import { useState, useRef, useEffect } from 'react';

const API_URL = process.env.NEXT_PUBLIC_API_URL || '';

type Top = { class: string; item: string; status: string; freshness: string; type: string; confidence: number };
type Result = { predicted_class: string; item: string; status: string; freshness: string; type: string; confidence: number; top3: Top[]; inference_ms: number; num_classes: number };

const card: React.CSSProperties = { background: '#fff', border: '1px solid #dcfce7', borderRadius: 16, padding: 24, boxShadow: '0 1px 3px rgba(15,23,42,0.06)' };
const stepBadge: React.CSSProperties = { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 28, height: 28, borderRadius: '50%', background: '#14532d', color: '#fff', fontSize: 14, fontWeight: 700, marginRight: 10 };
const chip: React.CSSProperties = { display: 'inline-block', background: '#f0fdf4', border: '1px solid #dcfce7', borderRadius: 999, padding: '4px 12px', fontSize: 13, fontWeight: 600, color: '#334155', marginRight: 8, marginBottom: 8 };

function pretty(raw: string) {
  const [item, status] = raw.split('__');
  return { item: item || raw, freshness: status === 'Healthy' ? 'Fresh' : 'Rotten', status: status || '' };
}

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState('');
  const [result, setResult] = useState<Result | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const [classes, setClasses] = useState<string[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!API_URL) return;
    fetch(`${API_URL.replace(/\/$/, '')}/health`)
      .then(r => r.json())
      .then(d => { if (d.classes) setClasses(d.classes); })
      .catch(() => {});
  }, []);

  const onFile = (f: File | undefined) => {
    if (!f) return;
    setFile(f); setResult(null); setError('');
    setPreview(URL.createObjectURL(f));
  };

  const classify = async () => {
    if (!file) { setError('Please upload a fruit or vegetable image first.'); return; }
    if (!API_URL) { setError('Backend API URL is not set. Please set NEXT_PUBLIC_API_URL in Vercel.'); return; }
    setLoading(true); setError('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch(`${API_URL.replace(/\/$/, '')}/predict`, { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `Backend error: ${res.status}. Please try again.`);
      setResult(data);
    } catch (e: any) { setError(e.message || 'Classification failed. Please try again.'); }
    finally { setLoading(false); }
  };

  const isFresh = result?.freshness === 'Fresh';

  return (
    <div style={{ minHeight: '100vh', background: '#f0fdf4', color: '#0f172a', fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif' }}>
      <style>{`@media (max-width: 860px){ .fv-grid{grid-template-columns:1fr !important;} .fv-stats{grid-template-columns:1fr 1fr !important;} }`}</style>

      <header style={{ background: '#14532d', color: '#fff', padding: '36px 24px 28px' }}>
        <div style={{ maxWidth: 1080, margin: '0 auto' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
            <span style={{ background: '#166534', border: '1px solid #22c55e', borderRadius: 999, padding: '4px 12px', fontSize: 12, fontWeight: 600 }}>MobileNetV2</span>
            <span style={{ background: '#166534', border: '1px solid #22c55e', borderRadius: 999, padding: '4px 12px', fontSize: 12, fontWeight: 600 }}>28 classes — 14 items × Fresh / Rotten</span>
            <span style={{ background: '#166534', border: '1px solid #22c55e', borderRadius: 999, padding: '4px 12px', fontSize: 12, fontWeight: 600 }}>Image size 224 × 224</span>
          </div>
          <h1 style={{ margin: 0, fontSize: 34, lineHeight: 1.2, letterSpacing: '-0.5px' }}>Fruit &amp; Vegetable Freshness Check</h1>
          <p style={{ margin: '10px 0 0', color: '#dcfce7', fontSize: 16, maxWidth: 760, lineHeight: 1.6 }}>
            Upload a photo of a fruit or vegetable and the trained MobileNetV2 model will identify it
            and tell you whether it is fresh or rotten, with confidence and the top 3 most likely results.
          </p>
        </div>
      </header>

      <main style={{ maxWidth: 1080, margin: '0 auto', padding: '24px 24px 48px' }}>
        <div className="fv-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, alignItems: 'start' }}>

          <section style={card}>
            <h2 style={{ margin: '0 0 12px', fontSize: 18 }}><span style={stepBadge}>1</span>Upload an image</h2>
            <div
              onClick={() => inputRef.current?.click()}
              onDragOver={e => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={e => { e.preventDefault(); setDragOver(false); onFile(e.dataTransfer.files?.[0]); }}
              style={{ border: `2px dashed ${dragOver ? '#16a34a' : '#bbf7d0'}`, borderRadius: 12, padding: 24, textAlign: 'center', cursor: 'pointer', background: dragOver ? '#f0fdf4' : '#f8fafc' }}
            >
              <div style={{ fontSize: 28 }}>🍎</div>
              <p style={{ margin: '8px 0 4px', fontWeight: 600 }}>{file ? file.name : 'Click to browse, or drag & drop an image here'}</p>
              <p style={{ margin: 0, fontSize: 13, color: '#64748b' }}>JPG, PNG — one fruit or vegetable, clearly visible, works best</p>
              <input ref={inputRef} type="file" accept="image/*" hidden onChange={e => onFile(e.target.files?.[0])} />
            </div>
            {preview && (
              <div>
                <img src={preview} alt="preview" style={{ width: '100%', marginTop: 14, borderRadius: 12, border: '1px solid #e2e8f0' }} />
                <button onClick={() => { setFile(null); setPreview(''); setResult(null); }} style={{ marginTop: 10, background: 'none', border: 0, color: '#dc2626', cursor: 'pointer', fontSize: 14, padding: 0 }}>Remove image</button>
              </div>
            )}

            <button onClick={classify} disabled={loading || !file} style={{ marginTop: 20, width: '100%', padding: '13px 18px', background: loading || !file ? '#94a3b8' : '#16a34a', color: '#fff', borderRadius: 10, border: 0, cursor: loading || !file ? 'not-allowed' : 'pointer', fontSize: 16, fontWeight: 700 }}>
              {loading ? 'Checking… please wait' : 'Check Freshness'}
            </button>
            {loading && <p style={{ fontSize: 13, color: '#64748b', margin: '10px 0 0', textAlign: 'center' }}>First request can take up to a minute while the free backend wakes up.</p>}
            {error && <p style={{ color: '#dc2626', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 10, padding: '10px 12px', fontSize: 14 }}>{error}</p>}
          </section>

          <section style={card}>
            <h2 style={{ margin: '0 0 12px', fontSize: 18 }}>Result</h2>
            {result ? (<>
              <div style={{ background: isFresh ? '#f0fdf4' : '#fef2f2', border: `1px solid ${isFresh ? '#bbf7d0' : '#fecaca'}`, borderRadius: 12, padding: '18px', textAlign: 'center' }}>
                <div style={{ fontSize: 13, color: '#64748b', fontWeight: 600 }}>PREDICTED</div>
                <div style={{ fontSize: 32, fontWeight: 800, margin: '4px 0' }}>{result.item}</div>
                <span style={{ display: 'inline-block', background: isFresh ? '#16a34a' : '#dc2626', color: '#fff', borderRadius: 999, padding: '4px 14px', fontSize: 13, fontWeight: 700 }}>{isFresh ? '✓ Fresh' : '✗ Rotten'}</span>
                <span style={{ display: 'inline-block', background: '#14532d', color: '#fff', borderRadius: 999, padding: '4px 14px', fontSize: 13, fontWeight: 700, marginLeft: 8 }}>{result.type}</span>
                <span style={{ display: 'inline-block', background: '#fff', border: '1px solid #bbf7d0', borderRadius: 999, padding: '4px 14px', fontSize: 13, fontWeight: 700, marginLeft: 8 }}>{(result.confidence * 100).toFixed(1)}% confident</span>
              </div>
              <div style={{ marginTop: 14 }}>
                <span style={chip}>Inference: {result.inference_ms.toFixed(1)} ms</span>
                <span style={chip}>Classes: {result.num_classes}</span>
                <span style={chip}>Model: MobileNetV2</span>
              </div>
              <h3 style={{ fontSize: 15, margin: '16px 0 8px' }}>Top 3 predictions</h3>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                {result.top3.map((t, i) => (
                  <li key={i} style={{ padding: '8px 0', borderBottom: '1px solid #f1f5f9' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, marginBottom: 6 }}>
                      <span style={{ fontWeight: i === 0 ? 700 : 400 }}>{t.item} — {t.freshness}</span>
                      <b>{(t.confidence * 100).toFixed(1)}%</b>
                    </div>
                    <div style={{ height: 8, background: '#f1f5f9', borderRadius: 999, overflow: 'hidden' }}>
                      <div style={{ width: `${t.confidence * 100}%`, height: '100%', background: i === 0 ? (t.freshness === 'Fresh' ? '#16a34a' : '#dc2626') : '#86efac', borderRadius: 999 }} />
                    </div>
                  </li>
                ))}
              </ul>
            </>) : (
              <div style={{ border: '2px dashed #e2e8f0', borderRadius: 12, padding: '48px 20px', textAlign: 'center', color: '#64748b' }}>
                <div style={{ fontSize: 32 }}>🔍</div>
                <p style={{ margin: '10px 0 0', fontWeight: 600, color: '#334155' }}>No result yet</p>
                <p style={{ margin: '6px 0 0', fontSize: 14 }}>Upload an image and click Check Freshness to see the result here.</p>
              </div>
            )}
          </section>
        </div>

        <section style={{ ...card, marginTop: 20 }}>
          <h2 style={{ margin: '0 0 4px', fontSize: 18 }}>About the model</h2>
          <p style={{ margin: '0 0 16px', fontSize: 14, color: '#64748b' }}>MobileNetV2 (ImageNet pretrained) + GlobalAveragePooling + Dropout + Dense 28 (Softmax). Input 224 × 224, Adam lr 0.001. Each of the 14 items is classified as Fresh (Healthy) or Rotten.</p>
          <div className="fv-stats" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
            {[
              { v: 'MobileNetV2', l: 'Base model' },
              { v: '28', l: 'Classes (14 × 2)' },
              { v: '224 × 224', l: 'Input image size' },
              { v: 'Softmax', l: 'Output — probabilities' },
            ].map(s => (
              <div key={s.l} style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 12, padding: 14 }}>
                <div style={{ fontSize: 20, fontWeight: 800 }}>{s.v}</div>
                <div style={{ fontSize: 13, color: '#64748b', marginTop: 2 }}>{s.l}</div>
              </div>
            ))}
          </div>
          {classes.length > 0 && (
            <div style={{ marginTop: 16 }}>
              <h3 style={{ fontSize: 15, margin: '0 0 10px' }}>Classes this model can recognise</h3>
              {classes.map(c => { const p = pretty(c); return (<span key={c} style={chip}>{p.item} — {p.freshness}</span>); })}
            </div>
          )}
        </section>

        <footer style={{ textAlign: 'center', color: '#64748b', fontSize: 13, marginTop: 28, lineHeight: 1.6 }}>
          Fruit &amp; Vegetable Freshness Classification · MobileNetV2 · TensorFlow Lite backend on Render · Frontend on Vercel
        </footer>
      </main>
    </div>
  );
}
