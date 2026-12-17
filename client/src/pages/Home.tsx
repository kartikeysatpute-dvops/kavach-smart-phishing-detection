import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Check,
  ChevronRight,
  CircleAlert,
  CircleCheck,
  ClipboardCheck,
  Copy,
  ExternalLink,
  EyeOff,
  Fingerprint,
  History,
  Info,
  Link2,
  LockKeyhole,
  ScanLine,
  ShieldCheck,
  ShieldX,
  Sparkles,
  Trash2,
} from "lucide-react";

import { inspectUrl, type RiskLevel, type ScanResult } from "@shared/url-analysis";

const HISTORY_KEY = "kavach-scan-history";
const LEGACY_HISTORY_KEY = "kawach-scan-history";

type HistoryItem = {
  id: string;
  url: string;
  score: number;
  level: RiskLevel;
  checkedAt: string;
};

const riskCopy: Record<RiskLevel, { label: string; eyebrow: string; description: string }> = {
  low: {
    label: "Low risk",
    eyebrow: "No obvious red flags",
    description: "No obvious structural red flags were found. That is not proof that the destination is safe, especially when the final page or reputation was not verified.",
  },
  medium: {
    label: "Use caution",
    eyebrow: "A few things need a closer look",
    description: "This link has signals that deserve a pause. Verify the sender and destination before continuing.",
  },
  high: {
    label: "Blocked — high risk",
    eyebrow: "Do not open this link",
    description: "Several phishing patterns are present. Do not enter passwords, payment details, or one-time codes here.",
  },
};

const examples = [
  { label: "Low-risk example", value: "https://example.com/account" },
  { label: "Suspicious", value: "http://paypal.com.security-check.top/login" },
];

function formatRelativeTime(iso: string) {
  const diff = Math.max(0, Date.now() - new Date(iso).getTime());
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

function riskClass(level: RiskLevel) {
  return `risk-${level}`;
}

function AppMark() {
  return (
    <div className="brand-mark" aria-hidden="true">
      <ShieldCheck size={19} strokeWidth={2.5} />
    </div>
  );
}

function RiskBadge({ level }: { level: RiskLevel }) {
  const Icon = level === "low" ? CircleCheck : level === "medium" ? CircleAlert : AlertTriangle;
  return (
    <span className={`risk-badge ${riskClass(level)}`}>
      <Icon size={14} /> {riskCopy[level].label}
    </span>
  );
}

export default function Home() {
  const [url, setUrl] = useState("");
  const [result, setResult] = useState<ScanResult | null>(null);
  const [error, setError] = useState("");
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [isChecking, setIsChecking] = useState(false);
  const [copied, setCopied] = useState(false);
  const [aiExplanation, setAiExplanation] = useState("");
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");

  useEffect(() => {
    try {
      const stored = localStorage.getItem(HISTORY_KEY) ?? localStorage.getItem(LEGACY_HISTORY_KEY);
      if (stored) setHistory(JSON.parse(stored));
    } catch {
      setHistory([]);
    }
  }, []);

  const activeCopy = result ? riskCopy[result.level] : null;
  const scanCountLabel = useMemo(() => `${history.length} ${history.length === 1 ? "scan" : "scans"}`, [history.length]);

  const persistHistory = (next: HistoryItem[]) => {
    setHistory(next);
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
    } catch {
      // Private browsing modes can deny storage. The current result still works in memory.
    }
  };

  const checkLink = (value = url) => {
    const nextValue = value.trim();
    if (!nextValue) {
      setResult(null);
      setError("Paste a link to begin the check.");
      return;
    }
    setIsChecking(true);
    setError("");
    setAiExplanation("");
    setAiError("");
    setResult(null);
    window.setTimeout(async () => {
      let scan: ScanResult | null = null;
      try {
        const response = await fetch("/api/v1/scan", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url: nextValue }),
        });
        if (!response.ok) throw new Error("REST scan unavailable");
        scan = await response.json() as ScanResult;
      } catch {
        // Static previews still get the same deterministic rules locally.
        scan = inspectUrl(nextValue);
      }
      if (!scan) {
        setResult(null);
        setError("That does not look like a complete web address. Try including a domain, like example.com.");
        setIsChecking(false);
        return;
      }
      setUrl(nextValue);
      setResult(scan);
      const entry: HistoryItem = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        url: scan.displayUrl,
        score: scan.score,
        level: scan.level,
        checkedAt: scan.checkedAt,
      };
      persistHistory([entry, ...history.filter((item) => item.url !== scan.displayUrl)].slice(0, 5));
      setIsChecking(false);
    }, 80);
  };

  const explainWithAi = async () => {
    if (!result || isAiLoading) return;
    setIsAiLoading(true);
    setAiError("");
    try {
      const response = await fetch("/api/v1/scan/explain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: result.displayUrl, result }),
      });
      const body = await response.json() as { explanation?: string; error?: string };
      if (!response.ok || !body.explanation) throw new Error(body.error || "AI explanation unavailable");
      setAiExplanation(body.explanation);
    } catch (error) {
      setAiError(error instanceof Error ? error.message : "AI explanation unavailable");
    } finally {
      setIsAiLoading(false);
    }
  };

  const clearHistory = () => {
    persistHistory([]);
  };

  const copyUrl = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.displayUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="site-shell">
      <header className="topbar">
        <a className="brand" href="#top" aria-label="Kavach - Smart Phishing Detection home">
          <AppMark />
          <span>Kavach - Smart Phishing Detection</span>
        </a>
        <nav className="topnav" aria-label="Primary navigation">
          <a href="#checker">Scan a link</a>
          <a href="#signals">How it works</a>
          <a href="#safety">Safety tips</a>
        </nav>
        <a className="privacy-chip" href="#privacy"><LockKeyhole size={14} /> Local-first checks</a>
      </header>

      <main id="top">
        <section className="hero container">
          <div className="hero-copy">
            <div className="kicker"><span className="kicker-dot" /> Phishing protection, made clear</div>
            <h1>Know before<br /><em>you click.</em></h1>
            <p className="hero-lede">Kavach reads the small details in a link and turns hidden warning signs into a clear, calm answer.</p>
            <div className="hero-proof"><span><ShieldCheck size={16} /> Explainable signals</span><span><EyeOff size={16} /> Only the URL is sent to Kavach's REST API</span></div>
          </div>
          <div className="hero-art" aria-label="Illustration of a protected link">
            <div className="art-orbit orbit-one" />
            <div className="art-orbit orbit-two" />
            <div className="art-card art-card-top"><Fingerprint size={15} /><span>URL structure mapped</span><Check size={16} /></div>
            <div className="hero-shield"><ShieldCheck size={74} strokeWidth={1.4} /><span>stay<br />curious</span></div>
            <div className="art-card art-card-bottom"><Activity size={15} /><span>Signals mapped</span><span className="signal-pulse" /></div>
          </div>
        </section>

        <section id="checker" className="checker-section container">
          <div className="section-label"><span>01</span> Run a check</div>
          <div className="checker-layout">
            <div className="checker-card">
              <div className="card-heading">
                <div>
                  <p className="eyebrow">Paste the link you are unsure about</p>
                  <h2>What does this link reveal?</h2>
                </div>
                <div className="card-icon"><ScanLine size={19} /></div>
              </div>
              <div className="input-wrap">
                <Link2 size={19} aria-hidden="true" />
                <label className="sr-only" htmlFor="url-input">Link to check</label>
                <input
                  id="url-input"
                  value={url}
                  onChange={(event) => { setUrl(event.target.value); setError(""); }}
                  onKeyDown={(event) => { if (event.key === "Enter") checkLink(); }}
                  placeholder="https://example.com/your-link"
                  autoComplete="off"
                  spellCheck={false}
                />
                {url && <button className="input-clear" aria-label="Clear link" onClick={() => { setUrl(""); setResult(null); setError(""); }}>×</button>}
              </div>
              {error && <p className="input-error" role="alert"><CircleAlert size={15} /> {error}</p>}
              <button className="primary-button" onClick={() => checkLink()} disabled={isChecking}>
                {isChecking ? <><span className="button-spinner" /> Checking link</> : <>Check this link <ArrowUpRight size={17} /></>}
              </button>
              <div className="example-row"><span>Try an example</span>{examples.map((example) => <button key={example.label} onClick={() => { setUrl(example.value); checkLink(example.value); }}>{example.label} <ChevronRight size={13} /></button>)}</div>
              <div className="privacy-note" id="privacy"><LockKeyhole size={15} /><span><strong>URL-only checks.</strong> The submitted address may be sent to Kavach's REST API for the same structural analysis; Kavach does not fetch the page, and the optional recent trail stays only in this browser.</span></div>
            </div>

            <div className={`result-card ${result ? "has-result" : "empty-result"}`}>
              {!result ? (
                <div className="empty-state">
                  <div className="empty-state-mark"><ClipboardCheck size={28} /></div>
                  <p className="eyebrow">Your result will appear here</p>
                  <h3>One pause can prevent<br />a costly mistake.</h3>
                  <p>We look at the address itself—not the page content—to surface patterns often used in phishing.</p>
                  <div className="empty-mini-list"><span><Check size={13} /> Domain signals</span><span><Check size={13} /> Redirect clues</span><span><ShieldX size={13} /> Hard blocks</span></div>
                </div>
              ) : (
                  <div className={`result-content ${riskClass(result.level)} ${result.blocked ? "is-blocked" : ""}`} aria-live="polite">
                    <div className="result-topline"><span className="eyebrow">{result.level === "high" ? "Kavach block active" : "Scan complete"} · {formatRelativeTime(result.checkedAt)}</span><button className="icon-button" aria-label="Copy scanned link" onClick={copyUrl}>{copied ? <Check size={17} /> : <Copy size={17} />}</button></div>
                    {result.blocked && <div className="blocked-banner" role="alert"><div className="blocked-banner-icon"><ShieldX size={19} /></div><div><strong>BLOCKED — do not open</strong><p>{result.blockReasons.length > 0 ? `${result.blockReasons.length} blocking ${result.blockReasons.length === 1 ? "signal" : "signals"} found. ` : "Blocking signals found. "}There is no open-link action on this result.</p></div></div>}
                    <div className="score-row">
                    <div className="score-ring" style={{ "--score": `${result.score * 3.6}deg` } as React.CSSProperties}><div><strong>{result.score}</strong><span>/ 100</span></div></div>
                    <div className="score-copy"><RiskBadge level={result.level} /><h3>{activeCopy?.eyebrow}</h3><p>{activeCopy?.description}</p></div>
                  </div>
                  <div className="scanned-url"><span title={result.displayUrl}>{result.displayUrl}</span><button onClick={() => copyUrl()} aria-label="Copy link">{copied ? "Copied" : "Copy link"} <Copy size={13} /></button></div>
                  <div className="signal-summary"><div className="summary-title"><span>Signals found</span><strong>{result.signals.length}</strong></div>{result.signals.length === 0 ? <div className="clean-signal"><CircleCheck size={17} /> No suspicious patterns found in the address.</div> : <div className="signals-list">{result.signals.map((item, index) => <div className="signal-item" key={`${item.title}-${index}`}><span className={`signal-icon ${item.tone}`}><AlertTriangle size={14} /></span><span><strong>{item.title}</strong><small>{item.detail}</small></span></div>)}</div>}</div>
                  <div className="guidance-box"><div className="guidance-icon"><Info size={16} /></div><div><strong>Safer next step</strong><p>{result.guidance}</p></div></div>
                  <div className="guidance-box ai-panel">
                    <div className="guidance-icon"><Sparkles size={16} /></div>
                    <div>
                      <strong>AI explanation</strong>
                      {!aiExplanation && <p>The built-in Manus LLM can explain the existing URL signals. It does not open the link or verify live reputation.</p>}
                      {aiExplanation && <p>{aiExplanation}</p>}
                      {!aiExplanation && <button className="secondary-button" onClick={explainWithAi} disabled={isAiLoading}>{isAiLoading ? "Explaining…" : "Explain these signals"} <Sparkles size={14} /></button>}
                      {aiError && <small className="input-error" role="alert">{aiError}</small>}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        <section id="signals" className="signals-section container">
          <div className="section-label"><span>02</span> Read the signals</div>
          <div className="signals-header"><div><h2>Phishing is designed<br /><em>to feel familiar.</em></h2></div><p>Trust the details, not the visual polish. A convincing logo can be copied in seconds; a domain is harder to fake.</p></div>
          <div className="signal-cards">
            <article><div className="feature-number">01</div><div className="feature-icon"><Fingerprint size={21} /></div><h3>Check the real domain</h3><p>Read a URL from right to left. In <b>login.example.com.bad.site</b>, the real domain is bad.site.</p><a href="#checker">Try a link <ArrowUpRight size={14} /></a></article>
            <article><div className="feature-number">02</div><div className="feature-icon"><AlertTriangle size={21} /></div><h3>Pause on urgency</h3><p>“Verify now”, “account locked”, and surprise invoices are pressure tactics—not proof of a real request.</p><a href="#safety">See safety tips <ArrowUpRight size={14} /></a></article>
            <article><div className="feature-number">03</div><div className="feature-icon"><EyeOff size={21} /></div><h3>Hidden is a warning</h3><p>Short links, long query strings, and encoded characters can hide the place your click will land.</p><a href="#checker">Scan another <ArrowUpRight size={14} /></a></article>
          </div>
        </section>

        <section id="safety" className="safety-section container">
          <div className="safety-panel">
            <div className="safety-copy"><div className="section-label light"><span>03</span> Before you open</div><h2>Make the safe choice<br /><em>the easy choice.</em></h2><p>A suspicious link is not an emergency. Give yourself a different route to the information.</p><a className="secondary-button" href="#checker">Check another link <ArrowUpRight size={16} /></a></div>
            <div className="safety-list"><div><span>01</span><p><strong>Do not reply to pressure.</strong><br />Banks and services do not need your password through a link in a surprise message.</p></div><div><span>02</span><p><strong>Use your own route.</strong><br />Type the official address, use a saved bookmark, or contact the organization directly.</p></div><div><span>03</span><p><strong>Report and remove.</strong><br />Mark suspicious messages as spam, then delete them without forwarding.</p></div></div>
          </div>
        </section>

        <section id="scope" className="scope-section container">
          <div className="section-label"><span>04</span> Know the scope</div>
          <div className="scope-grid">
            <article className="scope-card scope-card-checks">
              <p className="eyebrow">What Kavach checks</p>
              <h2>URL structure, before the page loads.</h2>
              <p>Every result is based on visible address signals such as the real domain, protocol, host characters, redirects, ports, and credential lures.</p>
            </article>
            <article className="scope-card scope-card-limits">
              <p className="eyebrow">What it does not claim</p>
              <h2>A low-risk result is not a guarantee.</h2>
              <p>Kavach does not fetch page content, check live reputation, or replace browser warnings. Use a trusted route whenever a message creates pressure.</p>
            </article>
          </div>
        </section>

        <section className="history-section container">
          <div className="section-label"><span>05</span> Recent checks</div>
          <div className="history-header"><div><h2>Your scan trail</h2><p>{history.length ? "Stored only on this device for a quick second look." : "Your recent checks will stay on this device."}</p></div>{history.length > 0 && <button className="clear-button" onClick={clearHistory}><Trash2 size={14} /> Clear history</button>}</div>
          {history.length === 0 ? <div className="history-empty"><History size={18} /><span>No links scanned yet.</span><button onClick={() => document.getElementById("url-input")?.focus()}>Start with a link <ArrowUpRight size={14} /></button></div> : <div className="history-list">{history.map((item) => <button className="history-item" key={item.id} onClick={() => { setUrl(item.url); checkLink(item.url); }}><span className={`history-status ${riskClass(item.level)}`} /> <span className="history-url">{item.url}</span><RiskBadge level={item.level} /><time>{formatRelativeTime(item.checkedAt)}</time><ChevronRight size={16} /></button>)}</div>}
        </section>
      </main>

      <footer className="footer container"><a className="brand footer-brand" href="#top"><AppMark /><span>Kavach</span></a><p>Clarity before the click.</p><div><span>Client-side by design</span><span>·</span><span>Built for safer browsing</span></div></footer>
    </div>
  );
}
