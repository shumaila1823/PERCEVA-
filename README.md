# PERCEVA — Experience More Than You See

**PERCEVA** is an AI-powered accessibility and assistive intelligence platform designed to help blind and visually impaired users understand their surroundings, read printed information, identify everyday objects and banknotes, and interact naturally by voice in English and Urdu.

## Core Modules

- **Home**: Overview, brand showcase, and clearly labeled interactive sample demonstrations.
- **Dashboard**: Voice-first hub with a prominent central microphone button and large accessible action cards.
- **Vision**: Scene understanding with object positions, visible colors, doors/signs, edge cautions, object search, and follow-up Q&A.
- **Live Assistance**: Transparent interval-based camera snapshot descriptions that skip duplicate frames and can be paused or stopped immediately.
- **Smart Reading**: OCR text extraction preserving reading order, paragraph-by-paragraph read-aloud, summarization, and English/Urdu translation.
- **Object Identification**: Everyday object and product descriptions with visible details, uses, uncertainty notes, and follow-up questions.
- **Currency Recognition**: Banknote inspection defaulting to Pakistani Rupee (PKR) with multi-currency support, recapture prompts, and clear authenticity disclaimers.
- **Voice Assistant**: Natural speech input with text fallback, English and Urdu responses, optional photo attachment, and opt-in Saved Memory context.
- **Navigation Support**: Explicit one-time geolocation lookup for nearby mapped OpenStreetMap landmarks and walking-route links.
- **Saved Memory**: Consent-based personal object and location notes (text-only; raw camera photos are never stored).
- **Emergency Assistance**: Trusted contact management and user-initiated Call / SMS message preparation.
- **Accessibility Settings**: Language, voice selection, speech speed/volume, high-contrast theme, large text scaling, reduced motion, haptics, camera lens, and history consent.
- **Profile**: Google Sign-In, Guest Mode, recent text history summaries, JSON data export, and full data deletion.

## Setup & Local Development

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure environment variables in `.env` (or AI Studio **Settings > Secrets**):
   - `GEMINI_API_KEY`: Server-side Gemini API key (never exposed to browser code).
   - `APP_URL`: Deployed application URL.
3. Run the full-stack dev server (Express API + Vite on port 3000):
   ```bash
   npm run dev
   ```
4. Production build and start:
   ```bash
   npm run build
   npm start
   ```

## Security & Safety Notes

- All `@google/genai` multimodal requests run strictly on the server inside `/server/gemini.ts` with request validation and rate limiting.
- Firebase Authentication and Cloud Firestore use hardened per-owner security rules (`firestore.rules`) validated with `@firebase/eslint-plugin-security-rules`. Review and refine those rules before sharing broadly.
- PERCEVA never stores raw camera photos in Firestore, never verifies banknote authenticity, never confirms safe street crossings, and never replaces a white cane, guide dog, mobility training, or human assistance.
