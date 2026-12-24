"use client";
import { useState } from "react";
import { ShieldCheck, FileText, Lock, X } from "lucide-react";
import { AdvertiseMediaKitModal } from "./HousePromoCard";

export function LegalModals({
  activeDoc,
  onClose,
}: {
  activeDoc: "terms" | "privacy" | null;
  onClose: () => void;
}) {
  if (!activeDoc) return null;

  const isTerms = activeDoc === "terms";

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4">
      <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl max-w-3xl w-full max-h-[88vh] overflow-y-auto">
        <div className="p-5 sm:p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/90 sticky top-0 z-10">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-xl border ${isTerms ? "bg-blue-50 border-blue-200 text-blue-600" : "bg-emerald-50 border-emerald-200 text-emerald-600"}`}>
              {isTerms ? <FileText className="h-5 w-5" /> : <Lock className="h-5 w-5" />}
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
                {isTerms ? "Terms of Use & Platform Governance" : "Privacy & Data Architecture Policy"}
              </h2>
              <p className="text-[11px] text-slate-500">
                TranslucentNow &bull; Operated by Seven Pelican LLC &bull; Effective December 23, 2026
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 transition p-1.5 rounded-lg hover:bg-slate-200/60"
            aria-label="Close legal modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-4 text-xs sm:text-sm text-slate-700 leading-relaxed">
          {isTerms ? (
            <>
              <div className="p-4 rounded-xl bg-slate-900 text-slate-100 border border-slate-800 space-y-1">
                <div className="text-[10px] font-bold uppercase tracking-widest text-sky-400">
                  Institutional Research Standard &bull; Non-Fiduciary Notice
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  TranslucentNow provides quantitative macro telemetry, deterministic causal models, and media framing diagnostics for informational research. Nothing published on this platform constitutes personalized investment, legal, tax, or wagering advice.
                </p>
              </div>

              <section className="p-4 rounded-xl border border-slate-200/90 bg-slate-50/50 space-y-1.5">
                <h3 className="font-bold text-slate-900">1. Quantitative Modeling &amp; Independent Diligence</h3>
                <p className="text-xs sm:text-sm text-slate-600">
                  Probability distributions, 10,000-path Monte Carlo simulations, and 90-day macro pass-through estimates reflect historical relationships and regime assumptions—not guarantees of future market performance. Users remain solely responsible for independent verification and capital allocation decisions.
                </p>
              </section>

              <section className="p-4 rounded-xl border border-slate-200/90 bg-slate-50/50 space-y-1.5">
                <h3 className="font-bold text-slate-900">2. Primary Data Provenance &amp; Revision Cadence</h3>
                <p className="text-xs sm:text-sm text-slate-600">
                  Macroeconomic, labor, and housing series are ingested from official federal repositories (FRED, BLS, BEA, U.S. Census) alongside S&amp;P CoreLogic Case-Shiller, Freddie Mac, and market feeds. Because federal agencies periodically revise prior monthly and quarterly releases, metrics are stamped with observation and revision timestamps and provided &ldquo;as is&rdquo; without warranty of uninterrupted feed availability.
                </p>
              </section>

              <section className="p-4 rounded-xl border border-slate-200/90 bg-slate-50/50 space-y-1.5">
                <h3 className="font-bold text-slate-900">3. Rate Governance &amp; Permitted Platform Access</h3>
                <p className="text-xs sm:text-sm text-slate-600">
                  Interactive synthesis tools (including <em>Ask TranslucentNow</em>) enforce a 15-credit daily allocation per standard visitor to preserve compute integrity. Automated scraping, headless credential stuffing, bulk API extraction, or attempts to circumvent rate controls are strictly prohibited.
                </p>
              </section>

              <section className="p-4 rounded-xl border border-slate-200/90 bg-slate-50/50 space-y-1.5">
                <h3 className="font-bold text-slate-900">4. Intellectual Property &amp; Governing Law</h3>
                <p className="text-xs sm:text-sm text-slate-600">
                  All proprietary causal taxonomies, decimal verification pipelines, interface architecture, and brand marks are the exclusive property of <strong>Seven Pelican LLC</strong>. External publisher headlines and trademarks belong to their respective owners. These Terms are governed by the laws of the State of Colorado. Legal inquiries: <a href="mailto:legal@translucentnow.com" className="text-blue-600 font-semibold hover:underline">legal@translucentnow.com</a>.
                </p>
              </section>
            </>
          ) : (
            <>
              <div className="p-4 rounded-xl bg-slate-900 text-slate-100 border border-slate-800 space-y-1">
                <div className="text-[10px] font-bold uppercase tracking-widest text-emerald-400">
                  Privacy-by-Architecture &bull; Zero Raw IP Logs
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  TranslucentNow is engineered so full market, macro, and sports intelligence tools work without mandatory registration—minimizing personal data exposure at the infrastructure layer.
                </p>
              </div>

              <section className="p-4 rounded-xl border border-slate-200/90 bg-slate-50/50 space-y-1.5">
                <h3 className="font-bold text-slate-900">1. Account Credentials &amp; Workspace Preferences</h3>
                <p className="text-xs sm:text-sm text-slate-600">
                  If you opt into a contributor or analyst account, we store only your email address, salted cryptographic password hash, assigned role, and saved workspace preferences. We never sell, rent, or broker user profiles to third parties.
                </p>
              </section>

              <section className="p-4 rounded-xl border border-slate-200/90 bg-slate-50/50 space-y-1.5">
                <h3 className="font-bold text-slate-900">2. Ephemeral Geolocation &amp; Daily-Salted IP Hashing</h3>
                <p className="text-xs sm:text-sm text-slate-600">
                  Coarse city-level lookup is processed transiently in memory to localize weather and default Metro vs. National comparisons. To enforce daily AI query limits without retaining network logs, your IP address is transformed into a one-way <strong>SHA-256 cryptographic hash</strong> salted with the current UTC date—automatically expiring at <code>00:00 UTC</code>.
                </p>
              </section>

              <section className="p-4 rounded-xl border border-slate-200/90 bg-slate-50/50 space-y-1.5">
                <h3 className="font-bold text-slate-900">3. Aggregated Model Telemetry &amp; Sponsorship Units</h3>
                <p className="text-xs sm:text-sm text-slate-600">
                  We retain anonymized, non-identifiable snapshots of market hypotheses and macro deltas to benchmark model accuracy over time. Where direct sponsorships or standard display units appear, non-invasive contextual or standard browser storage mechanisms operate in compliance with applicable privacy regulations.
                </p>
              </section>

              <section className="p-4 rounded-xl border border-slate-200/90 bg-slate-50/50 space-y-1.5">
                <h3 className="font-bold text-slate-900">4. Data Control, Export &amp; Direct Contact</h3>
                <p className="text-xs sm:text-sm text-slate-600">
                  You can clear local authentication tokens anytime via logout or browser storage controls. To request account deletion or data export, contact <strong>Seven Pelican LLC</strong> directly at <a href="mailto:privacy@translucentnow.com" className="text-blue-600 font-semibold hover:underline">privacy@translucentnow.com</a>.
                </p>
              </section>
            </>
          )}

          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span className="flex items-center gap-1.5 font-medium">
              <ShieldCheck className="h-4 w-4 text-blue-600" /> Seven Pelican LLC &bull; Denver, CO
            </span>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 rounded-lg bg-slate-900 text-white font-semibold hover:bg-blue-700 transition"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function SiteFooter({
  onOpenAbout,
}: {
  onOpenAbout?: () => void;
}) {
  const [legalDoc, setLegalDoc] = useState<"terms" | "privacy" | null>(null);
  const [showAdvertise, setShowAdvertise] = useState(false);

  return (
    <>
      <LegalModals activeDoc={legalDoc} onClose={() => setLegalDoc(null)} />
      <AdvertiseMediaKitModal isOpen={showAdvertise} onClose={() => setShowAdvertise(false)} />

      <div className="mt-8 border-t border-slate-200 pt-4 pb-16 px-4 text-center text-[11px] text-slate-500">
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
          <span>© 2026 Seven Pelican LLC. All rights reserved.</span>
          {onOpenAbout && (
            <>
              <span className="text-slate-300">•</span>
              <button type="button" onClick={onOpenAbout} className="hover:text-blue-600 transition">
                About &amp; Data Sources
              </button>
            </>
          )}
          <span className="text-slate-300">•</span>
          <button type="button" onClick={() => setShowAdvertise(true)} className="hover:text-blue-600 transition">
            Advertise
          </button>
          <span className="text-slate-300">•</span>
          <button type="button" onClick={() => setLegalDoc("terms")} className="hover:text-blue-600 transition">
            Terms of Use
          </button>
          <span className="text-slate-300">•</span>
          <button type="button" onClick={() => setLegalDoc("privacy")} className="hover:text-blue-600 transition">
            Privacy Policy
          </button>
        </div>
      </div>
    </>
  );
}
