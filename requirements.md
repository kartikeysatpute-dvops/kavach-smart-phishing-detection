# Kavach requirements

## Product behavior

- Analyze submitted web addresses and explain visible risk signals truthfully.
- Never label a masked or shortened destination as safe merely because the shortener domain itself looks clean.
- Do not block ordinary localhost development addresses; classify them as local-only caution because they are not proof of public-site safety.
- Keep the rule-based URL analysis deterministic and explainable.
- Do not claim that URL analysis verifies page content, live reputation, or the final destination behind an unresolved redirect.

## Technology requirements

- Use HTML through React-rendered JSX/TSX.
- Use CSS for the visual interface and responsive layout.
- Use JavaScript at runtime, with TypeScript as the source language.
- Provide a REST API under `/api/v1` for server-backed scans and AI explanations.
- Add a Python analysis service for secondary URL parsing and analyzer metadata.
- Add an AI explanation feature using the Manus built-in LLM through the server-side service API.
- Do not use MongoDB Atlas. Scan history remains local in browser storage unless a future database decision is made explicitly.
- Never expose server-side AI credentials to the browser.

## Privacy and safety

- The normal scan endpoint receives only the URL submitted for the requested server-backed scan.
- AI explanations are opt-in from the result view and must state that they explain the existing URL signals rather than verify live reputation.
- The server must not fetch arbitrary submitted URLs during structural analysis, avoiding an unnecessary SSRF path.
