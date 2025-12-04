import type { LogLevel } from "./log";
import type { PlayerStore, PlayerStoreConfig } from "./playerstore";
import type { MigrationStep as TMigrationStep } from "./store";

export namespace MigrationStep {
	/**
	 * Adds fields to unmigrated data.
	 *
	 * @param name - The name of the migration step (Must be unique and cannot
	 *   be changed later).
	 * @param fields - The fields to add to the data.
	 */
	export function addFields<Argument, Return, NewFields extends object>(
		name: string,
		fields: NewFields,
	): TMigrationStep<Argument, NewFields & Return>;
	/**
	 * Transforms the data using a function.
	 *
	 * @param name - The name of the migration step (Must be unique and cannot
	 *   be changed later).
	 * @param transformer - The function to transform the data.
	 */
	export function transform<Argument, Return>(
		name: string,
		transformer: (data: Argument) => Return,
	): TMigrationStep<Argument, Return>;
}

/**
 * Creates a player store.
 *
 * @param config - The configuration for the player store.
 */
export function createPlayerStore<Schema extends object>(config: PlayerStoreConfig<Schema>): PlayerStore<Schema>;

/**
 * Sets the log level for the library.
 *
 * @param level - The log level to set.
 */
export function setLogLevel(level: LogLevel): void;

export type { LogLevel, LogMessage } from "./log";
export { DataStoreService as MockDataStoreService, MemoryStoreService as MockMemoryStoreService } from "./mock";
export { PlayerStore } from "./playerstore";
export type { PlayerStoreConfig } from "./playerstore";
export { Store } from "./store";
export type { StoreConfig, MigrationStep as TMigrationStep } from "./store";
