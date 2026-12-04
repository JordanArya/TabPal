# Changelog

All notable changes to **TabPal** are documented in this file.

## [v0.1.0-beta.1] - 2026-12-04

### Added

- **Docked Side Panel UI (Edge & Chrome)**
  - Persistent Side Panel built with React 19, TypeScript, Tailwind CSS v4, and WXT (Manifest V3).
  - Live streamed AI responses with GitHub Flavored Markdown (`react-markdown` + `remark-gfm`) and sanitized rich HTML rendering (`DOMPurify`).
  - Built-in quick prompt suggestions and prompt composer.
  - Thread management controls: sync conversation updates from the provider web tab, open the backing AI conversation tab directly, or reset the thread per PDF.

- **Multi-AI Web Bridge (No API Keys Required)**
  - Bridges directly to your existing signed-in browser sessions for **Gemini** (`gemini.google.com`), **ChatGPT** (`chatgpt.com`), and **Claude** (`claude.ai`).
  - Isolated per-provider DOM adapters handling composer input, file attachment, and live response observation.
  - MV3 service worker orchestration with chunked PDF transfer and keep-alive protection during long generations.

- **Active Tab & Local PDF Support**
  - Auto-detects active web PDFs and local `file://` PDFs with on-demand origin permission prompts.
  - Drag-and-drop and manual file picker fallback inside the Side Panel.
  - PDF validation (`application/pdf` content-type / `%PDF-` magic header) and a 50 MB safety limit.

- **Persistent Deduplicated Conversations**
  - SHA-256 hashing of PDF bytes to key conversations per `(pdfHash, provider)` in `chrome.storage.local`.
  - Follow-up prompts reuse the existing provider conversation URL and skip re-uploading the PDF.
  - Independent conversation threads per AI provider for the same PDF.

- **Packaging & CI/CD**
  - Automated GitHub Actions workflow building unpacked and `.zip` bundles for Microsoft Edge (`edge-mv3`) and Google Chrome (`chrome-mv3`).
  - Automated GitHub Releases on `v*` tags with `SHA256SUMS.txt` checksums and detailed version release notes.
