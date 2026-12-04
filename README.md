# TabPal

TabPal is a docked Side Panel AI companion for **Microsoft Edge** and **Google Chrome** that bridges your browser to your existing **Gemini**, **ChatGPT**, and **Claude** web sessions — with zero API keys required.

Designed as an extensible browser AI workspace for multiple workflows over time, TabPal **currently ships with active PDF reading and persistent multi-AI chat** right inside your Side Panel.

## Table of Contents

- [How it works](#how-it-works)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [Microsoft Edge](#microsoft-edge)
  - [Google Chrome](#google-chrome)
  - [Local PDFs](#local-pdfs)
- [How to Use the Release Version](#how-to-use-the-release-version)
  - [Install in Microsoft Edge](#install-in-microsoft-edge)
  - [Install in Google Chrome](#install-in-google-chrome)
  - [Updating](#updating)
- [What's Inside](#whats-inside)
  - [Currently Implemented](#currently-implemented)
  - [Project Architecture](#project-architecture)
- [License](#license)

## How it works

TabPal sits docked beside your active tab and routes prompts through your already signed-in **Gemini**, **ChatGPT**, or **Claude** web tabs via an MV3 background service worker and isolated site adapters.

### Current workflow: PDF Reading & Chat

It starts the moment you open a PDF and pop open the TabPal Side Panel. Instead of forcing you to copy-paste text or configure API keys, TabPal inspects your active tab, verifies the document (via `application/pdf` or the `%PDF-` magic header, up to a 50 MB safety limit), and computes a **SHA-256 hash** of the PDF bytes. If you're reading a local file or a site that blocks direct fetches, you can also drag and drop or browse for the PDF directly in the panel.

Next, TabPal checks `chrome.storage.local` for an existing conversation keyed to that exact `(pdfHash, provider)` pair.

- **First time asking about this PDF:** The background service worker finds or opens a web tab for your chosen provider (**Gemini**, **ChatGPT**, or **Claude**), streams the PDF bytes over in chunks, attaches the file to the composer, submits your prompt, and mirrors the live response back into the Side Panel. Once the provider assigns a conversation URL, TabPal saves it locally alongside your message history.
- **Every follow-up message:** TabPal sees that the PDF is already uploaded for that `(pdfHash, provider)` pair, reconnects straight to the saved conversation tab, and sends only your follow-up prompt — skipping the PDF upload completely.

You can switch between Gemini, ChatGPT, and Claude at any time (each provider keeps its own independent thread per PDF), sync updates made directly in the provider's web tab back into the Side Panel, jump straight to the underlying web tab, or reset the conversation whenever you want a fresh start.

## Getting Started

Use this path if you want to run TabPal from source, modified it, or build your own unpacked extension. If you just want to install a pre-built release, skip ahead to [How to Use the Release Version](#how-to-use-the-release-version).

### Prerequisites

- **Node.js 22+** and **npm**
- **Microsoft Edge** or **Google Chrome**
- An active signed-in web session in your browser for at least one of:
  - [gemini.google.com](https://gemini.google.com)
  - [chatgpt.com](https://chatgpt.com)
  - [claude.ai](https://claude.ai)

Install project dependencies first:

```bash
git clone <repository-url>
cd TabPal
npm install
```

### Microsoft Edge

- Start live development in Edge (auto-reloads on changes):

  ```bash
  npm run dev
  ```

- Or build an unpacked production bundle to `.output/edge-mv3`:

  ```bash
  npm run build
  ```

- Load the unpacked extension:
  1. Open `edge://extensions`
  2. Enable **Developer mode**
  3. Click **Load unpacked** and select `.output/edge-mv3`

### Google Chrome

- Start live development in Chrome:

  ```bash
  npm run dev:chrome
  ```

- Or build an unpacked production bundle to `.output/chrome-mv3`:

  ```bash
  npm run build:chrome
  ```

- Load the unpacked extension:
  1. Open `chrome://extensions`
  2. Enable **Developer mode**
  3. Click **Load unpacked** and select `.output/chrome-mv3`

### Local PDFs

If you want TabPal to auto-detect PDFs opened directly from disk (`file://` URLs):

1. Open `edge://extensions` (or `chrome://extensions`).
2. Click **Details** on **TabPal**.
3. Enable **Allow access to file URLs**.

> **Tip:** You can also drag and drop any local `.pdf` file straight onto the TabPal Side Panel without enabling file URL access.

## How to Use the Release Version

Every tagged release (`v*`) publishes ready-to-load `.zip` packages for both Microsoft Edge and Google Chrome on the repository's **Releases** page — no Node.js or build step required.

### Install in Microsoft Edge

1. Open the repository's **Releases** page and download the latest **Edge** zip archive (e.g. `tabpal-*-edge.zip`).
2. Extract the zip file to a permanent folder on your computer (do not delete this folder after loading, as the browser reads the extension directly from it).
3. Open `edge://extensions` in Microsoft Edge.
4. Toggle **Developer mode** on (left sidebar).
5. Click **Load unpacked** and select the extracted folder containing `manifest.json`.
6. *(Optional, for local `file://` PDFs)* Click **Details** on TabPal and enable **Allow access to file URLs**.
7. Pin **TabPal** to your toolbar, sign in to Gemini, ChatGPT, or Claude in Edge, open any PDF, and click the TabPal icon to open the Side Panel.

### Install in Google Chrome

1. Open the repository's **Releases** page and download the latest **Chrome** zip archive (e.g. `tabpal-*-chrome.zip`).
2. Extract the zip file to a permanent folder on your computer.
3. Open `chrome://extensions` in Google Chrome.
4. Toggle **Developer mode** on (top right).
5. Click **Load unpacked** and select the extracted folder containing `manifest.json`.
6. *(Optional, for local `file://` PDFs)* Click **Details** on TabPal and enable **Allow access to file URLs**.
7. Pin **TabPal** to your toolbar, sign in to Gemini, ChatGPT, or Claude in Chrome, open any PDF, and click the TabPal icon to open the Side Panel.

### Updating

Because unpacked extensions do not auto-update:

1. Download the newer release zip for your browser from the **Releases** page.
2. Replace the contents of your extracted TabPal folder with the new files.
3. Open `edge://extensions` (or `chrome://extensions`) and click the **Reload** button on the TabPal card. Your saved conversation history in `chrome.storage.local` is preserved.

## What's Inside

### Currently Implemented

TabPal is being built out with multiple browser AI features in mind. Below is everything currently implemented and ready to use today:

**Side Panel & UX**
- **Docked Side Panel** — Stays open alongside your PDF and mirrors live streamed responses without switching tabs.
- **Quick Prompts & Markdown** — Built-in prompt suggestions, GitHub Flavored Markdown rendering, and sanitized rich HTML display.
- **Thread Controls** — Sync replies edited or continued in the provider's tab, open the backing AI conversation in a tab, or reset the thread per PDF.

**PDF Detection & Deduplication**
- **Active Tab + Local Fallback** — Auto-detects web and `file://` PDFs with on-demand origin permission prompts, plus drag-and-drop and manual file picker support.
- **Validation & Safety Limits** — Checks `application/pdf` / `%PDF-` magic headers and enforces a 50 MB safety limit.
- **SHA-256 Deduplication** — Hashes PDF bytes so identical files reuse the same conversation and never re-upload on follow-up prompts.

**Multi-AI Web Bridge**
- **No API Keys Required** — Bridges directly to your existing **Gemini**, **ChatGPT**, and **Claude** browser sessions.
- **Chunked Transfer & Keep-Alive** — Streams PDF binaries in chunks through the MV3 service worker with keep-alive protection during long generations.
- **Isolated Site Adapters** — Dedicated DOM adapters handle composer input, file attachment, and response observation per provider.

**Persistence & Security**
- **Local Storage Only** — Conversations, provider URLs, and preferences live strictly in `chrome.storage.local`.
- **Sanitized Output & Strict CSP** — Provider HTML is sanitized with `DOMPurify` under a strict Manifest V3 Content Security Policy.

### Project Architecture

Built with [WXT](https://wxt.dev/), **React 19**, **TypeScript**, and **Tailwind CSS v4**:

- `entrypoints/background.ts` — MV3 service worker bootstrapping Side Panel behavior and panel port connections.
- `entrypoints/sidepanel/` — React + Tailwind Side Panel entrypoint (`App.tsx`, `main.tsx`, `index.html`, `style.css`).
- `entrypoints/*.content.ts` — Content script entrypoints injected into `gemini.google.com`, `chatgpt.com`, and `claude.ai`.
- `src/adapters/` — Per-provider DOM adapters (`gemini.ts`, `chatgpt.ts`, `claude.ts`), shared selector factory, and DOM helpers (`composerInteraction.ts`, `fileAttachment.ts`, `responseObserver.ts`, `htmlExtractor.ts`).
- `src/background/` — Service worker orchestration (`panelSessionHandler.ts`, `providerTabManager.ts`, `tabBridgeConnector.ts`, `serviceWorkerKeepAlive.ts`, `sidePanelSetup.ts`).
- `src/domain/` — Shared domain types, provider definitions, messaging contracts, chunk transfer logic, and conversation reconciliation.
- `src/infrastructure/` — PDF loading/validation/SHA-256 hashing (`pdf/`), `chrome.storage.local` persistence (`storage/`), active tab inspection (`tabs/`), bridge client (`bridge/`), and `DOMPurify` HTML sanitization (`html/`).
- `src/sidepanel/` — UI components (`Header`, `PdfContextStrip`, `MessageThread`, `PromptComposer`, `SafeMarkdown`, `SanitizedHtmlContent`) and hooks (`useActivePdf`, `useConversation`).

## License

MIT License — see [LICENSE](./LICENSE) for details.