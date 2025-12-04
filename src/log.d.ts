// Represents a log message.
export interface LogMessage {
	readonly context?: Record<string, unknown>;
	readonly level: LogLevel;
	readonly message: string;
}

// An enum value representing a log level.
export type LogLevel = "debug" | "error" | "fatal" | "info" | "trace" | "warn";
