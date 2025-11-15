import { describe, it, expect, vi, beforeEach } from "vitest"

import { dockerComposeTool } from "../dockerComposeTool"
import { Task } from "../../task/Task"

const fsMock = vi.hoisted(() => ({
	access: vi.fn(),
}))

const executeCommandMock = vi.hoisted(() => ({
	executeCommand: vi.fn(),
}))

vi.mock("fs/promises", () => ({
	__esModule: true,
	default: fsMock,
	...fsMock,
}))
vi.mock("../executeCommandTool", () => executeCommandMock)

describe("dockerComposeTool", () => {
	let mockTask: Partial<Task> & Record<string, any>
	let askApproval: ReturnType<typeof vi.fn>
	let handleError: ReturnType<typeof vi.fn>
	let pushToolResult: ReturnType<typeof vi.fn>
	let removeClosingTag: ReturnType<typeof vi.fn>

	beforeEach(() => {
		fsMock.access.mockResolvedValue(undefined)
		executeCommandMock.executeCommand.mockResolvedValue([false, { stdout: "ok" }])

		mockTask = {
			consecutiveMistakeCount: 0,
			recordToolError: vi.fn(),
			sayAndCreateMissingParamError: vi.fn().mockResolvedValue("missing"),
			ask: vi.fn(),
			cwd: "/workspace",
			lastMessageTs: 1700000000000,
			didRejectTool: false,
		}

		askApproval = vi.fn().mockResolvedValue(true)
		handleError = vi.fn()
		pushToolResult = vi.fn()
		removeClosingTag = vi.fn((_, value) => value || "")
	})

	it("should error when action is missing", async () => {
		const block = { type: "tool_use" as const, name: "docker_compose" as const, params: {}, partial: false }

		await dockerComposeTool(mockTask as Task, block, askApproval, handleError, pushToolResult, removeClosingTag)

		expect(mockTask.recordToolError).toHaveBeenCalledWith("docker_compose")
		expect(mockTask.sayAndCreateMissingParamError).toHaveBeenCalledWith("docker_compose", "action")
		expect(pushToolResult).toHaveBeenCalledWith("missing")
		expect(fsMock.access).not.toHaveBeenCalled()
	})

	it("should surface compose not found error", async () => {
		fsMock.access.mockRejectedValueOnce(new Error("no file"))
		const block = {
			type: "tool_use" as const,
			name: "docker_compose" as const,
			params: { action: "up" },
			partial: false,
		}

		await dockerComposeTool(mockTask as Task, block, askApproval, handleError, pushToolResult, removeClosingTag)

		expect(pushToolResult).toHaveBeenCalledWith(expect.stringContaining("docker-compose.yml not found"))
		expect(executeCommandMock.executeCommand).not.toHaveBeenCalled()
		expect(fsMock.access).toHaveBeenCalled()
	})

	it("should skip execution when approval denied", async () => {
		askApproval.mockResolvedValueOnce(false)
		const block = {
			type: "tool_use" as const,
			name: "docker_compose" as const,
			params: { action: "build" },
			partial: false,
		}

		await dockerComposeTool(mockTask as Task, block, askApproval, handleError, pushToolResult, removeClosingTag)

		expect(fsMock.access).toHaveBeenCalled()
		expect(askApproval).toHaveBeenCalled()
		expect(executeCommandMock.executeCommand).not.toHaveBeenCalled()
	})

	it("should execute docker compose with path override", async () => {
		const block = {
			type: "tool_use" as const,
			name: "docker_compose" as const,
			params: { action: "up", args: "app", path: "launch" },
			partial: false,
		}

		await dockerComposeTool(mockTask as Task, block, askApproval, handleError, pushToolResult, removeClosingTag)

		expect(fsMock.access).toHaveBeenCalledWith("/workspace/launch/docker-compose.yml")
		expect(executeCommandMock.executeCommand).toHaveBeenCalledWith(mockTask, {
			command: expect.stringContaining("docker compose -f /workspace/launch/docker-compose.yml up -d app"),
			customCwd: "/workspace/launch",
			executionId: expect.any(String),
		})
		expect(pushToolResult).toHaveBeenCalledWith({ stdout: "ok" })
	})
})
