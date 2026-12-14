---
name: project-hygiene
description: Keep project files organized, clean disposable task outputs, and report the files changed or retained during feature work, fixes, refactoring, or requested project cleanup. Follow project development and management conventions first, applying hygiene within those constraints; preserve established architecture and durable tests. Does not perform system-wide disk cleaning.
---

# Project Hygiene

Apply file-placement rules before adding files and cleanup rules after implementation and validation, before the final handoff. Keep the requested feature or fix as the primary task. Keep this skill's instructions and metadata in English; respond in the user's requested language or the conversation language.

For an audit, preview, or dry run, inspect and report proposed actions without editing, moving, deleting, or generating files. During an authorized implementation or cleanup, perform confirmed in-scope actions and report their actual results. Do not turn routine hygiene into a repository-wide dead-code removal, dependency pruning, or architecture migration. Do not stage, commit, push, or change branches merely to perform hygiene.

## Project conventions take precedence

- Within higher-priority instructions and the user's authorized scope, follow applicable project development and management rules before this skill's default preferences. Check project instructions (such as `AGENTS.md` and `CONTRIBUTING.md`), documented architecture, tooling configuration, and retention policies. Distinguish established rules from incidental clutter or one-off examples.
- Treat this skill as a supplement: apply organization and cleanup only within those rules. Project-required file locations, generated artifacts, tests, logs, reports, caches, and retention periods must be respected even when this skill would ordinarily place or remove them differently.
- When a project rule conflicts with a hygiene preference, follow the project rule and continue the compatible hygiene work. For example, keep required test reports until their retention period ends and use a mandated root-level entry point rather than relocating it for tidiness. Do not rewrite project rules or bypass required checks to satisfy this skill.
- If project rules are absent, use the defaults below and the closest established module conventions. If rules are contradictory or unclear, preserve affected files, continue unaffected work, and ask only when resolving the conflict is necessary to complete the task.

## Establish the boundary

- Identify the actual project root and read applicable project instructions, architecture notes, and build/test configuration. Inspect nearby modules rather than imposing a generic directory template.
- Record the initial Git status, including untracked files. Inspect ignored paths relevant to planned outputs separately: ordinary Git status does not show them. Without Git, record the existence of specific paths that the task may generate or change.
- Keep a lightweight in-session record of scratch locations, generated outputs, and file actions with their reasons. Distinguish this invocation's actions from pre-existing edits, including when both affect the same file. Git status alone cannot show ignored artifacts or a temporary file created and deleted within the same task. Do not create a permanent cleanup ledger or report file unless requested or required by project rules.
- A normal modification task authorizes cleanup of its confirmed disposable outputs. Existing unrelated clutter is outside that scope. A requested project-wide cleanup can include older artifacts after their purpose and disposability are established.

## Place files according to the project

- Find the closest comparable feature and follow its module boundaries, naming, dependency direction, and registration pattern. Keep shared logic in the existing shared layer and adapters/UI in their corresponding layers; do not create a second architecture for a new feature.
- Extend an existing module when it owns the behavior. Add a module when it has a distinct responsibility; file-count reduction alone is not a reason to merge unrelated code.
- Put durable tests, fixtures, scripts, documentation, and assets in the project's corresponding locations. Reuse existing folders; add a subdirectory only when it serves a real responsibility. Do not create empty scaffolding.
- Keep the root for existing entry points, manifests, tool-required files, and established project-level documents. Do not drop ad hoc scripts, debug dumps, generated reports, or feature notes there. A tool requirement or established layout can justify a root-level file.
- Put temporary work in an existing scratch convention or an OS temporary directory. If tooling requires project-relative paths, use a narrowly scoped task directory and remove its disposable contents afterward. Do not redirect outputs in ways that break project tools.
- Limit moves to the task's scope. If moving a file, update imports, package discovery, test discovery, resource paths, configuration, and documented commands as applicable. Do not reorganize unrelated files merely to make the tree look uniform.

## Decide what survives

Classify by purpose and provenance, not filename, extension, age, or ignored status alone.

For relevant candidates, choose a disposition: keep, update, move, archive, remove, or leave pending. Archive only when a project convention or explicit request calls for retaining superseded material; do not move disposable clutter into a new archive just to avoid deciding whether it is useful. A proposed disposition is not a completed action.

| Keep | Clean after use when confirmed disposable |
| --- | --- |
| Maintained regression/unit/integration tests and reusable fixtures | One-off probes, throwaway reproduction scripts, and synthetic scratch fixtures created for this task |
| Requested deliverables, release assets, and reproducibility evidence | Intermediate conversions, draft renders, duplicate exports, and temporary build outputs not used by the final result |
| Logs, traces, and reports still needed to investigate a failure | Successful-run logs and test reports with no retention requirement |
| Source, configuration, dependency manifests/lockfiles, data, and intentional local state | Task-generated bytecode and tool caches with verified regeneration and no retained state |

- A file named `test_*`, `debug.*`, `output.*`, or `*.log` is only a candidate. A generated file may be a required runtime resource or final deliverable.
- Treat unused-file detectors and reference searches as evidence to investigate, not deletion authority. Check configured entry points, dynamic imports, plugin registration, framework discovery, and external consumers where relevant. No direct textual reference does not prove that a file is unused. If a scan flags most of the source tree, check its configuration instead of deleting against that result.
- Preserve meaningful automated tests added for the feature or bug fix. Remove a temporary test script only when it has no ongoing regression, documentation, or reproduction value. Never remove tests to hide failures or make checks pass.
- Retain the minimum useful diagnostics for unresolved failures and state where they are. Successful cleanup must not erase evidence of adverse results.
- Do not routinely clear dependency installations or environments (`node_modules`, `.venv`, Conda), shared/global caches, databases, credentials, user data, or active tool state. They require a separate, specific cleanup scope.
- For an uncertain candidate, inspect its producer, references, contents when appropriate, and build/runtime use. If uncertainty remains, leave it and briefly report why; continue cleaning other confirmed artifacts. Ask only when that uncertainty blocks the requested result.

## Clean within a verified scope

1. Finish the relevant validation before removing its outputs. Inspect exact candidates and verify they belong to the task or explicitly requested cleanup scope.
2. Resolve each target's absolute path and confirm it is inside the intended project or task-owned temporary directory. Never target the project root, an ancestor, version-control metadata, or an unrelated workspace. Do not follow symlinks, junctions, or other reparse points into other locations; inspect ancestors as well as the target.
3. Remove only explicit confirmed targets. Prefer individual files when a directory contains mixed ownership. Recursively remove a directory only when all its contents are known disposable and no running process needs it. Do not use broad wildcards, `git clean -fdx`, reset, restore, or checkout as a cleanup shortcut.
4. On Windows, use native PowerShell file operations with `-LiteralPath` throughout. Verify resolved absolute targets before any recursive delete or move. Do not pass enumerated paths into a different shell or construct deletion command strings.
5. An ignored or untracked file is not automatically disposable; a tracked generated artifact is not automatically removable. Keep tracked files unless their removal is part of the requested change or explicitly established cleanup scope, and account for that removal in the diff.
6. Do not retry locked-file removal with forceful process termination or permission changes. Leave the affected artifact, explain the lock if known, and continue unaffected work.

Add narrow ignore rules only for recurring generated outputs that should remain local, following existing conventions. Ignoring a file is not cleanup, and ignore rules must not conceal maintained tests, source, or requested deliverables. Prefer configuring an established output location when it prevents future clutter without changing tool behavior.

## Verify and hand off

- Compare the final tree and Git status with the baseline. Account for each new file and deletion; preserve pre-existing user edits and files outside scope. For non-Git projects, check the recorded paths directly.
- Check that disposable task outputs are absent, required outputs still exist, and new files occupy the intended modules. If cleanup or relocation can affect execution, run the relevant build/test/import checks afterward. If checks regenerate disposable caches, clean those again without repeating unaffected checks indefinitely.
- Give the user the file-level handoff below. Produce any project-required records; otherwise keep the report in the conversation. Do not claim the entire project is clean when only task outputs were checked.

## Required file-level handoff

Include a concise account of this invocation's organization and cleanup in the final response, integrated with the main task's result rather than repeating it. Scale the length to the actual changes, but keep paths and outcomes explicit.

- **Scope and governing conventions:** identify the checked project or task area and the project rule or existing module pattern that determined placement or retention. State if the pass covered only task outputs.
- **File actions:** identify files added, updated, moved, archived, or removed as part of this invocation, with a brief purpose or reason. Use a compact table for several actions, or bullets for a small change. For moves and archives, show both old and new paths. Separate hygiene-only changes from feature implementation where that distinction helps.
- **Retained or pending candidates:** identify relevant artifacts intentionally kept because of project policy, ongoing diagnostic value, uncertain ownership, a lock, or an unavailable check. Explain the reason; do not inventory every unchanged project file.
- **Verification:** state what actually ran and its outcome, including cleanup/path checks, relevant tests, failures, and checks not run. Distinguish completed actions, proposed actions, and unverified results. If no files were removed, say so explicitly; for a dry run, label all actions as proposals.

For example, adapt this row structure to the user's language and the project's reporting requirements:

| Action | Path or old path -> new path | Reason / observed result |
| --- | --- | --- |
| Updated | `src/example/handler.py` | Kept behavior in the existing feature module |
| Removed | `work/task-check/probe.py` | Task-only probe; absence verified after validation |
| Retained | `reports/required-check.xml` | Project policy requires retention |

List exact files for small changes. Group large homogeneous sets under an exact parent directory with an observed count and a clear description; do not imply that an entire mixed directory was deleted. Make retained file paths clickable where supported and show removed paths as text. Redact sensitive path components if needed. Do not invent counts, recovered disk space, tests, or actions; report missing baseline evidence as a limitation. Avoid writing a report file just to attach a complete list unless requested or required by project rules.

This skill guides an invoked coding workflow; it is not a background watcher or guaranteed after-edit hook. Keep normal automatic skill selection available, and honor explicit invocation. Do not install hooks, change global instructions, or alter unrelated configuration as a side effect of using it.
