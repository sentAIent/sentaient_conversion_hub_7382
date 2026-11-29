# Multi-Agent Monorepo Git Isolation Protocol

Managed & enforced by **Matrix Autonomous Software Engineering Lab** (`.githooks/pre-commit`).

## Mandatory Rules for All AI Coding Agents & Engineers

1. **Never Full-Tree Stage at Root**: NEVER run `git add -A`, `git add .`, or `git reset --soft origin/main` from the monorepo root when working on an individual app. Doing so from a stale checkout silently deletes sibling apps pushed by other agents.
2. **Rebase Before Staging**: Always sync against `origin/main` immediately before committing:
   ```bash
   git pull --rebase --autostash origin main
   ```
3. **Directory-Scoped Staging Only**: Stage **only** the directory and explicit files belonging to your assigned target:
   ```bash
   git add <your-app-directory>/
   git status --short
   ```
4. **Verify Zero Sibling Deletions**: Confirm `git diff --cached --name-status --diff-filter=D` shows `0` unintended deletions outside your assigned directory before running `git commit` and `git push origin main`.
5. **Automated Enforcement**: The Matrix `.githooks/pre-commit` shield automatically blocks commits that delete >=10 source files across sibling app directories, contain unresolved merge markers, or leak live credentials.
