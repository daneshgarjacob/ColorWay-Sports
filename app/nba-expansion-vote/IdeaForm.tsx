"use client";

import { useSyncExternalStore } from "react";

// Write-in box for the NBA expansion vote. Same formsubmit.co inbox and
// honeypot as app/ask/AskForm.tsx. The page is fully static, so the thank-you
// note reads ?sent=true in the browser only (never on the server): the server
// HTML and the first client render both show no note, then it appears.

const FIELD =
  "w-full border border-black/15 rounded-lg px-4 py-3.5 text-[17px] bg-white focus:outline-none focus:border-[#0025CC] focus:ring-2 focus:ring-[#0025CC]/15 transition-colors";
const LABEL = "block text-[16px] font-bold text-black mb-1.5";
const HINT = "font-normal text-[#5b6474]";

const noop = () => () => {};
const sentNow = () => new URLSearchParams(window.location.search).get("sent") === "true";

export default function IdeaForm() {
  const sent = useSyncExternalStore(noop, sentNow, () => false);

  return (
    <>
      {sent && (
        <div className="bg-green-50 border border-green-200 rounded-lg px-6 py-5 mb-8 text-center">
          <p className="m-0 text-green-800 font-semibold text-[17px]">Got it, thanks! We read every one.</p>
        </div>
      )}

      <form action="https://formsubmit.co/jake@colorwaysports.com" method="POST" className="space-y-6">
        {/* Honeypot spam prevention */}
        <input type="text" name="_honey" style={{ display: "none" }} tabIndex={-1} autoComplete="off" />
        <input type="hidden" name="_captcha" value="false" />
        <input type="hidden" name="_next" value="https://www.colorwaysports.com/nba-expansion-vote?sent=true#send-an-idea" />
        <input type="hidden" name="_subject" value="NBA Expansion Idea" />

        <div>
          <label htmlFor="idea-text" className={LABEL}>
            Your Idea
          </label>
          <textarea
            id="idea-text"
            name="idea"
            rows={4}
            required
            maxLength={500}
            placeholder="A name, a color idea, or what your logo or jersey would look like"
            className={`${FIELD} resize-y`}
          />
          <p className="mt-1.5 mb-0 text-[15px] text-[#5b6474]">Up to 500 characters.</p>
        </div>

        <div>
          <label htmlFor="idea-team" className={LABEL}>
            Which Team
          </label>
          <select id="idea-team" name="team" defaultValue="Las Vegas" className={FIELD}>
            <option>Las Vegas</option>
            <option>Seattle</option>
            <option>Both</option>
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div>
            <label htmlFor="idea-name" className={LABEL}>
              First Name <span className={HINT}>(optional)</span>
            </label>
            <input id="idea-name" type="text" name="first_name" autoComplete="given-name" maxLength={40} className={FIELD} />
          </div>
          <div>
            <label htmlFor="idea-link" className={LABEL}>
              Link To Your Design <span className={HINT}>(optional)</span>
            </label>
            <input
              id="idea-link"
              type="url"
              name="design_link"
              inputMode="url"
              placeholder="https://"
              maxLength={300}
              className={FIELD}
            />
          </div>
        </div>

        <button
          type="submit"
          className="w-full sm:w-auto bg-[#0025CC] hover:bg-[#001ea6] text-white font-bold text-[17px] px-10 py-3.5 rounded-lg transition-colors"
        >
          Send My Idea
        </button>
        <p className="m-0 text-[16px] leading-snug text-[#4b5563]">We read every one. The best ideas may be featured, first name only.</p>
      </form>
    </>
  );
}
