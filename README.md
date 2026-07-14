# Local First AI Studio

Public website for Local First AI Studio, a practical local-AI setup service focused on open-source tools, privacy, and ordinary Windows computers.

Website: https://localfirstaistudio.pages.dev/

GitHub Pages backup: https://william420blake-debug.github.io/local-first-ai-studio/

Business contact: localfirstaistudio@gmail.com

The `docs` folder is the generated GitHub Pages backup. The primary Cloudflare Pages build is generated locally with `node scripts/export-pages.mjs --cloudflare`. Neither deployment contains private configuration, customer information, credentials, or local agent data.

## Open operations

The customer-support system is documented in `operations/`:

- `customer-support-playbook.md` defines triage categories, safety limits, and human-approval rules.
- `inbox-agent-prompt.md` is the portable prompt used by the hourly Gmail triage agent.

The agent may classify messages, apply support labels, and prepare drafts. It cannot send mail, approve refunds, authorize access, change accounts, or run destructive actions without a person.
