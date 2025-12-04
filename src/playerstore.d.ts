import type { BaseStoreConfig } from "./sharedstore";
import type { DeepReadonly, DeepWritable, TransformResult } from "./utility-types";

/**
 * Configuration for creating a new Store. See {@linkcode BaseStoreConfig} for
 * details.
 *
 * @inheritdoc
 */
export type PlayerStoreConfig<Schema> = BaseStoreConfig<Schema>;

export namespace PlayerStore {
	/**
	 * Creates a player store.
	 *
	 * @param config - The configuration for the player store.
	 */
	export function create<Schema extends object>(config: PlayerStoreConfig<Schema>): PlayerStore<Schema>;
}

export interface PlayerStore<Schema extends object> {
	/**
	 * Closes the store and unloads all active sessions. The store cannot be
	 * used after closing.
	 *
	 * @returns -- Resolves when the store is closed.
	 */
	close(): Promise<void>;
	/** Syntatic sugar for `close().expect()`. */
	closeAsync(): void;

	/**
	 * Gets the current data for the given player.
	 *
	 * @example
	 *
	 * ```ts
	 * playerStore
	 * 	.get(player)
	 * 	.then((data) => print(player.Name, "has", data.coins, "coins"));
	 * ```
	 *
	 * @returns -- Resolves with the player's data.
	 * @throws Key not loaded -- The player's data hasn't been loaded.
	 * @throws Store is closed -- The store has been closed.
	 */
	get(player: Player): Promise<DeepReadonly<Schema>>;
	/**
	 * Syntatic sugar for `get(player).expect()`.
	 *
	 * @returns -- The player's data.
	 */
	getAsync(player: Player): DeepReadonly<Schema>;

	/**
	 * Loads data for the given player. Must be called before using other
	 * methods.
	 *
	 * @example
	 *
	 * ```ts
	 * playerStore
	 * 	.load(player)
	 * 	.then(() => print("Data loaded for", player.Name));
	 * ```
	 *
	 * ! If loading fails, the player will be kicked from the game.
	 *
	 * @param player - The player whose data to load.
	 * @returns -- Resolves when data is loaded.
	 * @throws Load already in progress -- Another load is in progress for this
	 *   player.
	 * @throws Store is closed -- The store has been closed.
	 */
	load(player: Player): Promise<void>;
	/** Syntatic sugar for `load(player).expect()`. */
	loadAsync(player: Player): void;

	/**
	 * Returns the current data for the given key without loading it into the
	 * store.
	 *
	 * @example
	 *
	 * ```ts
	 * playerStore
	 * 	.peek(userId)
	 * 	.then((data) => print("Current coins:", data.coins));
	 * ```
	 *
	 * @returns -- Resolves with the data object, or `nil` if the key doesn't
	 *   exist. Rejects on DataStore errors.
	 */
	peek(userId: number): Promise<DeepReadonly<Schema> | undefined>;
	/** Syntatic sugar for `peek(userId).expect()`. */
	peekAsync(userId: number): DeepReadonly<Schema> | undefined;

	/**
	 * Forces an immediate save of the given player's data.
	 *
	 * ! Data is automatically saved periodically, so manual saves are usually
	 * unnecessary.
	 *
	 * @returns -- Resolves when the save is complete.
	 * @throws Key not loaded -- The player's data hasn't been loaded.
	 * @throws Store is closed -- The store has been closed.
	 */
	save(player: Player): Promise<void>;
	/** Syntatic sugar for `save(player).expect()`. */
	saveAsync(player: Player): void;

	/**
	 * Performs a transaction across multiple players' data atomically. All
	 * players' data must be loaded first. Either all changes apply or none do.
	 *
	 * @example
	 *
	 * ```ts
	 * playerStore.tx([player1, player2], (state) => {
	 * 	const player1Data = state.get(player1);
	 * 	const player2Data = state.get(player2);
	 * 	// Check if both players' data is available - TypeScript issue.
	 * 	if (!player1Data || !player2Data) return false; // Abort transaction
	 *
	 * 	if (player1Data.coins >= 100) {
	 * 		player1Data.coins -= 100;
	 * 		player2Data.coins += 100;
	 * 		return true; // Commit transaction
	 * 	}
	 *
	 * 	return false; // Abort transaction
	 * });
	 * ```
	 *
	 * @returns -- Resolves when the transaction is complete.
	 * @throws Key not loaded -- One or more players' data hasn't been loaded.
	 * @throws Store is closed -- The store has been closed.
	 * @throws Schema validation failed -- The transformed data failed schema
	 *   validation.
	 */
	tx(
		players: ReadonlyArray<Player>,
		transformFunction: (state: ReadonlyMap<Player, DeepWritable<Schema>>) => boolean,
	): Promise<boolean>;
	/** Syntatic sugar for `tx(players, transformFunction).expect()`. */
	txAsync(
		players: ReadonlyArray<Player>,
		transformFunction: (state: ReadonlyMap<Player, DeepWritable<Schema>>) => boolean,
	): boolean;

	/**
	 * Performs a transaction across multiple players' data atomically using
	 * immutable updates. All players' data must be loaded first. Either all
	 * changes apply or none do.
	 *
	 * @example
	 *
	 * ```ts
	 * playerStore.txImmutable([player1, player2], (state) => {
	 * 	const player1Data = state.get(player1);
	 * 	const player2Data = state.get(player2);
	 * 	// Check if both players' data is available - TypeScript issue.
	 * 	if (!player1Data || !player2Data) return false; // Abort transaction
	 *
	 * 	// Transfer coins between players
	 * 	if (player1Data.coins >= 100) {
	 * 		return Remap.map(state, (value, key) => {
	 * 			if (key === player1) {
	 * 				return { ...value, coins: value.coins - 100 };
	 * 			}
	 * 			if (key === player2) {
	 * 				return { ...value, coins: value.coins + 100 };
	 * 			}
	 * 			return value;
	 * 		});
	 * 	}
	 *
	 * 	return false; // Abort transaction
	 * });
	 * ```
	 *
	 * @returns -- Resolves with `true` if the transaction was successful, or
	 *   `false` if it was aborted. Rejects on error.
	 * @throws Key not loaded -- One or more players' data hasn't been loaded.
	 * @throws Store is closed -- The store has been closed.
	 * @throws Schema validation failed -- The transformed data failed schema
	 *   validation.
	 */
	txImmutable(
		players: ReadonlyArray<Player>,
		transformFunction: (
			state: ReadonlyMap<Player, DeepReadonly<Schema>>,
		) => false | ReadonlyMap<Player, DeepReadonly<Schema>>,
	): Promise<boolean>;
	/** Syntactic sugar for `txImmutable(players, transformFunction).expect()`. */
	txImmutableAsync(
		players: ReadonlyArray<Player>,
		transformFunction: (
			state: ReadonlyMap<Player, DeepReadonly<Schema>>,
		) => false | ReadonlyMap<Player, DeepReadonly<Schema>>,
	): boolean;

	/**
	 * Unloads data for the given player.
	 *
	 * @example
	 *
	 * ```ts
	 * playerStore
	 * 	.unload(player)
	 * 	.then(() => print("Data unloaded for", player.Name));
	 * ```
	 *
	 * @param player - The player whose data to unload.
	 * @returns -- Resolves when the update is complete, with a boolean
	 *   indicating success.
	 * @throws Store is closed -- The store has been closed.
	 */
	unload(player: Player): Promise<boolean>;
	/** Syntatic sugar for `unload(player).expect()`. */
	unloadAsync(player: Player): boolean;

	/**
	 * Updates data for the given player using a transform function. The
	 * transform function must return true to commit changes, or false to
	 * abort.
	 *
	 * @example
	 *
	 * ```ts
	 * playerStore.update(player, (data) => {
	 * 	if (data.coins < 100) {
	 * 		data.coins += 50;
	 * 		return true; // Commit changes
	 * 	}
	 * 	return false; // Don't commit changes
	 * });
	 * ```
	 *
	 * @param player
	 * @param transformFunction
	 * @returns -- Resolves when the update is complete.
	 * @throws Key not loaded -- The player's data hasn't been loaded.
	 * @throws Store is closed -- The store has been closed.
	 * @throws Schema validation failed -- The transformed data failed schema
	 *   validation.
	 */
	update(player: Player, transformFunction: (data: DeepWritable<Schema>) => boolean): Promise<boolean>;
	/** Syntatic sugar for `update(player, transformFunction).expect()`. */
	updateAsync(player: Player, transformFunction: (data: DeepWritable<Schema>) => boolean): boolean;

	/**
	 * Updates data for the given player using a transform function that does
	 * not mutate the original data. The transform function must return the new
	 * data or false to abort.
	 *
	 * @example
	 *
	 * ```ts
	 * playerStore.updateImmutable(player, (data) => {
	 * 	if (data.coins < 100) return { coins: data.coins + 50 }; // Return new data to commit changes
	 * 	return false; // Don't commit changes
	 * });
	 * ```
	 *
	 * @returns -- Resolves when the update is complete.
	 * @throws Key not loaded -- The player's data hasn't been loaded.
	 * @throws Store is closed -- The store has been closed.
	 * @throws Schema validation failed -- The transformed data failed schema
	 *   validation.
	 */
	updateImmutable(
		player: Player,
		transformFunction: (data: DeepReadonly<Schema>) => TransformResult<Schema>,
	): Promise<boolean>;
	/** Syntatic sugar for `updateImmutable(player, transformFunction).expect()`. */
	updateImmutableAsync(
		player: Player,
		transformFunction: (data: DeepReadonly<Schema>) => TransformResult<Schema>,
	): boolean;
}
