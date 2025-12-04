import type { BaseStoreConfig } from "./sharedstore";
import type { DeepReadonly, DeepWritable, TransformResult } from "./utility-types";

type WritableStateMap<Schema> = ReadonlyMap<string, DeepWritable<Schema>>;
type ReadonlyStateMap<Schema> = ReadonlyMap<string, DeepReadonly<Schema>>;
type MigrationChain<ValidatedData> = ReadonlyArray<MigrationStep<ValidatedData, ValidatedData>>;

export interface ListVersionParameters {
	readonly key: string;
	readonly maxDate?: number;
	readonly minDate?: number;
	readonly pageSize?: number;
	readonly sortDirection?: Enum.SortDirection;
}

export interface MigrationStep<Argument, ReturnValue> {
	/** Applies the migration step to the provided data. */
	readonly apply: (data: DeepWritable<Argument>) => ReturnValue;
	/** Identifies the migration step. */
	readonly name: string;
}

/**
 * Configuration for creating a new Store instance.
 *
 * @inheritdoc
 */
export interface StoreConfig<Schema> extends BaseStoreConfig<Schema> {
	/**
	 * Called when the DataStore lock for a key is lost.
	 *
	 * @param key - The key that lost its lock.
	 */
	readonly onLockLost?: (key: string) => void;
	/** Use a mock DataStore (Studio only). */
	readonly useMock?: boolean;
}

export namespace Store {
	/**
	 * Creates a new Store with the given configuration.
	 *
	 * ```lua
	 * local store = Store.createStore({
	 * 	name = "PlayerData",
	 * 	template = { coins = 0 },
	 * 	schema = function(data)
	 * 		return typeof(data.coins) == "number", "coins must be a number"
	 * 	end,
	 *
	 * 	-- Optional: Runs whenever data changes
	 * 	changedCallbacks = {
	 * 		function(key, newData, oldData)
	 * 			print(key, "changed from", oldData.coins, "to", newData.coins)
	 * 		end,
	 * 	},
	 *
	 * 	-- Optional: Called if lock is lost during session
	 * 	onLockLost = function(key)
	 * 		warn("Lost lock for", key)
	 * 	end,
	 * })
	 * ```
	 *
	 * @remarks
	 * Schema validation failures reject every operation with the validation
	 * error.
	 * @param config - Configuration for the store.
	 * @returns Store<Schema>.
	 */
	export function createStore<Schema extends object>(config: StoreConfig<Schema>): Store<Schema>;
}

export interface Store<Schema extends object> {
	/**
	 * Closes the store and unloads all active sessions.
	 *
	 * @returns Promise<void> Resolves when the store is closed.
	 */
	close(): Promise<void>;
	/** Syntactic sugar for `close():expect()`. */
	closeAsync(): void;
	/**
	 * Gets the current data for the given key.
	 *
	 * ```lua
	 * store:get("player_1"):andThen(function(data)
	 * 	print("Current coins:", data.coins)
	 * end):catch(function(err)
	 * 	warn("Failed to get data:", err)
	 * end)
	 * ```
	 *
	 * @param key - The key to fetch.
	 * @returns Promise<Schema> Resolves with the current data.
	 * @throws Key not loaded -- The key hasn't been loaded with store:load().
	 * @throws Store is closed -- The store has been closed.
	 */
	get(key: string): Promise<DeepReadonly<Schema>>;
	/**
	 * Syntactic sugar for `get(key):expect()`.
	 *
	 * @param key - The key to fetch.
	 * @returns Schema The player's data.
	 */
	getAsync(key: string): DeepReadonly<Schema>;
	/**
	 * Returns DataStoreVersionPages for the given key.
	 *
	 * @param parameters - Parameters that control pagination and filtering.
	 * @returns Promise<DataStoreVersionPages>.
	 */
	listVersions(parameters: ListVersionParameters): Promise<DataStoreVersionPages>;
	/**
	 * Syntactic sugar for `listVersions(params):expect()`.
	 *
	 * @param parameters - Parameters that control pagination and filtering.
	 * @returns DataStoreVersionPages.
	 */
	listVersionsAsync(parameters: ListVersionParameters): DataStoreVersionPages;
	/**
	 * Loads data for the given key into memory and establishes a session. Must
	 * be called before using any other methods with this key.
	 *
	 * ```lua
	 * store:load("player_1"):andThen(function()
	 * 	print("Data loaded!")
	 * end):catch(function(err)
	 * 	warn("Failed to load:", err)
	 * end)
	 * ```
	 *
	 * @param key - The key to load.
	 * @param userIds - Optional Roblox user IDs that should also load.
	 * @returns Promise<void> Resolves when data is loaded.
	 * @throws Load already in progress -- Another load is already in progress
	 *   for this key.
	 * @throws Store is closed -- The store has been closed.
	 */
	load(key: string, userIds?: ReadonlyArray<number>): Promise<void>;
	/**
	 * Syntactic sugar for `load(key):expect()`.
	 *
	 * @param key - The key to load.
	 * @param userIds - Optional Roblox user IDs to load alongside the key.
	 */
	loadAsync(key: string, userIds?: ReadonlyArray<number>): void;
	/**
	 * Returns the current data for the given key without loading it into the
	 * store.
	 *
	 * ```lua
	 * store:peek("456123"):andThen(function(data)
	 * 	print("Current coins:", data.coins)
	 * end):catch(function(err)
	 * 	warn("Failed to peek data:", err)
	 * end)
	 * ```
	 *
	 * @param key - The key whose data to peek.
	 * @returns Promise<Schema | undefined> Resolves with the data object, or
	 *   `undefined` if the key doesn't exist.
	 */
	peek(key: string): Promise<DeepReadonly<Schema> | undefined>;
	/**
	 * Syntactic sugar for `peek(key):expect()`.
	 *
	 * @param key - The key whose data to peek.
	 * @returns Schema | undefined The current data, or `undefined` if the key
	 *   doesn't exist.
	 */
	peekAsync(key: string): DeepReadonly<Schema> | undefined;
	/**
	 * Checks if a lock is currently active for the given key.
	 *
	 * @param key - The key to inspect.
	 * @returns Promise<boolean>.
	 */
	probeLockActive(key: string): Promise<boolean>;
	/**
	 * Syntactic sugar for `probeLockActive(key):expect()`.
	 *
	 * @param key - The key to inspect.
	 * @returns Boolean Whether a lock is active.
	 */
	probeLockActiveAsync(key: string): boolean;
	/**
	 * Reads a specific version of data for the given key.
	 *
	 * @param key - The key whose version to read.
	 * @param version - The version ID to retrieve.
	 * @returns Promise<LuaTuple<[Schema, DataStoreKeyInfo]>>.
	 */
	readVersion(key: string, version: string): Promise<LuaTuple<[DeepReadonly<Schema>, DataStoreKeyInfo]>>;
	/**
	 * Syntactic sugar for `readVersion(key, version):expect()`.
	 *
	 * @param key - The key whose version to read.
	 * @param version - The version ID to retrieve.
	 * @returns LuaTuple<[Schema, DataStoreKeyInfo]>.
	 */
	readVersionAsync(key: string, version: string): LuaTuple<[Schema, DataStoreKeyInfo]>;
	/**
	 * Forces an immediate save of the given key's data.
	 *
	 * @remarks
	 * Data is automatically saved periodically, so manual saves are useful only
	 * when you need to guarantee persistence (e.g., ProcessReceipt).
	 * @param key - The key whose data to save.
	 * @returns Promise<void> Resolves when the save is complete.
	 * @throws Key not loaded -- The key hasn't been loaded with store:load().
	 * @throws Store is closed -- The store has been closed.
	 */
	save(key: string): Promise<void>;
	/**
	 * Syntactic sugar for `save(key):expect()`.
	 *
	 * @param key - The key whose data to save.
	 */
	saveAsync(key: string): void;
	/**
	 * Performs a transaction across multiple keys atomically. All keys must be
	 * loaded first; either every change commits or the transaction aborts.
	 *
	 * ```lua
	 * store:tx({"player_1", "player_2"}, function(state)
	 * 	-- Transfer coins between players
	 * 	if state.player_1.coins >= 100 then
	 * 		state.player_1.coins -= 100
	 * 		state.player_2.coins += 100
	 * 		return true -- Commit transaction
	 * 	end
	 * 	return false -- Abort transaction
	 * end):andThen(function()
	 * 	print("Transaction successful!")
	 * end):catch(function(err)
	 * 	warn("Transaction failed:", err)
	 * end)
	 * ```
	 *
	 * @param keys - The keys involved in the transaction.
	 * @param transformFunction - Handles the shared state and returns true to
	 *   commit.
	 * @returns Promise<boolean> Resolves when the transaction is complete.
	 * @throws Key not loaded -- One or more keys haven't been loaded.
	 * @throws Store is closed -- The store has been closed.
	 * @throws Schema validation failed -- The transformed data failed schema
	 *   validation.
	 * @throws Keys changed in transaction -- The transform function modified
	 *   the keys table.
	 */
	tx(keys: ReadonlyArray<string>, transformFunction: (state: WritableStateMap<Schema>) => boolean): Promise<boolean>;
	/**
	 * Syntactic sugar for `tx(keys, transformFunction):expect()`.
	 *
	 * @param keys - The keys involved in the transaction.
	 * @param transformFunction - Handles the shared state and returns true to
	 *   commit.
	 * @returns Boolean Indicates if the transaction was committed.
	 */
	txAsync(keys: ReadonlyArray<string>, transformFunction: (state: WritableStateMap<Schema>) => boolean): boolean;
	/**
	 * Performs an atomic transaction across multiple keys with immutable,
	 * copy-on-write semantics. The provided state is frozen, so the transform
	 * must return a new table or `false` to abort.
	 *
	 * @param keys - The keys involved in the transaction.
	 * @param transformFunction - Returns the new state to commit or `false` to
	 *   cancel.
	 * @returns Promise<boolean> Resolves with `true` if the transaction
	 *   succeeded, or `false` if it was aborted.
	 * @throws Key not loaded -- If any key in the `keys` array has not been
	 *   loaded.
	 * @throws Key is already locked by another transaction -- If any key is
	 *   already in another transaction.
	 * @throws Key is closed -- If any involved session has been closed (e.g.,
	 *   due to lock loss).
	 * @throws Store is closed -- If the store instance has been closed.
	 * @throws Schema validation failed -- If the transformed data fails the
	 *   schema check.
	 * @throws Keys changed in transaction -- If the transform function adds or
	 *   removes keys.
	 */
	txImmutable(
		keys: ReadonlyArray<string>,
		transformFunction: (state: ReadonlyStateMap<Schema>) => false | ReadonlyStateMap<Schema>,
	): Promise<boolean>;
	/**
	 * Syntactic sugar for `txImmutable(keys, transformFunction):expect()`.
	 *
	 * @param keys - The keys involved in the transaction.
	 * @param transformFunction - Returns the new state to commit or `false` to
	 *   cancel.
	 * @returns Boolean Indicates whether the immutable transaction committed.
	 */
	txImmutableAsync(
		keys: ReadonlyArray<string>,
		transformFunction: (state: ReadonlyStateMap<Schema>) => false | ReadonlyStateMap<Schema>,
	): boolean;
	/**
	 * Unloads data for the given key from memory and ends the session.
	 *
	 * ```lua
	 * store:unload("player_1"):andThen(function()
	 * 	print("Data unloaded!")
	 * end)
	 * ```
	 *
	 * @param key - The key to unload.
	 * @returns Promise<boolean> Resolves when data is unloaded.
	 * @throws Store is closed -- The store has been closed.
	 */
	unload(key: string): Promise<boolean>;
	/**
	 * Syntactic sugar for `unload(key):expect()`.
	 *
	 * @param key - The key to unload.
	 * @returns Boolean Whether the unload succeeded.
	 */
	unloadAsync(key: string): boolean;
	/**
	 * Updates data for the given key using a transform function that mutates
	 * the current data. The transform must return true to commit changes or
	 * false to abort.
	 *
	 * ```lua
	 * store:update("player_1", function(data)
	 * 	if data.coins < 100 then
	 * 		data.coins += 50
	 * 		return true -- Commit changes
	 * 	end
	 * 	return false -- Don't commit changes
	 * end):andThen(function()
	 * 	print("Update successful!")
	 * end):catch(function(err)
	 * 	warn("Update failed:", err)
	 * end)
	 * ```
	 *
	 * @param key - The key whose data to update.
	 * @param transformFunction - Mutates and validates the current data,
	 *   returning true to commit.
	 * @returns Promise<boolean> Resolves with true if the update was queued
	 *   successfully.
	 * @throws Key not loaded -- The key hasn't been loaded with store:load().
	 * @throws Store is closed -- The store has been closed.
	 * @throws Schema validation failed -- The transformed data failed schema
	 *   validation.
	 */
	update(key: string, transformFunction: (data: DeepWritable<Schema>) => boolean): Promise<boolean>;
	/**
	 * Syntactic sugar for `update(key, transformFunction):expect()`.
	 *
	 * @param key - The key whose data to update.
	 * @param transformFunction - Mutates and validates the current data,
	 *   returning true to commit.
	 * @returns Boolean Indicates whether the update was committed.
	 */
	updateAsync(key: string, transformFunction: (data: DeepWritable<Schema>) => boolean): boolean;
	/**
	 * Applies changes to the data for a given key through an immutable
	 * transform. The `transformFunction` receives frozen data and must return a
	 * new copy or `false` to abort. Changes are queued for saving after
	 * optimistically updating the in-memory state.
	 *
	 * @param key - The key whose data to update.
	 * @param transformFunction - Returns a new schema to commit or `false` to
	 *   cancel.
	 * @returns Promise<boolean> Resolves with `true` if the update committed,
	 *   or `false` if the transform returned `false`.
	 * @throws Key not loaded -- If `load()` has not been successfully called
	 *   for this key.
	 * @throws Store is closed -- If the store instance has been closed.
	 * @throws Schema validation failed -- If the data returned by
	 *   `transformFunction` fails validation.
	 */
	updateImmutable(
		key: string,
		transformFunction: (data: DeepReadonly<Schema>) => TransformResult<Schema>,
	): Promise<boolean>;
	/**
	 * Syntactic sugar for `updateImmutable(key, transformFunction):expect()`.
	 *
	 * @param key - The key whose data to update.
	 * @param transformFunction - Returns a new schema to commit or `false` to
	 *   cancel.
	 * @returns Boolean Whether the immutable update committed.
	 */
	updateImmutableAsync(
		key: string,
		transformFunction: (data: DeepReadonly<Schema>) => TransformResult<Schema>,
	): boolean;
}
