type IsAny<T> = 0 extends 1 & T ? true : false;

type Primitive = boolean | buffer | number | string | symbol | undefined | vector | Vector3;
type NonTraversable =
	| Axes
	| BrickColor
	| Callback
	| CFrame
	| Color3
	| ColorSequence
	| ColorSequenceKeypoint
	| DateTime
	| DockWidgetPluginGuiInfo
	| Enum
	| EnumItem
	| Enums
	| Faces
	| FloatCurveKey
	| Font
	| Instance
	| NumberRange
	| NumberSequence
	| NumberSequenceKeypoint
	| OverlapParams
	| PathWaypoint
	| PhysicalProperties
	| Primitive
	| Random
	| Ray
	| RaycastParams
	| RaycastResult
	| RBXScriptConnection
	| RBXScriptSignal
	| Rect
	| Region3
	| Region3int16
	| TweenInfo
	| UDim
	| UDim2
	| Vector2
	| Vector2int16
	| Vector3
	| Vector3int16;

type IsTuple<T extends ReadonlyArray<unknown>> = number extends T["length"] ? false : true;

type DeepReadonlyArray<T extends ReadonlyArray<unknown>> =
	IsTuple<T> extends true ? { readonly [K in keyof T]: DeepReadonly<T[K]> } : ReadonlyArray<DeepReadonly<T[number]>>;

type DeepWritableArray<T extends ReadonlyArray<unknown>> =
	IsTuple<T> extends true ? { -readonly [K in keyof T]: DeepWritable<T[K]> } : Array<DeepWritable<T[number]>>;

/**
 * - Recursively removes readonly modifiers while preserving tuples and
 *   collections.
 */
export type DeepWritable<T> =
	IsAny<T> extends true
		? unknown
		: T extends NonTraversable
			? T
			: T extends ReadonlyMap<infer K, infer V>
				? Map<DeepWritable<K>, DeepWritable<V>>
				: T extends Map<infer K, infer V>
					? Map<DeepWritable<K>, DeepWritable<V>>
					: T extends ReadonlySet<infer U>
						? Set<DeepWritable<U>>
						: T extends Set<infer U>
							? Set<DeepWritable<U>>
							: T extends ReadonlyArray<unknown>
								? DeepWritableArray<T>
								: T extends object
									? { -readonly [P in keyof T]: DeepWritable<T[P]> }
									: T;

/**
 * Recursively marks properties as readonly while preserving tuples and
 * collections.
 */
export type DeepReadonly<T> =
	IsAny<T> extends true
		? unknown
		: T extends NonTraversable
			? T
			: T extends Map<infer K, infer V>
				? ReadonlyMap<DeepReadonly<K>, DeepReadonly<V>>
				: T extends ReadonlyMap<infer K, infer V>
					? ReadonlyMap<DeepReadonly<K>, DeepReadonly<V>>
					: T extends Set<infer U>
						? ReadonlySet<DeepReadonly<U>>
						: T extends ReadonlySet<infer U>
							? ReadonlySet<DeepReadonly<U>>
							: T extends ReadonlyArray<unknown>
								? DeepReadonlyArray<T>
								: T extends object
									? { readonly [P in keyof T]: DeepReadonly<T[P]> }
									: T;

export type TransformResult<Schema> = DeepReadonly<Schema> | false | Schema;
