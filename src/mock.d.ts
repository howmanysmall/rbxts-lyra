/* eslint-disable max-classes-per-file */

export class DataStoreService {
	public GetDataStore(this: DataStoreService, name: string, scope?: string, options?: DataStoreOptions): DataStore;
	public GetGlobalDataStore(this: DataStoreService): DataStore;
	public GetOrderedDataStore(this: DataStoreService, name: string, scope?: string): OrderedDataStore;
	public GetRequestBudgetForRequestType(
		this: DataStoreService,
		requestType: CastsToEnum<Enum.DataStoreRequestType>,
	): number;
	public ListDataStoresAsync(
		this: DataStoreService,
		prefix?: string,
		pageSize?: number,
		cursor?: string,
	): DataStoreListingPages;
	public constructor();
}

export class MemoryStoreService {
	public GetHashMap(this: MemoryStoreService, name: string): MemoryStoreHashMap;
	public GetQueue(this: MemoryStoreService, name: string, invisibilityTimeout?: number): MemoryStoreQueue;
	public GetSortedMap(this: MemoryStoreService, name: string): MemoryStoreSortedMap;
	public constructor();
}
