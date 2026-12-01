# Independent critic protocol

User authorized read-only adversarial audit and artifact writing only under `prototypes/adversarial-audit/`. Do not change product source, tests, other worktrees, main, permissions, saves, deployment or Git metadata. No tests/builds/runtime, no network/browser/cloud/Claude, no external material. Do not spawn extra critics. No em dash characters in new output.

Read AGENTS.md, docs/HANDOFF.md, the COMPLETE docs/Bon3D-R_PDD_v0.4.md (including all preserved historical sections), DECISIONS.md, DESIGN_BASELINE.md, relevant CONTINUITY and QA evidence before conclusions. Audit original intent and chronology, not README claims. Source pinned to `64a5dd08041abc1e2f5d59aafd2c9f60b3b2ae20`. Local source is clean at this pin. Separate mainline candidate from main/deployment: this is an integration candidate, not deployed main.

Use git read operations for exact committed sibling candidates. `git worktree list --porcelain` gives granted project sibling lanes. Read only those project paths relevant to your lens, including AGENTS instructions, handoffs, source and already-created evidence. Current active work is provisional. Never read unrelated filesystem locations or external repositories just because a historical handoff names them. If a cited input commit is unavailable locally, report unavailable rather than fetching. rg is absent here; PowerShell Select-String / Get-ChildItem or git grep are available.

Each critic owns ONLY `prototypes/adversarial-audit/lenses/NN-slug.md` and `prototypes/adversarial-audit/lenses/NN-slug.csv` (provided in assignment). Save an early usable report, then deepen it. Do not edit other critics or synthesis. Root owns inventories and integration.

Report: scope and actual model request; authority chronology; requirement-level coverage; material counterexamples with concrete player trigger, expected/actual source behavior, consequence, suggested next fix; evidence limitations; designer verdict. Cite exact requirement IDs or section IDs, code path and line, full SHA for each candidate, artifact/test/replay path and whether inspected result vs reported only. Existing automated simulation is never rendered/player acceptance. Distinguish created, integrated, runnable artifact, rendered observed, owner accepted and deployed.

Allowed coverage status exactly: `integrated in mainline candidate`, `standalone with evidence`, `partial`, `absent`, `intentionally deferred`, `contradictory`. Add separate confidence and acceptance fields. Do not call unseen functionality absent, or provisional source playable. Distinguish binding owner intent from defaults, examples, future scope and uncertain interpretation. Priorities: P0 blocks safe progress/data; P1 defeats core current intent; P2 quality/clarity; P3 future/deferred. No invented failures or blocking tests.

CSV columns: `audit_id,lens,requirement_id,authority,requirement,priority,status,candidate_sha,code_evidence,artifact_test_evidence,acceptance,confidence,counterexample,next_fix`.

Return a concise message with paths, top 3 findings, coverage count, SHA inspected and limitations. Stay independent: do not read other lens conclusions. Root will reconcile overlaps. Stop after a substantial source/evidence review; no extra test campaign.
