# LogLens — Log Filter, Summary & Exporter for VS Code

Filter big log files down to what matters, without leaving the editor.
Everything runs locally.

## Features

- **Filter Current Log File** — by minimum level (Info / Warnings+ / Errors only)
  and by text or regex (`regex:` prefix); unlevelled continuation lines such as
  stack traces are kept
- **Summarize Log File** — line counts per level and the time range covered
- **Export Filtered Log (Pro)** — save just the matching lines to a file
- **Collapse Repeated Lines (Pro)** — consecutive duplicates shown as `line ×N`

Level detection understands TRACE/DEBUG/INFO/WARN/ERROR/FATAL spellings,
and timestamps in ISO or syslog formats.

## Free vs Pro

| Feature | Free | Pro |
|---|:---:|:---:|
| Filter by level/text/regex | ✓ | ✓ |
| Summary counts & time range | ✓ | ✓ |
| Export filtered log to file | — | ✓ |
| Collapse repeated lines | — | ✓ |

Pro is a one-time purchase licence sold through Gumroad:
<https://tabulane.gumroad.com/l/loglens-pro>. Buy the licence there,
then run **LogLens: Activate License Key** and paste the key from your receipt.
The Marketplace listing itself never asks for your legal name or address.

## Commands

- `LogLens: Filter Current Log File`
- `LogLens: Summarize Log File`
- `LogLens: Export Filtered Log (Pro)`
- `LogLens: Collapse Repeated Lines (Pro)`
- `LogLens: Activate License Key`
- `LogLens: Show License Status`

Works on the current selection, or the whole file when nothing is selected.

## Privacy

- Log contents never leave your machine.
- The only network request is license verification against Gumroad.
- The license key is stored in VS Code **SecretStorage**.
- Gumroad is the merchant of record; buyers see only the store/profile name
  and a support email.

## License & Terms

The source code in this repository is MIT licensed (see `LICENSE`).

Pro features are commercial software licensed to the purchaser through Gumroad:
one license key per purchaser (or per seat, where seat purchase is enabled),
for use on your own machines. Redistributing the packaged extension (.vsix),
sharing or reselling license keys, and removing copyright notices are not
permitted. Gumroad can revoke keys for purchases that are refunded or charged back.

## More from Tabulane

- [DataConvert](https://marketplace.visualstudio.com/items?itemName=tabulane.dataconvert) — Convert JSON, CSV, TSV and YAML locally.
- [MdTable](https://marketplace.visualstudio.com/items?itemName=tabulane.mdtable) — Format and convert Markdown tables.
- [EnvManager](https://marketplace.visualstudio.com/items?itemName=tabulane.envmanager-pro) — Mask and validate .env files.
- [RegexLab](https://marketplace.visualstudio.com/items?itemName=tabulane.regexlab) — Test regex, highlight matches and generate code.
- [CronExplain](https://marketplace.visualstudio.com/items?itemName=tabulane.cronexplain) — Explain cron expressions and preview next runs.
- [PortDeck](https://marketplace.visualstudio.com/items?itemName=tabulane.portdeck) — See listening ports and free busy ports.
- [DriftGuard](https://marketplace.visualstudio.com/items?itemName=tabulane.driftguard) — Scan for leaked secrets and .env drift.
- [ReleaseNote](https://marketplace.visualstudio.com/items?itemName=tabulane.releasenote) — Generate release notes from git history.
- [AiCommitMate](https://marketplace.visualstudio.com/items?itemName=tabulane.aicommitmate) — Generate commit messages from your staged diff (BYOK AI).
- [ApiDeck](https://marketplace.visualstudio.com/items?itemName=tabulane.apideck-runner) — Run .http requests and inspect API responses.
- [TeamConfigSync](https://marketplace.visualstudio.com/items?itemName=tabulane.teamconfigsync) — Share and compare VS Code settings with your team.
- [UpdateRadar](https://marketplace.visualstudio.com/items?itemName=tabulane.updateradar) — Check npm dependencies against the registry.

All run locally, with optional Pro licenses via Gumroad.
