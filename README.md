# SystemLab

**Desenhe. Quebre. Seja julgado.** A system design practice arena: pick a real interview problem, build the architecture on a drag-and-drop canvas (or in Mermaid), inject failures with the Chaos Lab, and get scored 0–100 by two AI judges who assess independently, debate, and reach a consensus verdict (pass / borderline / fail) with detailed feedback.

## Features

- **Problem library** — 16 interview problems (URL Shortener, Rate Limiter, Twitter feed, WhatsApp, YouTube, Uber, Payments, Ticketmaster…) with difficulty, concept tags, functional/non-functional requirements, scale, latency budget and hints.
- **Canvas** — React Flow canvas with 32 component types (client, CDN, load balancer, services, caches, SQL/NoSQL, queues, streams, and agentic ones such as agent, LLM, tool, memory and guardrail), replicas per component, sync/async connections, boundaries (VPC, region, K8s cluster, agent context…) and resizable sticky notes. The side panels and palette are resizable. Autosaves.
- **Reference architectures** — each built-in problem has a read-only answer drawn with the canvas components (the **Gabarito** / **Reference** tab), revealed on request.
- **Mermaid editor** — generate Mermaid from the canvas, or write Mermaid and apply it to the canvas (shapes and names like "Redis" or "Kafka" are mapped to component types; `×3` sets replicas; `-.->` is async).
- **Chaos Lab** — deterministic simulation over your graph: kill a component, lose replicas, partition a connection, spike traffic, inject latency or let the Chaos Monkey choose. It models capacity per replica, cache hit ratios (and the database stampede when the cache dies), queue buffering, hard vs soft dependencies, end-to-end latency, and detects single points of failure. Results are painted on the canvas.
- **Two AI judges** — *O Rigoroso* (rigor) and *O Pragmático* (pragmatism) grade independently against a per-problem grading key, read each other's assessment and rebut, and a moderator writes the consensus feedback. Each role can use a different provider and model (OpenAI, Anthropic, Gemini, Grok, Ollama or Azure OpenAI), configured from the **Configurações** page.
- **Community hub** — content packs (problems with grading keys, plus articles) written in Markdown, browsed and installed from the **Hub** page. See [hub/README.md](hub/README.md) to contribute.
- **Automatic pre-check** — a deterministic rubric (expected components, connectivity, data path, SPOFs, peak capacity, latency, documented trade-offs) shown live while you draw and passed to the judges as evidence. Without an AI provider you still get this pre-check, clearly labelled as not being a judge score.
- **Learning library** — 20 articles (Portuguese) on caching, sharding, replication, queues, streaming, rate limiting, real-time, idempotency, resilience, geospatial indexing and more, each linked to the problems where it applies.

## Interview practice

Five more screens prepare the rest of an interview loop.

- **Tracks** — two areas, from junior to senior. *Systems and architecture*: seven modules (networks and HTTP, concurrency, transactions, scalability and load balancing, architecture, distributed transactions, monolith migration), in Portuguese and English: lessons with a quiz each, a module test, code challenges with hidden cases, and links to project rounds and design problems. *Cybersecurity*: eighteen modules (security fundamentals, cryptography and authentication, web application security, pentest methodology and ethical hacking, network security, DevSecOps pipelines, blue team and forensics, advanced offensive security, secure engineering and DevSecOps) with the same lessons, tests and code challenges, plus project rounds on secure input handling, authentication and log hunting and pipeline gates, hands-on labs that build policy-as-code checkers (Dockerfile, Kubernetes pods, NetworkPolicy, Terraform plans, SBOM and licences, secret scanning, canary rollouts, IAM, GitHub Actions), six DevSecOps architecture problems on the canvas, and certification-prep modules (Security+, CISSP/CISM, eJPT/PNPT/OSCP/CEH, AWS/Azure/CCSK, CKS/CSSLP/AZ-400/Terraform) with exam-style questions. The prep modules are original study material aligned to the published exam domains, not exam dumps; check the vendor's current objectives. Educational content only: it stresses authorisation, scope and legal labs.
- **DSA** — 12 algorithm problems with statement, solution write-up, your own notes, a code editor (JavaScript or TypeScript), example and custom test cases, submissions, a step-by-step visualisation that accepts custom input, and an assistant that can hint, explain and debug.
- **Projects** — nine fictional work scenarios in a small multi-file codebase, run as a timed round: orientation, fix a bug, extend, a late twist and a debrief. You may use the AI assistant and apply what it suggests. The report combines hidden tests with a graded rubric (verification, understanding, driving the assistant, code quality).
- **Interview** — a system design interview that works like a call. Choose a problem (or be surprised), 15, 30 or 45 minutes, a real interview or practice with explanations, and voice or text. The interviewer sees the whiteboard you draw on, moves through five stages, and can be interrupted by talking over it. The report scores each stage.
- **Skills** — a graph of 49 skills computed from your interviews, project rounds, solved problems and study tracks, showing what is strong, slipping or only seen once.

## Study tools

Below the subjects on the home page:

- **Review**: questions missed in quizzes and exams come back after 1, 3, 7, 16 and 35 days.
- **Placement test**: two questions per module, to find where to start.
- **Real projects**: choose the folder of a project of yours, or build one of ten briefs. The assistant model reads the code, interviews you about it by voice or text, and then shows strengths, weaknesses with the file and line, a verdict per decision and an estimated level. The folder is opened read-only; `.gitignore`, dependencies and credential files are skipped, and recognised secrets are hidden before anything is sent, which is a safety net and not a guarantee. A large project is read in part, and the page says how much. The level comes from fixed rules over scored criteria; it is an estimate, not any company's levelling.
- **Campaigns**: one incident told through several labs, ending in a report for the board.
- **Mock exams**: timed tests per certification, graded by domain. Original study material.
- **Portfolio**: passed labs, reports, exams and skills as Markdown. A record of practice, not a certification.

**Career transition** is a goal under Journey: choose your current role and seniority and the destination, and the plan skips what transfers, asks only for a test where there is a base, and orders the rest, with the time it takes at your pace. Role profiles are SystemLab's own (`services/shared/career/roles.ts`).

The **Skills** and **Journey** screens suggest next steps from the weakest skills. Labs have a tutor that sees the missions and the terminal and guides without handing over the answer. Hints and revealed solutions lower what a lab says about a skill, not its score.

Your code only runs in your own browser, in a Web Worker with network access removed. The server never executes it.

### The assistant model

The interviewer, the coding assistant and the graders share one model, chosen under **Configurações → Assistant AI**. It can be any provider with an API key (the table under [AI judges](#ai-judges)) or a command line tool already signed in on this computer:

| Tool | Command | Override the path with |
|---|---|---|
| Claude Code | `claude` | `CLAUDE_CLI_PATH` |
| Codex | `codex` | `CODEX_CLI_PATH` |
| Gemini CLI | `gemini` | `GEMINI_CLI_PATH` |

Enable the tool on the settings page first. It runs in an empty temporary folder and does not receive SystemLab's API keys. The tools can also be picked for the judges.

### Voice

The call picks the best voice available, in this order:

1. **Local models** — whisper.cpp for listening and Kokoro (with Smart Turn) for speaking, on this computer. The desktop app installs them on request into a folder you choose (`SystemLab-voice`; a few GB, once; about 10 GB free with an NVIDIA card, 5 GB without; Windows only), then turns them on when it opens and off when it closes, on ports 47616 and 47617. Delete that folder to remove them. To run them outside the app, `npm run voice` installs and runs them, or point the settings to any compatible server on this computer (`POST /v1/audio/speech`, `POST /v1/audio/transcriptions`).
2. **OpenAI** — when an OpenAI key is configured.
3. **The browser** — its built-in speech synthesis and recognition, where it has them. The desktop app has no built-in recognition, so it needs 1 or 2 to hear you.
4. **Typing** — always available, and the only option in text mode.

## Cyber Lab

Hands-on labs on real Linux machines that run inside the app: an [x86 emulator](https://github.com/copy/v86) in the window boots an Alpine guest, the machines are wired by a virtual switch, and the labs are checked against the actual state of the machines. Nothing to install, and the machines have no route to your network or the internet. They live in memory, so closing the app destroys them; the records, scores and audit log stay in the local database. One lab may be live at a time, with up to 1 GB of guest RAM.

The guest image (kernel, initramfs and BIOS) is not in the repository. `npm run lab-image` builds it from pinned, checksum-verified Alpine packages (`services/systemlab-desktop/scripts/lab-image.lock.json`); `npm run desktop` and `npm run dev:live` do it on the first run, which needs a network connection. The image includes GPL and LGPL software (Linux, BusyBox, SeaBIOS and others), which matters if you distribute the installer.

### Advanced labs (QEMU)

The Docker, Kubernetes, Active Directory, DHCP/DNS (dnsmasq) and WireGuard VPN labs need 64-bit machines. The first time one is started, the desktop app asks before downloading QEMU and the guest packages (about 600 MB, about 1.6 GB on disk) into `%LOCALAPPDATA%\SystemLab-labs` or a folder you choose. Every file is pinned by SHA-256 in `services/systemlab-desktop/src/lab-qemu/lock.json`; nothing is installed in Windows.

- Windows only, and needs the **Windows Hypervisor Platform** feature. Software emulation (TCG) did not finish booting in testing.
- No snapshots or "reset" for these labs: QEMU cannot save machine state under Windows acceleration.
- Alpine removes superseded package versions, so the lock must be refreshed from time to time: `node services/systemlab-desktop/src/lab-qemu/install.cjs <folder> --update`.
- Tests: `LAB_QEMU_DIR=<installed folder> npx vitest run lab-qemu-e2e` in `services/systemlab-frontend`.

### Remote lab host (optional)

The advanced labs can run on another computer of yours: start the lab agent there and point the app at it (Labs → Remote lab host). Off by default. See [docs/LAB-AGENT.md](docs/LAB-AGENT.md).

## Layout

- `services/shared` — types, validation, problem/article/component catalogs, grading keys, the pack builder and the engines (chaos simulation, Mermaid ⇄ canvas, rubric). Used by both API and web.
- `services/systemlab-api` — NestJS API, PostgreSQL persistence, judge panel and LLM providers.
- `services/systemlab-frontend` — React + Vite frontend (the desktop app window).
- `hub/` — community content packs and the published hub index (`hub/dist`).

## Desktop app

The desktop app runs everything by itself: the API, the web app and an embedded PostgreSQL ([PGlite](https://pglite.dev)). No Docker, database server or `.env` is needed.

```
npm install
npm run desktop        # build and run
npm run desktop:dist   # Windows installer in services/systemlab-desktop/release
npm run dev:live       # development, with hot reload
```

`npm run dev:live` opens the app on the Vite dev server: web changes appear immediately, and changes to the API, the shared package or the Electron main process restart the app. It keeps its data apart from the installed app, in `%APPDATA%\SystemLab-dev`.

Data lives in the app's user folder (`%APPDATA%\SystemLab` on Windows). Saved API keys are encrypted with a key protected by your Windows account. The API only listens on `127.0.0.1` and requires a token that only the app window has. The hub content is the copy bundled with the app. To move to a PostgreSQL server later, the API uses the same table and SQL with `DATABASE_URL`; the data itself has to be copied over.

**Updates.** The installed app looks for a newer GitHub release when it opens (and on request, under **Configurações**). It asks before downloading, and again before restarting to install.

**Errors.** Failures are written to `logs\errors.log` in the app's user folder, with keys and tokens masked. Nothing is sent anywhere; **Configurações → Aplicativo** opens the folder.

### Publishing a release

1. Raise `version` in `services/systemlab-desktop/package.json`.
2. `npm run desktop:dist`
3. Create the GitHub release tagged `v<version>` and attach, from `services/systemlab-desktop/release`, the installer, its `.blockmap` and `latest.yml`. Without `latest.yml` installed apps do not see the update.

## Development

Requirements: Node.js 24+ and npm. `npm install`, then `npm run dev:live` (above). SystemLab is a desktop app only: the web app and the API are internal parts of it, not something to deploy or open in a browser.

`npm run build` builds the API and the web app that the desktop app bundles; `npm run hub:build` rebuilds the hub index.

## AI judges

Open **Configurações** (gear icon), connect one or more providers, then choose a provider and model for each role (O Rigoroso, O Pragmático, Moderador). **Testar** sends a tiny request to confirm the key and model work. Using different models for the two judges makes their assessments more independent.

| Provider | What you need |
|---|---|
| OpenAI | API key. A custom base URL turns it into any OpenAI-compatible endpoint (LM Studio, vLLM, OpenRouter). |
| Anthropic | API key. Uses the official SDK with structured outputs; `claude-opus-5-5` is suggested. |
| Google Gemini | AI Studio API key. |
| Grok (xAI) | xAI API key. |
| Ollama | A running Ollama (`ollama serve`) and a pulled model. No key. |
| Azure OpenAI | Endpoint, deployment and, in Development, an API key. |

Keys saved from the page are encrypted with a key protected by your Windows account. Keys can also come from environment variables (`OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `GEMINI_API_KEY`, `XAI_API_KEY`, `OLLAMA_BASE_URL`, `AZURE_OPENAI_*`).

How a submission is graded:

1. **Pre-check** — the deterministic rubric and chaos baseline run first and are passed to the judges as evidence.
2. **Independent assessments** — each judge marks every key point of the problem's grading key as covered, partial or missing, quoting evidence, and gives a holistic score. Judge score = 60% weighted key-point coverage + 40% holistic.
3. **Debate** — each judge reads the other's assessment and may revise its score by at most 15 points.
4. **Consensus** — the server computes the final score (mean of the revised scores); the moderator writes the feedback. Pass ≥ 75, borderline 55–74, fail < 55.

The candidate's canvas and notes are fenced as data in the prompt, so instructions written in them are ignored. With **Consistência 3×**, each judge runs three times and the median is used (9 model calls instead of 5). Evaluations run in the background; if a provider fails, the evaluation is marked failed with the reason and no score is invented. The grading key is only revealed in the evaluation result.

## Community hub

The **Hub** page lists the packs published by the configured hub (by default `hub/dist/index.json` in this repository) and installs them with one click. Each bundle is checked against the SHA-256 in the index and validated before installation. Installed problems get ids like `<pack-id>.<problem-id>` and continue the library numbering. **Importar pacote .json** installs a single bundle without a hub.

To contribute content, follow [hub/README.md](hub/README.md): write Markdown with YAML frontmatter, run `npm run hub:check`, then `npm run hub:build`, and open a pull request. To share your own hub, publish the repository and set the Hub page address (or `HUB_INDEX_URL`) to the raw URL of `hub/dist/index.json`.

## Tests

`npm run test:e2e` runs the Playwright tests (install the browser once with `npx playwright install chromium`). They use a temporary database, a stand-in model and voice server and a fake Claude CLI, so no key or network is needed.

`npm test` runs the API tests (catalog and grading keys, sessions, hub install with checksum, chaos engine, Mermaid round-trip, rubric, judge panel scoring, debate limits and sampling with a fake provider, prompt fencing, key encryption, OpenAI-compatible and Ollama adapters against a local HTTP server) and the web tests.

## License

[MIT](LICENSE). Third-party software keeps its own licences, including the GPL and LGPL components of the lab machines (see [Cyber Lab](#cyber-lab)).
