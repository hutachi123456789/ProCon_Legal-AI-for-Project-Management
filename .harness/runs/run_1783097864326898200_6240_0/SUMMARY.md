# Symphony Direct Run Adapter Timeout

Outcome: failed

Direct execution of `US-SYM-001` started the Codex app-server successfully with
the explicit Windows `codex.cmd` command. Symphony recorded 504 app-server
events, including `turn/started`, command output, and agent messages.

The run then failed with:

```text
codex app-server failed: timed out after 120 minute(s). Last app-server method: turn-state:notFound:019f28ea-6326-7bc0-8c8f-3fcd5213b9f2; events: 504
```

No required worktree `RESULT.json` was produced, so there was no changeset to
promote, review, sync, or PR.
