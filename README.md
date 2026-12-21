# Resumind AI

Resumind AI compares a resume with a specific job description, presents a structured ATS-style analysis, and can prepare a user-approved improved resume PDF.

## Project overview

Candidates can upload a resume and paste a job description to see how the resume aligns with that role. The ATS analysis highlights the score and job match, relevant and missing skills and keywords, strengths, weaknesses, and suggested next steps. From the results screen, a candidate can explicitly confirm a separate resume improvement request and download the returned improved resume as a formatted PDF.

The application uses n8n for its two AI automations. The React client calls TanStack Start server functions; webhook requests are sent server-side. Analysis and improvement results are kept in volatile in-memory session state in the application. Refreshing the page clears that state. The app has no database or authentication layer.

## Key features

- Upload PDF or DOCX resumes up to 5 MB. Legacy `.doc` files are not accepted.
- Enter a job description of up to 20,000 characters.
- Receive an AI-powered ATS-style score and job match percentage.
- Review matched and missing skills, important keywords returned by analysis, strengths, weaknesses, and improvement suggestions.
- See the professional summary and recommendation when provided by the analysis workflow.
- Download a PDF report of the ATS analysis.
- Request resume improvement through an explicit confirmation in the results dialog. The request is never started automatically.
- Review the improvement workflow's candidate name, target role, changes made, and improved resume text.
- Download the improved resume as a paginated PDF generated from the returned text.
- Keep the original uploaded `File` unchanged; the improved PDF is a separate output.
- Show loading, validation, and service error states through the existing UI.

## Two separate AI automations

### 1. ATS resume analysis

The home route validates the selected PDF or DOCX and the job description, then submits a `multipart/form-data` request through `runResumeWorkflow` in `src/lib/n8n.functions.ts`. The server-side bridge in `src/lib/n8n.server.ts` forwards the action, job description, file name, and resume to the configured analysis webhook. It does not expose the webhook request directly to browser code.

The n8n analysis workflow processes the resume and job description and returns structured JSON. The frontend reads the response through `parseAnalysis` in `src/lib/analysis.ts`. It accepts supported response wrappers and field-name variants, and rejects a reply without a usable score rather than inventing results. The results route displays the score, job match, summary/recommendation, skills, keywords, strengths, weaknesses, and suggestions. The ATS request and parser are separate from the improvement integration described below.

### 2. Resume improvement

Resume improvement uses a separate server function and n8n webhook. The user opens the improvement dialog and must click **Improve Resume** to submit the request. The confirmation dialog can be used for any score; scores below 75 are presented as having room for improvement.

The dedicated server function validates the original PDF or DOCX and job description, then sends a `multipart/form-data` POST with exactly these fields:

| Field            | Value                                         |
| ---------------- | --------------------------------------------- |
| `action`         | `improve`                                     |
| `jobDescription` | The job description from the analysis session |
| `resume`         | The original uploaded resume file             |

The workflow is expected to return JSON with `success`, `candidate_name`, `target_role`, `improved_resume_text`, and `changes_made`. The response parser accepts only a successful reply containing improved resume text. Candidate/role details and reported changes are shown in the improvement view. No code writes over or edits the original uploaded file.

## Technology stack

| Area              | Technologies used                                                                                                   |
| ----------------- | ------------------------------------------------------------------------------------------------------------------- |
| Frontend          | React 19, TypeScript, TanStack Router, TanStack Start, TanStack Query                                               |
| Styling and UI    | Tailwind CSS 4, Radix UI primitives, Lucide icons, Plus Jakarta Sans web font                                       |
| Server/API layer  | TanStack Start server functions, Zod validation, Node-compatible `fetch` and `FormData`                             |
| AI automation     | Two separate n8n webhook workflows; the model/provider is configured in n8n and is not specified by this repository |
| PDF generation    | jsPDF for ATS reports and improved resume PDFs                                                                      |
| Development/build | Vite 8, Nitro (Cloudflare module preset via the project Vite configuration), TypeScript                             |
| Quality tools     | Vitest, Testing Library, jsdom, ESLint, Prettier                                                                    |

No database, authentication system, or additional PDF package is required by the current implementation.

## System architecture

```mermaid
flowchart LR
  Candidate[Candidate in browser] --> UI[React routes and UI]
  UI -->|Resume + job description| AnalysisFn[TanStack Start analysis server function]
  AnalysisFn --> AnalysisHook[n8n ATS analysis workflow]
  AnalysisHook -->|Structured analysis JSON| AnalysisFn
  AnalysisFn --> Parse[Analysis response parser]
  Parse --> Results[ATS results dashboard]
  Results -->|User confirms improvement| ImproveFn[TanStack Start improvement server function]
  ImproveFn --> ImproveHook[n8n resume improvement workflow]
  ImproveHook -->|Improved resume JSON| ImproveFn
  ImproveFn --> ImproveParse[Improvement response parser]
  ImproveParse --> PDF[jsPDF improved resume PDF]
  PDF --> Download[Improved resume download]
```

The browser holds the current resume `File`, job description, analysis, and improvement result in the in-memory store in `src/lib/session-store.ts`. Both webhook calls are made from server functions. The improvement PDF is produced in the client from the validated improved text using the existing jsPDF dependency.

## Application workflow

1. The candidate selects or drops a PDF or DOCX resume and enters a job description.
2. The frontend checks the filename extension and 5 MB limit. The server function validates the file and the job description (1–20,000 characters).
3. The frontend submits the analysis request. The server bridge forwards it to the ATS n8n workflow as multipart form data.
4. The frontend parses the structured response. If the reply has no usable ATS score, it displays an error instead of sample or fabricated results.
5. The results route presents the ATS score, job match, skills, keywords, strengths, weaknesses, suggestions, and any summary or recommendation returned.
6. The candidate can download the ATS report PDF or open the resume improvement dialog. The improvement webhook is called only after the candidate clicks the confirmation button.
7. The separate improvement workflow receives the original resume and job description and returns its JSON response.
8. On a successful response with improved text, jsPDF creates a separate PDF. The improvement route displays the returned candidate/role details and changes, and provides the download button.

## Project structure

```text
.
├── .lovable/                        # Lovable project metadata
├── public/                         # Static assets, favicon, and robots.txt
├── src/
│   ├── components/                 # Shared app components and UI primitives
│   │   └── ui/                     # Radix-based reusable interface components
│   ├── hooks/                      # Shared React hooks
│   ├── lib/
│   │   ├── n8n.functions.ts        # ATS analysis server function
│   │   ├── n8n.server.ts           # Server-side ATS webhook bridge
│   │   ├── resume-improvement.functions.ts # Improvement server function and validation
│   │   ├── resume-improvement.server.ts    # Separate improvement webhook bridge
│   │   ├── resume-improvement.ts   # Improvement JSON response parser
│   │   ├── analysis.ts             # Shared result types and ATS response parser
│   │   ├── improved-resume-pdf.ts  # Paginated PDF generation from improved text
│   │   ├── report-pdf.ts           # ATS analysis report PDF generation
│   │   ├── session-store.ts        # Volatile in-memory application session
│   │   └── download.ts             # Browser download helpers
│   ├── routes/
│   │   ├── index.tsx               # Resume upload and job description form
│   │   ├── results.tsx             # ATS dashboard and improvement confirmation
│   │   ├── improve.tsx             # Improvement details and downloads
│   │   └── __root.tsx              # Shared application shell and footer
│   ├── test/                       # Vitest setup and unit/routing tests
│   ├── router.tsx                  # TanStack Router creation
│   ├── routeTree.gen.ts            # Generated file-based route tree
│   ├── server.ts                   # TanStack Start server entry/error handling
│   ├── start.ts                    # Start middleware configuration
│   └── styles.css                  # Tailwind entry and global design tokens
├── package.json                    # Scripts and dependency declarations
├── package-lock.json               # npm dependency lockfile
├── vite.config.ts                  # Vite/TanStack Start configuration
├── vitest.config.ts                # Vitest configuration
├── tsconfig.json                   # TypeScript compiler configuration
├── eslint.config.js                # ESLint configuration
├── .prettierrc                     # Prettier configuration
├── .gitignore                      # Ignored local/build artifacts
└── README.md
```

`src/routeTree.gen.ts` is generated by the file-based router tooling and should not be edited manually.

## Installation and setup

### Prerequisites

- Node.js `^20.19.0` or `>=22.12.0` (the Vite 8 engine range), and npm.
- npm.
- Access to the configured n8n workflows for live analysis and improvement requests.

### Local setup

Use the repository URL and directory name for your checkout:

```sh
git clone <repository-url>
cd <repository-directory>
npm install
npm run dev
```

The development server prints its local address in the terminal. To create a production build and serve that build locally, run:

```sh
npm run build
npm run preview
```

## Environment variables and configuration

| Variable          | Required | Purpose                                                                                                       |
| ----------------- | -------- | ------------------------------------------------------------------------------------------------------------- |
| `N8N_WEBHOOK_URL` | No       | Server-side override for the ATS analysis webhook. If unset, the analysis bridge uses its configured default. |

The resume improvement webhook is currently configured in `src/lib/resume-improvement.server.ts`; the app does not define a separate environment-variable override for it. The application does not reference an AI provider key; provider credentials needed by workflow nodes belong in n8n's credential configuration. Avoid reproducing webhook addresses or credential values in this README or other user-facing documentation.

## Testing

```sh
npm test
npm run build
```

The Vitest suite checks the 75-point improvement threshold, ATS response parsing (including the analysis workflow's production field names), improvement response validation, and route matching. Improvement integration tests verify the outgoing multipart field names and original file contents. PDF tests check the generated PDF header and that the final content survives multi-page layout. The production build checks the client, server, and Nitro output compile successfully. Tests use mocked HTTP responses; `npm test` does not call the live n8n services.

`npm run lint` runs ESLint across the repository. `npm run format` runs Prettier across the repository.

## API and webhook integration

Both integrations use server-side TanStack Start functions, so the browser submits to the application server rather than calling n8n directly. The webhook URLs and any credentials are intentionally not listed here.

| Workflow           | Request                                                                                                                 | Successful response responsibility                                                                                                                                                            |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ATS analysis       | Multipart form data with `action=analyze`, `jobDescription`, and `resume` (the ATS bridge also forwards the file name). | Structured JSON with a usable ATS score and fields for job match, skills, keywords, strengths, weaknesses, and suggestions. The frontend parses and displays the fields it recognizes.        |
| Resume improvement | Multipart form data with `action=improve`, `jobDescription`, and the original `resume`. Sent only after confirmation.   | JSON with `success: true`, `candidate_name`, `target_role`, `improved_resume_text`, and `changes_made`. Failed, invalid, or textless replies produce an error instead of a fabricated resume. |

The analysis bridge has a 120-second timeout and supports an optional `N8N_WEBHOOK_URL` server environment override. The separate improvement bridge also uses a 120-second timeout. Both validate accepted resume files server-side. Workflow details and failure responses are logged on the server while the UI receives user-facing messages.

## PDF generation

The improved resume PDF is generated with jsPDF from the `improved_resume_text` returned by the improvement workflow. The formatter adds candidate and target-role metadata when present, recognizes common resume section headings, wraps body text to the page width, indents bullet items, and adds continuation headers and page numbering. It lays out the complete returned text across as many A4 pages as needed. The resulting PDF is stored with the current in-memory improvement result and downloaded as a separate file.

This is a text-based PDF layout. It does not edit the uploaded PDF/DOCX or reproduce its original template, fonts, or styling. The ATS analysis report is a separate PDF, generated from the parsed analysis data by `src/lib/report-pdf.ts`.

## Important notes and limitations

- ATS scores and job matches are AI-generated estimates, not guaranteed hiring outcomes.
- AI-generated resume improvements can be inaccurate. Candidates should review every change and confirm that all claims, dates, skills, and achievements are factual before using the PDF.
- The workflow should not invent qualifications or experience. The application displays the returned improved text; it does not independently verify factual claims.
- Improvement requires an explicit user confirmation and is never triggered automatically by a low ATS score.
- Resume improvement produces a PDF from returned text; it does not preserve or modify the original file's formatting.
- The browser session is in memory only and is cleared by a page refresh. This describes application state, not the retention practices of the configured n8n or AI services.
- No database, user account, or persistent resume history is implemented.

## Future enhancements (planned ideas)

These are possibilities only; they are not implemented features:

- Add an environment-variable override for the improvement webhook address.
- Provide an optional side-by-side review of original and improved resume text before download.
- Improve support for retaining DOCX layout by editing document content in place, with explicit tests for formatting preservation.
- Add additional tests for validation failures and unusual workflow response wrappers.

## Author and project information

The repository does not identify an individual author or contributor in its package metadata. The project was created with Lovable and has an existing [Lovable project workspace](https://lovable.dev/projects/007b472e-ca3f-4e2f-8966-69e123b545b8). No other author links or credentials are asserted here.
