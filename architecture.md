# Kavach architecture

## Design direction

Three candidate directions were considered: a clinical security console (0.06), a playful consumer safety checker (0.07), and a quiet editorial trust guide (0.04). Kavach keeps the existing quiet editorial trust guide because it makes risk explanations calm, legible, and action-oriented rather than alarmist.

### Design movement

Quiet editorial trust guide: generous whitespace, strong typographic hierarchy, restrained ink-and-ochre security accents, and clear evidence cards.

### Core principles

1. Evidence before reassurance.
2. Strong blocking states must be visually unmistakable.
3. Local development states are distinct from public-site safety.
4. AI adds explanation, never an unsupported safety verdict.

### Color philosophy

Deep ink communicates seriousness; warm paper keeps the interface approachable; ochre highlights attention without pretending that every warning is malicious; red is reserved for hard blocks.

### Layout paradigm

A reading-flow layout: a short explanatory hero leads into the scan action, then the result unfolds as an evidence narrative instead of a dashboard full of widgets.

### Signature elements

- A shield mark paired with concise evidence labels.
- Score and signals arranged as an editorial result card.
- A separate AI explanation panel that is visually subordinate to deterministic findings.

### Interaction and animation

Scanning uses a short progress state. Blocking transitions remain immediate and high contrast. AI explanation loading is explicit and cannot be triggered repeatedly while pending. No animation is used to soften or hide a warning.

### Typography and voice

Use the existing display/body pairing. Headlines are calm and direct. CTAs say what will happen, such as “Check this link” and “Explain these signals”. The app never says “safe” when it only means “no visible structural red flags”.

### Brand essence

Kavach is a local-first phishing signal reader for people who want clarity before clicking. Personality: calm, skeptical, protective.

## Runtime architecture

- **Frontend:** React 19 + TypeScript/TSX rendered to HTML, with custom CSS and browser JavaScript behavior.
- **REST API:** Express routes under `/api/v1/scan` and `/api/v1/scan/explain`.
- **Deterministic analyzer:** Shared TypeScript module used by both the browser fallback and Express API.
- **Python analyzer:** A standard-library Python HTTP service launched beside the Node server. It returns secondary parser findings such as local-only hosts, known shorteners, and redirect-shaped query parameters. The Node API includes these findings in its response and falls back safely if the helper is unavailable.
- **AI:** The server calls the Manus built-in OpenAI-compatible LLM endpoint using `MANUS_API_URL` and `MANUS_API_KEY`. The AI receives the submitted URL and deterministic signals only; it does not open the URL and cannot downgrade a block.
- **Persistence:** Browser `localStorage` for recent scans. No MongoDB Atlas and no remote scan-history database.
- **Deployment:** Server-enabled project runtime with the existing Node container. The container installs Python 3 so the helper service can run locally and in deployment.

## Trust boundaries

The browser may submit a URL to the REST API only when the user requests a server-backed scan. Server credentials stay in the Node process. Neither the TypeScript analyzer nor Python helper performs a network request to the submitted URL. The AI route is opt-in and returns explanatory text only.
