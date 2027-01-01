import React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-12 sm:px-6">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--primary)]"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        Back to Discovery
      </Link>

      <h1 className="editorial-heading text-3xl text-[var(--text)]">Privacy Policy</h1>
      <p className="font-mono-tabular text-xs text-[var(--text-muted)]">
        Last updated: January 2027
      </p>

      <div className="space-y-4 text-sm leading-relaxed text-[var(--text-muted)]">
        <p>
          Cinematch AI is a non-commercial portfolio and educational movie recommendation
          application engineered by Varun Esarapu.
        </p>
        <p>
          <strong className="text-[var(--text)]">Data stored in your browser:</strong> Theme
          preference, recommendation count, and engine mode are stored locally in{" "}
          <code className="font-mono-tabular text-xs">localStorage</code> solely to preserve your
          UI settings.
        </p>
        <p>
          <strong className="text-[var(--text)]">No accounts or tracking:</strong> This app does
          not require sign-in, does not collect personal profiles, and does not sell or share
          visitor data with advertisers.
        </p>
        <p>
          <strong className="text-[var(--text)]">Third-party metadata:</strong> Movie metadata and
          imagery are fetched from The Movie Database (TMDB) API through the project backend.
        </p>
      </div>
    </div>
  );
}
