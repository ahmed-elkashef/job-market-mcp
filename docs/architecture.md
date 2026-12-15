# Architecture and migration

## Ownership

One repository owns reusable code, source contracts, country discovery registers, synthetic fixtures, protocol tests and release proof. A consuming private application owns people, exact frozen runs, raw evidence, candidate decisions, packages, manual tracker progress and notifications. None of that private state is included here.

Country packages own national sources and country-specific discovery/partition semantics. Shared implementations own cross-country feeds/ATS/client-project transport. The registry links these without claiming that a global feed is locally eligible or that one aggregator is a whole labour market.

Shared ROR release/country-directory readers belong in `shared/ror`, not a
German-specific adapter. Their complete immutable DE/EG research-organisation
records remain typed discovery context, including native inactive/withdrawn
records. The verified full dump, checksum-bound local segments, source licences
and directory-versus-vacancy boundaries are documented in
[ROR contracts](../shared/ror/README.md).

## Execution

The unified server owns five possible stdio backends for Egypt, German BA, German public services, StepStone and shared public sources. Each executable comes from this checkout. The caller selects the Python interpreter.

The release includes the native read-only tool descriptors in `lib/tools.json`. Listing tools, inspecting readiness and planning scans use local metadata. A backend starts on its first routed call. Concurrent callers in the same server share its startup promise and reuse its client. Separate stdio sessions own separate clients. Shutdown waits for pending connections and closes each owned client.

Readiness starts at `idle`, moves through `starting` and becomes `ready` after the live approved descriptors match the release. The tool count describes the catalogue. It does not establish that a provider is reachable. If validation or startup fails, the backend reports `unavailable` and the caller receives a source limit. A later call can reconnect. No failed request is replayed automatically.

The allowlist in `lib/federation.mjs` controls publication. After reviewing a contract change, regenerate the catalogue with `JOB_MARKET_PYTHON="$PWD/.venv/bin/python" node scripts/build-tool-catalog.mjs`. Review the generated diff and run the federation and protocol tests. The build reads local MCP tool definitions and fails if an approved tool is missing. Tests compare all five live catalogues with the committed descriptors. Stderr stays local. Oversized responses become a source limit without truncating records.

The four catalogue tools do no acquisition. Source routes are transparent native tools plus fixed arguments. A scan plan preserves explicit geography and aware `[from,to)` bounds and includes unresolved sources; it never starts a scan, monitor or personal workflow.

## Existing Egypt path

The Python package owns source parsing, native pagination, full descriptions, source identity, date precision and failure semantics. Its public DOM receiver accepts scoped public content with immutable receipt hashes; it does not control or export a browser session. The maintained browser runner drives genuine native controls through an authorized caller-injected browser and saves evidence through the local handoff. It is a distinct transport, not an HTTP implementation or permission to bypass a denial.

Personal intake/lease/window/hours controls from a consuming application are not part of this source server. They should continue to wrap acquisition in that application. Renaming this source repository does not change a running source process, installed wheel, account, application interval or tracker row.

## Compatibility and releases

The existing root `index.mjs` continues Egypt-only stdio. `server.mjs` is the unified entrypoint. Original Python module and CLI names remain supported. Existing tags/releases stay in the renamed repository; old dependency URLs are not rewritten blindly. The four source repositories imported here remain untouched historical origins; no deletion, archive or visibility change is part of this migration. Future reusable development belongs here, and consumers should migrate through a tested release rather than editing live configuration silently.

Exact source commits and original licence files are retained. Vendor code is clearly marked as derived; original code is not misattributed. The npm private flag prevents registry publication and is independent of GitHub visibility.

## Adapter acceptance

A new source needs discovery evidence, exact native geography/models, stable identity, complete list/detail parsing, real continuation/exhaustion semantics, original/update/expiry/observation clocks, explicit access/terms/rate limits, synthetic tests and a bounded live protocol proof. Browser fallback is allowed only after permitted API/feed/HTTP possibilities are investigated and its remaining requirement is explicit. Failed, inaccessible, capped and unimplemented states cannot become successful empty markets.

A maintained register is open-ended: country completion is evidence against a declared source/employer scope, never an unsupported promise about all formal, informal, referral or closed hiring.
