import fs from "fs/promises"
import * as path from "path"

import { Task } from "../task/Task"
import { formatResponse } from "../prompts/responses"
import { executeCommand } from "./executeCommandTool"
import { ToolUse, AskApproval, HandleError, PushToolResult, RemoveClosingTag } from "../../shared/tools"

const SUPPORTED_ACTIONS = new Set(["build", "pull", "up", "down", "logs", "ps", "restart", "start", "stop"])

function buildCommand(composeFile: string, action: string, extraArgs: string | undefined) {
	const parts = ["docker", "compose", "-f", composeFile, action]
	if (action === "up" && (!extraArgs || !extraArgs.includes("-d"))) {
		parts.push("-d")
	}
	if (extraArgs) {
		parts.push(extraArgs)
	}
	return parts.join(" ")
}

export async function dockerComposeTool(
	cline: Task,
	block: ToolUse,
	askApproval: AskApproval,
	handleError: HandleError,
	pushToolResult: PushToolResult,
	removeClosingTag: RemoveClosingTag,
) {
	const actionRaw = block.params.action?.trim().toLowerCase()
	const extraArgs = block.params.args?.trim()
	const relativePath = block.params.path?.trim()

	try {
		if (block.partial) {
			const partialMessage = removeClosingTag("action", block.params.action)
			await cline.ask("command", partialMessage, block.partial).catch(() => {})
			return
		}

		if (!actionRaw || !SUPPORTED_ACTIONS.has(actionRaw)) {
			cline.consecutiveMistakeCount++
			cline.recordToolError("docker_compose")
			pushToolResult(await cline.sayAndCreateMissingParamError("docker_compose", "action"))
			return
		}

		cline.consecutiveMistakeCount = 0

		const workspaceRoot = relativePath ? path.resolve(cline.cwd, relativePath) : cline.cwd
		const composeFile = path.join(workspaceRoot, "docker-compose.yml")

		try {
			await fs.access(composeFile)
		} catch {
			pushToolResult(formatResponse.toolError(`docker-compose.yml not found at ${composeFile}`))
			return
		}

		const command = buildCommand(composeFile, actionRaw, extraArgs)
		const didApprove = await askApproval("command", command)
		if (!didApprove) {
			return
		}

		const executionId = cline.lastMessageTs?.toString() ?? Date.now().toString()
		const [rejected, result] = await executeCommand(cline, {
			executionId,
			command,
			customCwd: workspaceRoot,
		})

		if (rejected) {
			cline.didRejectTool = true
		}

		pushToolResult(result)
	} catch (error) {
		await handleError("managing docker compose", error as Error)
	}
}
