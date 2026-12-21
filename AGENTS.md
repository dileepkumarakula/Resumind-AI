<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- n8n is the only backend: the browser calls `runResumeWorkflow` (src/lib/n8n.functions.ts), which forwards to the webhook address held in src/lib/n8n.server.ts. Why: one place to reconfigure, no CORS issues.
- n8n replies are read only through `parseAnalysis` / `parseImprovement` in src/lib/analysis.ts, which return null rather than invent values. Why: sample and live results must never mix.
- Session state lives in memory in src/lib/session-store.ts; no browser storage or database. Why: the user wants no persistent history.
- UI copy and error messages shown to visitors never mention n8n, webhooks or setup; workflow details go to the server log only. Why: the app is end-user facing.
