# Interface

* [@vitest-agent/sdk/dispatch](sdk-dispatch.md) - Retired by Decision 90 (issue 815); history only. The pure, process-free argv dispatcher the sidecar SEA binaries and the CLI's inject-env fallback both call.
* [Agent plugin hook environment contract](hook-env-contract.md) - The VITEST_AGENT\_\* environment surface a hook in the agent plugin or a dispatched subagent may rely on, covering the pluginfinity session values, the MCP server's recovery file, CLI resolution, the PreToolUse allow list, and SubagentStop state-file pairing.
* [AgentPlugin.discover() / DiscoverStrategy](discover-api.md) - Removed in @vitest-agent/plugin 7 by Decision 95; history only. The workspace-discovery API as it was through plugin 6: AgentPlugin.discover(), discoverProjects(), the DiscoverStrategy contract, and the WalkerSyncOps filesystem seam the walks read through.
* [AgentPluginOptions](agent-plugin-options.md) - The AgentPlugin({ ... }) options shape: exactly seven fields, the namespace statics, and the executor→console-mode matrix.
* [MCP tool and prompt surface](mcp-tools.md) - The 31 action-keyed tools and six framing prompts @vitest-agent/mcp serves over stdio: families, discriminators, strictness, the TDD error envelope, and what stays stable across a minor.
* [Published JSON Schema documents](published-json-schemas.md) - The generated JSON Schema documents @vitest-agent/sdk ships, committed at the repo-root schemas/ tree and served raw by GitHub.
* [Report files](report-files.md) - The versioned .vitest report files a reporter-independent reader consumes.
* [Reporter contract](reporter-contract.md) - The consumer-facing contract between AgentPlugin and any VitestAgentReporterFactory implementation.
* [The \`vitest-agent\` CLI command tree](cli.md) - The stable command/flag/exit-code contract of the vitest-agent bin, as consumed by the agent plugin's hook scripts and by humans on a terminal.
* [vitest-agent.config.toml](config-toml.md) - The optional workspace-root TOML file that overrides the default data-path resolution.
