import type OpenAI from "openai"

const actions = ["build", "pull", "up", "down", "logs", "ps", "restart", "start", "stop"] as const

export default {
	type: "function",
	function: {
		name: "docker_compose",
		description:
			"Manage the local docker-compose environment (build images, bring services up or down, fetch logs). Prefer incremental operations (e.g., build → up) and explain intent before running.",
		strict: true,
		parameters: {
			type: "object",
			properties: {
				action: {
					type: "string",
					description: `Docker Compose action to run. Supported: ${actions.join(", ")}`,
					enum: actions as unknown as [string, ...string[]],
				},
				args: {
					type: ["string", "null"],
					description: "Optional extra arguments, e.g. service names or flags passed to docker compose",
				},
				path: {
					type: ["string", "null"],
					description: "Optional relative path to the docker-compose directory (defaults to workspace root)",
				},
			},
			required: ["action", "args", "path"],
			additionalProperties: false,
		},
	},
} satisfies OpenAI.Chat.ChatCompletionTool
