# CodeGraph

This repository is indexed by CodeGraph. Query the graph before opening multiple files to learn structure, call flow, or impact.

- MCP tool, when available: `codegraph_explore`
- Shell fallback, always available: `codegraph explore "<question>"`
- If `codegraph` is not on PATH in a non-interactive shell, use `~/.local/bin/codegraph explore "<question>"`

Name a file or symbol in the query when you need its current source. After CodeGraph returns the relevant symbols, read a file only if you still need lines the graph did not include.

If `.codegraph/` is missing, skip CodeGraph and use the usual search tools. Do not rebuild the index unless the task asks for it.
