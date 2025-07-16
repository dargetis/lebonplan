
/**
 * Client
**/

import * as runtime from './runtime/library.js';
import $Types = runtime.Types // general types
import $Public = runtime.Types.Public
import $Utils = runtime.Types.Utils
import $Extensions = runtime.Types.Extensions
import $Result = runtime.Types.Result

export type PrismaPromise<T> = $Public.PrismaPromise<T>


/**
 * Model Cart
 * 
 */
export type Cart = $Result.DefaultSelection<Prisma.$CartPayload>
/**
 * Model CartItem
 * 
 */
export type CartItem = $Result.DefaultSelection<Prisma.$CartItemPayload>
/**
 * Model Conversation
 * 
 */
export type Conversation = $Result.DefaultSelection<Prisma.$ConversationPayload>
/**
 * Model Negotiation
 * 
 */
export type Negotiation = $Result.DefaultSelection<Prisma.$NegotiationPayload>
/**
 * Model Message
 * 
 */
export type Message = $Result.DefaultSelection<Prisma.$MessagePayload>
/**
 * Model MessageNegotiation
 * 
 */
export type MessageNegotiation = $Result.DefaultSelection<Prisma.$MessageNegotiationPayload>
/**
 * Model MessageCoupon
 * 
 */
export type MessageCoupon = $Result.DefaultSelection<Prisma.$MessageCouponPayload>
/**
 * Model NegotiationCoupon
 * 
 */
export type NegotiationCoupon = $Result.DefaultSelection<Prisma.$NegotiationCouponPayload>
/**
 * Model Order
 * 
 */
export type Order = $Result.DefaultSelection<Prisma.$OrderPayload>
/**
 * Model OrderItem
 * 
 */
export type OrderItem = $Result.DefaultSelection<Prisma.$OrderItemPayload>
/**
 * Model Escrow
 * 
 */
export type Escrow = $Result.DefaultSelection<Prisma.$EscrowPayload>

/**
 * Enums
 */
export namespace $Enums {
  export const NegotiationStatus: {
  PENDING: 'PENDING',
  ONGOING: 'ONGOING',
  ACCEPTED: 'ACCEPTED',
  REJECTED: 'REJECTED',
  EXPIRED: 'EXPIRED',
  CANCELLED: 'CANCELLED'
};

export type NegotiationStatus = (typeof NegotiationStatus)[keyof typeof NegotiationStatus]


export const MessageType: {
  USER: 'USER',
  SYSTEM: 'SYSTEM'
};

export type MessageType = (typeof MessageType)[keyof typeof MessageType]


export const CouponStatus: {
  ACTIVE: 'ACTIVE',
  USED: 'USED',
  EXPIRED: 'EXPIRED',
  CANCELLED: 'CANCELLED'
};

export type CouponStatus = (typeof CouponStatus)[keyof typeof CouponStatus]


export const OrderStatus: {
  PENDING: 'PENDING',
  PAYMENT_REQUESTED: 'PAYMENT_REQUESTED',
  PAYMENT_CONFIRMED: 'PAYMENT_CONFIRMED',
  PARTIALLY_SHIPPED: 'PARTIALLY_SHIPPED',
  PARTIALLY_DELIVERED: 'PARTIALLY_DELIVERED',
  FULLY_DELIVERED: 'FULLY_DELIVERED',
  COMPLETED: 'COMPLETED',
  CANCELLED: 'CANCELLED',
  DISPUTED: 'DISPUTED'
};

export type OrderStatus = (typeof OrderStatus)[keyof typeof OrderStatus]


export const EscrowStatus: {
  PENDING: 'PENDING',
  FUNDS_LOCKED: 'FUNDS_LOCKED',
  SHIPPED: 'SHIPPED',
  DELIVERED: 'DELIVERED',
  FUNDS_RELEASED: 'FUNDS_RELEASED',
  DISPUTE: 'DISPUTE',
  REFUNDED: 'REFUNDED'
};

export type EscrowStatus = (typeof EscrowStatus)[keyof typeof EscrowStatus]

}

export type NegotiationStatus = $Enums.NegotiationStatus

export const NegotiationStatus: typeof $Enums.NegotiationStatus

export type MessageType = $Enums.MessageType

export const MessageType: typeof $Enums.MessageType

export type CouponStatus = $Enums.CouponStatus

export const CouponStatus: typeof $Enums.CouponStatus

export type OrderStatus = $Enums.OrderStatus

export const OrderStatus: typeof $Enums.OrderStatus

export type EscrowStatus = $Enums.EscrowStatus

export const EscrowStatus: typeof $Enums.EscrowStatus

/**
 * ##  Prisma Client ʲˢ
 *
 * Type-safe database client for TypeScript & Node.js
 * @example
 * ```
 * const prisma = new PrismaClient()
 * // Fetch zero or more Carts
 * const carts = await prisma.cart.findMany()
 * ```
 *
 *
 * Read more in our [docs](https://www.prisma.io/docs/reference/tools-and-interfaces/prisma-client).
 */
export class PrismaClient<
  ClientOptions extends Prisma.PrismaClientOptions = Prisma.PrismaClientOptions,
  U = 'log' extends keyof ClientOptions ? ClientOptions['log'] extends Array<Prisma.LogLevel | Prisma.LogDefinition> ? Prisma.GetEvents<ClientOptions['log']> : never : never,
  ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs
> {
  [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['other'] }

    /**
   * ##  Prisma Client ʲˢ
   *
   * Type-safe database client for TypeScript & Node.js
   * @example
   * ```
   * const prisma = new PrismaClient()
   * // Fetch zero or more Carts
   * const carts = await prisma.cart.findMany()
   * ```
   *
   *
   * Read more in our [docs](https://www.prisma.io/docs/reference/tools-and-interfaces/prisma-client).
   */

  constructor(optionsArg ?: Prisma.Subset<ClientOptions, Prisma.PrismaClientOptions>);
  $on<V extends U>(eventType: V, callback: (event: V extends 'query' ? Prisma.QueryEvent : Prisma.LogEvent) => void): PrismaClient;

  /**
   * Connect with the database
   */
  $connect(): $Utils.JsPromise<void>;

  /**
   * Disconnect from the database
   */
  $disconnect(): $Utils.JsPromise<void>;

  /**
   * Add a middleware
   * @deprecated since 4.16.0. For new code, prefer client extensions instead.
   * @see https://pris.ly/d/extensions
   */
  $use(cb: Prisma.Middleware): void

/**
   * Executes a prepared raw query and returns the number of affected rows.
   * @example
   * ```
   * const result = await prisma.$executeRaw`UPDATE User SET cool = ${true} WHERE email = ${'user@email.com'};`
   * ```
   *
   * Read more in our [docs](https://www.prisma.io/docs/reference/tools-and-interfaces/prisma-client/raw-database-access).
   */
  $executeRaw<T = unknown>(query: TemplateStringsArray | Prisma.Sql, ...values: any[]): Prisma.PrismaPromise<number>;

  /**
   * Executes a raw query and returns the number of affected rows.
   * Susceptible to SQL injections, see documentation.
   * @example
   * ```
   * const result = await prisma.$executeRawUnsafe('UPDATE User SET cool = $1 WHERE email = $2 ;', true, 'user@email.com')
   * ```
   *
   * Read more in our [docs](https://www.prisma.io/docs/reference/tools-and-interfaces/prisma-client/raw-database-access).
   */
  $executeRawUnsafe<T = unknown>(query: string, ...values: any[]): Prisma.PrismaPromise<number>;

  /**
   * Performs a prepared raw query and returns the `SELECT` data.
   * @example
   * ```
   * const result = await prisma.$queryRaw`SELECT * FROM User WHERE id = ${1} OR email = ${'user@email.com'};`
   * ```
   *
   * Read more in our [docs](https://www.prisma.io/docs/reference/tools-and-interfaces/prisma-client/raw-database-access).
   */
  $queryRaw<T = unknown>(query: TemplateStringsArray | Prisma.Sql, ...values: any[]): Prisma.PrismaPromise<T>;

  /**
   * Performs a raw query and returns the `SELECT` data.
   * Susceptible to SQL injections, see documentation.
   * @example
   * ```
   * const result = await prisma.$queryRawUnsafe('SELECT * FROM User WHERE id = $1 OR email = $2;', 1, 'user@email.com')
   * ```
   *
   * Read more in our [docs](https://www.prisma.io/docs/reference/tools-and-interfaces/prisma-client/raw-database-access).
   */
  $queryRawUnsafe<T = unknown>(query: string, ...values: any[]): Prisma.PrismaPromise<T>;


  /**
   * Allows the running of a sequence of read/write operations that are guaranteed to either succeed or fail as a whole.
   * @example
   * ```
   * const [george, bob, alice] = await prisma.$transaction([
   *   prisma.user.create({ data: { name: 'George' } }),
   *   prisma.user.create({ data: { name: 'Bob' } }),
   *   prisma.user.create({ data: { name: 'Alice' } }),
   * ])
   * ```
   * 
   * Read more in our [docs](https://www.prisma.io/docs/concepts/components/prisma-client/transactions).
   */
  $transaction<P extends Prisma.PrismaPromise<any>[]>(arg: [...P], options?: { isolationLevel?: Prisma.TransactionIsolationLevel }): $Utils.JsPromise<runtime.Types.Utils.UnwrapTuple<P>>

  $transaction<R>(fn: (prisma: Omit<PrismaClient, runtime.ITXClientDenyList>) => $Utils.JsPromise<R>, options?: { maxWait?: number, timeout?: number, isolationLevel?: Prisma.TransactionIsolationLevel }): $Utils.JsPromise<R>


  $extends: $Extensions.ExtendsHook<"extends", Prisma.TypeMapCb<ClientOptions>, ExtArgs, $Utils.Call<Prisma.TypeMapCb<ClientOptions>, {
    extArgs: ExtArgs
  }>>

      /**
   * `prisma.cart`: Exposes CRUD operations for the **Cart** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more Carts
    * const carts = await prisma.cart.findMany()
    * ```
    */
  get cart(): Prisma.CartDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.cartItem`: Exposes CRUD operations for the **CartItem** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more CartItems
    * const cartItems = await prisma.cartItem.findMany()
    * ```
    */
  get cartItem(): Prisma.CartItemDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.conversation`: Exposes CRUD operations for the **Conversation** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more Conversations
    * const conversations = await prisma.conversation.findMany()
    * ```
    */
  get conversation(): Prisma.ConversationDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.negotiation`: Exposes CRUD operations for the **Negotiation** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more Negotiations
    * const negotiations = await prisma.negotiation.findMany()
    * ```
    */
  get negotiation(): Prisma.NegotiationDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.message`: Exposes CRUD operations for the **Message** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more Messages
    * const messages = await prisma.message.findMany()
    * ```
    */
  get message(): Prisma.MessageDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.messageNegotiation`: Exposes CRUD operations for the **MessageNegotiation** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more MessageNegotiations
    * const messageNegotiations = await prisma.messageNegotiation.findMany()
    * ```
    */
  get messageNegotiation(): Prisma.MessageNegotiationDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.messageCoupon`: Exposes CRUD operations for the **MessageCoupon** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more MessageCoupons
    * const messageCoupons = await prisma.messageCoupon.findMany()
    * ```
    */
  get messageCoupon(): Prisma.MessageCouponDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.negotiationCoupon`: Exposes CRUD operations for the **NegotiationCoupon** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more NegotiationCoupons
    * const negotiationCoupons = await prisma.negotiationCoupon.findMany()
    * ```
    */
  get negotiationCoupon(): Prisma.NegotiationCouponDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.order`: Exposes CRUD operations for the **Order** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more Orders
    * const orders = await prisma.order.findMany()
    * ```
    */
  get order(): Prisma.OrderDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.orderItem`: Exposes CRUD operations for the **OrderItem** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more OrderItems
    * const orderItems = await prisma.orderItem.findMany()
    * ```
    */
  get orderItem(): Prisma.OrderItemDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.escrow`: Exposes CRUD operations for the **Escrow** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more Escrows
    * const escrows = await prisma.escrow.findMany()
    * ```
    */
  get escrow(): Prisma.EscrowDelegate<ExtArgs, ClientOptions>;
}

export namespace Prisma {
  export import DMMF = runtime.DMMF

  export type PrismaPromise<T> = $Public.PrismaPromise<T>

  /**
   * Validator
   */
  export import validator = runtime.Public.validator

  /**
   * Prisma Errors
   */
  export import PrismaClientKnownRequestError = runtime.PrismaClientKnownRequestError
  export import PrismaClientUnknownRequestError = runtime.PrismaClientUnknownRequestError
  export import PrismaClientRustPanicError = runtime.PrismaClientRustPanicError
  export import PrismaClientInitializationError = runtime.PrismaClientInitializationError
  export import PrismaClientValidationError = runtime.PrismaClientValidationError

  /**
   * Re-export of sql-template-tag
   */
  export import sql = runtime.sqltag
  export import empty = runtime.empty
  export import join = runtime.join
  export import raw = runtime.raw
  export import Sql = runtime.Sql



  /**
   * Decimal.js
   */
  export import Decimal = runtime.Decimal

  export type DecimalJsLike = runtime.DecimalJsLike

  /**
   * Metrics
   */
  export type Metrics = runtime.Metrics
  export type Metric<T> = runtime.Metric<T>
  export type MetricHistogram = runtime.MetricHistogram
  export type MetricHistogramBucket = runtime.MetricHistogramBucket

  /**
  * Extensions
  */
  export import Extension = $Extensions.UserArgs
  export import getExtensionContext = runtime.Extensions.getExtensionContext
  export import Args = $Public.Args
  export import Payload = $Public.Payload
  export import Result = $Public.Result
  export import Exact = $Public.Exact

  /**
   * Prisma Client JS version: 6.8.2
   * Query Engine version: 2060c79ba17c6bb9f5823312b6f6b7f4a845738e
   */
  export type PrismaVersion = {
    client: string
  }

  export const prismaVersion: PrismaVersion

  /**
   * Utility Types
   */


  export import JsonObject = runtime.JsonObject
  export import JsonArray = runtime.JsonArray
  export import JsonValue = runtime.JsonValue
  export import InputJsonObject = runtime.InputJsonObject
  export import InputJsonArray = runtime.InputJsonArray
  export import InputJsonValue = runtime.InputJsonValue

  /**
   * Types of the values used to represent different kinds of `null` values when working with JSON fields.
   *
   * @see https://www.prisma.io/docs/concepts/components/prisma-client/working-with-fields/working-with-json-fields#filtering-on-a-json-field
   */
  namespace NullTypes {
    /**
    * Type of `Prisma.DbNull`.
    *
    * You cannot use other instances of this class. Please use the `Prisma.DbNull` value.
    *
    * @see https://www.prisma.io/docs/concepts/components/prisma-client/working-with-fields/working-with-json-fields#filtering-on-a-json-field
    */
    class DbNull {
      private DbNull: never
      private constructor()
    }

    /**
    * Type of `Prisma.JsonNull`.
    *
    * You cannot use other instances of this class. Please use the `Prisma.JsonNull` value.
    *
    * @see https://www.prisma.io/docs/concepts/components/prisma-client/working-with-fields/working-with-json-fields#filtering-on-a-json-field
    */
    class JsonNull {
      private JsonNull: never
      private constructor()
    }

    /**
    * Type of `Prisma.AnyNull`.
    *
    * You cannot use other instances of this class. Please use the `Prisma.AnyNull` value.
    *
    * @see https://www.prisma.io/docs/concepts/components/prisma-client/working-with-fields/working-with-json-fields#filtering-on-a-json-field
    */
    class AnyNull {
      private AnyNull: never
      private constructor()
    }
  }

  /**
   * Helper for filtering JSON entries that have `null` on the database (empty on the db)
   *
   * @see https://www.prisma.io/docs/concepts/components/prisma-client/working-with-fields/working-with-json-fields#filtering-on-a-json-field
   */
  export const DbNull: NullTypes.DbNull

  /**
   * Helper for filtering JSON entries that have JSON `null` values (not empty on the db)
   *
   * @see https://www.prisma.io/docs/concepts/components/prisma-client/working-with-fields/working-with-json-fields#filtering-on-a-json-field
   */
  export const JsonNull: NullTypes.JsonNull

  /**
   * Helper for filtering JSON entries that are `Prisma.DbNull` or `Prisma.JsonNull`
   *
   * @see https://www.prisma.io/docs/concepts/components/prisma-client/working-with-fields/working-with-json-fields#filtering-on-a-json-field
   */
  export const AnyNull: NullTypes.AnyNull

  type SelectAndInclude = {
    select: any
    include: any
  }

  type SelectAndOmit = {
    select: any
    omit: any
  }

  /**
   * Get the type of the value, that the Promise holds.
   */
  export type PromiseType<T extends PromiseLike<any>> = T extends PromiseLike<infer U> ? U : T;

  /**
   * Get the return type of a function which returns a Promise.
   */
  export type PromiseReturnType<T extends (...args: any) => $Utils.JsPromise<any>> = PromiseType<ReturnType<T>>

  /**
   * From T, pick a set of properties whose keys are in the union K
   */
  type Prisma__Pick<T, K extends keyof T> = {
      [P in K]: T[P];
  };


  export type Enumerable<T> = T | Array<T>;

  export type RequiredKeys<T> = {
    [K in keyof T]-?: {} extends Prisma__Pick<T, K> ? never : K
  }[keyof T]

  export type TruthyKeys<T> = keyof {
    [K in keyof T as T[K] extends false | undefined | null ? never : K]: K
  }

  export type TrueKeys<T> = TruthyKeys<Prisma__Pick<T, RequiredKeys<T>>>

  /**
   * Subset
   * @desc From `T` pick properties that exist in `U`. Simple version of Intersection
   */
  export type Subset<T, U> = {
    [key in keyof T]: key extends keyof U ? T[key] : never;
  };

  /**
   * SelectSubset
   * @desc From `T` pick properties that exist in `U`. Simple version of Intersection.
   * Additionally, it validates, if both select and include are present. If the case, it errors.
   */
  export type SelectSubset<T, U> = {
    [key in keyof T]: key extends keyof U ? T[key] : never
  } &
    (T extends SelectAndInclude
      ? 'Please either choose `select` or `include`.'
      : T extends SelectAndOmit
        ? 'Please either choose `select` or `omit`.'
        : {})

  /**
   * Subset + Intersection
   * @desc From `T` pick properties that exist in `U` and intersect `K`
   */
  export type SubsetIntersection<T, U, K> = {
    [key in keyof T]: key extends keyof U ? T[key] : never
  } &
    K

  type Without<T, U> = { [P in Exclude<keyof T, keyof U>]?: never };

  /**
   * XOR is needed to have a real mutually exclusive union type
   * https://stackoverflow.com/questions/42123407/does-typescript-support-mutually-exclusive-types
   */
  type XOR<T, U> =
    T extends object ?
    U extends object ?
      (Without<T, U> & U) | (Without<U, T> & T)
    : U : T


  /**
   * Is T a Record?
   */
  type IsObject<T extends any> = T extends Array<any>
  ? False
  : T extends Date
  ? False
  : T extends Uint8Array
  ? False
  : T extends BigInt
  ? False
  : T extends object
  ? True
  : False


  /**
   * If it's T[], return T
   */
  export type UnEnumerate<T extends unknown> = T extends Array<infer U> ? U : T

  /**
   * From ts-toolbelt
   */

  type __Either<O extends object, K extends Key> = Omit<O, K> &
    {
      // Merge all but K
      [P in K]: Prisma__Pick<O, P & keyof O> // With K possibilities
    }[K]

  type EitherStrict<O extends object, K extends Key> = Strict<__Either<O, K>>

  type EitherLoose<O extends object, K extends Key> = ComputeRaw<__Either<O, K>>

  type _Either<
    O extends object,
    K extends Key,
    strict extends Boolean
  > = {
    1: EitherStrict<O, K>
    0: EitherLoose<O, K>
  }[strict]

  type Either<
    O extends object,
    K extends Key,
    strict extends Boolean = 1
  > = O extends unknown ? _Either<O, K, strict> : never

  export type Union = any

  type PatchUndefined<O extends object, O1 extends object> = {
    [K in keyof O]: O[K] extends undefined ? At<O1, K> : O[K]
  } & {}

  /** Helper Types for "Merge" **/
  export type IntersectOf<U extends Union> = (
    U extends unknown ? (k: U) => void : never
  ) extends (k: infer I) => void
    ? I
    : never

  export type Overwrite<O extends object, O1 extends object> = {
      [K in keyof O]: K extends keyof O1 ? O1[K] : O[K];
  } & {};

  type _Merge<U extends object> = IntersectOf<Overwrite<U, {
      [K in keyof U]-?: At<U, K>;
  }>>;

  type Key = string | number | symbol;
  type AtBasic<O extends object, K extends Key> = K extends keyof O ? O[K] : never;
  type AtStrict<O extends object, K extends Key> = O[K & keyof O];
  type AtLoose<O extends object, K extends Key> = O extends unknown ? AtStrict<O, K> : never;
  export type At<O extends object, K extends Key, strict extends Boolean = 1> = {
      1: AtStrict<O, K>;
      0: AtLoose<O, K>;
  }[strict];

  export type ComputeRaw<A extends any> = A extends Function ? A : {
    [K in keyof A]: A[K];
  } & {};

  export type OptionalFlat<O> = {
    [K in keyof O]?: O[K];
  } & {};

  type _Record<K extends keyof any, T> = {
    [P in K]: T;
  };

  // cause typescript not to expand types and preserve names
  type NoExpand<T> = T extends unknown ? T : never;

  // this type assumes the passed object is entirely optional
  type AtLeast<O extends object, K extends string> = NoExpand<
    O extends unknown
    ? | (K extends keyof O ? { [P in K]: O[P] } & O : O)
      | {[P in keyof O as P extends K ? P : never]-?: O[P]} & O
    : never>;

  type _Strict<U, _U = U> = U extends unknown ? U & OptionalFlat<_Record<Exclude<Keys<_U>, keyof U>, never>> : never;

  export type Strict<U extends object> = ComputeRaw<_Strict<U>>;
  /** End Helper Types for "Merge" **/

  export type Merge<U extends object> = ComputeRaw<_Merge<Strict<U>>>;

  /**
  A [[Boolean]]
  */
  export type Boolean = True | False

  // /**
  // 1
  // */
  export type True = 1

  /**
  0
  */
  export type False = 0

  export type Not<B extends Boolean> = {
    0: 1
    1: 0
  }[B]

  export type Extends<A1 extends any, A2 extends any> = [A1] extends [never]
    ? 0 // anything `never` is false
    : A1 extends A2
    ? 1
    : 0

  export type Has<U extends Union, U1 extends Union> = Not<
    Extends<Exclude<U1, U>, U1>
  >

  export type Or<B1 extends Boolean, B2 extends Boolean> = {
    0: {
      0: 0
      1: 1
    }
    1: {
      0: 1
      1: 1
    }
  }[B1][B2]

  export type Keys<U extends Union> = U extends unknown ? keyof U : never

  type Cast<A, B> = A extends B ? A : B;

  export const type: unique symbol;



  /**
   * Used by group by
   */

  export type GetScalarType<T, O> = O extends object ? {
    [P in keyof T]: P extends keyof O
      ? O[P]
      : never
  } : never

  type FieldPaths<
    T,
    U = Omit<T, '_avg' | '_sum' | '_count' | '_min' | '_max'>
  > = IsObject<T> extends True ? U : T

  type GetHavingFields<T> = {
    [K in keyof T]: Or<
      Or<Extends<'OR', K>, Extends<'AND', K>>,
      Extends<'NOT', K>
    > extends True
      ? // infer is only needed to not hit TS limit
        // based on the brilliant idea of Pierre-Antoine Mills
        // https://github.com/microsoft/TypeScript/issues/30188#issuecomment-478938437
        T[K] extends infer TK
        ? GetHavingFields<UnEnumerate<TK> extends object ? Merge<UnEnumerate<TK>> : never>
        : never
      : {} extends FieldPaths<T[K]>
      ? never
      : K
  }[keyof T]

  /**
   * Convert tuple to union
   */
  type _TupleToUnion<T> = T extends (infer E)[] ? E : never
  type TupleToUnion<K extends readonly any[]> = _TupleToUnion<K>
  type MaybeTupleToUnion<T> = T extends any[] ? TupleToUnion<T> : T

  /**
   * Like `Pick`, but additionally can also accept an array of keys
   */
  type PickEnumerable<T, K extends Enumerable<keyof T> | keyof T> = Prisma__Pick<T, MaybeTupleToUnion<K>>

  /**
   * Exclude all keys with underscores
   */
  type ExcludeUnderscoreKeys<T extends string> = T extends `_${string}` ? never : T


  export type FieldRef<Model, FieldType> = runtime.FieldRef<Model, FieldType>

  type FieldRefInputType<Model, FieldType> = Model extends never ? never : FieldRef<Model, FieldType>


  export const ModelName: {
    Cart: 'Cart',
    CartItem: 'CartItem',
    Conversation: 'Conversation',
    Negotiation: 'Negotiation',
    Message: 'Message',
    MessageNegotiation: 'MessageNegotiation',
    MessageCoupon: 'MessageCoupon',
    NegotiationCoupon: 'NegotiationCoupon',
    Order: 'Order',
    OrderItem: 'OrderItem',
    Escrow: 'Escrow'
  };

  export type ModelName = (typeof ModelName)[keyof typeof ModelName]


  export type Datasources = {
    db?: Datasource
  }

  interface TypeMapCb<ClientOptions = {}> extends $Utils.Fn<{extArgs: $Extensions.InternalArgs }, $Utils.Record<string, any>> {
    returns: Prisma.TypeMap<this['params']['extArgs'], ClientOptions extends { omit: infer OmitOptions } ? OmitOptions : {}>
  }

  export type TypeMap<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> = {
    globalOmitOptions: {
      omit: GlobalOmitOptions
    }
    meta: {
      modelProps: "cart" | "cartItem" | "conversation" | "negotiation" | "message" | "messageNegotiation" | "messageCoupon" | "negotiationCoupon" | "order" | "orderItem" | "escrow"
      txIsolationLevel: Prisma.TransactionIsolationLevel
    }
    model: {
      Cart: {
        payload: Prisma.$CartPayload<ExtArgs>
        fields: Prisma.CartFieldRefs
        operations: {
          findUnique: {
            args: Prisma.CartFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CartPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.CartFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CartPayload>
          }
          findFirst: {
            args: Prisma.CartFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CartPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.CartFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CartPayload>
          }
          findMany: {
            args: Prisma.CartFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CartPayload>[]
          }
          create: {
            args: Prisma.CartCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CartPayload>
          }
          createMany: {
            args: Prisma.CartCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.CartCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CartPayload>[]
          }
          delete: {
            args: Prisma.CartDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CartPayload>
          }
          update: {
            args: Prisma.CartUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CartPayload>
          }
          deleteMany: {
            args: Prisma.CartDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.CartUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.CartUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CartPayload>[]
          }
          upsert: {
            args: Prisma.CartUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CartPayload>
          }
          aggregate: {
            args: Prisma.CartAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregateCart>
          }
          groupBy: {
            args: Prisma.CartGroupByArgs<ExtArgs>
            result: $Utils.Optional<CartGroupByOutputType>[]
          }
          count: {
            args: Prisma.CartCountArgs<ExtArgs>
            result: $Utils.Optional<CartCountAggregateOutputType> | number
          }
        }
      }
      CartItem: {
        payload: Prisma.$CartItemPayload<ExtArgs>
        fields: Prisma.CartItemFieldRefs
        operations: {
          findUnique: {
            args: Prisma.CartItemFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CartItemPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.CartItemFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CartItemPayload>
          }
          findFirst: {
            args: Prisma.CartItemFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CartItemPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.CartItemFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CartItemPayload>
          }
          findMany: {
            args: Prisma.CartItemFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CartItemPayload>[]
          }
          create: {
            args: Prisma.CartItemCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CartItemPayload>
          }
          createMany: {
            args: Prisma.CartItemCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.CartItemCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CartItemPayload>[]
          }
          delete: {
            args: Prisma.CartItemDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CartItemPayload>
          }
          update: {
            args: Prisma.CartItemUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CartItemPayload>
          }
          deleteMany: {
            args: Prisma.CartItemDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.CartItemUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.CartItemUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CartItemPayload>[]
          }
          upsert: {
            args: Prisma.CartItemUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CartItemPayload>
          }
          aggregate: {
            args: Prisma.CartItemAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregateCartItem>
          }
          groupBy: {
            args: Prisma.CartItemGroupByArgs<ExtArgs>
            result: $Utils.Optional<CartItemGroupByOutputType>[]
          }
          count: {
            args: Prisma.CartItemCountArgs<ExtArgs>
            result: $Utils.Optional<CartItemCountAggregateOutputType> | number
          }
        }
      }
      Conversation: {
        payload: Prisma.$ConversationPayload<ExtArgs>
        fields: Prisma.ConversationFieldRefs
        operations: {
          findUnique: {
            args: Prisma.ConversationFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ConversationPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.ConversationFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ConversationPayload>
          }
          findFirst: {
            args: Prisma.ConversationFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ConversationPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.ConversationFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ConversationPayload>
          }
          findMany: {
            args: Prisma.ConversationFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ConversationPayload>[]
          }
          create: {
            args: Prisma.ConversationCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ConversationPayload>
          }
          createMany: {
            args: Prisma.ConversationCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.ConversationCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ConversationPayload>[]
          }
          delete: {
            args: Prisma.ConversationDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ConversationPayload>
          }
          update: {
            args: Prisma.ConversationUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ConversationPayload>
          }
          deleteMany: {
            args: Prisma.ConversationDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.ConversationUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.ConversationUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ConversationPayload>[]
          }
          upsert: {
            args: Prisma.ConversationUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ConversationPayload>
          }
          aggregate: {
            args: Prisma.ConversationAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregateConversation>
          }
          groupBy: {
            args: Prisma.ConversationGroupByArgs<ExtArgs>
            result: $Utils.Optional<ConversationGroupByOutputType>[]
          }
          count: {
            args: Prisma.ConversationCountArgs<ExtArgs>
            result: $Utils.Optional<ConversationCountAggregateOutputType> | number
          }
        }
      }
      Negotiation: {
        payload: Prisma.$NegotiationPayload<ExtArgs>
        fields: Prisma.NegotiationFieldRefs
        operations: {
          findUnique: {
            args: Prisma.NegotiationFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$NegotiationPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.NegotiationFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$NegotiationPayload>
          }
          findFirst: {
            args: Prisma.NegotiationFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$NegotiationPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.NegotiationFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$NegotiationPayload>
          }
          findMany: {
            args: Prisma.NegotiationFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$NegotiationPayload>[]
          }
          create: {
            args: Prisma.NegotiationCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$NegotiationPayload>
          }
          createMany: {
            args: Prisma.NegotiationCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.NegotiationCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$NegotiationPayload>[]
          }
          delete: {
            args: Prisma.NegotiationDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$NegotiationPayload>
          }
          update: {
            args: Prisma.NegotiationUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$NegotiationPayload>
          }
          deleteMany: {
            args: Prisma.NegotiationDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.NegotiationUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.NegotiationUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$NegotiationPayload>[]
          }
          upsert: {
            args: Prisma.NegotiationUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$NegotiationPayload>
          }
          aggregate: {
            args: Prisma.NegotiationAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregateNegotiation>
          }
          groupBy: {
            args: Prisma.NegotiationGroupByArgs<ExtArgs>
            result: $Utils.Optional<NegotiationGroupByOutputType>[]
          }
          count: {
            args: Prisma.NegotiationCountArgs<ExtArgs>
            result: $Utils.Optional<NegotiationCountAggregateOutputType> | number
          }
        }
      }
      Message: {
        payload: Prisma.$MessagePayload<ExtArgs>
        fields: Prisma.MessageFieldRefs
        operations: {
          findUnique: {
            args: Prisma.MessageFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$MessagePayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.MessageFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$MessagePayload>
          }
          findFirst: {
            args: Prisma.MessageFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$MessagePayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.MessageFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$MessagePayload>
          }
          findMany: {
            args: Prisma.MessageFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$MessagePayload>[]
          }
          create: {
            args: Prisma.MessageCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$MessagePayload>
          }
          createMany: {
            args: Prisma.MessageCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.MessageCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$MessagePayload>[]
          }
          delete: {
            args: Prisma.MessageDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$MessagePayload>
          }
          update: {
            args: Prisma.MessageUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$MessagePayload>
          }
          deleteMany: {
            args: Prisma.MessageDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.MessageUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.MessageUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$MessagePayload>[]
          }
          upsert: {
            args: Prisma.MessageUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$MessagePayload>
          }
          aggregate: {
            args: Prisma.MessageAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregateMessage>
          }
          groupBy: {
            args: Prisma.MessageGroupByArgs<ExtArgs>
            result: $Utils.Optional<MessageGroupByOutputType>[]
          }
          count: {
            args: Prisma.MessageCountArgs<ExtArgs>
            result: $Utils.Optional<MessageCountAggregateOutputType> | number
          }
        }
      }
      MessageNegotiation: {
        payload: Prisma.$MessageNegotiationPayload<ExtArgs>
        fields: Prisma.MessageNegotiationFieldRefs
        operations: {
          findUnique: {
            args: Prisma.MessageNegotiationFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$MessageNegotiationPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.MessageNegotiationFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$MessageNegotiationPayload>
          }
          findFirst: {
            args: Prisma.MessageNegotiationFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$MessageNegotiationPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.MessageNegotiationFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$MessageNegotiationPayload>
          }
          findMany: {
            args: Prisma.MessageNegotiationFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$MessageNegotiationPayload>[]
          }
          create: {
            args: Prisma.MessageNegotiationCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$MessageNegotiationPayload>
          }
          createMany: {
            args: Prisma.MessageNegotiationCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.MessageNegotiationCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$MessageNegotiationPayload>[]
          }
          delete: {
            args: Prisma.MessageNegotiationDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$MessageNegotiationPayload>
          }
          update: {
            args: Prisma.MessageNegotiationUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$MessageNegotiationPayload>
          }
          deleteMany: {
            args: Prisma.MessageNegotiationDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.MessageNegotiationUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.MessageNegotiationUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$MessageNegotiationPayload>[]
          }
          upsert: {
            args: Prisma.MessageNegotiationUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$MessageNegotiationPayload>
          }
          aggregate: {
            args: Prisma.MessageNegotiationAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregateMessageNegotiation>
          }
          groupBy: {
            args: Prisma.MessageNegotiationGroupByArgs<ExtArgs>
            result: $Utils.Optional<MessageNegotiationGroupByOutputType>[]
          }
          count: {
            args: Prisma.MessageNegotiationCountArgs<ExtArgs>
            result: $Utils.Optional<MessageNegotiationCountAggregateOutputType> | number
          }
        }
      }
      MessageCoupon: {
        payload: Prisma.$MessageCouponPayload<ExtArgs>
        fields: Prisma.MessageCouponFieldRefs
        operations: {
          findUnique: {
            args: Prisma.MessageCouponFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$MessageCouponPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.MessageCouponFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$MessageCouponPayload>
          }
          findFirst: {
            args: Prisma.MessageCouponFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$MessageCouponPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.MessageCouponFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$MessageCouponPayload>
          }
          findMany: {
            args: Prisma.MessageCouponFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$MessageCouponPayload>[]
          }
          create: {
            args: Prisma.MessageCouponCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$MessageCouponPayload>
          }
          createMany: {
            args: Prisma.MessageCouponCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.MessageCouponCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$MessageCouponPayload>[]
          }
          delete: {
            args: Prisma.MessageCouponDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$MessageCouponPayload>
          }
          update: {
            args: Prisma.MessageCouponUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$MessageCouponPayload>
          }
          deleteMany: {
            args: Prisma.MessageCouponDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.MessageCouponUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.MessageCouponUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$MessageCouponPayload>[]
          }
          upsert: {
            args: Prisma.MessageCouponUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$MessageCouponPayload>
          }
          aggregate: {
            args: Prisma.MessageCouponAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregateMessageCoupon>
          }
          groupBy: {
            args: Prisma.MessageCouponGroupByArgs<ExtArgs>
            result: $Utils.Optional<MessageCouponGroupByOutputType>[]
          }
          count: {
            args: Prisma.MessageCouponCountArgs<ExtArgs>
            result: $Utils.Optional<MessageCouponCountAggregateOutputType> | number
          }
        }
      }
      NegotiationCoupon: {
        payload: Prisma.$NegotiationCouponPayload<ExtArgs>
        fields: Prisma.NegotiationCouponFieldRefs
        operations: {
          findUnique: {
            args: Prisma.NegotiationCouponFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$NegotiationCouponPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.NegotiationCouponFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$NegotiationCouponPayload>
          }
          findFirst: {
            args: Prisma.NegotiationCouponFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$NegotiationCouponPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.NegotiationCouponFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$NegotiationCouponPayload>
          }
          findMany: {
            args: Prisma.NegotiationCouponFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$NegotiationCouponPayload>[]
          }
          create: {
            args: Prisma.NegotiationCouponCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$NegotiationCouponPayload>
          }
          createMany: {
            args: Prisma.NegotiationCouponCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.NegotiationCouponCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$NegotiationCouponPayload>[]
          }
          delete: {
            args: Prisma.NegotiationCouponDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$NegotiationCouponPayload>
          }
          update: {
            args: Prisma.NegotiationCouponUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$NegotiationCouponPayload>
          }
          deleteMany: {
            args: Prisma.NegotiationCouponDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.NegotiationCouponUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.NegotiationCouponUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$NegotiationCouponPayload>[]
          }
          upsert: {
            args: Prisma.NegotiationCouponUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$NegotiationCouponPayload>
          }
          aggregate: {
            args: Prisma.NegotiationCouponAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregateNegotiationCoupon>
          }
          groupBy: {
            args: Prisma.NegotiationCouponGroupByArgs<ExtArgs>
            result: $Utils.Optional<NegotiationCouponGroupByOutputType>[]
          }
          count: {
            args: Prisma.NegotiationCouponCountArgs<ExtArgs>
            result: $Utils.Optional<NegotiationCouponCountAggregateOutputType> | number
          }
        }
      }
      Order: {
        payload: Prisma.$OrderPayload<ExtArgs>
        fields: Prisma.OrderFieldRefs
        operations: {
          findUnique: {
            args: Prisma.OrderFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$OrderPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.OrderFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$OrderPayload>
          }
          findFirst: {
            args: Prisma.OrderFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$OrderPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.OrderFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$OrderPayload>
          }
          findMany: {
            args: Prisma.OrderFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$OrderPayload>[]
          }
          create: {
            args: Prisma.OrderCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$OrderPayload>
          }
          createMany: {
            args: Prisma.OrderCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.OrderCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$OrderPayload>[]
          }
          delete: {
            args: Prisma.OrderDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$OrderPayload>
          }
          update: {
            args: Prisma.OrderUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$OrderPayload>
          }
          deleteMany: {
            args: Prisma.OrderDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.OrderUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.OrderUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$OrderPayload>[]
          }
          upsert: {
            args: Prisma.OrderUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$OrderPayload>
          }
          aggregate: {
            args: Prisma.OrderAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregateOrder>
          }
          groupBy: {
            args: Prisma.OrderGroupByArgs<ExtArgs>
            result: $Utils.Optional<OrderGroupByOutputType>[]
          }
          count: {
            args: Prisma.OrderCountArgs<ExtArgs>
            result: $Utils.Optional<OrderCountAggregateOutputType> | number
          }
        }
      }
      OrderItem: {
        payload: Prisma.$OrderItemPayload<ExtArgs>
        fields: Prisma.OrderItemFieldRefs
        operations: {
          findUnique: {
            args: Prisma.OrderItemFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$OrderItemPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.OrderItemFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$OrderItemPayload>
          }
          findFirst: {
            args: Prisma.OrderItemFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$OrderItemPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.OrderItemFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$OrderItemPayload>
          }
          findMany: {
            args: Prisma.OrderItemFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$OrderItemPayload>[]
          }
          create: {
            args: Prisma.OrderItemCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$OrderItemPayload>
          }
          createMany: {
            args: Prisma.OrderItemCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.OrderItemCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$OrderItemPayload>[]
          }
          delete: {
            args: Prisma.OrderItemDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$OrderItemPayload>
          }
          update: {
            args: Prisma.OrderItemUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$OrderItemPayload>
          }
          deleteMany: {
            args: Prisma.OrderItemDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.OrderItemUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.OrderItemUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$OrderItemPayload>[]
          }
          upsert: {
            args: Prisma.OrderItemUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$OrderItemPayload>
          }
          aggregate: {
            args: Prisma.OrderItemAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregateOrderItem>
          }
          groupBy: {
            args: Prisma.OrderItemGroupByArgs<ExtArgs>
            result: $Utils.Optional<OrderItemGroupByOutputType>[]
          }
          count: {
            args: Prisma.OrderItemCountArgs<ExtArgs>
            result: $Utils.Optional<OrderItemCountAggregateOutputType> | number
          }
        }
      }
      Escrow: {
        payload: Prisma.$EscrowPayload<ExtArgs>
        fields: Prisma.EscrowFieldRefs
        operations: {
          findUnique: {
            args: Prisma.EscrowFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$EscrowPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.EscrowFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$EscrowPayload>
          }
          findFirst: {
            args: Prisma.EscrowFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$EscrowPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.EscrowFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$EscrowPayload>
          }
          findMany: {
            args: Prisma.EscrowFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$EscrowPayload>[]
          }
          create: {
            args: Prisma.EscrowCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$EscrowPayload>
          }
          createMany: {
            args: Prisma.EscrowCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.EscrowCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$EscrowPayload>[]
          }
          delete: {
            args: Prisma.EscrowDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$EscrowPayload>
          }
          update: {
            args: Prisma.EscrowUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$EscrowPayload>
          }
          deleteMany: {
            args: Prisma.EscrowDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.EscrowUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.EscrowUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$EscrowPayload>[]
          }
          upsert: {
            args: Prisma.EscrowUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$EscrowPayload>
          }
          aggregate: {
            args: Prisma.EscrowAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregateEscrow>
          }
          groupBy: {
            args: Prisma.EscrowGroupByArgs<ExtArgs>
            result: $Utils.Optional<EscrowGroupByOutputType>[]
          }
          count: {
            args: Prisma.EscrowCountArgs<ExtArgs>
            result: $Utils.Optional<EscrowCountAggregateOutputType> | number
          }
        }
      }
    }
  } & {
    other: {
      payload: any
      operations: {
        $executeRaw: {
          args: [query: TemplateStringsArray | Prisma.Sql, ...values: any[]],
          result: any
        }
        $executeRawUnsafe: {
          args: [query: string, ...values: any[]],
          result: any
        }
        $queryRaw: {
          args: [query: TemplateStringsArray | Prisma.Sql, ...values: any[]],
          result: any
        }
        $queryRawUnsafe: {
          args: [query: string, ...values: any[]],
          result: any
        }
      }
    }
  }
  export const defineExtension: $Extensions.ExtendsHook<"define", Prisma.TypeMapCb, $Extensions.DefaultArgs>
  export type DefaultPrismaClient = PrismaClient
  export type ErrorFormat = 'pretty' | 'colorless' | 'minimal'
  export interface PrismaClientOptions {
    /**
     * Overwrites the datasource url from your schema.prisma file
     */
    datasources?: Datasources
    /**
     * Overwrites the datasource url from your schema.prisma file
     */
    datasourceUrl?: string
    /**
     * @default "colorless"
     */
    errorFormat?: ErrorFormat
    /**
     * @example
     * ```
     * // Defaults to stdout
     * log: ['query', 'info', 'warn', 'error']
     * 
     * // Emit as events
     * log: [
     *   { emit: 'stdout', level: 'query' },
     *   { emit: 'stdout', level: 'info' },
     *   { emit: 'stdout', level: 'warn' }
     *   { emit: 'stdout', level: 'error' }
     * ]
     * ```
     * Read more in our [docs](https://www.prisma.io/docs/reference/tools-and-interfaces/prisma-client/logging#the-log-option).
     */
    log?: (LogLevel | LogDefinition)[]
    /**
     * The default values for transactionOptions
     * maxWait ?= 2000
     * timeout ?= 5000
     */
    transactionOptions?: {
      maxWait?: number
      timeout?: number
      isolationLevel?: Prisma.TransactionIsolationLevel
    }
    /**
     * Global configuration for omitting model fields by default.
     * 
     * @example
     * ```
     * const prisma = new PrismaClient({
     *   omit: {
     *     user: {
     *       password: true
     *     }
     *   }
     * })
     * ```
     */
    omit?: Prisma.GlobalOmitConfig
  }
  export type GlobalOmitConfig = {
    cart?: CartOmit
    cartItem?: CartItemOmit
    conversation?: ConversationOmit
    negotiation?: NegotiationOmit
    message?: MessageOmit
    messageNegotiation?: MessageNegotiationOmit
    messageCoupon?: MessageCouponOmit
    negotiationCoupon?: NegotiationCouponOmit
    order?: OrderOmit
    orderItem?: OrderItemOmit
    escrow?: EscrowOmit
  }

  /* Types for Logging */
  export type LogLevel = 'info' | 'query' | 'warn' | 'error'
  export type LogDefinition = {
    level: LogLevel
    emit: 'stdout' | 'event'
  }

  export type GetLogType<T extends LogLevel | LogDefinition> = T extends LogDefinition ? T['emit'] extends 'event' ? T['level'] : never : never
  export type GetEvents<T extends any> = T extends Array<LogLevel | LogDefinition> ?
    GetLogType<T[0]> | GetLogType<T[1]> | GetLogType<T[2]> | GetLogType<T[3]>
    : never

  export type QueryEvent = {
    timestamp: Date
    query: string
    params: string
    duration: number
    target: string
  }

  export type LogEvent = {
    timestamp: Date
    message: string
    target: string
  }
  /* End Types for Logging */


  export type PrismaAction =
    | 'findUnique'
    | 'findUniqueOrThrow'
    | 'findMany'
    | 'findFirst'
    | 'findFirstOrThrow'
    | 'create'
    | 'createMany'
    | 'createManyAndReturn'
    | 'update'
    | 'updateMany'
    | 'updateManyAndReturn'
    | 'upsert'
    | 'delete'
    | 'deleteMany'
    | 'executeRaw'
    | 'queryRaw'
    | 'aggregate'
    | 'count'
    | 'runCommandRaw'
    | 'findRaw'
    | 'groupBy'

  /**
   * These options are being passed into the middleware as "params"
   */
  export type MiddlewareParams = {
    model?: ModelName
    action: PrismaAction
    args: any
    dataPath: string[]
    runInTransaction: boolean
  }

  /**
   * The `T` type makes sure, that the `return proceed` is not forgotten in the middleware implementation
   */
  export type Middleware<T = any> = (
    params: MiddlewareParams,
    next: (params: MiddlewareParams) => $Utils.JsPromise<T>,
  ) => $Utils.JsPromise<T>

  // tested in getLogLevel.test.ts
  export function getLogLevel(log: Array<LogLevel | LogDefinition>): LogLevel | undefined;

  /**
   * `PrismaClient` proxy available in interactive transactions.
   */
  export type TransactionClient = Omit<Prisma.DefaultPrismaClient, runtime.ITXClientDenyList>

  export type Datasource = {
    url?: string
  }

  /**
   * Count Types
   */


  /**
   * Count Type CartCountOutputType
   */

  export type CartCountOutputType = {
    items: number
  }

  export type CartCountOutputTypeSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    items?: boolean | CartCountOutputTypeCountItemsArgs
  }

  // Custom InputTypes
  /**
   * CartCountOutputType without action
   */
  export type CartCountOutputTypeDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the CartCountOutputType
     */
    select?: CartCountOutputTypeSelect<ExtArgs> | null
  }

  /**
   * CartCountOutputType without action
   */
  export type CartCountOutputTypeCountItemsArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: CartItemWhereInput
  }


  /**
   * Count Type ConversationCountOutputType
   */

  export type ConversationCountOutputType = {
    messages: number
    negotiations: number
  }

  export type ConversationCountOutputTypeSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    messages?: boolean | ConversationCountOutputTypeCountMessagesArgs
    negotiations?: boolean | ConversationCountOutputTypeCountNegotiationsArgs
  }

  // Custom InputTypes
  /**
   * ConversationCountOutputType without action
   */
  export type ConversationCountOutputTypeDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ConversationCountOutputType
     */
    select?: ConversationCountOutputTypeSelect<ExtArgs> | null
  }

  /**
   * ConversationCountOutputType without action
   */
  export type ConversationCountOutputTypeCountMessagesArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: MessageWhereInput
  }

  /**
   * ConversationCountOutputType without action
   */
  export type ConversationCountOutputTypeCountNegotiationsArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: NegotiationWhereInput
  }


  /**
   * Count Type NegotiationCountOutputType
   */

  export type NegotiationCountOutputType = {
    messageNegotiations: number
  }

  export type NegotiationCountOutputTypeSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    messageNegotiations?: boolean | NegotiationCountOutputTypeCountMessageNegotiationsArgs
  }

  // Custom InputTypes
  /**
   * NegotiationCountOutputType without action
   */
  export type NegotiationCountOutputTypeDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the NegotiationCountOutputType
     */
    select?: NegotiationCountOutputTypeSelect<ExtArgs> | null
  }

  /**
   * NegotiationCountOutputType without action
   */
  export type NegotiationCountOutputTypeCountMessageNegotiationsArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: MessageNegotiationWhereInput
  }


  /**
   * Count Type MessageCountOutputType
   */

  export type MessageCountOutputType = {
    messageNegotiations: number
  }

  export type MessageCountOutputTypeSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    messageNegotiations?: boolean | MessageCountOutputTypeCountMessageNegotiationsArgs
  }

  // Custom InputTypes
  /**
   * MessageCountOutputType without action
   */
  export type MessageCountOutputTypeDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the MessageCountOutputType
     */
    select?: MessageCountOutputTypeSelect<ExtArgs> | null
  }

  /**
   * MessageCountOutputType without action
   */
  export type MessageCountOutputTypeCountMessageNegotiationsArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: MessageNegotiationWhereInput
  }


  /**
   * Count Type NegotiationCouponCountOutputType
   */

  export type NegotiationCouponCountOutputType = {
    cartItems: number
    messageCoupons: number
  }

  export type NegotiationCouponCountOutputTypeSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    cartItems?: boolean | NegotiationCouponCountOutputTypeCountCartItemsArgs
    messageCoupons?: boolean | NegotiationCouponCountOutputTypeCountMessageCouponsArgs
  }

  // Custom InputTypes
  /**
   * NegotiationCouponCountOutputType without action
   */
  export type NegotiationCouponCountOutputTypeDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the NegotiationCouponCountOutputType
     */
    select?: NegotiationCouponCountOutputTypeSelect<ExtArgs> | null
  }

  /**
   * NegotiationCouponCountOutputType without action
   */
  export type NegotiationCouponCountOutputTypeCountCartItemsArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: CartItemWhereInput
  }

  /**
   * NegotiationCouponCountOutputType without action
   */
  export type NegotiationCouponCountOutputTypeCountMessageCouponsArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: MessageCouponWhereInput
  }


  /**
   * Count Type OrderCountOutputType
   */

  export type OrderCountOutputType = {
    items: number
    escrows: number
  }

  export type OrderCountOutputTypeSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    items?: boolean | OrderCountOutputTypeCountItemsArgs
    escrows?: boolean | OrderCountOutputTypeCountEscrowsArgs
  }

  // Custom InputTypes
  /**
   * OrderCountOutputType without action
   */
  export type OrderCountOutputTypeDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the OrderCountOutputType
     */
    select?: OrderCountOutputTypeSelect<ExtArgs> | null
  }

  /**
   * OrderCountOutputType without action
   */
  export type OrderCountOutputTypeCountItemsArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: OrderItemWhereInput
  }

  /**
   * OrderCountOutputType without action
   */
  export type OrderCountOutputTypeCountEscrowsArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: EscrowWhereInput
  }


  /**
   * Models
   */

  /**
   * Model Cart
   */

  export type AggregateCart = {
    _count: CartCountAggregateOutputType | null
    _min: CartMinAggregateOutputType | null
    _max: CartMaxAggregateOutputType | null
  }

  export type CartMinAggregateOutputType = {
    id: string | null
    buyerId: string | null
    createdAt: Date | null
    updatedAt: Date | null
  }

  export type CartMaxAggregateOutputType = {
    id: string | null
    buyerId: string | null
    createdAt: Date | null
    updatedAt: Date | null
  }

  export type CartCountAggregateOutputType = {
    id: number
    buyerId: number
    createdAt: number
    updatedAt: number
    _all: number
  }


  export type CartMinAggregateInputType = {
    id?: true
    buyerId?: true
    createdAt?: true
    updatedAt?: true
  }

  export type CartMaxAggregateInputType = {
    id?: true
    buyerId?: true
    createdAt?: true
    updatedAt?: true
  }

  export type CartCountAggregateInputType = {
    id?: true
    buyerId?: true
    createdAt?: true
    updatedAt?: true
    _all?: true
  }

  export type CartAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which Cart to aggregate.
     */
    where?: CartWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Carts to fetch.
     */
    orderBy?: CartOrderByWithRelationInput | CartOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: CartWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Carts from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Carts.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned Carts
    **/
    _count?: true | CartCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: CartMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: CartMaxAggregateInputType
  }

  export type GetCartAggregateType<T extends CartAggregateArgs> = {
        [P in keyof T & keyof AggregateCart]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateCart[P]>
      : GetScalarType<T[P], AggregateCart[P]>
  }




  export type CartGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: CartWhereInput
    orderBy?: CartOrderByWithAggregationInput | CartOrderByWithAggregationInput[]
    by: CartScalarFieldEnum[] | CartScalarFieldEnum
    having?: CartScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: CartCountAggregateInputType | true
    _min?: CartMinAggregateInputType
    _max?: CartMaxAggregateInputType
  }

  export type CartGroupByOutputType = {
    id: string
    buyerId: string
    createdAt: Date
    updatedAt: Date
    _count: CartCountAggregateOutputType | null
    _min: CartMinAggregateOutputType | null
    _max: CartMaxAggregateOutputType | null
  }

  type GetCartGroupByPayload<T extends CartGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<CartGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof CartGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], CartGroupByOutputType[P]>
            : GetScalarType<T[P], CartGroupByOutputType[P]>
        }
      >
    >


  export type CartSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    buyerId?: boolean
    createdAt?: boolean
    updatedAt?: boolean
    items?: boolean | Cart$itemsArgs<ExtArgs>
    _count?: boolean | CartCountOutputTypeDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["cart"]>

  export type CartSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    buyerId?: boolean
    createdAt?: boolean
    updatedAt?: boolean
  }, ExtArgs["result"]["cart"]>

  export type CartSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    buyerId?: boolean
    createdAt?: boolean
    updatedAt?: boolean
  }, ExtArgs["result"]["cart"]>

  export type CartSelectScalar = {
    id?: boolean
    buyerId?: boolean
    createdAt?: boolean
    updatedAt?: boolean
  }

  export type CartOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"id" | "buyerId" | "createdAt" | "updatedAt", ExtArgs["result"]["cart"]>
  export type CartInclude<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    items?: boolean | Cart$itemsArgs<ExtArgs>
    _count?: boolean | CartCountOutputTypeDefaultArgs<ExtArgs>
  }
  export type CartIncludeCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {}
  export type CartIncludeUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {}

  export type $CartPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "Cart"
    objects: {
      items: Prisma.$CartItemPayload<ExtArgs>[]
    }
    scalars: $Extensions.GetPayloadResult<{
      id: string
      buyerId: string
      createdAt: Date
      updatedAt: Date
    }, ExtArgs["result"]["cart"]>
    composites: {}
  }

  type CartGetPayload<S extends boolean | null | undefined | CartDefaultArgs> = $Result.GetResult<Prisma.$CartPayload, S>

  type CartCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<CartFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: CartCountAggregateInputType | true
    }

  export interface CartDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['Cart'], meta: { name: 'Cart' } }
    /**
     * Find zero or one Cart that matches the filter.
     * @param {CartFindUniqueArgs} args - Arguments to find a Cart
     * @example
     * // Get one Cart
     * const cart = await prisma.cart.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends CartFindUniqueArgs>(args: SelectSubset<T, CartFindUniqueArgs<ExtArgs>>): Prisma__CartClient<$Result.GetResult<Prisma.$CartPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one Cart that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {CartFindUniqueOrThrowArgs} args - Arguments to find a Cart
     * @example
     * // Get one Cart
     * const cart = await prisma.cart.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends CartFindUniqueOrThrowArgs>(args: SelectSubset<T, CartFindUniqueOrThrowArgs<ExtArgs>>): Prisma__CartClient<$Result.GetResult<Prisma.$CartPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first Cart that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {CartFindFirstArgs} args - Arguments to find a Cart
     * @example
     * // Get one Cart
     * const cart = await prisma.cart.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends CartFindFirstArgs>(args?: SelectSubset<T, CartFindFirstArgs<ExtArgs>>): Prisma__CartClient<$Result.GetResult<Prisma.$CartPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first Cart that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {CartFindFirstOrThrowArgs} args - Arguments to find a Cart
     * @example
     * // Get one Cart
     * const cart = await prisma.cart.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends CartFindFirstOrThrowArgs>(args?: SelectSubset<T, CartFindFirstOrThrowArgs<ExtArgs>>): Prisma__CartClient<$Result.GetResult<Prisma.$CartPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more Carts that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {CartFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all Carts
     * const carts = await prisma.cart.findMany()
     * 
     * // Get first 10 Carts
     * const carts = await prisma.cart.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const cartWithIdOnly = await prisma.cart.findMany({ select: { id: true } })
     * 
     */
    findMany<T extends CartFindManyArgs>(args?: SelectSubset<T, CartFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$CartPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a Cart.
     * @param {CartCreateArgs} args - Arguments to create a Cart.
     * @example
     * // Create one Cart
     * const Cart = await prisma.cart.create({
     *   data: {
     *     // ... data to create a Cart
     *   }
     * })
     * 
     */
    create<T extends CartCreateArgs>(args: SelectSubset<T, CartCreateArgs<ExtArgs>>): Prisma__CartClient<$Result.GetResult<Prisma.$CartPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many Carts.
     * @param {CartCreateManyArgs} args - Arguments to create many Carts.
     * @example
     * // Create many Carts
     * const cart = await prisma.cart.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends CartCreateManyArgs>(args?: SelectSubset<T, CartCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many Carts and returns the data saved in the database.
     * @param {CartCreateManyAndReturnArgs} args - Arguments to create many Carts.
     * @example
     * // Create many Carts
     * const cart = await prisma.cart.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many Carts and only return the `id`
     * const cartWithIdOnly = await prisma.cart.createManyAndReturn({
     *   select: { id: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends CartCreateManyAndReturnArgs>(args?: SelectSubset<T, CartCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$CartPayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a Cart.
     * @param {CartDeleteArgs} args - Arguments to delete one Cart.
     * @example
     * // Delete one Cart
     * const Cart = await prisma.cart.delete({
     *   where: {
     *     // ... filter to delete one Cart
     *   }
     * })
     * 
     */
    delete<T extends CartDeleteArgs>(args: SelectSubset<T, CartDeleteArgs<ExtArgs>>): Prisma__CartClient<$Result.GetResult<Prisma.$CartPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one Cart.
     * @param {CartUpdateArgs} args - Arguments to update one Cart.
     * @example
     * // Update one Cart
     * const cart = await prisma.cart.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends CartUpdateArgs>(args: SelectSubset<T, CartUpdateArgs<ExtArgs>>): Prisma__CartClient<$Result.GetResult<Prisma.$CartPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more Carts.
     * @param {CartDeleteManyArgs} args - Arguments to filter Carts to delete.
     * @example
     * // Delete a few Carts
     * const { count } = await prisma.cart.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends CartDeleteManyArgs>(args?: SelectSubset<T, CartDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more Carts.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {CartUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many Carts
     * const cart = await prisma.cart.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends CartUpdateManyArgs>(args: SelectSubset<T, CartUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more Carts and returns the data updated in the database.
     * @param {CartUpdateManyAndReturnArgs} args - Arguments to update many Carts.
     * @example
     * // Update many Carts
     * const cart = await prisma.cart.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more Carts and only return the `id`
     * const cartWithIdOnly = await prisma.cart.updateManyAndReturn({
     *   select: { id: true },
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    updateManyAndReturn<T extends CartUpdateManyAndReturnArgs>(args: SelectSubset<T, CartUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$CartPayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one Cart.
     * @param {CartUpsertArgs} args - Arguments to update or create a Cart.
     * @example
     * // Update or create a Cart
     * const cart = await prisma.cart.upsert({
     *   create: {
     *     // ... data to create a Cart
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the Cart we want to update
     *   }
     * })
     */
    upsert<T extends CartUpsertArgs>(args: SelectSubset<T, CartUpsertArgs<ExtArgs>>): Prisma__CartClient<$Result.GetResult<Prisma.$CartPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of Carts.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {CartCountArgs} args - Arguments to filter Carts to count.
     * @example
     * // Count the number of Carts
     * const count = await prisma.cart.count({
     *   where: {
     *     // ... the filter for the Carts we want to count
     *   }
     * })
    **/
    count<T extends CartCountArgs>(
      args?: Subset<T, CartCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], CartCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a Cart.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {CartAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends CartAggregateArgs>(args: Subset<T, CartAggregateArgs>): Prisma.PrismaPromise<GetCartAggregateType<T>>

    /**
     * Group by Cart.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {CartGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends CartGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: CartGroupByArgs['orderBy'] }
        : { orderBy?: CartGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, CartGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetCartGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the Cart model
   */
  readonly fields: CartFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for Cart.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__CartClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    items<T extends Cart$itemsArgs<ExtArgs> = {}>(args?: Subset<T, Cart$itemsArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$CartItemPayload<ExtArgs>, T, "findMany", GlobalOmitOptions> | Null>
    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>
  }




  /**
   * Fields of the Cart model
   */
  interface CartFieldRefs {
    readonly id: FieldRef<"Cart", 'String'>
    readonly buyerId: FieldRef<"Cart", 'String'>
    readonly createdAt: FieldRef<"Cart", 'DateTime'>
    readonly updatedAt: FieldRef<"Cart", 'DateTime'>
  }
    

  // Custom InputTypes
  /**
   * Cart findUnique
   */
  export type CartFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Cart
     */
    select?: CartSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Cart
     */
    omit?: CartOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CartInclude<ExtArgs> | null
    /**
     * Filter, which Cart to fetch.
     */
    where: CartWhereUniqueInput
  }

  /**
   * Cart findUniqueOrThrow
   */
  export type CartFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Cart
     */
    select?: CartSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Cart
     */
    omit?: CartOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CartInclude<ExtArgs> | null
    /**
     * Filter, which Cart to fetch.
     */
    where: CartWhereUniqueInput
  }

  /**
   * Cart findFirst
   */
  export type CartFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Cart
     */
    select?: CartSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Cart
     */
    omit?: CartOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CartInclude<ExtArgs> | null
    /**
     * Filter, which Cart to fetch.
     */
    where?: CartWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Carts to fetch.
     */
    orderBy?: CartOrderByWithRelationInput | CartOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for Carts.
     */
    cursor?: CartWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Carts from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Carts.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of Carts.
     */
    distinct?: CartScalarFieldEnum | CartScalarFieldEnum[]
  }

  /**
   * Cart findFirstOrThrow
   */
  export type CartFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Cart
     */
    select?: CartSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Cart
     */
    omit?: CartOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CartInclude<ExtArgs> | null
    /**
     * Filter, which Cart to fetch.
     */
    where?: CartWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Carts to fetch.
     */
    orderBy?: CartOrderByWithRelationInput | CartOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for Carts.
     */
    cursor?: CartWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Carts from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Carts.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of Carts.
     */
    distinct?: CartScalarFieldEnum | CartScalarFieldEnum[]
  }

  /**
   * Cart findMany
   */
  export type CartFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Cart
     */
    select?: CartSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Cart
     */
    omit?: CartOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CartInclude<ExtArgs> | null
    /**
     * Filter, which Carts to fetch.
     */
    where?: CartWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Carts to fetch.
     */
    orderBy?: CartOrderByWithRelationInput | CartOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing Carts.
     */
    cursor?: CartWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Carts from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Carts.
     */
    skip?: number
    distinct?: CartScalarFieldEnum | CartScalarFieldEnum[]
  }

  /**
   * Cart create
   */
  export type CartCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Cart
     */
    select?: CartSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Cart
     */
    omit?: CartOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CartInclude<ExtArgs> | null
    /**
     * The data needed to create a Cart.
     */
    data: XOR<CartCreateInput, CartUncheckedCreateInput>
  }

  /**
   * Cart createMany
   */
  export type CartCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many Carts.
     */
    data: CartCreateManyInput | CartCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * Cart createManyAndReturn
   */
  export type CartCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Cart
     */
    select?: CartSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the Cart
     */
    omit?: CartOmit<ExtArgs> | null
    /**
     * The data used to create many Carts.
     */
    data: CartCreateManyInput | CartCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * Cart update
   */
  export type CartUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Cart
     */
    select?: CartSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Cart
     */
    omit?: CartOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CartInclude<ExtArgs> | null
    /**
     * The data needed to update a Cart.
     */
    data: XOR<CartUpdateInput, CartUncheckedUpdateInput>
    /**
     * Choose, which Cart to update.
     */
    where: CartWhereUniqueInput
  }

  /**
   * Cart updateMany
   */
  export type CartUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update Carts.
     */
    data: XOR<CartUpdateManyMutationInput, CartUncheckedUpdateManyInput>
    /**
     * Filter which Carts to update
     */
    where?: CartWhereInput
    /**
     * Limit how many Carts to update.
     */
    limit?: number
  }

  /**
   * Cart updateManyAndReturn
   */
  export type CartUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Cart
     */
    select?: CartSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the Cart
     */
    omit?: CartOmit<ExtArgs> | null
    /**
     * The data used to update Carts.
     */
    data: XOR<CartUpdateManyMutationInput, CartUncheckedUpdateManyInput>
    /**
     * Filter which Carts to update
     */
    where?: CartWhereInput
    /**
     * Limit how many Carts to update.
     */
    limit?: number
  }

  /**
   * Cart upsert
   */
  export type CartUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Cart
     */
    select?: CartSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Cart
     */
    omit?: CartOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CartInclude<ExtArgs> | null
    /**
     * The filter to search for the Cart to update in case it exists.
     */
    where: CartWhereUniqueInput
    /**
     * In case the Cart found by the `where` argument doesn't exist, create a new Cart with this data.
     */
    create: XOR<CartCreateInput, CartUncheckedCreateInput>
    /**
     * In case the Cart was found with the provided `where` argument, update it with this data.
     */
    update: XOR<CartUpdateInput, CartUncheckedUpdateInput>
  }

  /**
   * Cart delete
   */
  export type CartDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Cart
     */
    select?: CartSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Cart
     */
    omit?: CartOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CartInclude<ExtArgs> | null
    /**
     * Filter which Cart to delete.
     */
    where: CartWhereUniqueInput
  }

  /**
   * Cart deleteMany
   */
  export type CartDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which Carts to delete
     */
    where?: CartWhereInput
    /**
     * Limit how many Carts to delete.
     */
    limit?: number
  }

  /**
   * Cart.items
   */
  export type Cart$itemsArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the CartItem
     */
    select?: CartItemSelect<ExtArgs> | null
    /**
     * Omit specific fields from the CartItem
     */
    omit?: CartItemOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CartItemInclude<ExtArgs> | null
    where?: CartItemWhereInput
    orderBy?: CartItemOrderByWithRelationInput | CartItemOrderByWithRelationInput[]
    cursor?: CartItemWhereUniqueInput
    take?: number
    skip?: number
    distinct?: CartItemScalarFieldEnum | CartItemScalarFieldEnum[]
  }

  /**
   * Cart without action
   */
  export type CartDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Cart
     */
    select?: CartSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Cart
     */
    omit?: CartOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CartInclude<ExtArgs> | null
  }


  /**
   * Model CartItem
   */

  export type AggregateCartItem = {
    _count: CartItemCountAggregateOutputType | null
    _avg: CartItemAvgAggregateOutputType | null
    _sum: CartItemSumAggregateOutputType | null
    _min: CartItemMinAggregateOutputType | null
    _max: CartItemMaxAggregateOutputType | null
  }

  export type CartItemAvgAggregateOutputType = {
    quantity: number | null
    unitPrice: number | null
  }

  export type CartItemSumAggregateOutputType = {
    quantity: number | null
    unitPrice: number | null
  }

  export type CartItemMinAggregateOutputType = {
    id: string | null
    cartId: string | null
    announceId: string | null
    quantity: number | null
    unitPrice: number | null
    couponId: string | null
    createdAt: Date | null
    updatedAt: Date | null
  }

  export type CartItemMaxAggregateOutputType = {
    id: string | null
    cartId: string | null
    announceId: string | null
    quantity: number | null
    unitPrice: number | null
    couponId: string | null
    createdAt: Date | null
    updatedAt: Date | null
  }

  export type CartItemCountAggregateOutputType = {
    id: number
    cartId: number
    announceId: number
    quantity: number
    unitPrice: number
    couponId: number
    createdAt: number
    updatedAt: number
    _all: number
  }


  export type CartItemAvgAggregateInputType = {
    quantity?: true
    unitPrice?: true
  }

  export type CartItemSumAggregateInputType = {
    quantity?: true
    unitPrice?: true
  }

  export type CartItemMinAggregateInputType = {
    id?: true
    cartId?: true
    announceId?: true
    quantity?: true
    unitPrice?: true
    couponId?: true
    createdAt?: true
    updatedAt?: true
  }

  export type CartItemMaxAggregateInputType = {
    id?: true
    cartId?: true
    announceId?: true
    quantity?: true
    unitPrice?: true
    couponId?: true
    createdAt?: true
    updatedAt?: true
  }

  export type CartItemCountAggregateInputType = {
    id?: true
    cartId?: true
    announceId?: true
    quantity?: true
    unitPrice?: true
    couponId?: true
    createdAt?: true
    updatedAt?: true
    _all?: true
  }

  export type CartItemAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which CartItem to aggregate.
     */
    where?: CartItemWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of CartItems to fetch.
     */
    orderBy?: CartItemOrderByWithRelationInput | CartItemOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: CartItemWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` CartItems from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` CartItems.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned CartItems
    **/
    _count?: true | CartItemCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to average
    **/
    _avg?: CartItemAvgAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to sum
    **/
    _sum?: CartItemSumAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: CartItemMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: CartItemMaxAggregateInputType
  }

  export type GetCartItemAggregateType<T extends CartItemAggregateArgs> = {
        [P in keyof T & keyof AggregateCartItem]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateCartItem[P]>
      : GetScalarType<T[P], AggregateCartItem[P]>
  }




  export type CartItemGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: CartItemWhereInput
    orderBy?: CartItemOrderByWithAggregationInput | CartItemOrderByWithAggregationInput[]
    by: CartItemScalarFieldEnum[] | CartItemScalarFieldEnum
    having?: CartItemScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: CartItemCountAggregateInputType | true
    _avg?: CartItemAvgAggregateInputType
    _sum?: CartItemSumAggregateInputType
    _min?: CartItemMinAggregateInputType
    _max?: CartItemMaxAggregateInputType
  }

  export type CartItemGroupByOutputType = {
    id: string
    cartId: string
    announceId: string
    quantity: number
    unitPrice: number
    couponId: string | null
    createdAt: Date
    updatedAt: Date
    _count: CartItemCountAggregateOutputType | null
    _avg: CartItemAvgAggregateOutputType | null
    _sum: CartItemSumAggregateOutputType | null
    _min: CartItemMinAggregateOutputType | null
    _max: CartItemMaxAggregateOutputType | null
  }

  type GetCartItemGroupByPayload<T extends CartItemGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<CartItemGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof CartItemGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], CartItemGroupByOutputType[P]>
            : GetScalarType<T[P], CartItemGroupByOutputType[P]>
        }
      >
    >


  export type CartItemSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    cartId?: boolean
    announceId?: boolean
    quantity?: boolean
    unitPrice?: boolean
    couponId?: boolean
    createdAt?: boolean
    updatedAt?: boolean
    cart?: boolean | CartDefaultArgs<ExtArgs>
    coupon?: boolean | CartItem$couponArgs<ExtArgs>
  }, ExtArgs["result"]["cartItem"]>

  export type CartItemSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    cartId?: boolean
    announceId?: boolean
    quantity?: boolean
    unitPrice?: boolean
    couponId?: boolean
    createdAt?: boolean
    updatedAt?: boolean
    cart?: boolean | CartDefaultArgs<ExtArgs>
    coupon?: boolean | CartItem$couponArgs<ExtArgs>
  }, ExtArgs["result"]["cartItem"]>

  export type CartItemSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    cartId?: boolean
    announceId?: boolean
    quantity?: boolean
    unitPrice?: boolean
    couponId?: boolean
    createdAt?: boolean
    updatedAt?: boolean
    cart?: boolean | CartDefaultArgs<ExtArgs>
    coupon?: boolean | CartItem$couponArgs<ExtArgs>
  }, ExtArgs["result"]["cartItem"]>

  export type CartItemSelectScalar = {
    id?: boolean
    cartId?: boolean
    announceId?: boolean
    quantity?: boolean
    unitPrice?: boolean
    couponId?: boolean
    createdAt?: boolean
    updatedAt?: boolean
  }

  export type CartItemOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"id" | "cartId" | "announceId" | "quantity" | "unitPrice" | "couponId" | "createdAt" | "updatedAt", ExtArgs["result"]["cartItem"]>
  export type CartItemInclude<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    cart?: boolean | CartDefaultArgs<ExtArgs>
    coupon?: boolean | CartItem$couponArgs<ExtArgs>
  }
  export type CartItemIncludeCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    cart?: boolean | CartDefaultArgs<ExtArgs>
    coupon?: boolean | CartItem$couponArgs<ExtArgs>
  }
  export type CartItemIncludeUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    cart?: boolean | CartDefaultArgs<ExtArgs>
    coupon?: boolean | CartItem$couponArgs<ExtArgs>
  }

  export type $CartItemPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "CartItem"
    objects: {
      cart: Prisma.$CartPayload<ExtArgs>
      coupon: Prisma.$NegotiationCouponPayload<ExtArgs> | null
    }
    scalars: $Extensions.GetPayloadResult<{
      id: string
      cartId: string
      announceId: string
      quantity: number
      unitPrice: number
      couponId: string | null
      createdAt: Date
      updatedAt: Date
    }, ExtArgs["result"]["cartItem"]>
    composites: {}
  }

  type CartItemGetPayload<S extends boolean | null | undefined | CartItemDefaultArgs> = $Result.GetResult<Prisma.$CartItemPayload, S>

  type CartItemCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<CartItemFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: CartItemCountAggregateInputType | true
    }

  export interface CartItemDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['CartItem'], meta: { name: 'CartItem' } }
    /**
     * Find zero or one CartItem that matches the filter.
     * @param {CartItemFindUniqueArgs} args - Arguments to find a CartItem
     * @example
     * // Get one CartItem
     * const cartItem = await prisma.cartItem.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends CartItemFindUniqueArgs>(args: SelectSubset<T, CartItemFindUniqueArgs<ExtArgs>>): Prisma__CartItemClient<$Result.GetResult<Prisma.$CartItemPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one CartItem that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {CartItemFindUniqueOrThrowArgs} args - Arguments to find a CartItem
     * @example
     * // Get one CartItem
     * const cartItem = await prisma.cartItem.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends CartItemFindUniqueOrThrowArgs>(args: SelectSubset<T, CartItemFindUniqueOrThrowArgs<ExtArgs>>): Prisma__CartItemClient<$Result.GetResult<Prisma.$CartItemPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first CartItem that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {CartItemFindFirstArgs} args - Arguments to find a CartItem
     * @example
     * // Get one CartItem
     * const cartItem = await prisma.cartItem.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends CartItemFindFirstArgs>(args?: SelectSubset<T, CartItemFindFirstArgs<ExtArgs>>): Prisma__CartItemClient<$Result.GetResult<Prisma.$CartItemPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first CartItem that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {CartItemFindFirstOrThrowArgs} args - Arguments to find a CartItem
     * @example
     * // Get one CartItem
     * const cartItem = await prisma.cartItem.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends CartItemFindFirstOrThrowArgs>(args?: SelectSubset<T, CartItemFindFirstOrThrowArgs<ExtArgs>>): Prisma__CartItemClient<$Result.GetResult<Prisma.$CartItemPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more CartItems that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {CartItemFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all CartItems
     * const cartItems = await prisma.cartItem.findMany()
     * 
     * // Get first 10 CartItems
     * const cartItems = await prisma.cartItem.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const cartItemWithIdOnly = await prisma.cartItem.findMany({ select: { id: true } })
     * 
     */
    findMany<T extends CartItemFindManyArgs>(args?: SelectSubset<T, CartItemFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$CartItemPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a CartItem.
     * @param {CartItemCreateArgs} args - Arguments to create a CartItem.
     * @example
     * // Create one CartItem
     * const CartItem = await prisma.cartItem.create({
     *   data: {
     *     // ... data to create a CartItem
     *   }
     * })
     * 
     */
    create<T extends CartItemCreateArgs>(args: SelectSubset<T, CartItemCreateArgs<ExtArgs>>): Prisma__CartItemClient<$Result.GetResult<Prisma.$CartItemPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many CartItems.
     * @param {CartItemCreateManyArgs} args - Arguments to create many CartItems.
     * @example
     * // Create many CartItems
     * const cartItem = await prisma.cartItem.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends CartItemCreateManyArgs>(args?: SelectSubset<T, CartItemCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many CartItems and returns the data saved in the database.
     * @param {CartItemCreateManyAndReturnArgs} args - Arguments to create many CartItems.
     * @example
     * // Create many CartItems
     * const cartItem = await prisma.cartItem.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many CartItems and only return the `id`
     * const cartItemWithIdOnly = await prisma.cartItem.createManyAndReturn({
     *   select: { id: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends CartItemCreateManyAndReturnArgs>(args?: SelectSubset<T, CartItemCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$CartItemPayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a CartItem.
     * @param {CartItemDeleteArgs} args - Arguments to delete one CartItem.
     * @example
     * // Delete one CartItem
     * const CartItem = await prisma.cartItem.delete({
     *   where: {
     *     // ... filter to delete one CartItem
     *   }
     * })
     * 
     */
    delete<T extends CartItemDeleteArgs>(args: SelectSubset<T, CartItemDeleteArgs<ExtArgs>>): Prisma__CartItemClient<$Result.GetResult<Prisma.$CartItemPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one CartItem.
     * @param {CartItemUpdateArgs} args - Arguments to update one CartItem.
     * @example
     * // Update one CartItem
     * const cartItem = await prisma.cartItem.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends CartItemUpdateArgs>(args: SelectSubset<T, CartItemUpdateArgs<ExtArgs>>): Prisma__CartItemClient<$Result.GetResult<Prisma.$CartItemPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more CartItems.
     * @param {CartItemDeleteManyArgs} args - Arguments to filter CartItems to delete.
     * @example
     * // Delete a few CartItems
     * const { count } = await prisma.cartItem.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends CartItemDeleteManyArgs>(args?: SelectSubset<T, CartItemDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more CartItems.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {CartItemUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many CartItems
     * const cartItem = await prisma.cartItem.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends CartItemUpdateManyArgs>(args: SelectSubset<T, CartItemUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more CartItems and returns the data updated in the database.
     * @param {CartItemUpdateManyAndReturnArgs} args - Arguments to update many CartItems.
     * @example
     * // Update many CartItems
     * const cartItem = await prisma.cartItem.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more CartItems and only return the `id`
     * const cartItemWithIdOnly = await prisma.cartItem.updateManyAndReturn({
     *   select: { id: true },
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    updateManyAndReturn<T extends CartItemUpdateManyAndReturnArgs>(args: SelectSubset<T, CartItemUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$CartItemPayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one CartItem.
     * @param {CartItemUpsertArgs} args - Arguments to update or create a CartItem.
     * @example
     * // Update or create a CartItem
     * const cartItem = await prisma.cartItem.upsert({
     *   create: {
     *     // ... data to create a CartItem
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the CartItem we want to update
     *   }
     * })
     */
    upsert<T extends CartItemUpsertArgs>(args: SelectSubset<T, CartItemUpsertArgs<ExtArgs>>): Prisma__CartItemClient<$Result.GetResult<Prisma.$CartItemPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of CartItems.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {CartItemCountArgs} args - Arguments to filter CartItems to count.
     * @example
     * // Count the number of CartItems
     * const count = await prisma.cartItem.count({
     *   where: {
     *     // ... the filter for the CartItems we want to count
     *   }
     * })
    **/
    count<T extends CartItemCountArgs>(
      args?: Subset<T, CartItemCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], CartItemCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a CartItem.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {CartItemAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends CartItemAggregateArgs>(args: Subset<T, CartItemAggregateArgs>): Prisma.PrismaPromise<GetCartItemAggregateType<T>>

    /**
     * Group by CartItem.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {CartItemGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends CartItemGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: CartItemGroupByArgs['orderBy'] }
        : { orderBy?: CartItemGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, CartItemGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetCartItemGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the CartItem model
   */
  readonly fields: CartItemFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for CartItem.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__CartItemClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    cart<T extends CartDefaultArgs<ExtArgs> = {}>(args?: Subset<T, CartDefaultArgs<ExtArgs>>): Prisma__CartClient<$Result.GetResult<Prisma.$CartPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | Null, Null, ExtArgs, GlobalOmitOptions>
    coupon<T extends CartItem$couponArgs<ExtArgs> = {}>(args?: Subset<T, CartItem$couponArgs<ExtArgs>>): Prisma__NegotiationCouponClient<$Result.GetResult<Prisma.$NegotiationCouponPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>
    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>
  }




  /**
   * Fields of the CartItem model
   */
  interface CartItemFieldRefs {
    readonly id: FieldRef<"CartItem", 'String'>
    readonly cartId: FieldRef<"CartItem", 'String'>
    readonly announceId: FieldRef<"CartItem", 'String'>
    readonly quantity: FieldRef<"CartItem", 'Int'>
    readonly unitPrice: FieldRef<"CartItem", 'Int'>
    readonly couponId: FieldRef<"CartItem", 'String'>
    readonly createdAt: FieldRef<"CartItem", 'DateTime'>
    readonly updatedAt: FieldRef<"CartItem", 'DateTime'>
  }
    

  // Custom InputTypes
  /**
   * CartItem findUnique
   */
  export type CartItemFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the CartItem
     */
    select?: CartItemSelect<ExtArgs> | null
    /**
     * Omit specific fields from the CartItem
     */
    omit?: CartItemOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CartItemInclude<ExtArgs> | null
    /**
     * Filter, which CartItem to fetch.
     */
    where: CartItemWhereUniqueInput
  }

  /**
   * CartItem findUniqueOrThrow
   */
  export type CartItemFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the CartItem
     */
    select?: CartItemSelect<ExtArgs> | null
    /**
     * Omit specific fields from the CartItem
     */
    omit?: CartItemOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CartItemInclude<ExtArgs> | null
    /**
     * Filter, which CartItem to fetch.
     */
    where: CartItemWhereUniqueInput
  }

  /**
   * CartItem findFirst
   */
  export type CartItemFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the CartItem
     */
    select?: CartItemSelect<ExtArgs> | null
    /**
     * Omit specific fields from the CartItem
     */
    omit?: CartItemOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CartItemInclude<ExtArgs> | null
    /**
     * Filter, which CartItem to fetch.
     */
    where?: CartItemWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of CartItems to fetch.
     */
    orderBy?: CartItemOrderByWithRelationInput | CartItemOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for CartItems.
     */
    cursor?: CartItemWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` CartItems from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` CartItems.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of CartItems.
     */
    distinct?: CartItemScalarFieldEnum | CartItemScalarFieldEnum[]
  }

  /**
   * CartItem findFirstOrThrow
   */
  export type CartItemFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the CartItem
     */
    select?: CartItemSelect<ExtArgs> | null
    /**
     * Omit specific fields from the CartItem
     */
    omit?: CartItemOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CartItemInclude<ExtArgs> | null
    /**
     * Filter, which CartItem to fetch.
     */
    where?: CartItemWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of CartItems to fetch.
     */
    orderBy?: CartItemOrderByWithRelationInput | CartItemOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for CartItems.
     */
    cursor?: CartItemWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` CartItems from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` CartItems.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of CartItems.
     */
    distinct?: CartItemScalarFieldEnum | CartItemScalarFieldEnum[]
  }

  /**
   * CartItem findMany
   */
  export type CartItemFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the CartItem
     */
    select?: CartItemSelect<ExtArgs> | null
    /**
     * Omit specific fields from the CartItem
     */
    omit?: CartItemOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CartItemInclude<ExtArgs> | null
    /**
     * Filter, which CartItems to fetch.
     */
    where?: CartItemWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of CartItems to fetch.
     */
    orderBy?: CartItemOrderByWithRelationInput | CartItemOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing CartItems.
     */
    cursor?: CartItemWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` CartItems from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` CartItems.
     */
    skip?: number
    distinct?: CartItemScalarFieldEnum | CartItemScalarFieldEnum[]
  }

  /**
   * CartItem create
   */
  export type CartItemCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the CartItem
     */
    select?: CartItemSelect<ExtArgs> | null
    /**
     * Omit specific fields from the CartItem
     */
    omit?: CartItemOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CartItemInclude<ExtArgs> | null
    /**
     * The data needed to create a CartItem.
     */
    data: XOR<CartItemCreateInput, CartItemUncheckedCreateInput>
  }

  /**
   * CartItem createMany
   */
  export type CartItemCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many CartItems.
     */
    data: CartItemCreateManyInput | CartItemCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * CartItem createManyAndReturn
   */
  export type CartItemCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the CartItem
     */
    select?: CartItemSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the CartItem
     */
    omit?: CartItemOmit<ExtArgs> | null
    /**
     * The data used to create many CartItems.
     */
    data: CartItemCreateManyInput | CartItemCreateManyInput[]
    skipDuplicates?: boolean
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CartItemIncludeCreateManyAndReturn<ExtArgs> | null
  }

  /**
   * CartItem update
   */
  export type CartItemUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the CartItem
     */
    select?: CartItemSelect<ExtArgs> | null
    /**
     * Omit specific fields from the CartItem
     */
    omit?: CartItemOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CartItemInclude<ExtArgs> | null
    /**
     * The data needed to update a CartItem.
     */
    data: XOR<CartItemUpdateInput, CartItemUncheckedUpdateInput>
    /**
     * Choose, which CartItem to update.
     */
    where: CartItemWhereUniqueInput
  }

  /**
   * CartItem updateMany
   */
  export type CartItemUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update CartItems.
     */
    data: XOR<CartItemUpdateManyMutationInput, CartItemUncheckedUpdateManyInput>
    /**
     * Filter which CartItems to update
     */
    where?: CartItemWhereInput
    /**
     * Limit how many CartItems to update.
     */
    limit?: number
  }

  /**
   * CartItem updateManyAndReturn
   */
  export type CartItemUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the CartItem
     */
    select?: CartItemSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the CartItem
     */
    omit?: CartItemOmit<ExtArgs> | null
    /**
     * The data used to update CartItems.
     */
    data: XOR<CartItemUpdateManyMutationInput, CartItemUncheckedUpdateManyInput>
    /**
     * Filter which CartItems to update
     */
    where?: CartItemWhereInput
    /**
     * Limit how many CartItems to update.
     */
    limit?: number
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CartItemIncludeUpdateManyAndReturn<ExtArgs> | null
  }

  /**
   * CartItem upsert
   */
  export type CartItemUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the CartItem
     */
    select?: CartItemSelect<ExtArgs> | null
    /**
     * Omit specific fields from the CartItem
     */
    omit?: CartItemOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CartItemInclude<ExtArgs> | null
    /**
     * The filter to search for the CartItem to update in case it exists.
     */
    where: CartItemWhereUniqueInput
    /**
     * In case the CartItem found by the `where` argument doesn't exist, create a new CartItem with this data.
     */
    create: XOR<CartItemCreateInput, CartItemUncheckedCreateInput>
    /**
     * In case the CartItem was found with the provided `where` argument, update it with this data.
     */
    update: XOR<CartItemUpdateInput, CartItemUncheckedUpdateInput>
  }

  /**
   * CartItem delete
   */
  export type CartItemDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the CartItem
     */
    select?: CartItemSelect<ExtArgs> | null
    /**
     * Omit specific fields from the CartItem
     */
    omit?: CartItemOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CartItemInclude<ExtArgs> | null
    /**
     * Filter which CartItem to delete.
     */
    where: CartItemWhereUniqueInput
  }

  /**
   * CartItem deleteMany
   */
  export type CartItemDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which CartItems to delete
     */
    where?: CartItemWhereInput
    /**
     * Limit how many CartItems to delete.
     */
    limit?: number
  }

  /**
   * CartItem.coupon
   */
  export type CartItem$couponArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the NegotiationCoupon
     */
    select?: NegotiationCouponSelect<ExtArgs> | null
    /**
     * Omit specific fields from the NegotiationCoupon
     */
    omit?: NegotiationCouponOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: NegotiationCouponInclude<ExtArgs> | null
    where?: NegotiationCouponWhereInput
  }

  /**
   * CartItem without action
   */
  export type CartItemDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the CartItem
     */
    select?: CartItemSelect<ExtArgs> | null
    /**
     * Omit specific fields from the CartItem
     */
    omit?: CartItemOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CartItemInclude<ExtArgs> | null
  }


  /**
   * Model Conversation
   */

  export type AggregateConversation = {
    _count: ConversationCountAggregateOutputType | null
    _min: ConversationMinAggregateOutputType | null
    _max: ConversationMaxAggregateOutputType | null
  }

  export type ConversationMinAggregateOutputType = {
    id: string | null
    buyerId: string | null
    sellerId: string | null
    archivedByBuyer: boolean | null
    archivedBySeller: boolean | null
    archivedAt: Date | null
    createdAt: Date | null
    updatedAt: Date | null
  }

  export type ConversationMaxAggregateOutputType = {
    id: string | null
    buyerId: string | null
    sellerId: string | null
    archivedByBuyer: boolean | null
    archivedBySeller: boolean | null
    archivedAt: Date | null
    createdAt: Date | null
    updatedAt: Date | null
  }

  export type ConversationCountAggregateOutputType = {
    id: number
    buyerId: number
    sellerId: number
    archivedByBuyer: number
    archivedBySeller: number
    archivedAt: number
    createdAt: number
    updatedAt: number
    _all: number
  }


  export type ConversationMinAggregateInputType = {
    id?: true
    buyerId?: true
    sellerId?: true
    archivedByBuyer?: true
    archivedBySeller?: true
    archivedAt?: true
    createdAt?: true
    updatedAt?: true
  }

  export type ConversationMaxAggregateInputType = {
    id?: true
    buyerId?: true
    sellerId?: true
    archivedByBuyer?: true
    archivedBySeller?: true
    archivedAt?: true
    createdAt?: true
    updatedAt?: true
  }

  export type ConversationCountAggregateInputType = {
    id?: true
    buyerId?: true
    sellerId?: true
    archivedByBuyer?: true
    archivedBySeller?: true
    archivedAt?: true
    createdAt?: true
    updatedAt?: true
    _all?: true
  }

  export type ConversationAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which Conversation to aggregate.
     */
    where?: ConversationWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Conversations to fetch.
     */
    orderBy?: ConversationOrderByWithRelationInput | ConversationOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: ConversationWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Conversations from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Conversations.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned Conversations
    **/
    _count?: true | ConversationCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: ConversationMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: ConversationMaxAggregateInputType
  }

  export type GetConversationAggregateType<T extends ConversationAggregateArgs> = {
        [P in keyof T & keyof AggregateConversation]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateConversation[P]>
      : GetScalarType<T[P], AggregateConversation[P]>
  }




  export type ConversationGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: ConversationWhereInput
    orderBy?: ConversationOrderByWithAggregationInput | ConversationOrderByWithAggregationInput[]
    by: ConversationScalarFieldEnum[] | ConversationScalarFieldEnum
    having?: ConversationScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: ConversationCountAggregateInputType | true
    _min?: ConversationMinAggregateInputType
    _max?: ConversationMaxAggregateInputType
  }

  export type ConversationGroupByOutputType = {
    id: string
    buyerId: string
    sellerId: string
    archivedByBuyer: boolean
    archivedBySeller: boolean
    archivedAt: Date | null
    createdAt: Date
    updatedAt: Date
    _count: ConversationCountAggregateOutputType | null
    _min: ConversationMinAggregateOutputType | null
    _max: ConversationMaxAggregateOutputType | null
  }

  type GetConversationGroupByPayload<T extends ConversationGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<ConversationGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof ConversationGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], ConversationGroupByOutputType[P]>
            : GetScalarType<T[P], ConversationGroupByOutputType[P]>
        }
      >
    >


  export type ConversationSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    buyerId?: boolean
    sellerId?: boolean
    archivedByBuyer?: boolean
    archivedBySeller?: boolean
    archivedAt?: boolean
    createdAt?: boolean
    updatedAt?: boolean
    messages?: boolean | Conversation$messagesArgs<ExtArgs>
    negotiations?: boolean | Conversation$negotiationsArgs<ExtArgs>
    _count?: boolean | ConversationCountOutputTypeDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["conversation"]>

  export type ConversationSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    buyerId?: boolean
    sellerId?: boolean
    archivedByBuyer?: boolean
    archivedBySeller?: boolean
    archivedAt?: boolean
    createdAt?: boolean
    updatedAt?: boolean
  }, ExtArgs["result"]["conversation"]>

  export type ConversationSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    buyerId?: boolean
    sellerId?: boolean
    archivedByBuyer?: boolean
    archivedBySeller?: boolean
    archivedAt?: boolean
    createdAt?: boolean
    updatedAt?: boolean
  }, ExtArgs["result"]["conversation"]>

  export type ConversationSelectScalar = {
    id?: boolean
    buyerId?: boolean
    sellerId?: boolean
    archivedByBuyer?: boolean
    archivedBySeller?: boolean
    archivedAt?: boolean
    createdAt?: boolean
    updatedAt?: boolean
  }

  export type ConversationOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"id" | "buyerId" | "sellerId" | "archivedByBuyer" | "archivedBySeller" | "archivedAt" | "createdAt" | "updatedAt", ExtArgs["result"]["conversation"]>
  export type ConversationInclude<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    messages?: boolean | Conversation$messagesArgs<ExtArgs>
    negotiations?: boolean | Conversation$negotiationsArgs<ExtArgs>
    _count?: boolean | ConversationCountOutputTypeDefaultArgs<ExtArgs>
  }
  export type ConversationIncludeCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {}
  export type ConversationIncludeUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {}

  export type $ConversationPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "Conversation"
    objects: {
      messages: Prisma.$MessagePayload<ExtArgs>[]
      negotiations: Prisma.$NegotiationPayload<ExtArgs>[]
    }
    scalars: $Extensions.GetPayloadResult<{
      id: string
      buyerId: string
      sellerId: string
      archivedByBuyer: boolean
      archivedBySeller: boolean
      archivedAt: Date | null
      createdAt: Date
      updatedAt: Date
    }, ExtArgs["result"]["conversation"]>
    composites: {}
  }

  type ConversationGetPayload<S extends boolean | null | undefined | ConversationDefaultArgs> = $Result.GetResult<Prisma.$ConversationPayload, S>

  type ConversationCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<ConversationFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: ConversationCountAggregateInputType | true
    }

  export interface ConversationDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['Conversation'], meta: { name: 'Conversation' } }
    /**
     * Find zero or one Conversation that matches the filter.
     * @param {ConversationFindUniqueArgs} args - Arguments to find a Conversation
     * @example
     * // Get one Conversation
     * const conversation = await prisma.conversation.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends ConversationFindUniqueArgs>(args: SelectSubset<T, ConversationFindUniqueArgs<ExtArgs>>): Prisma__ConversationClient<$Result.GetResult<Prisma.$ConversationPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one Conversation that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {ConversationFindUniqueOrThrowArgs} args - Arguments to find a Conversation
     * @example
     * // Get one Conversation
     * const conversation = await prisma.conversation.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends ConversationFindUniqueOrThrowArgs>(args: SelectSubset<T, ConversationFindUniqueOrThrowArgs<ExtArgs>>): Prisma__ConversationClient<$Result.GetResult<Prisma.$ConversationPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first Conversation that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ConversationFindFirstArgs} args - Arguments to find a Conversation
     * @example
     * // Get one Conversation
     * const conversation = await prisma.conversation.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends ConversationFindFirstArgs>(args?: SelectSubset<T, ConversationFindFirstArgs<ExtArgs>>): Prisma__ConversationClient<$Result.GetResult<Prisma.$ConversationPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first Conversation that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ConversationFindFirstOrThrowArgs} args - Arguments to find a Conversation
     * @example
     * // Get one Conversation
     * const conversation = await prisma.conversation.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends ConversationFindFirstOrThrowArgs>(args?: SelectSubset<T, ConversationFindFirstOrThrowArgs<ExtArgs>>): Prisma__ConversationClient<$Result.GetResult<Prisma.$ConversationPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more Conversations that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ConversationFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all Conversations
     * const conversations = await prisma.conversation.findMany()
     * 
     * // Get first 10 Conversations
     * const conversations = await prisma.conversation.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const conversationWithIdOnly = await prisma.conversation.findMany({ select: { id: true } })
     * 
     */
    findMany<T extends ConversationFindManyArgs>(args?: SelectSubset<T, ConversationFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$ConversationPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a Conversation.
     * @param {ConversationCreateArgs} args - Arguments to create a Conversation.
     * @example
     * // Create one Conversation
     * const Conversation = await prisma.conversation.create({
     *   data: {
     *     // ... data to create a Conversation
     *   }
     * })
     * 
     */
    create<T extends ConversationCreateArgs>(args: SelectSubset<T, ConversationCreateArgs<ExtArgs>>): Prisma__ConversationClient<$Result.GetResult<Prisma.$ConversationPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many Conversations.
     * @param {ConversationCreateManyArgs} args - Arguments to create many Conversations.
     * @example
     * // Create many Conversations
     * const conversation = await prisma.conversation.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends ConversationCreateManyArgs>(args?: SelectSubset<T, ConversationCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many Conversations and returns the data saved in the database.
     * @param {ConversationCreateManyAndReturnArgs} args - Arguments to create many Conversations.
     * @example
     * // Create many Conversations
     * const conversation = await prisma.conversation.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many Conversations and only return the `id`
     * const conversationWithIdOnly = await prisma.conversation.createManyAndReturn({
     *   select: { id: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends ConversationCreateManyAndReturnArgs>(args?: SelectSubset<T, ConversationCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$ConversationPayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a Conversation.
     * @param {ConversationDeleteArgs} args - Arguments to delete one Conversation.
     * @example
     * // Delete one Conversation
     * const Conversation = await prisma.conversation.delete({
     *   where: {
     *     // ... filter to delete one Conversation
     *   }
     * })
     * 
     */
    delete<T extends ConversationDeleteArgs>(args: SelectSubset<T, ConversationDeleteArgs<ExtArgs>>): Prisma__ConversationClient<$Result.GetResult<Prisma.$ConversationPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one Conversation.
     * @param {ConversationUpdateArgs} args - Arguments to update one Conversation.
     * @example
     * // Update one Conversation
     * const conversation = await prisma.conversation.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends ConversationUpdateArgs>(args: SelectSubset<T, ConversationUpdateArgs<ExtArgs>>): Prisma__ConversationClient<$Result.GetResult<Prisma.$ConversationPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more Conversations.
     * @param {ConversationDeleteManyArgs} args - Arguments to filter Conversations to delete.
     * @example
     * // Delete a few Conversations
     * const { count } = await prisma.conversation.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends ConversationDeleteManyArgs>(args?: SelectSubset<T, ConversationDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more Conversations.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ConversationUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many Conversations
     * const conversation = await prisma.conversation.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends ConversationUpdateManyArgs>(args: SelectSubset<T, ConversationUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more Conversations and returns the data updated in the database.
     * @param {ConversationUpdateManyAndReturnArgs} args - Arguments to update many Conversations.
     * @example
     * // Update many Conversations
     * const conversation = await prisma.conversation.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more Conversations and only return the `id`
     * const conversationWithIdOnly = await prisma.conversation.updateManyAndReturn({
     *   select: { id: true },
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    updateManyAndReturn<T extends ConversationUpdateManyAndReturnArgs>(args: SelectSubset<T, ConversationUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$ConversationPayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one Conversation.
     * @param {ConversationUpsertArgs} args - Arguments to update or create a Conversation.
     * @example
     * // Update or create a Conversation
     * const conversation = await prisma.conversation.upsert({
     *   create: {
     *     // ... data to create a Conversation
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the Conversation we want to update
     *   }
     * })
     */
    upsert<T extends ConversationUpsertArgs>(args: SelectSubset<T, ConversationUpsertArgs<ExtArgs>>): Prisma__ConversationClient<$Result.GetResult<Prisma.$ConversationPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of Conversations.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ConversationCountArgs} args - Arguments to filter Conversations to count.
     * @example
     * // Count the number of Conversations
     * const count = await prisma.conversation.count({
     *   where: {
     *     // ... the filter for the Conversations we want to count
     *   }
     * })
    **/
    count<T extends ConversationCountArgs>(
      args?: Subset<T, ConversationCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], ConversationCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a Conversation.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ConversationAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends ConversationAggregateArgs>(args: Subset<T, ConversationAggregateArgs>): Prisma.PrismaPromise<GetConversationAggregateType<T>>

    /**
     * Group by Conversation.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ConversationGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends ConversationGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: ConversationGroupByArgs['orderBy'] }
        : { orderBy?: ConversationGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, ConversationGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetConversationGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the Conversation model
   */
  readonly fields: ConversationFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for Conversation.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__ConversationClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    messages<T extends Conversation$messagesArgs<ExtArgs> = {}>(args?: Subset<T, Conversation$messagesArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$MessagePayload<ExtArgs>, T, "findMany", GlobalOmitOptions> | Null>
    negotiations<T extends Conversation$negotiationsArgs<ExtArgs> = {}>(args?: Subset<T, Conversation$negotiationsArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$NegotiationPayload<ExtArgs>, T, "findMany", GlobalOmitOptions> | Null>
    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>
  }




  /**
   * Fields of the Conversation model
   */
  interface ConversationFieldRefs {
    readonly id: FieldRef<"Conversation", 'String'>
    readonly buyerId: FieldRef<"Conversation", 'String'>
    readonly sellerId: FieldRef<"Conversation", 'String'>
    readonly archivedByBuyer: FieldRef<"Conversation", 'Boolean'>
    readonly archivedBySeller: FieldRef<"Conversation", 'Boolean'>
    readonly archivedAt: FieldRef<"Conversation", 'DateTime'>
    readonly createdAt: FieldRef<"Conversation", 'DateTime'>
    readonly updatedAt: FieldRef<"Conversation", 'DateTime'>
  }
    

  // Custom InputTypes
  /**
   * Conversation findUnique
   */
  export type ConversationFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Conversation
     */
    select?: ConversationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Conversation
     */
    omit?: ConversationOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ConversationInclude<ExtArgs> | null
    /**
     * Filter, which Conversation to fetch.
     */
    where: ConversationWhereUniqueInput
  }

  /**
   * Conversation findUniqueOrThrow
   */
  export type ConversationFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Conversation
     */
    select?: ConversationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Conversation
     */
    omit?: ConversationOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ConversationInclude<ExtArgs> | null
    /**
     * Filter, which Conversation to fetch.
     */
    where: ConversationWhereUniqueInput
  }

  /**
   * Conversation findFirst
   */
  export type ConversationFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Conversation
     */
    select?: ConversationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Conversation
     */
    omit?: ConversationOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ConversationInclude<ExtArgs> | null
    /**
     * Filter, which Conversation to fetch.
     */
    where?: ConversationWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Conversations to fetch.
     */
    orderBy?: ConversationOrderByWithRelationInput | ConversationOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for Conversations.
     */
    cursor?: ConversationWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Conversations from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Conversations.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of Conversations.
     */
    distinct?: ConversationScalarFieldEnum | ConversationScalarFieldEnum[]
  }

  /**
   * Conversation findFirstOrThrow
   */
  export type ConversationFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Conversation
     */
    select?: ConversationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Conversation
     */
    omit?: ConversationOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ConversationInclude<ExtArgs> | null
    /**
     * Filter, which Conversation to fetch.
     */
    where?: ConversationWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Conversations to fetch.
     */
    orderBy?: ConversationOrderByWithRelationInput | ConversationOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for Conversations.
     */
    cursor?: ConversationWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Conversations from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Conversations.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of Conversations.
     */
    distinct?: ConversationScalarFieldEnum | ConversationScalarFieldEnum[]
  }

  /**
   * Conversation findMany
   */
  export type ConversationFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Conversation
     */
    select?: ConversationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Conversation
     */
    omit?: ConversationOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ConversationInclude<ExtArgs> | null
    /**
     * Filter, which Conversations to fetch.
     */
    where?: ConversationWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Conversations to fetch.
     */
    orderBy?: ConversationOrderByWithRelationInput | ConversationOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing Conversations.
     */
    cursor?: ConversationWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Conversations from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Conversations.
     */
    skip?: number
    distinct?: ConversationScalarFieldEnum | ConversationScalarFieldEnum[]
  }

  /**
   * Conversation create
   */
  export type ConversationCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Conversation
     */
    select?: ConversationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Conversation
     */
    omit?: ConversationOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ConversationInclude<ExtArgs> | null
    /**
     * The data needed to create a Conversation.
     */
    data: XOR<ConversationCreateInput, ConversationUncheckedCreateInput>
  }

  /**
   * Conversation createMany
   */
  export type ConversationCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many Conversations.
     */
    data: ConversationCreateManyInput | ConversationCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * Conversation createManyAndReturn
   */
  export type ConversationCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Conversation
     */
    select?: ConversationSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the Conversation
     */
    omit?: ConversationOmit<ExtArgs> | null
    /**
     * The data used to create many Conversations.
     */
    data: ConversationCreateManyInput | ConversationCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * Conversation update
   */
  export type ConversationUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Conversation
     */
    select?: ConversationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Conversation
     */
    omit?: ConversationOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ConversationInclude<ExtArgs> | null
    /**
     * The data needed to update a Conversation.
     */
    data: XOR<ConversationUpdateInput, ConversationUncheckedUpdateInput>
    /**
     * Choose, which Conversation to update.
     */
    where: ConversationWhereUniqueInput
  }

  /**
   * Conversation updateMany
   */
  export type ConversationUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update Conversations.
     */
    data: XOR<ConversationUpdateManyMutationInput, ConversationUncheckedUpdateManyInput>
    /**
     * Filter which Conversations to update
     */
    where?: ConversationWhereInput
    /**
     * Limit how many Conversations to update.
     */
    limit?: number
  }

  /**
   * Conversation updateManyAndReturn
   */
  export type ConversationUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Conversation
     */
    select?: ConversationSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the Conversation
     */
    omit?: ConversationOmit<ExtArgs> | null
    /**
     * The data used to update Conversations.
     */
    data: XOR<ConversationUpdateManyMutationInput, ConversationUncheckedUpdateManyInput>
    /**
     * Filter which Conversations to update
     */
    where?: ConversationWhereInput
    /**
     * Limit how many Conversations to update.
     */
    limit?: number
  }

  /**
   * Conversation upsert
   */
  export type ConversationUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Conversation
     */
    select?: ConversationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Conversation
     */
    omit?: ConversationOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ConversationInclude<ExtArgs> | null
    /**
     * The filter to search for the Conversation to update in case it exists.
     */
    where: ConversationWhereUniqueInput
    /**
     * In case the Conversation found by the `where` argument doesn't exist, create a new Conversation with this data.
     */
    create: XOR<ConversationCreateInput, ConversationUncheckedCreateInput>
    /**
     * In case the Conversation was found with the provided `where` argument, update it with this data.
     */
    update: XOR<ConversationUpdateInput, ConversationUncheckedUpdateInput>
  }

  /**
   * Conversation delete
   */
  export type ConversationDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Conversation
     */
    select?: ConversationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Conversation
     */
    omit?: ConversationOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ConversationInclude<ExtArgs> | null
    /**
     * Filter which Conversation to delete.
     */
    where: ConversationWhereUniqueInput
  }

  /**
   * Conversation deleteMany
   */
  export type ConversationDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which Conversations to delete
     */
    where?: ConversationWhereInput
    /**
     * Limit how many Conversations to delete.
     */
    limit?: number
  }

  /**
   * Conversation.messages
   */
  export type Conversation$messagesArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Message
     */
    select?: MessageSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Message
     */
    omit?: MessageOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: MessageInclude<ExtArgs> | null
    where?: MessageWhereInput
    orderBy?: MessageOrderByWithRelationInput | MessageOrderByWithRelationInput[]
    cursor?: MessageWhereUniqueInput
    take?: number
    skip?: number
    distinct?: MessageScalarFieldEnum | MessageScalarFieldEnum[]
  }

  /**
   * Conversation.negotiations
   */
  export type Conversation$negotiationsArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Negotiation
     */
    select?: NegotiationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Negotiation
     */
    omit?: NegotiationOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: NegotiationInclude<ExtArgs> | null
    where?: NegotiationWhereInput
    orderBy?: NegotiationOrderByWithRelationInput | NegotiationOrderByWithRelationInput[]
    cursor?: NegotiationWhereUniqueInput
    take?: number
    skip?: number
    distinct?: NegotiationScalarFieldEnum | NegotiationScalarFieldEnum[]
  }

  /**
   * Conversation without action
   */
  export type ConversationDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Conversation
     */
    select?: ConversationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Conversation
     */
    omit?: ConversationOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ConversationInclude<ExtArgs> | null
  }


  /**
   * Model Negotiation
   */

  export type AggregateNegotiation = {
    _count: NegotiationCountAggregateOutputType | null
    _avg: NegotiationAvgAggregateOutputType | null
    _sum: NegotiationSumAggregateOutputType | null
    _min: NegotiationMinAggregateOutputType | null
    _max: NegotiationMaxAggregateOutputType | null
  }

  export type NegotiationAvgAggregateOutputType = {
    proposedPrice: number | null
  }

  export type NegotiationSumAggregateOutputType = {
    proposedPrice: number | null
  }

  export type NegotiationMinAggregateOutputType = {
    id: string | null
    conversationId: string | null
    announceId: string | null
    proposedPrice: number | null
    status: $Enums.NegotiationStatus | null
    createdAt: Date | null
    updatedAt: Date | null
  }

  export type NegotiationMaxAggregateOutputType = {
    id: string | null
    conversationId: string | null
    announceId: string | null
    proposedPrice: number | null
    status: $Enums.NegotiationStatus | null
    createdAt: Date | null
    updatedAt: Date | null
  }

  export type NegotiationCountAggregateOutputType = {
    id: number
    conversationId: number
    announceId: number
    proposedPrice: number
    status: number
    createdAt: number
    updatedAt: number
    _all: number
  }


  export type NegotiationAvgAggregateInputType = {
    proposedPrice?: true
  }

  export type NegotiationSumAggregateInputType = {
    proposedPrice?: true
  }

  export type NegotiationMinAggregateInputType = {
    id?: true
    conversationId?: true
    announceId?: true
    proposedPrice?: true
    status?: true
    createdAt?: true
    updatedAt?: true
  }

  export type NegotiationMaxAggregateInputType = {
    id?: true
    conversationId?: true
    announceId?: true
    proposedPrice?: true
    status?: true
    createdAt?: true
    updatedAt?: true
  }

  export type NegotiationCountAggregateInputType = {
    id?: true
    conversationId?: true
    announceId?: true
    proposedPrice?: true
    status?: true
    createdAt?: true
    updatedAt?: true
    _all?: true
  }

  export type NegotiationAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which Negotiation to aggregate.
     */
    where?: NegotiationWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Negotiations to fetch.
     */
    orderBy?: NegotiationOrderByWithRelationInput | NegotiationOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: NegotiationWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Negotiations from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Negotiations.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned Negotiations
    **/
    _count?: true | NegotiationCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to average
    **/
    _avg?: NegotiationAvgAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to sum
    **/
    _sum?: NegotiationSumAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: NegotiationMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: NegotiationMaxAggregateInputType
  }

  export type GetNegotiationAggregateType<T extends NegotiationAggregateArgs> = {
        [P in keyof T & keyof AggregateNegotiation]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateNegotiation[P]>
      : GetScalarType<T[P], AggregateNegotiation[P]>
  }




  export type NegotiationGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: NegotiationWhereInput
    orderBy?: NegotiationOrderByWithAggregationInput | NegotiationOrderByWithAggregationInput[]
    by: NegotiationScalarFieldEnum[] | NegotiationScalarFieldEnum
    having?: NegotiationScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: NegotiationCountAggregateInputType | true
    _avg?: NegotiationAvgAggregateInputType
    _sum?: NegotiationSumAggregateInputType
    _min?: NegotiationMinAggregateInputType
    _max?: NegotiationMaxAggregateInputType
  }

  export type NegotiationGroupByOutputType = {
    id: string
    conversationId: string
    announceId: string
    proposedPrice: number
    status: $Enums.NegotiationStatus
    createdAt: Date
    updatedAt: Date
    _count: NegotiationCountAggregateOutputType | null
    _avg: NegotiationAvgAggregateOutputType | null
    _sum: NegotiationSumAggregateOutputType | null
    _min: NegotiationMinAggregateOutputType | null
    _max: NegotiationMaxAggregateOutputType | null
  }

  type GetNegotiationGroupByPayload<T extends NegotiationGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<NegotiationGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof NegotiationGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], NegotiationGroupByOutputType[P]>
            : GetScalarType<T[P], NegotiationGroupByOutputType[P]>
        }
      >
    >


  export type NegotiationSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    conversationId?: boolean
    announceId?: boolean
    proposedPrice?: boolean
    status?: boolean
    createdAt?: boolean
    updatedAt?: boolean
    conversation?: boolean | ConversationDefaultArgs<ExtArgs>
    coupon?: boolean | Negotiation$couponArgs<ExtArgs>
    messageNegotiations?: boolean | Negotiation$messageNegotiationsArgs<ExtArgs>
    _count?: boolean | NegotiationCountOutputTypeDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["negotiation"]>

  export type NegotiationSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    conversationId?: boolean
    announceId?: boolean
    proposedPrice?: boolean
    status?: boolean
    createdAt?: boolean
    updatedAt?: boolean
    conversation?: boolean | ConversationDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["negotiation"]>

  export type NegotiationSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    conversationId?: boolean
    announceId?: boolean
    proposedPrice?: boolean
    status?: boolean
    createdAt?: boolean
    updatedAt?: boolean
    conversation?: boolean | ConversationDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["negotiation"]>

  export type NegotiationSelectScalar = {
    id?: boolean
    conversationId?: boolean
    announceId?: boolean
    proposedPrice?: boolean
    status?: boolean
    createdAt?: boolean
    updatedAt?: boolean
  }

  export type NegotiationOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"id" | "conversationId" | "announceId" | "proposedPrice" | "status" | "createdAt" | "updatedAt", ExtArgs["result"]["negotiation"]>
  export type NegotiationInclude<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    conversation?: boolean | ConversationDefaultArgs<ExtArgs>
    coupon?: boolean | Negotiation$couponArgs<ExtArgs>
    messageNegotiations?: boolean | Negotiation$messageNegotiationsArgs<ExtArgs>
    _count?: boolean | NegotiationCountOutputTypeDefaultArgs<ExtArgs>
  }
  export type NegotiationIncludeCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    conversation?: boolean | ConversationDefaultArgs<ExtArgs>
  }
  export type NegotiationIncludeUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    conversation?: boolean | ConversationDefaultArgs<ExtArgs>
  }

  export type $NegotiationPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "Negotiation"
    objects: {
      conversation: Prisma.$ConversationPayload<ExtArgs>
      coupon: Prisma.$NegotiationCouponPayload<ExtArgs> | null
      messageNegotiations: Prisma.$MessageNegotiationPayload<ExtArgs>[]
    }
    scalars: $Extensions.GetPayloadResult<{
      id: string
      conversationId: string
      announceId: string
      proposedPrice: number
      status: $Enums.NegotiationStatus
      createdAt: Date
      updatedAt: Date
    }, ExtArgs["result"]["negotiation"]>
    composites: {}
  }

  type NegotiationGetPayload<S extends boolean | null | undefined | NegotiationDefaultArgs> = $Result.GetResult<Prisma.$NegotiationPayload, S>

  type NegotiationCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<NegotiationFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: NegotiationCountAggregateInputType | true
    }

  export interface NegotiationDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['Negotiation'], meta: { name: 'Negotiation' } }
    /**
     * Find zero or one Negotiation that matches the filter.
     * @param {NegotiationFindUniqueArgs} args - Arguments to find a Negotiation
     * @example
     * // Get one Negotiation
     * const negotiation = await prisma.negotiation.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends NegotiationFindUniqueArgs>(args: SelectSubset<T, NegotiationFindUniqueArgs<ExtArgs>>): Prisma__NegotiationClient<$Result.GetResult<Prisma.$NegotiationPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one Negotiation that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {NegotiationFindUniqueOrThrowArgs} args - Arguments to find a Negotiation
     * @example
     * // Get one Negotiation
     * const negotiation = await prisma.negotiation.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends NegotiationFindUniqueOrThrowArgs>(args: SelectSubset<T, NegotiationFindUniqueOrThrowArgs<ExtArgs>>): Prisma__NegotiationClient<$Result.GetResult<Prisma.$NegotiationPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first Negotiation that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {NegotiationFindFirstArgs} args - Arguments to find a Negotiation
     * @example
     * // Get one Negotiation
     * const negotiation = await prisma.negotiation.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends NegotiationFindFirstArgs>(args?: SelectSubset<T, NegotiationFindFirstArgs<ExtArgs>>): Prisma__NegotiationClient<$Result.GetResult<Prisma.$NegotiationPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first Negotiation that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {NegotiationFindFirstOrThrowArgs} args - Arguments to find a Negotiation
     * @example
     * // Get one Negotiation
     * const negotiation = await prisma.negotiation.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends NegotiationFindFirstOrThrowArgs>(args?: SelectSubset<T, NegotiationFindFirstOrThrowArgs<ExtArgs>>): Prisma__NegotiationClient<$Result.GetResult<Prisma.$NegotiationPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more Negotiations that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {NegotiationFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all Negotiations
     * const negotiations = await prisma.negotiation.findMany()
     * 
     * // Get first 10 Negotiations
     * const negotiations = await prisma.negotiation.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const negotiationWithIdOnly = await prisma.negotiation.findMany({ select: { id: true } })
     * 
     */
    findMany<T extends NegotiationFindManyArgs>(args?: SelectSubset<T, NegotiationFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$NegotiationPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a Negotiation.
     * @param {NegotiationCreateArgs} args - Arguments to create a Negotiation.
     * @example
     * // Create one Negotiation
     * const Negotiation = await prisma.negotiation.create({
     *   data: {
     *     // ... data to create a Negotiation
     *   }
     * })
     * 
     */
    create<T extends NegotiationCreateArgs>(args: SelectSubset<T, NegotiationCreateArgs<ExtArgs>>): Prisma__NegotiationClient<$Result.GetResult<Prisma.$NegotiationPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many Negotiations.
     * @param {NegotiationCreateManyArgs} args - Arguments to create many Negotiations.
     * @example
     * // Create many Negotiations
     * const negotiation = await prisma.negotiation.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends NegotiationCreateManyArgs>(args?: SelectSubset<T, NegotiationCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many Negotiations and returns the data saved in the database.
     * @param {NegotiationCreateManyAndReturnArgs} args - Arguments to create many Negotiations.
     * @example
     * // Create many Negotiations
     * const negotiation = await prisma.negotiation.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many Negotiations and only return the `id`
     * const negotiationWithIdOnly = await prisma.negotiation.createManyAndReturn({
     *   select: { id: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends NegotiationCreateManyAndReturnArgs>(args?: SelectSubset<T, NegotiationCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$NegotiationPayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a Negotiation.
     * @param {NegotiationDeleteArgs} args - Arguments to delete one Negotiation.
     * @example
     * // Delete one Negotiation
     * const Negotiation = await prisma.negotiation.delete({
     *   where: {
     *     // ... filter to delete one Negotiation
     *   }
     * })
     * 
     */
    delete<T extends NegotiationDeleteArgs>(args: SelectSubset<T, NegotiationDeleteArgs<ExtArgs>>): Prisma__NegotiationClient<$Result.GetResult<Prisma.$NegotiationPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one Negotiation.
     * @param {NegotiationUpdateArgs} args - Arguments to update one Negotiation.
     * @example
     * // Update one Negotiation
     * const negotiation = await prisma.negotiation.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends NegotiationUpdateArgs>(args: SelectSubset<T, NegotiationUpdateArgs<ExtArgs>>): Prisma__NegotiationClient<$Result.GetResult<Prisma.$NegotiationPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more Negotiations.
     * @param {NegotiationDeleteManyArgs} args - Arguments to filter Negotiations to delete.
     * @example
     * // Delete a few Negotiations
     * const { count } = await prisma.negotiation.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends NegotiationDeleteManyArgs>(args?: SelectSubset<T, NegotiationDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more Negotiations.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {NegotiationUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many Negotiations
     * const negotiation = await prisma.negotiation.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends NegotiationUpdateManyArgs>(args: SelectSubset<T, NegotiationUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more Negotiations and returns the data updated in the database.
     * @param {NegotiationUpdateManyAndReturnArgs} args - Arguments to update many Negotiations.
     * @example
     * // Update many Negotiations
     * const negotiation = await prisma.negotiation.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more Negotiations and only return the `id`
     * const negotiationWithIdOnly = await prisma.negotiation.updateManyAndReturn({
     *   select: { id: true },
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    updateManyAndReturn<T extends NegotiationUpdateManyAndReturnArgs>(args: SelectSubset<T, NegotiationUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$NegotiationPayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one Negotiation.
     * @param {NegotiationUpsertArgs} args - Arguments to update or create a Negotiation.
     * @example
     * // Update or create a Negotiation
     * const negotiation = await prisma.negotiation.upsert({
     *   create: {
     *     // ... data to create a Negotiation
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the Negotiation we want to update
     *   }
     * })
     */
    upsert<T extends NegotiationUpsertArgs>(args: SelectSubset<T, NegotiationUpsertArgs<ExtArgs>>): Prisma__NegotiationClient<$Result.GetResult<Prisma.$NegotiationPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of Negotiations.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {NegotiationCountArgs} args - Arguments to filter Negotiations to count.
     * @example
     * // Count the number of Negotiations
     * const count = await prisma.negotiation.count({
     *   where: {
     *     // ... the filter for the Negotiations we want to count
     *   }
     * })
    **/
    count<T extends NegotiationCountArgs>(
      args?: Subset<T, NegotiationCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], NegotiationCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a Negotiation.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {NegotiationAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends NegotiationAggregateArgs>(args: Subset<T, NegotiationAggregateArgs>): Prisma.PrismaPromise<GetNegotiationAggregateType<T>>

    /**
     * Group by Negotiation.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {NegotiationGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends NegotiationGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: NegotiationGroupByArgs['orderBy'] }
        : { orderBy?: NegotiationGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, NegotiationGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetNegotiationGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the Negotiation model
   */
  readonly fields: NegotiationFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for Negotiation.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__NegotiationClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    conversation<T extends ConversationDefaultArgs<ExtArgs> = {}>(args?: Subset<T, ConversationDefaultArgs<ExtArgs>>): Prisma__ConversationClient<$Result.GetResult<Prisma.$ConversationPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | Null, Null, ExtArgs, GlobalOmitOptions>
    coupon<T extends Negotiation$couponArgs<ExtArgs> = {}>(args?: Subset<T, Negotiation$couponArgs<ExtArgs>>): Prisma__NegotiationCouponClient<$Result.GetResult<Prisma.$NegotiationCouponPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>
    messageNegotiations<T extends Negotiation$messageNegotiationsArgs<ExtArgs> = {}>(args?: Subset<T, Negotiation$messageNegotiationsArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$MessageNegotiationPayload<ExtArgs>, T, "findMany", GlobalOmitOptions> | Null>
    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>
  }




  /**
   * Fields of the Negotiation model
   */
  interface NegotiationFieldRefs {
    readonly id: FieldRef<"Negotiation", 'String'>
    readonly conversationId: FieldRef<"Negotiation", 'String'>
    readonly announceId: FieldRef<"Negotiation", 'String'>
    readonly proposedPrice: FieldRef<"Negotiation", 'Int'>
    readonly status: FieldRef<"Negotiation", 'NegotiationStatus'>
    readonly createdAt: FieldRef<"Negotiation", 'DateTime'>
    readonly updatedAt: FieldRef<"Negotiation", 'DateTime'>
  }
    

  // Custom InputTypes
  /**
   * Negotiation findUnique
   */
  export type NegotiationFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Negotiation
     */
    select?: NegotiationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Negotiation
     */
    omit?: NegotiationOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: NegotiationInclude<ExtArgs> | null
    /**
     * Filter, which Negotiation to fetch.
     */
    where: NegotiationWhereUniqueInput
  }

  /**
   * Negotiation findUniqueOrThrow
   */
  export type NegotiationFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Negotiation
     */
    select?: NegotiationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Negotiation
     */
    omit?: NegotiationOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: NegotiationInclude<ExtArgs> | null
    /**
     * Filter, which Negotiation to fetch.
     */
    where: NegotiationWhereUniqueInput
  }

  /**
   * Negotiation findFirst
   */
  export type NegotiationFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Negotiation
     */
    select?: NegotiationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Negotiation
     */
    omit?: NegotiationOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: NegotiationInclude<ExtArgs> | null
    /**
     * Filter, which Negotiation to fetch.
     */
    where?: NegotiationWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Negotiations to fetch.
     */
    orderBy?: NegotiationOrderByWithRelationInput | NegotiationOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for Negotiations.
     */
    cursor?: NegotiationWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Negotiations from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Negotiations.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of Negotiations.
     */
    distinct?: NegotiationScalarFieldEnum | NegotiationScalarFieldEnum[]
  }

  /**
   * Negotiation findFirstOrThrow
   */
  export type NegotiationFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Negotiation
     */
    select?: NegotiationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Negotiation
     */
    omit?: NegotiationOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: NegotiationInclude<ExtArgs> | null
    /**
     * Filter, which Negotiation to fetch.
     */
    where?: NegotiationWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Negotiations to fetch.
     */
    orderBy?: NegotiationOrderByWithRelationInput | NegotiationOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for Negotiations.
     */
    cursor?: NegotiationWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Negotiations from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Negotiations.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of Negotiations.
     */
    distinct?: NegotiationScalarFieldEnum | NegotiationScalarFieldEnum[]
  }

  /**
   * Negotiation findMany
   */
  export type NegotiationFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Negotiation
     */
    select?: NegotiationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Negotiation
     */
    omit?: NegotiationOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: NegotiationInclude<ExtArgs> | null
    /**
     * Filter, which Negotiations to fetch.
     */
    where?: NegotiationWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Negotiations to fetch.
     */
    orderBy?: NegotiationOrderByWithRelationInput | NegotiationOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing Negotiations.
     */
    cursor?: NegotiationWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Negotiations from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Negotiations.
     */
    skip?: number
    distinct?: NegotiationScalarFieldEnum | NegotiationScalarFieldEnum[]
  }

  /**
   * Negotiation create
   */
  export type NegotiationCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Negotiation
     */
    select?: NegotiationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Negotiation
     */
    omit?: NegotiationOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: NegotiationInclude<ExtArgs> | null
    /**
     * The data needed to create a Negotiation.
     */
    data: XOR<NegotiationCreateInput, NegotiationUncheckedCreateInput>
  }

  /**
   * Negotiation createMany
   */
  export type NegotiationCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many Negotiations.
     */
    data: NegotiationCreateManyInput | NegotiationCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * Negotiation createManyAndReturn
   */
  export type NegotiationCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Negotiation
     */
    select?: NegotiationSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the Negotiation
     */
    omit?: NegotiationOmit<ExtArgs> | null
    /**
     * The data used to create many Negotiations.
     */
    data: NegotiationCreateManyInput | NegotiationCreateManyInput[]
    skipDuplicates?: boolean
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: NegotiationIncludeCreateManyAndReturn<ExtArgs> | null
  }

  /**
   * Negotiation update
   */
  export type NegotiationUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Negotiation
     */
    select?: NegotiationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Negotiation
     */
    omit?: NegotiationOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: NegotiationInclude<ExtArgs> | null
    /**
     * The data needed to update a Negotiation.
     */
    data: XOR<NegotiationUpdateInput, NegotiationUncheckedUpdateInput>
    /**
     * Choose, which Negotiation to update.
     */
    where: NegotiationWhereUniqueInput
  }

  /**
   * Negotiation updateMany
   */
  export type NegotiationUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update Negotiations.
     */
    data: XOR<NegotiationUpdateManyMutationInput, NegotiationUncheckedUpdateManyInput>
    /**
     * Filter which Negotiations to update
     */
    where?: NegotiationWhereInput
    /**
     * Limit how many Negotiations to update.
     */
    limit?: number
  }

  /**
   * Negotiation updateManyAndReturn
   */
  export type NegotiationUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Negotiation
     */
    select?: NegotiationSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the Negotiation
     */
    omit?: NegotiationOmit<ExtArgs> | null
    /**
     * The data used to update Negotiations.
     */
    data: XOR<NegotiationUpdateManyMutationInput, NegotiationUncheckedUpdateManyInput>
    /**
     * Filter which Negotiations to update
     */
    where?: NegotiationWhereInput
    /**
     * Limit how many Negotiations to update.
     */
    limit?: number
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: NegotiationIncludeUpdateManyAndReturn<ExtArgs> | null
  }

  /**
   * Negotiation upsert
   */
  export type NegotiationUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Negotiation
     */
    select?: NegotiationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Negotiation
     */
    omit?: NegotiationOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: NegotiationInclude<ExtArgs> | null
    /**
     * The filter to search for the Negotiation to update in case it exists.
     */
    where: NegotiationWhereUniqueInput
    /**
     * In case the Negotiation found by the `where` argument doesn't exist, create a new Negotiation with this data.
     */
    create: XOR<NegotiationCreateInput, NegotiationUncheckedCreateInput>
    /**
     * In case the Negotiation was found with the provided `where` argument, update it with this data.
     */
    update: XOR<NegotiationUpdateInput, NegotiationUncheckedUpdateInput>
  }

  /**
   * Negotiation delete
   */
  export type NegotiationDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Negotiation
     */
    select?: NegotiationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Negotiation
     */
    omit?: NegotiationOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: NegotiationInclude<ExtArgs> | null
    /**
     * Filter which Negotiation to delete.
     */
    where: NegotiationWhereUniqueInput
  }

  /**
   * Negotiation deleteMany
   */
  export type NegotiationDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which Negotiations to delete
     */
    where?: NegotiationWhereInput
    /**
     * Limit how many Negotiations to delete.
     */
    limit?: number
  }

  /**
   * Negotiation.coupon
   */
  export type Negotiation$couponArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the NegotiationCoupon
     */
    select?: NegotiationCouponSelect<ExtArgs> | null
    /**
     * Omit specific fields from the NegotiationCoupon
     */
    omit?: NegotiationCouponOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: NegotiationCouponInclude<ExtArgs> | null
    where?: NegotiationCouponWhereInput
  }

  /**
   * Negotiation.messageNegotiations
   */
  export type Negotiation$messageNegotiationsArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the MessageNegotiation
     */
    select?: MessageNegotiationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the MessageNegotiation
     */
    omit?: MessageNegotiationOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: MessageNegotiationInclude<ExtArgs> | null
    where?: MessageNegotiationWhereInput
    orderBy?: MessageNegotiationOrderByWithRelationInput | MessageNegotiationOrderByWithRelationInput[]
    cursor?: MessageNegotiationWhereUniqueInput
    take?: number
    skip?: number
    distinct?: MessageNegotiationScalarFieldEnum | MessageNegotiationScalarFieldEnum[]
  }

  /**
   * Negotiation without action
   */
  export type NegotiationDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Negotiation
     */
    select?: NegotiationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Negotiation
     */
    omit?: NegotiationOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: NegotiationInclude<ExtArgs> | null
  }


  /**
   * Model Message
   */

  export type AggregateMessage = {
    _count: MessageCountAggregateOutputType | null
    _min: MessageMinAggregateOutputType | null
    _max: MessageMaxAggregateOutputType | null
  }

  export type MessageMinAggregateOutputType = {
    id: string | null
    conversationId: string | null
    senderId: string | null
    content: string | null
    type: $Enums.MessageType | null
    createdAt: Date | null
  }

  export type MessageMaxAggregateOutputType = {
    id: string | null
    conversationId: string | null
    senderId: string | null
    content: string | null
    type: $Enums.MessageType | null
    createdAt: Date | null
  }

  export type MessageCountAggregateOutputType = {
    id: number
    conversationId: number
    senderId: number
    content: number
    type: number
    createdAt: number
    _all: number
  }


  export type MessageMinAggregateInputType = {
    id?: true
    conversationId?: true
    senderId?: true
    content?: true
    type?: true
    createdAt?: true
  }

  export type MessageMaxAggregateInputType = {
    id?: true
    conversationId?: true
    senderId?: true
    content?: true
    type?: true
    createdAt?: true
  }

  export type MessageCountAggregateInputType = {
    id?: true
    conversationId?: true
    senderId?: true
    content?: true
    type?: true
    createdAt?: true
    _all?: true
  }

  export type MessageAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which Message to aggregate.
     */
    where?: MessageWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Messages to fetch.
     */
    orderBy?: MessageOrderByWithRelationInput | MessageOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: MessageWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Messages from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Messages.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned Messages
    **/
    _count?: true | MessageCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: MessageMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: MessageMaxAggregateInputType
  }

  export type GetMessageAggregateType<T extends MessageAggregateArgs> = {
        [P in keyof T & keyof AggregateMessage]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateMessage[P]>
      : GetScalarType<T[P], AggregateMessage[P]>
  }




  export type MessageGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: MessageWhereInput
    orderBy?: MessageOrderByWithAggregationInput | MessageOrderByWithAggregationInput[]
    by: MessageScalarFieldEnum[] | MessageScalarFieldEnum
    having?: MessageScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: MessageCountAggregateInputType | true
    _min?: MessageMinAggregateInputType
    _max?: MessageMaxAggregateInputType
  }

  export type MessageGroupByOutputType = {
    id: string
    conversationId: string
    senderId: string
    content: string
    type: $Enums.MessageType
    createdAt: Date
    _count: MessageCountAggregateOutputType | null
    _min: MessageMinAggregateOutputType | null
    _max: MessageMaxAggregateOutputType | null
  }

  type GetMessageGroupByPayload<T extends MessageGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<MessageGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof MessageGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], MessageGroupByOutputType[P]>
            : GetScalarType<T[P], MessageGroupByOutputType[P]>
        }
      >
    >


  export type MessageSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    conversationId?: boolean
    senderId?: boolean
    content?: boolean
    type?: boolean
    createdAt?: boolean
    conversation?: boolean | ConversationDefaultArgs<ExtArgs>
    messageCoupon?: boolean | Message$messageCouponArgs<ExtArgs>
    messageNegotiations?: boolean | Message$messageNegotiationsArgs<ExtArgs>
    _count?: boolean | MessageCountOutputTypeDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["message"]>

  export type MessageSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    conversationId?: boolean
    senderId?: boolean
    content?: boolean
    type?: boolean
    createdAt?: boolean
    conversation?: boolean | ConversationDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["message"]>

  export type MessageSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    conversationId?: boolean
    senderId?: boolean
    content?: boolean
    type?: boolean
    createdAt?: boolean
    conversation?: boolean | ConversationDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["message"]>

  export type MessageSelectScalar = {
    id?: boolean
    conversationId?: boolean
    senderId?: boolean
    content?: boolean
    type?: boolean
    createdAt?: boolean
  }

  export type MessageOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"id" | "conversationId" | "senderId" | "content" | "type" | "createdAt", ExtArgs["result"]["message"]>
  export type MessageInclude<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    conversation?: boolean | ConversationDefaultArgs<ExtArgs>
    messageCoupon?: boolean | Message$messageCouponArgs<ExtArgs>
    messageNegotiations?: boolean | Message$messageNegotiationsArgs<ExtArgs>
    _count?: boolean | MessageCountOutputTypeDefaultArgs<ExtArgs>
  }
  export type MessageIncludeCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    conversation?: boolean | ConversationDefaultArgs<ExtArgs>
  }
  export type MessageIncludeUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    conversation?: boolean | ConversationDefaultArgs<ExtArgs>
  }

  export type $MessagePayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "Message"
    objects: {
      conversation: Prisma.$ConversationPayload<ExtArgs>
      messageCoupon: Prisma.$MessageCouponPayload<ExtArgs> | null
      messageNegotiations: Prisma.$MessageNegotiationPayload<ExtArgs>[]
    }
    scalars: $Extensions.GetPayloadResult<{
      id: string
      conversationId: string
      senderId: string
      content: string
      type: $Enums.MessageType
      createdAt: Date
    }, ExtArgs["result"]["message"]>
    composites: {}
  }

  type MessageGetPayload<S extends boolean | null | undefined | MessageDefaultArgs> = $Result.GetResult<Prisma.$MessagePayload, S>

  type MessageCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<MessageFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: MessageCountAggregateInputType | true
    }

  export interface MessageDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['Message'], meta: { name: 'Message' } }
    /**
     * Find zero or one Message that matches the filter.
     * @param {MessageFindUniqueArgs} args - Arguments to find a Message
     * @example
     * // Get one Message
     * const message = await prisma.message.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends MessageFindUniqueArgs>(args: SelectSubset<T, MessageFindUniqueArgs<ExtArgs>>): Prisma__MessageClient<$Result.GetResult<Prisma.$MessagePayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one Message that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {MessageFindUniqueOrThrowArgs} args - Arguments to find a Message
     * @example
     * // Get one Message
     * const message = await prisma.message.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends MessageFindUniqueOrThrowArgs>(args: SelectSubset<T, MessageFindUniqueOrThrowArgs<ExtArgs>>): Prisma__MessageClient<$Result.GetResult<Prisma.$MessagePayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first Message that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {MessageFindFirstArgs} args - Arguments to find a Message
     * @example
     * // Get one Message
     * const message = await prisma.message.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends MessageFindFirstArgs>(args?: SelectSubset<T, MessageFindFirstArgs<ExtArgs>>): Prisma__MessageClient<$Result.GetResult<Prisma.$MessagePayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first Message that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {MessageFindFirstOrThrowArgs} args - Arguments to find a Message
     * @example
     * // Get one Message
     * const message = await prisma.message.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends MessageFindFirstOrThrowArgs>(args?: SelectSubset<T, MessageFindFirstOrThrowArgs<ExtArgs>>): Prisma__MessageClient<$Result.GetResult<Prisma.$MessagePayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more Messages that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {MessageFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all Messages
     * const messages = await prisma.message.findMany()
     * 
     * // Get first 10 Messages
     * const messages = await prisma.message.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const messageWithIdOnly = await prisma.message.findMany({ select: { id: true } })
     * 
     */
    findMany<T extends MessageFindManyArgs>(args?: SelectSubset<T, MessageFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$MessagePayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a Message.
     * @param {MessageCreateArgs} args - Arguments to create a Message.
     * @example
     * // Create one Message
     * const Message = await prisma.message.create({
     *   data: {
     *     // ... data to create a Message
     *   }
     * })
     * 
     */
    create<T extends MessageCreateArgs>(args: SelectSubset<T, MessageCreateArgs<ExtArgs>>): Prisma__MessageClient<$Result.GetResult<Prisma.$MessagePayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many Messages.
     * @param {MessageCreateManyArgs} args - Arguments to create many Messages.
     * @example
     * // Create many Messages
     * const message = await prisma.message.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends MessageCreateManyArgs>(args?: SelectSubset<T, MessageCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many Messages and returns the data saved in the database.
     * @param {MessageCreateManyAndReturnArgs} args - Arguments to create many Messages.
     * @example
     * // Create many Messages
     * const message = await prisma.message.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many Messages and only return the `id`
     * const messageWithIdOnly = await prisma.message.createManyAndReturn({
     *   select: { id: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends MessageCreateManyAndReturnArgs>(args?: SelectSubset<T, MessageCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$MessagePayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a Message.
     * @param {MessageDeleteArgs} args - Arguments to delete one Message.
     * @example
     * // Delete one Message
     * const Message = await prisma.message.delete({
     *   where: {
     *     // ... filter to delete one Message
     *   }
     * })
     * 
     */
    delete<T extends MessageDeleteArgs>(args: SelectSubset<T, MessageDeleteArgs<ExtArgs>>): Prisma__MessageClient<$Result.GetResult<Prisma.$MessagePayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one Message.
     * @param {MessageUpdateArgs} args - Arguments to update one Message.
     * @example
     * // Update one Message
     * const message = await prisma.message.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends MessageUpdateArgs>(args: SelectSubset<T, MessageUpdateArgs<ExtArgs>>): Prisma__MessageClient<$Result.GetResult<Prisma.$MessagePayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more Messages.
     * @param {MessageDeleteManyArgs} args - Arguments to filter Messages to delete.
     * @example
     * // Delete a few Messages
     * const { count } = await prisma.message.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends MessageDeleteManyArgs>(args?: SelectSubset<T, MessageDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more Messages.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {MessageUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many Messages
     * const message = await prisma.message.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends MessageUpdateManyArgs>(args: SelectSubset<T, MessageUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more Messages and returns the data updated in the database.
     * @param {MessageUpdateManyAndReturnArgs} args - Arguments to update many Messages.
     * @example
     * // Update many Messages
     * const message = await prisma.message.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more Messages and only return the `id`
     * const messageWithIdOnly = await prisma.message.updateManyAndReturn({
     *   select: { id: true },
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    updateManyAndReturn<T extends MessageUpdateManyAndReturnArgs>(args: SelectSubset<T, MessageUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$MessagePayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one Message.
     * @param {MessageUpsertArgs} args - Arguments to update or create a Message.
     * @example
     * // Update or create a Message
     * const message = await prisma.message.upsert({
     *   create: {
     *     // ... data to create a Message
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the Message we want to update
     *   }
     * })
     */
    upsert<T extends MessageUpsertArgs>(args: SelectSubset<T, MessageUpsertArgs<ExtArgs>>): Prisma__MessageClient<$Result.GetResult<Prisma.$MessagePayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of Messages.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {MessageCountArgs} args - Arguments to filter Messages to count.
     * @example
     * // Count the number of Messages
     * const count = await prisma.message.count({
     *   where: {
     *     // ... the filter for the Messages we want to count
     *   }
     * })
    **/
    count<T extends MessageCountArgs>(
      args?: Subset<T, MessageCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], MessageCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a Message.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {MessageAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends MessageAggregateArgs>(args: Subset<T, MessageAggregateArgs>): Prisma.PrismaPromise<GetMessageAggregateType<T>>

    /**
     * Group by Message.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {MessageGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends MessageGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: MessageGroupByArgs['orderBy'] }
        : { orderBy?: MessageGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, MessageGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetMessageGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the Message model
   */
  readonly fields: MessageFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for Message.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__MessageClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    conversation<T extends ConversationDefaultArgs<ExtArgs> = {}>(args?: Subset<T, ConversationDefaultArgs<ExtArgs>>): Prisma__ConversationClient<$Result.GetResult<Prisma.$ConversationPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | Null, Null, ExtArgs, GlobalOmitOptions>
    messageCoupon<T extends Message$messageCouponArgs<ExtArgs> = {}>(args?: Subset<T, Message$messageCouponArgs<ExtArgs>>): Prisma__MessageCouponClient<$Result.GetResult<Prisma.$MessageCouponPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>
    messageNegotiations<T extends Message$messageNegotiationsArgs<ExtArgs> = {}>(args?: Subset<T, Message$messageNegotiationsArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$MessageNegotiationPayload<ExtArgs>, T, "findMany", GlobalOmitOptions> | Null>
    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>
  }




  /**
   * Fields of the Message model
   */
  interface MessageFieldRefs {
    readonly id: FieldRef<"Message", 'String'>
    readonly conversationId: FieldRef<"Message", 'String'>
    readonly senderId: FieldRef<"Message", 'String'>
    readonly content: FieldRef<"Message", 'String'>
    readonly type: FieldRef<"Message", 'MessageType'>
    readonly createdAt: FieldRef<"Message", 'DateTime'>
  }
    

  // Custom InputTypes
  /**
   * Message findUnique
   */
  export type MessageFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Message
     */
    select?: MessageSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Message
     */
    omit?: MessageOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: MessageInclude<ExtArgs> | null
    /**
     * Filter, which Message to fetch.
     */
    where: MessageWhereUniqueInput
  }

  /**
   * Message findUniqueOrThrow
   */
  export type MessageFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Message
     */
    select?: MessageSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Message
     */
    omit?: MessageOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: MessageInclude<ExtArgs> | null
    /**
     * Filter, which Message to fetch.
     */
    where: MessageWhereUniqueInput
  }

  /**
   * Message findFirst
   */
  export type MessageFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Message
     */
    select?: MessageSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Message
     */
    omit?: MessageOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: MessageInclude<ExtArgs> | null
    /**
     * Filter, which Message to fetch.
     */
    where?: MessageWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Messages to fetch.
     */
    orderBy?: MessageOrderByWithRelationInput | MessageOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for Messages.
     */
    cursor?: MessageWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Messages from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Messages.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of Messages.
     */
    distinct?: MessageScalarFieldEnum | MessageScalarFieldEnum[]
  }

  /**
   * Message findFirstOrThrow
   */
  export type MessageFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Message
     */
    select?: MessageSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Message
     */
    omit?: MessageOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: MessageInclude<ExtArgs> | null
    /**
     * Filter, which Message to fetch.
     */
    where?: MessageWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Messages to fetch.
     */
    orderBy?: MessageOrderByWithRelationInput | MessageOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for Messages.
     */
    cursor?: MessageWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Messages from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Messages.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of Messages.
     */
    distinct?: MessageScalarFieldEnum | MessageScalarFieldEnum[]
  }

  /**
   * Message findMany
   */
  export type MessageFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Message
     */
    select?: MessageSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Message
     */
    omit?: MessageOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: MessageInclude<ExtArgs> | null
    /**
     * Filter, which Messages to fetch.
     */
    where?: MessageWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Messages to fetch.
     */
    orderBy?: MessageOrderByWithRelationInput | MessageOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing Messages.
     */
    cursor?: MessageWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Messages from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Messages.
     */
    skip?: number
    distinct?: MessageScalarFieldEnum | MessageScalarFieldEnum[]
  }

  /**
   * Message create
   */
  export type MessageCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Message
     */
    select?: MessageSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Message
     */
    omit?: MessageOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: MessageInclude<ExtArgs> | null
    /**
     * The data needed to create a Message.
     */
    data: XOR<MessageCreateInput, MessageUncheckedCreateInput>
  }

  /**
   * Message createMany
   */
  export type MessageCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many Messages.
     */
    data: MessageCreateManyInput | MessageCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * Message createManyAndReturn
   */
  export type MessageCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Message
     */
    select?: MessageSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the Message
     */
    omit?: MessageOmit<ExtArgs> | null
    /**
     * The data used to create many Messages.
     */
    data: MessageCreateManyInput | MessageCreateManyInput[]
    skipDuplicates?: boolean
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: MessageIncludeCreateManyAndReturn<ExtArgs> | null
  }

  /**
   * Message update
   */
  export type MessageUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Message
     */
    select?: MessageSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Message
     */
    omit?: MessageOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: MessageInclude<ExtArgs> | null
    /**
     * The data needed to update a Message.
     */
    data: XOR<MessageUpdateInput, MessageUncheckedUpdateInput>
    /**
     * Choose, which Message to update.
     */
    where: MessageWhereUniqueInput
  }

  /**
   * Message updateMany
   */
  export type MessageUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update Messages.
     */
    data: XOR<MessageUpdateManyMutationInput, MessageUncheckedUpdateManyInput>
    /**
     * Filter which Messages to update
     */
    where?: MessageWhereInput
    /**
     * Limit how many Messages to update.
     */
    limit?: number
  }

  /**
   * Message updateManyAndReturn
   */
  export type MessageUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Message
     */
    select?: MessageSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the Message
     */
    omit?: MessageOmit<ExtArgs> | null
    /**
     * The data used to update Messages.
     */
    data: XOR<MessageUpdateManyMutationInput, MessageUncheckedUpdateManyInput>
    /**
     * Filter which Messages to update
     */
    where?: MessageWhereInput
    /**
     * Limit how many Messages to update.
     */
    limit?: number
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: MessageIncludeUpdateManyAndReturn<ExtArgs> | null
  }

  /**
   * Message upsert
   */
  export type MessageUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Message
     */
    select?: MessageSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Message
     */
    omit?: MessageOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: MessageInclude<ExtArgs> | null
    /**
     * The filter to search for the Message to update in case it exists.
     */
    where: MessageWhereUniqueInput
    /**
     * In case the Message found by the `where` argument doesn't exist, create a new Message with this data.
     */
    create: XOR<MessageCreateInput, MessageUncheckedCreateInput>
    /**
     * In case the Message was found with the provided `where` argument, update it with this data.
     */
    update: XOR<MessageUpdateInput, MessageUncheckedUpdateInput>
  }

  /**
   * Message delete
   */
  export type MessageDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Message
     */
    select?: MessageSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Message
     */
    omit?: MessageOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: MessageInclude<ExtArgs> | null
    /**
     * Filter which Message to delete.
     */
    where: MessageWhereUniqueInput
  }

  /**
   * Message deleteMany
   */
  export type MessageDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which Messages to delete
     */
    where?: MessageWhereInput
    /**
     * Limit how many Messages to delete.
     */
    limit?: number
  }

  /**
   * Message.messageCoupon
   */
  export type Message$messageCouponArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the MessageCoupon
     */
    select?: MessageCouponSelect<ExtArgs> | null
    /**
     * Omit specific fields from the MessageCoupon
     */
    omit?: MessageCouponOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: MessageCouponInclude<ExtArgs> | null
    where?: MessageCouponWhereInput
  }

  /**
   * Message.messageNegotiations
   */
  export type Message$messageNegotiationsArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the MessageNegotiation
     */
    select?: MessageNegotiationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the MessageNegotiation
     */
    omit?: MessageNegotiationOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: MessageNegotiationInclude<ExtArgs> | null
    where?: MessageNegotiationWhereInput
    orderBy?: MessageNegotiationOrderByWithRelationInput | MessageNegotiationOrderByWithRelationInput[]
    cursor?: MessageNegotiationWhereUniqueInput
    take?: number
    skip?: number
    distinct?: MessageNegotiationScalarFieldEnum | MessageNegotiationScalarFieldEnum[]
  }

  /**
   * Message without action
   */
  export type MessageDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Message
     */
    select?: MessageSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Message
     */
    omit?: MessageOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: MessageInclude<ExtArgs> | null
  }


  /**
   * Model MessageNegotiation
   */

  export type AggregateMessageNegotiation = {
    _count: MessageNegotiationCountAggregateOutputType | null
    _min: MessageNegotiationMinAggregateOutputType | null
    _max: MessageNegotiationMaxAggregateOutputType | null
  }

  export type MessageNegotiationMinAggregateOutputType = {
    id: string | null
    messageId: string | null
    negotiationId: string | null
    createdAt: Date | null
  }

  export type MessageNegotiationMaxAggregateOutputType = {
    id: string | null
    messageId: string | null
    negotiationId: string | null
    createdAt: Date | null
  }

  export type MessageNegotiationCountAggregateOutputType = {
    id: number
    messageId: number
    negotiationId: number
    createdAt: number
    _all: number
  }


  export type MessageNegotiationMinAggregateInputType = {
    id?: true
    messageId?: true
    negotiationId?: true
    createdAt?: true
  }

  export type MessageNegotiationMaxAggregateInputType = {
    id?: true
    messageId?: true
    negotiationId?: true
    createdAt?: true
  }

  export type MessageNegotiationCountAggregateInputType = {
    id?: true
    messageId?: true
    negotiationId?: true
    createdAt?: true
    _all?: true
  }

  export type MessageNegotiationAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which MessageNegotiation to aggregate.
     */
    where?: MessageNegotiationWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of MessageNegotiations to fetch.
     */
    orderBy?: MessageNegotiationOrderByWithRelationInput | MessageNegotiationOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: MessageNegotiationWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` MessageNegotiations from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` MessageNegotiations.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned MessageNegotiations
    **/
    _count?: true | MessageNegotiationCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: MessageNegotiationMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: MessageNegotiationMaxAggregateInputType
  }

  export type GetMessageNegotiationAggregateType<T extends MessageNegotiationAggregateArgs> = {
        [P in keyof T & keyof AggregateMessageNegotiation]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateMessageNegotiation[P]>
      : GetScalarType<T[P], AggregateMessageNegotiation[P]>
  }




  export type MessageNegotiationGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: MessageNegotiationWhereInput
    orderBy?: MessageNegotiationOrderByWithAggregationInput | MessageNegotiationOrderByWithAggregationInput[]
    by: MessageNegotiationScalarFieldEnum[] | MessageNegotiationScalarFieldEnum
    having?: MessageNegotiationScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: MessageNegotiationCountAggregateInputType | true
    _min?: MessageNegotiationMinAggregateInputType
    _max?: MessageNegotiationMaxAggregateInputType
  }

  export type MessageNegotiationGroupByOutputType = {
    id: string
    messageId: string
    negotiationId: string
    createdAt: Date
    _count: MessageNegotiationCountAggregateOutputType | null
    _min: MessageNegotiationMinAggregateOutputType | null
    _max: MessageNegotiationMaxAggregateOutputType | null
  }

  type GetMessageNegotiationGroupByPayload<T extends MessageNegotiationGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<MessageNegotiationGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof MessageNegotiationGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], MessageNegotiationGroupByOutputType[P]>
            : GetScalarType<T[P], MessageNegotiationGroupByOutputType[P]>
        }
      >
    >


  export type MessageNegotiationSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    messageId?: boolean
    negotiationId?: boolean
    createdAt?: boolean
    message?: boolean | MessageDefaultArgs<ExtArgs>
    negotiation?: boolean | NegotiationDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["messageNegotiation"]>

  export type MessageNegotiationSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    messageId?: boolean
    negotiationId?: boolean
    createdAt?: boolean
    message?: boolean | MessageDefaultArgs<ExtArgs>
    negotiation?: boolean | NegotiationDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["messageNegotiation"]>

  export type MessageNegotiationSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    messageId?: boolean
    negotiationId?: boolean
    createdAt?: boolean
    message?: boolean | MessageDefaultArgs<ExtArgs>
    negotiation?: boolean | NegotiationDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["messageNegotiation"]>

  export type MessageNegotiationSelectScalar = {
    id?: boolean
    messageId?: boolean
    negotiationId?: boolean
    createdAt?: boolean
  }

  export type MessageNegotiationOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"id" | "messageId" | "negotiationId" | "createdAt", ExtArgs["result"]["messageNegotiation"]>
  export type MessageNegotiationInclude<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    message?: boolean | MessageDefaultArgs<ExtArgs>
    negotiation?: boolean | NegotiationDefaultArgs<ExtArgs>
  }
  export type MessageNegotiationIncludeCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    message?: boolean | MessageDefaultArgs<ExtArgs>
    negotiation?: boolean | NegotiationDefaultArgs<ExtArgs>
  }
  export type MessageNegotiationIncludeUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    message?: boolean | MessageDefaultArgs<ExtArgs>
    negotiation?: boolean | NegotiationDefaultArgs<ExtArgs>
  }

  export type $MessageNegotiationPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "MessageNegotiation"
    objects: {
      message: Prisma.$MessagePayload<ExtArgs>
      negotiation: Prisma.$NegotiationPayload<ExtArgs>
    }
    scalars: $Extensions.GetPayloadResult<{
      id: string
      messageId: string
      negotiationId: string
      createdAt: Date
    }, ExtArgs["result"]["messageNegotiation"]>
    composites: {}
  }

  type MessageNegotiationGetPayload<S extends boolean | null | undefined | MessageNegotiationDefaultArgs> = $Result.GetResult<Prisma.$MessageNegotiationPayload, S>

  type MessageNegotiationCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<MessageNegotiationFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: MessageNegotiationCountAggregateInputType | true
    }

  export interface MessageNegotiationDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['MessageNegotiation'], meta: { name: 'MessageNegotiation' } }
    /**
     * Find zero or one MessageNegotiation that matches the filter.
     * @param {MessageNegotiationFindUniqueArgs} args - Arguments to find a MessageNegotiation
     * @example
     * // Get one MessageNegotiation
     * const messageNegotiation = await prisma.messageNegotiation.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends MessageNegotiationFindUniqueArgs>(args: SelectSubset<T, MessageNegotiationFindUniqueArgs<ExtArgs>>): Prisma__MessageNegotiationClient<$Result.GetResult<Prisma.$MessageNegotiationPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one MessageNegotiation that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {MessageNegotiationFindUniqueOrThrowArgs} args - Arguments to find a MessageNegotiation
     * @example
     * // Get one MessageNegotiation
     * const messageNegotiation = await prisma.messageNegotiation.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends MessageNegotiationFindUniqueOrThrowArgs>(args: SelectSubset<T, MessageNegotiationFindUniqueOrThrowArgs<ExtArgs>>): Prisma__MessageNegotiationClient<$Result.GetResult<Prisma.$MessageNegotiationPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first MessageNegotiation that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {MessageNegotiationFindFirstArgs} args - Arguments to find a MessageNegotiation
     * @example
     * // Get one MessageNegotiation
     * const messageNegotiation = await prisma.messageNegotiation.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends MessageNegotiationFindFirstArgs>(args?: SelectSubset<T, MessageNegotiationFindFirstArgs<ExtArgs>>): Prisma__MessageNegotiationClient<$Result.GetResult<Prisma.$MessageNegotiationPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first MessageNegotiation that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {MessageNegotiationFindFirstOrThrowArgs} args - Arguments to find a MessageNegotiation
     * @example
     * // Get one MessageNegotiation
     * const messageNegotiation = await prisma.messageNegotiation.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends MessageNegotiationFindFirstOrThrowArgs>(args?: SelectSubset<T, MessageNegotiationFindFirstOrThrowArgs<ExtArgs>>): Prisma__MessageNegotiationClient<$Result.GetResult<Prisma.$MessageNegotiationPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more MessageNegotiations that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {MessageNegotiationFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all MessageNegotiations
     * const messageNegotiations = await prisma.messageNegotiation.findMany()
     * 
     * // Get first 10 MessageNegotiations
     * const messageNegotiations = await prisma.messageNegotiation.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const messageNegotiationWithIdOnly = await prisma.messageNegotiation.findMany({ select: { id: true } })
     * 
     */
    findMany<T extends MessageNegotiationFindManyArgs>(args?: SelectSubset<T, MessageNegotiationFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$MessageNegotiationPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a MessageNegotiation.
     * @param {MessageNegotiationCreateArgs} args - Arguments to create a MessageNegotiation.
     * @example
     * // Create one MessageNegotiation
     * const MessageNegotiation = await prisma.messageNegotiation.create({
     *   data: {
     *     // ... data to create a MessageNegotiation
     *   }
     * })
     * 
     */
    create<T extends MessageNegotiationCreateArgs>(args: SelectSubset<T, MessageNegotiationCreateArgs<ExtArgs>>): Prisma__MessageNegotiationClient<$Result.GetResult<Prisma.$MessageNegotiationPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many MessageNegotiations.
     * @param {MessageNegotiationCreateManyArgs} args - Arguments to create many MessageNegotiations.
     * @example
     * // Create many MessageNegotiations
     * const messageNegotiation = await prisma.messageNegotiation.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends MessageNegotiationCreateManyArgs>(args?: SelectSubset<T, MessageNegotiationCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many MessageNegotiations and returns the data saved in the database.
     * @param {MessageNegotiationCreateManyAndReturnArgs} args - Arguments to create many MessageNegotiations.
     * @example
     * // Create many MessageNegotiations
     * const messageNegotiation = await prisma.messageNegotiation.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many MessageNegotiations and only return the `id`
     * const messageNegotiationWithIdOnly = await prisma.messageNegotiation.createManyAndReturn({
     *   select: { id: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends MessageNegotiationCreateManyAndReturnArgs>(args?: SelectSubset<T, MessageNegotiationCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$MessageNegotiationPayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a MessageNegotiation.
     * @param {MessageNegotiationDeleteArgs} args - Arguments to delete one MessageNegotiation.
     * @example
     * // Delete one MessageNegotiation
     * const MessageNegotiation = await prisma.messageNegotiation.delete({
     *   where: {
     *     // ... filter to delete one MessageNegotiation
     *   }
     * })
     * 
     */
    delete<T extends MessageNegotiationDeleteArgs>(args: SelectSubset<T, MessageNegotiationDeleteArgs<ExtArgs>>): Prisma__MessageNegotiationClient<$Result.GetResult<Prisma.$MessageNegotiationPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one MessageNegotiation.
     * @param {MessageNegotiationUpdateArgs} args - Arguments to update one MessageNegotiation.
     * @example
     * // Update one MessageNegotiation
     * const messageNegotiation = await prisma.messageNegotiation.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends MessageNegotiationUpdateArgs>(args: SelectSubset<T, MessageNegotiationUpdateArgs<ExtArgs>>): Prisma__MessageNegotiationClient<$Result.GetResult<Prisma.$MessageNegotiationPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more MessageNegotiations.
     * @param {MessageNegotiationDeleteManyArgs} args - Arguments to filter MessageNegotiations to delete.
     * @example
     * // Delete a few MessageNegotiations
     * const { count } = await prisma.messageNegotiation.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends MessageNegotiationDeleteManyArgs>(args?: SelectSubset<T, MessageNegotiationDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more MessageNegotiations.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {MessageNegotiationUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many MessageNegotiations
     * const messageNegotiation = await prisma.messageNegotiation.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends MessageNegotiationUpdateManyArgs>(args: SelectSubset<T, MessageNegotiationUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more MessageNegotiations and returns the data updated in the database.
     * @param {MessageNegotiationUpdateManyAndReturnArgs} args - Arguments to update many MessageNegotiations.
     * @example
     * // Update many MessageNegotiations
     * const messageNegotiation = await prisma.messageNegotiation.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more MessageNegotiations and only return the `id`
     * const messageNegotiationWithIdOnly = await prisma.messageNegotiation.updateManyAndReturn({
     *   select: { id: true },
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    updateManyAndReturn<T extends MessageNegotiationUpdateManyAndReturnArgs>(args: SelectSubset<T, MessageNegotiationUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$MessageNegotiationPayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one MessageNegotiation.
     * @param {MessageNegotiationUpsertArgs} args - Arguments to update or create a MessageNegotiation.
     * @example
     * // Update or create a MessageNegotiation
     * const messageNegotiation = await prisma.messageNegotiation.upsert({
     *   create: {
     *     // ... data to create a MessageNegotiation
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the MessageNegotiation we want to update
     *   }
     * })
     */
    upsert<T extends MessageNegotiationUpsertArgs>(args: SelectSubset<T, MessageNegotiationUpsertArgs<ExtArgs>>): Prisma__MessageNegotiationClient<$Result.GetResult<Prisma.$MessageNegotiationPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of MessageNegotiations.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {MessageNegotiationCountArgs} args - Arguments to filter MessageNegotiations to count.
     * @example
     * // Count the number of MessageNegotiations
     * const count = await prisma.messageNegotiation.count({
     *   where: {
     *     // ... the filter for the MessageNegotiations we want to count
     *   }
     * })
    **/
    count<T extends MessageNegotiationCountArgs>(
      args?: Subset<T, MessageNegotiationCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], MessageNegotiationCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a MessageNegotiation.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {MessageNegotiationAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends MessageNegotiationAggregateArgs>(args: Subset<T, MessageNegotiationAggregateArgs>): Prisma.PrismaPromise<GetMessageNegotiationAggregateType<T>>

    /**
     * Group by MessageNegotiation.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {MessageNegotiationGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends MessageNegotiationGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: MessageNegotiationGroupByArgs['orderBy'] }
        : { orderBy?: MessageNegotiationGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, MessageNegotiationGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetMessageNegotiationGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the MessageNegotiation model
   */
  readonly fields: MessageNegotiationFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for MessageNegotiation.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__MessageNegotiationClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    message<T extends MessageDefaultArgs<ExtArgs> = {}>(args?: Subset<T, MessageDefaultArgs<ExtArgs>>): Prisma__MessageClient<$Result.GetResult<Prisma.$MessagePayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | Null, Null, ExtArgs, GlobalOmitOptions>
    negotiation<T extends NegotiationDefaultArgs<ExtArgs> = {}>(args?: Subset<T, NegotiationDefaultArgs<ExtArgs>>): Prisma__NegotiationClient<$Result.GetResult<Prisma.$NegotiationPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | Null, Null, ExtArgs, GlobalOmitOptions>
    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>
  }




  /**
   * Fields of the MessageNegotiation model
   */
  interface MessageNegotiationFieldRefs {
    readonly id: FieldRef<"MessageNegotiation", 'String'>
    readonly messageId: FieldRef<"MessageNegotiation", 'String'>
    readonly negotiationId: FieldRef<"MessageNegotiation", 'String'>
    readonly createdAt: FieldRef<"MessageNegotiation", 'DateTime'>
  }
    

  // Custom InputTypes
  /**
   * MessageNegotiation findUnique
   */
  export type MessageNegotiationFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the MessageNegotiation
     */
    select?: MessageNegotiationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the MessageNegotiation
     */
    omit?: MessageNegotiationOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: MessageNegotiationInclude<ExtArgs> | null
    /**
     * Filter, which MessageNegotiation to fetch.
     */
    where: MessageNegotiationWhereUniqueInput
  }

  /**
   * MessageNegotiation findUniqueOrThrow
   */
  export type MessageNegotiationFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the MessageNegotiation
     */
    select?: MessageNegotiationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the MessageNegotiation
     */
    omit?: MessageNegotiationOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: MessageNegotiationInclude<ExtArgs> | null
    /**
     * Filter, which MessageNegotiation to fetch.
     */
    where: MessageNegotiationWhereUniqueInput
  }

  /**
   * MessageNegotiation findFirst
   */
  export type MessageNegotiationFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the MessageNegotiation
     */
    select?: MessageNegotiationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the MessageNegotiation
     */
    omit?: MessageNegotiationOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: MessageNegotiationInclude<ExtArgs> | null
    /**
     * Filter, which MessageNegotiation to fetch.
     */
    where?: MessageNegotiationWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of MessageNegotiations to fetch.
     */
    orderBy?: MessageNegotiationOrderByWithRelationInput | MessageNegotiationOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for MessageNegotiations.
     */
    cursor?: MessageNegotiationWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` MessageNegotiations from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` MessageNegotiations.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of MessageNegotiations.
     */
    distinct?: MessageNegotiationScalarFieldEnum | MessageNegotiationScalarFieldEnum[]
  }

  /**
   * MessageNegotiation findFirstOrThrow
   */
  export type MessageNegotiationFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the MessageNegotiation
     */
    select?: MessageNegotiationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the MessageNegotiation
     */
    omit?: MessageNegotiationOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: MessageNegotiationInclude<ExtArgs> | null
    /**
     * Filter, which MessageNegotiation to fetch.
     */
    where?: MessageNegotiationWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of MessageNegotiations to fetch.
     */
    orderBy?: MessageNegotiationOrderByWithRelationInput | MessageNegotiationOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for MessageNegotiations.
     */
    cursor?: MessageNegotiationWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` MessageNegotiations from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` MessageNegotiations.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of MessageNegotiations.
     */
    distinct?: MessageNegotiationScalarFieldEnum | MessageNegotiationScalarFieldEnum[]
  }

  /**
   * MessageNegotiation findMany
   */
  export type MessageNegotiationFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the MessageNegotiation
     */
    select?: MessageNegotiationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the MessageNegotiation
     */
    omit?: MessageNegotiationOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: MessageNegotiationInclude<ExtArgs> | null
    /**
     * Filter, which MessageNegotiations to fetch.
     */
    where?: MessageNegotiationWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of MessageNegotiations to fetch.
     */
    orderBy?: MessageNegotiationOrderByWithRelationInput | MessageNegotiationOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing MessageNegotiations.
     */
    cursor?: MessageNegotiationWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` MessageNegotiations from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` MessageNegotiations.
     */
    skip?: number
    distinct?: MessageNegotiationScalarFieldEnum | MessageNegotiationScalarFieldEnum[]
  }

  /**
   * MessageNegotiation create
   */
  export type MessageNegotiationCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the MessageNegotiation
     */
    select?: MessageNegotiationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the MessageNegotiation
     */
    omit?: MessageNegotiationOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: MessageNegotiationInclude<ExtArgs> | null
    /**
     * The data needed to create a MessageNegotiation.
     */
    data: XOR<MessageNegotiationCreateInput, MessageNegotiationUncheckedCreateInput>
  }

  /**
   * MessageNegotiation createMany
   */
  export type MessageNegotiationCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many MessageNegotiations.
     */
    data: MessageNegotiationCreateManyInput | MessageNegotiationCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * MessageNegotiation createManyAndReturn
   */
  export type MessageNegotiationCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the MessageNegotiation
     */
    select?: MessageNegotiationSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the MessageNegotiation
     */
    omit?: MessageNegotiationOmit<ExtArgs> | null
    /**
     * The data used to create many MessageNegotiations.
     */
    data: MessageNegotiationCreateManyInput | MessageNegotiationCreateManyInput[]
    skipDuplicates?: boolean
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: MessageNegotiationIncludeCreateManyAndReturn<ExtArgs> | null
  }

  /**
   * MessageNegotiation update
   */
  export type MessageNegotiationUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the MessageNegotiation
     */
    select?: MessageNegotiationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the MessageNegotiation
     */
    omit?: MessageNegotiationOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: MessageNegotiationInclude<ExtArgs> | null
    /**
     * The data needed to update a MessageNegotiation.
     */
    data: XOR<MessageNegotiationUpdateInput, MessageNegotiationUncheckedUpdateInput>
    /**
     * Choose, which MessageNegotiation to update.
     */
    where: MessageNegotiationWhereUniqueInput
  }

  /**
   * MessageNegotiation updateMany
   */
  export type MessageNegotiationUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update MessageNegotiations.
     */
    data: XOR<MessageNegotiationUpdateManyMutationInput, MessageNegotiationUncheckedUpdateManyInput>
    /**
     * Filter which MessageNegotiations to update
     */
    where?: MessageNegotiationWhereInput
    /**
     * Limit how many MessageNegotiations to update.
     */
    limit?: number
  }

  /**
   * MessageNegotiation updateManyAndReturn
   */
  export type MessageNegotiationUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the MessageNegotiation
     */
    select?: MessageNegotiationSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the MessageNegotiation
     */
    omit?: MessageNegotiationOmit<ExtArgs> | null
    /**
     * The data used to update MessageNegotiations.
     */
    data: XOR<MessageNegotiationUpdateManyMutationInput, MessageNegotiationUncheckedUpdateManyInput>
    /**
     * Filter which MessageNegotiations to update
     */
    where?: MessageNegotiationWhereInput
    /**
     * Limit how many MessageNegotiations to update.
     */
    limit?: number
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: MessageNegotiationIncludeUpdateManyAndReturn<ExtArgs> | null
  }

  /**
   * MessageNegotiation upsert
   */
  export type MessageNegotiationUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the MessageNegotiation
     */
    select?: MessageNegotiationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the MessageNegotiation
     */
    omit?: MessageNegotiationOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: MessageNegotiationInclude<ExtArgs> | null
    /**
     * The filter to search for the MessageNegotiation to update in case it exists.
     */
    where: MessageNegotiationWhereUniqueInput
    /**
     * In case the MessageNegotiation found by the `where` argument doesn't exist, create a new MessageNegotiation with this data.
     */
    create: XOR<MessageNegotiationCreateInput, MessageNegotiationUncheckedCreateInput>
    /**
     * In case the MessageNegotiation was found with the provided `where` argument, update it with this data.
     */
    update: XOR<MessageNegotiationUpdateInput, MessageNegotiationUncheckedUpdateInput>
  }

  /**
   * MessageNegotiation delete
   */
  export type MessageNegotiationDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the MessageNegotiation
     */
    select?: MessageNegotiationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the MessageNegotiation
     */
    omit?: MessageNegotiationOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: MessageNegotiationInclude<ExtArgs> | null
    /**
     * Filter which MessageNegotiation to delete.
     */
    where: MessageNegotiationWhereUniqueInput
  }

  /**
   * MessageNegotiation deleteMany
   */
  export type MessageNegotiationDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which MessageNegotiations to delete
     */
    where?: MessageNegotiationWhereInput
    /**
     * Limit how many MessageNegotiations to delete.
     */
    limit?: number
  }

  /**
   * MessageNegotiation without action
   */
  export type MessageNegotiationDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the MessageNegotiation
     */
    select?: MessageNegotiationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the MessageNegotiation
     */
    omit?: MessageNegotiationOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: MessageNegotiationInclude<ExtArgs> | null
  }


  /**
   * Model MessageCoupon
   */

  export type AggregateMessageCoupon = {
    _count: MessageCouponCountAggregateOutputType | null
    _avg: MessageCouponAvgAggregateOutputType | null
    _sum: MessageCouponSumAggregateOutputType | null
    _min: MessageCouponMinAggregateOutputType | null
    _max: MessageCouponMaxAggregateOutputType | null
  }

  export type MessageCouponAvgAggregateOutputType = {
    couponVersion: number | null
  }

  export type MessageCouponSumAggregateOutputType = {
    couponVersion: number | null
  }

  export type MessageCouponMinAggregateOutputType = {
    id: string | null
    messageId: string | null
    couponId: string | null
    couponVersion: number | null
    createdAt: Date | null
  }

  export type MessageCouponMaxAggregateOutputType = {
    id: string | null
    messageId: string | null
    couponId: string | null
    couponVersion: number | null
    createdAt: Date | null
  }

  export type MessageCouponCountAggregateOutputType = {
    id: number
    messageId: number
    couponId: number
    couponVersion: number
    createdAt: number
    _all: number
  }


  export type MessageCouponAvgAggregateInputType = {
    couponVersion?: true
  }

  export type MessageCouponSumAggregateInputType = {
    couponVersion?: true
  }

  export type MessageCouponMinAggregateInputType = {
    id?: true
    messageId?: true
    couponId?: true
    couponVersion?: true
    createdAt?: true
  }

  export type MessageCouponMaxAggregateInputType = {
    id?: true
    messageId?: true
    couponId?: true
    couponVersion?: true
    createdAt?: true
  }

  export type MessageCouponCountAggregateInputType = {
    id?: true
    messageId?: true
    couponId?: true
    couponVersion?: true
    createdAt?: true
    _all?: true
  }

  export type MessageCouponAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which MessageCoupon to aggregate.
     */
    where?: MessageCouponWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of MessageCoupons to fetch.
     */
    orderBy?: MessageCouponOrderByWithRelationInput | MessageCouponOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: MessageCouponWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` MessageCoupons from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` MessageCoupons.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned MessageCoupons
    **/
    _count?: true | MessageCouponCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to average
    **/
    _avg?: MessageCouponAvgAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to sum
    **/
    _sum?: MessageCouponSumAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: MessageCouponMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: MessageCouponMaxAggregateInputType
  }

  export type GetMessageCouponAggregateType<T extends MessageCouponAggregateArgs> = {
        [P in keyof T & keyof AggregateMessageCoupon]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateMessageCoupon[P]>
      : GetScalarType<T[P], AggregateMessageCoupon[P]>
  }




  export type MessageCouponGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: MessageCouponWhereInput
    orderBy?: MessageCouponOrderByWithAggregationInput | MessageCouponOrderByWithAggregationInput[]
    by: MessageCouponScalarFieldEnum[] | MessageCouponScalarFieldEnum
    having?: MessageCouponScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: MessageCouponCountAggregateInputType | true
    _avg?: MessageCouponAvgAggregateInputType
    _sum?: MessageCouponSumAggregateInputType
    _min?: MessageCouponMinAggregateInputType
    _max?: MessageCouponMaxAggregateInputType
  }

  export type MessageCouponGroupByOutputType = {
    id: string
    messageId: string
    couponId: string
    couponVersion: number
    createdAt: Date
    _count: MessageCouponCountAggregateOutputType | null
    _avg: MessageCouponAvgAggregateOutputType | null
    _sum: MessageCouponSumAggregateOutputType | null
    _min: MessageCouponMinAggregateOutputType | null
    _max: MessageCouponMaxAggregateOutputType | null
  }

  type GetMessageCouponGroupByPayload<T extends MessageCouponGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<MessageCouponGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof MessageCouponGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], MessageCouponGroupByOutputType[P]>
            : GetScalarType<T[P], MessageCouponGroupByOutputType[P]>
        }
      >
    >


  export type MessageCouponSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    messageId?: boolean
    couponId?: boolean
    couponVersion?: boolean
    createdAt?: boolean
    message?: boolean | MessageDefaultArgs<ExtArgs>
    coupon?: boolean | NegotiationCouponDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["messageCoupon"]>

  export type MessageCouponSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    messageId?: boolean
    couponId?: boolean
    couponVersion?: boolean
    createdAt?: boolean
    message?: boolean | MessageDefaultArgs<ExtArgs>
    coupon?: boolean | NegotiationCouponDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["messageCoupon"]>

  export type MessageCouponSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    messageId?: boolean
    couponId?: boolean
    couponVersion?: boolean
    createdAt?: boolean
    message?: boolean | MessageDefaultArgs<ExtArgs>
    coupon?: boolean | NegotiationCouponDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["messageCoupon"]>

  export type MessageCouponSelectScalar = {
    id?: boolean
    messageId?: boolean
    couponId?: boolean
    couponVersion?: boolean
    createdAt?: boolean
  }

  export type MessageCouponOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"id" | "messageId" | "couponId" | "couponVersion" | "createdAt", ExtArgs["result"]["messageCoupon"]>
  export type MessageCouponInclude<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    message?: boolean | MessageDefaultArgs<ExtArgs>
    coupon?: boolean | NegotiationCouponDefaultArgs<ExtArgs>
  }
  export type MessageCouponIncludeCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    message?: boolean | MessageDefaultArgs<ExtArgs>
    coupon?: boolean | NegotiationCouponDefaultArgs<ExtArgs>
  }
  export type MessageCouponIncludeUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    message?: boolean | MessageDefaultArgs<ExtArgs>
    coupon?: boolean | NegotiationCouponDefaultArgs<ExtArgs>
  }

  export type $MessageCouponPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "MessageCoupon"
    objects: {
      message: Prisma.$MessagePayload<ExtArgs>
      coupon: Prisma.$NegotiationCouponPayload<ExtArgs>
    }
    scalars: $Extensions.GetPayloadResult<{
      id: string
      messageId: string
      couponId: string
      couponVersion: number
      createdAt: Date
    }, ExtArgs["result"]["messageCoupon"]>
    composites: {}
  }

  type MessageCouponGetPayload<S extends boolean | null | undefined | MessageCouponDefaultArgs> = $Result.GetResult<Prisma.$MessageCouponPayload, S>

  type MessageCouponCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<MessageCouponFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: MessageCouponCountAggregateInputType | true
    }

  export interface MessageCouponDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['MessageCoupon'], meta: { name: 'MessageCoupon' } }
    /**
     * Find zero or one MessageCoupon that matches the filter.
     * @param {MessageCouponFindUniqueArgs} args - Arguments to find a MessageCoupon
     * @example
     * // Get one MessageCoupon
     * const messageCoupon = await prisma.messageCoupon.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends MessageCouponFindUniqueArgs>(args: SelectSubset<T, MessageCouponFindUniqueArgs<ExtArgs>>): Prisma__MessageCouponClient<$Result.GetResult<Prisma.$MessageCouponPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one MessageCoupon that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {MessageCouponFindUniqueOrThrowArgs} args - Arguments to find a MessageCoupon
     * @example
     * // Get one MessageCoupon
     * const messageCoupon = await prisma.messageCoupon.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends MessageCouponFindUniqueOrThrowArgs>(args: SelectSubset<T, MessageCouponFindUniqueOrThrowArgs<ExtArgs>>): Prisma__MessageCouponClient<$Result.GetResult<Prisma.$MessageCouponPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first MessageCoupon that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {MessageCouponFindFirstArgs} args - Arguments to find a MessageCoupon
     * @example
     * // Get one MessageCoupon
     * const messageCoupon = await prisma.messageCoupon.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends MessageCouponFindFirstArgs>(args?: SelectSubset<T, MessageCouponFindFirstArgs<ExtArgs>>): Prisma__MessageCouponClient<$Result.GetResult<Prisma.$MessageCouponPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first MessageCoupon that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {MessageCouponFindFirstOrThrowArgs} args - Arguments to find a MessageCoupon
     * @example
     * // Get one MessageCoupon
     * const messageCoupon = await prisma.messageCoupon.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends MessageCouponFindFirstOrThrowArgs>(args?: SelectSubset<T, MessageCouponFindFirstOrThrowArgs<ExtArgs>>): Prisma__MessageCouponClient<$Result.GetResult<Prisma.$MessageCouponPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more MessageCoupons that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {MessageCouponFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all MessageCoupons
     * const messageCoupons = await prisma.messageCoupon.findMany()
     * 
     * // Get first 10 MessageCoupons
     * const messageCoupons = await prisma.messageCoupon.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const messageCouponWithIdOnly = await prisma.messageCoupon.findMany({ select: { id: true } })
     * 
     */
    findMany<T extends MessageCouponFindManyArgs>(args?: SelectSubset<T, MessageCouponFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$MessageCouponPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a MessageCoupon.
     * @param {MessageCouponCreateArgs} args - Arguments to create a MessageCoupon.
     * @example
     * // Create one MessageCoupon
     * const MessageCoupon = await prisma.messageCoupon.create({
     *   data: {
     *     // ... data to create a MessageCoupon
     *   }
     * })
     * 
     */
    create<T extends MessageCouponCreateArgs>(args: SelectSubset<T, MessageCouponCreateArgs<ExtArgs>>): Prisma__MessageCouponClient<$Result.GetResult<Prisma.$MessageCouponPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many MessageCoupons.
     * @param {MessageCouponCreateManyArgs} args - Arguments to create many MessageCoupons.
     * @example
     * // Create many MessageCoupons
     * const messageCoupon = await prisma.messageCoupon.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends MessageCouponCreateManyArgs>(args?: SelectSubset<T, MessageCouponCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many MessageCoupons and returns the data saved in the database.
     * @param {MessageCouponCreateManyAndReturnArgs} args - Arguments to create many MessageCoupons.
     * @example
     * // Create many MessageCoupons
     * const messageCoupon = await prisma.messageCoupon.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many MessageCoupons and only return the `id`
     * const messageCouponWithIdOnly = await prisma.messageCoupon.createManyAndReturn({
     *   select: { id: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends MessageCouponCreateManyAndReturnArgs>(args?: SelectSubset<T, MessageCouponCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$MessageCouponPayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a MessageCoupon.
     * @param {MessageCouponDeleteArgs} args - Arguments to delete one MessageCoupon.
     * @example
     * // Delete one MessageCoupon
     * const MessageCoupon = await prisma.messageCoupon.delete({
     *   where: {
     *     // ... filter to delete one MessageCoupon
     *   }
     * })
     * 
     */
    delete<T extends MessageCouponDeleteArgs>(args: SelectSubset<T, MessageCouponDeleteArgs<ExtArgs>>): Prisma__MessageCouponClient<$Result.GetResult<Prisma.$MessageCouponPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one MessageCoupon.
     * @param {MessageCouponUpdateArgs} args - Arguments to update one MessageCoupon.
     * @example
     * // Update one MessageCoupon
     * const messageCoupon = await prisma.messageCoupon.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends MessageCouponUpdateArgs>(args: SelectSubset<T, MessageCouponUpdateArgs<ExtArgs>>): Prisma__MessageCouponClient<$Result.GetResult<Prisma.$MessageCouponPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more MessageCoupons.
     * @param {MessageCouponDeleteManyArgs} args - Arguments to filter MessageCoupons to delete.
     * @example
     * // Delete a few MessageCoupons
     * const { count } = await prisma.messageCoupon.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends MessageCouponDeleteManyArgs>(args?: SelectSubset<T, MessageCouponDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more MessageCoupons.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {MessageCouponUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many MessageCoupons
     * const messageCoupon = await prisma.messageCoupon.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends MessageCouponUpdateManyArgs>(args: SelectSubset<T, MessageCouponUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more MessageCoupons and returns the data updated in the database.
     * @param {MessageCouponUpdateManyAndReturnArgs} args - Arguments to update many MessageCoupons.
     * @example
     * // Update many MessageCoupons
     * const messageCoupon = await prisma.messageCoupon.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more MessageCoupons and only return the `id`
     * const messageCouponWithIdOnly = await prisma.messageCoupon.updateManyAndReturn({
     *   select: { id: true },
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    updateManyAndReturn<T extends MessageCouponUpdateManyAndReturnArgs>(args: SelectSubset<T, MessageCouponUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$MessageCouponPayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one MessageCoupon.
     * @param {MessageCouponUpsertArgs} args - Arguments to update or create a MessageCoupon.
     * @example
     * // Update or create a MessageCoupon
     * const messageCoupon = await prisma.messageCoupon.upsert({
     *   create: {
     *     // ... data to create a MessageCoupon
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the MessageCoupon we want to update
     *   }
     * })
     */
    upsert<T extends MessageCouponUpsertArgs>(args: SelectSubset<T, MessageCouponUpsertArgs<ExtArgs>>): Prisma__MessageCouponClient<$Result.GetResult<Prisma.$MessageCouponPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of MessageCoupons.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {MessageCouponCountArgs} args - Arguments to filter MessageCoupons to count.
     * @example
     * // Count the number of MessageCoupons
     * const count = await prisma.messageCoupon.count({
     *   where: {
     *     // ... the filter for the MessageCoupons we want to count
     *   }
     * })
    **/
    count<T extends MessageCouponCountArgs>(
      args?: Subset<T, MessageCouponCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], MessageCouponCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a MessageCoupon.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {MessageCouponAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends MessageCouponAggregateArgs>(args: Subset<T, MessageCouponAggregateArgs>): Prisma.PrismaPromise<GetMessageCouponAggregateType<T>>

    /**
     * Group by MessageCoupon.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {MessageCouponGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends MessageCouponGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: MessageCouponGroupByArgs['orderBy'] }
        : { orderBy?: MessageCouponGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, MessageCouponGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetMessageCouponGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the MessageCoupon model
   */
  readonly fields: MessageCouponFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for MessageCoupon.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__MessageCouponClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    message<T extends MessageDefaultArgs<ExtArgs> = {}>(args?: Subset<T, MessageDefaultArgs<ExtArgs>>): Prisma__MessageClient<$Result.GetResult<Prisma.$MessagePayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | Null, Null, ExtArgs, GlobalOmitOptions>
    coupon<T extends NegotiationCouponDefaultArgs<ExtArgs> = {}>(args?: Subset<T, NegotiationCouponDefaultArgs<ExtArgs>>): Prisma__NegotiationCouponClient<$Result.GetResult<Prisma.$NegotiationCouponPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | Null, Null, ExtArgs, GlobalOmitOptions>
    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>
  }




  /**
   * Fields of the MessageCoupon model
   */
  interface MessageCouponFieldRefs {
    readonly id: FieldRef<"MessageCoupon", 'String'>
    readonly messageId: FieldRef<"MessageCoupon", 'String'>
    readonly couponId: FieldRef<"MessageCoupon", 'String'>
    readonly couponVersion: FieldRef<"MessageCoupon", 'Int'>
    readonly createdAt: FieldRef<"MessageCoupon", 'DateTime'>
  }
    

  // Custom InputTypes
  /**
   * MessageCoupon findUnique
   */
  export type MessageCouponFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the MessageCoupon
     */
    select?: MessageCouponSelect<ExtArgs> | null
    /**
     * Omit specific fields from the MessageCoupon
     */
    omit?: MessageCouponOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: MessageCouponInclude<ExtArgs> | null
    /**
     * Filter, which MessageCoupon to fetch.
     */
    where: MessageCouponWhereUniqueInput
  }

  /**
   * MessageCoupon findUniqueOrThrow
   */
  export type MessageCouponFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the MessageCoupon
     */
    select?: MessageCouponSelect<ExtArgs> | null
    /**
     * Omit specific fields from the MessageCoupon
     */
    omit?: MessageCouponOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: MessageCouponInclude<ExtArgs> | null
    /**
     * Filter, which MessageCoupon to fetch.
     */
    where: MessageCouponWhereUniqueInput
  }

  /**
   * MessageCoupon findFirst
   */
  export type MessageCouponFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the MessageCoupon
     */
    select?: MessageCouponSelect<ExtArgs> | null
    /**
     * Omit specific fields from the MessageCoupon
     */
    omit?: MessageCouponOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: MessageCouponInclude<ExtArgs> | null
    /**
     * Filter, which MessageCoupon to fetch.
     */
    where?: MessageCouponWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of MessageCoupons to fetch.
     */
    orderBy?: MessageCouponOrderByWithRelationInput | MessageCouponOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for MessageCoupons.
     */
    cursor?: MessageCouponWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` MessageCoupons from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` MessageCoupons.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of MessageCoupons.
     */
    distinct?: MessageCouponScalarFieldEnum | MessageCouponScalarFieldEnum[]
  }

  /**
   * MessageCoupon findFirstOrThrow
   */
  export type MessageCouponFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the MessageCoupon
     */
    select?: MessageCouponSelect<ExtArgs> | null
    /**
     * Omit specific fields from the MessageCoupon
     */
    omit?: MessageCouponOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: MessageCouponInclude<ExtArgs> | null
    /**
     * Filter, which MessageCoupon to fetch.
     */
    where?: MessageCouponWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of MessageCoupons to fetch.
     */
    orderBy?: MessageCouponOrderByWithRelationInput | MessageCouponOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for MessageCoupons.
     */
    cursor?: MessageCouponWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` MessageCoupons from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` MessageCoupons.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of MessageCoupons.
     */
    distinct?: MessageCouponScalarFieldEnum | MessageCouponScalarFieldEnum[]
  }

  /**
   * MessageCoupon findMany
   */
  export type MessageCouponFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the MessageCoupon
     */
    select?: MessageCouponSelect<ExtArgs> | null
    /**
     * Omit specific fields from the MessageCoupon
     */
    omit?: MessageCouponOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: MessageCouponInclude<ExtArgs> | null
    /**
     * Filter, which MessageCoupons to fetch.
     */
    where?: MessageCouponWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of MessageCoupons to fetch.
     */
    orderBy?: MessageCouponOrderByWithRelationInput | MessageCouponOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing MessageCoupons.
     */
    cursor?: MessageCouponWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` MessageCoupons from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` MessageCoupons.
     */
    skip?: number
    distinct?: MessageCouponScalarFieldEnum | MessageCouponScalarFieldEnum[]
  }

  /**
   * MessageCoupon create
   */
  export type MessageCouponCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the MessageCoupon
     */
    select?: MessageCouponSelect<ExtArgs> | null
    /**
     * Omit specific fields from the MessageCoupon
     */
    omit?: MessageCouponOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: MessageCouponInclude<ExtArgs> | null
    /**
     * The data needed to create a MessageCoupon.
     */
    data: XOR<MessageCouponCreateInput, MessageCouponUncheckedCreateInput>
  }

  /**
   * MessageCoupon createMany
   */
  export type MessageCouponCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many MessageCoupons.
     */
    data: MessageCouponCreateManyInput | MessageCouponCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * MessageCoupon createManyAndReturn
   */
  export type MessageCouponCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the MessageCoupon
     */
    select?: MessageCouponSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the MessageCoupon
     */
    omit?: MessageCouponOmit<ExtArgs> | null
    /**
     * The data used to create many MessageCoupons.
     */
    data: MessageCouponCreateManyInput | MessageCouponCreateManyInput[]
    skipDuplicates?: boolean
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: MessageCouponIncludeCreateManyAndReturn<ExtArgs> | null
  }

  /**
   * MessageCoupon update
   */
  export type MessageCouponUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the MessageCoupon
     */
    select?: MessageCouponSelect<ExtArgs> | null
    /**
     * Omit specific fields from the MessageCoupon
     */
    omit?: MessageCouponOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: MessageCouponInclude<ExtArgs> | null
    /**
     * The data needed to update a MessageCoupon.
     */
    data: XOR<MessageCouponUpdateInput, MessageCouponUncheckedUpdateInput>
    /**
     * Choose, which MessageCoupon to update.
     */
    where: MessageCouponWhereUniqueInput
  }

  /**
   * MessageCoupon updateMany
   */
  export type MessageCouponUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update MessageCoupons.
     */
    data: XOR<MessageCouponUpdateManyMutationInput, MessageCouponUncheckedUpdateManyInput>
    /**
     * Filter which MessageCoupons to update
     */
    where?: MessageCouponWhereInput
    /**
     * Limit how many MessageCoupons to update.
     */
    limit?: number
  }

  /**
   * MessageCoupon updateManyAndReturn
   */
  export type MessageCouponUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the MessageCoupon
     */
    select?: MessageCouponSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the MessageCoupon
     */
    omit?: MessageCouponOmit<ExtArgs> | null
    /**
     * The data used to update MessageCoupons.
     */
    data: XOR<MessageCouponUpdateManyMutationInput, MessageCouponUncheckedUpdateManyInput>
    /**
     * Filter which MessageCoupons to update
     */
    where?: MessageCouponWhereInput
    /**
     * Limit how many MessageCoupons to update.
     */
    limit?: number
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: MessageCouponIncludeUpdateManyAndReturn<ExtArgs> | null
  }

  /**
   * MessageCoupon upsert
   */
  export type MessageCouponUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the MessageCoupon
     */
    select?: MessageCouponSelect<ExtArgs> | null
    /**
     * Omit specific fields from the MessageCoupon
     */
    omit?: MessageCouponOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: MessageCouponInclude<ExtArgs> | null
    /**
     * The filter to search for the MessageCoupon to update in case it exists.
     */
    where: MessageCouponWhereUniqueInput
    /**
     * In case the MessageCoupon found by the `where` argument doesn't exist, create a new MessageCoupon with this data.
     */
    create: XOR<MessageCouponCreateInput, MessageCouponUncheckedCreateInput>
    /**
     * In case the MessageCoupon was found with the provided `where` argument, update it with this data.
     */
    update: XOR<MessageCouponUpdateInput, MessageCouponUncheckedUpdateInput>
  }

  /**
   * MessageCoupon delete
   */
  export type MessageCouponDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the MessageCoupon
     */
    select?: MessageCouponSelect<ExtArgs> | null
    /**
     * Omit specific fields from the MessageCoupon
     */
    omit?: MessageCouponOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: MessageCouponInclude<ExtArgs> | null
    /**
     * Filter which MessageCoupon to delete.
     */
    where: MessageCouponWhereUniqueInput
  }

  /**
   * MessageCoupon deleteMany
   */
  export type MessageCouponDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which MessageCoupons to delete
     */
    where?: MessageCouponWhereInput
    /**
     * Limit how many MessageCoupons to delete.
     */
    limit?: number
  }

  /**
   * MessageCoupon without action
   */
  export type MessageCouponDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the MessageCoupon
     */
    select?: MessageCouponSelect<ExtArgs> | null
    /**
     * Omit specific fields from the MessageCoupon
     */
    omit?: MessageCouponOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: MessageCouponInclude<ExtArgs> | null
  }


  /**
   * Model NegotiationCoupon
   */

  export type AggregateNegotiationCoupon = {
    _count: NegotiationCouponCountAggregateOutputType | null
    _avg: NegotiationCouponAvgAggregateOutputType | null
    _sum: NegotiationCouponSumAggregateOutputType | null
    _min: NegotiationCouponMinAggregateOutputType | null
    _max: NegotiationCouponMaxAggregateOutputType | null
  }

  export type NegotiationCouponAvgAggregateOutputType = {
    finalPrice: number | null
    version: number | null
  }

  export type NegotiationCouponSumAggregateOutputType = {
    finalPrice: number | null
    version: number | null
  }

  export type NegotiationCouponMinAggregateOutputType = {
    id: string | null
    code: string | null
    negotiationId: string | null
    finalPrice: number | null
    expiresAt: Date | null
    status: $Enums.CouponStatus | null
    usedAt: Date | null
    usedInOrderId: string | null
    updateHistory: string | null
    version: number | null
    createdAt: Date | null
    updatedAt: Date | null
  }

  export type NegotiationCouponMaxAggregateOutputType = {
    id: string | null
    code: string | null
    negotiationId: string | null
    finalPrice: number | null
    expiresAt: Date | null
    status: $Enums.CouponStatus | null
    usedAt: Date | null
    usedInOrderId: string | null
    updateHistory: string | null
    version: number | null
    createdAt: Date | null
    updatedAt: Date | null
  }

  export type NegotiationCouponCountAggregateOutputType = {
    id: number
    code: number
    negotiationId: number
    finalPrice: number
    expiresAt: number
    status: number
    usedAt: number
    usedInOrderId: number
    updateHistory: number
    version: number
    createdAt: number
    updatedAt: number
    _all: number
  }


  export type NegotiationCouponAvgAggregateInputType = {
    finalPrice?: true
    version?: true
  }

  export type NegotiationCouponSumAggregateInputType = {
    finalPrice?: true
    version?: true
  }

  export type NegotiationCouponMinAggregateInputType = {
    id?: true
    code?: true
    negotiationId?: true
    finalPrice?: true
    expiresAt?: true
    status?: true
    usedAt?: true
    usedInOrderId?: true
    updateHistory?: true
    version?: true
    createdAt?: true
    updatedAt?: true
  }

  export type NegotiationCouponMaxAggregateInputType = {
    id?: true
    code?: true
    negotiationId?: true
    finalPrice?: true
    expiresAt?: true
    status?: true
    usedAt?: true
    usedInOrderId?: true
    updateHistory?: true
    version?: true
    createdAt?: true
    updatedAt?: true
  }

  export type NegotiationCouponCountAggregateInputType = {
    id?: true
    code?: true
    negotiationId?: true
    finalPrice?: true
    expiresAt?: true
    status?: true
    usedAt?: true
    usedInOrderId?: true
    updateHistory?: true
    version?: true
    createdAt?: true
    updatedAt?: true
    _all?: true
  }

  export type NegotiationCouponAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which NegotiationCoupon to aggregate.
     */
    where?: NegotiationCouponWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of NegotiationCoupons to fetch.
     */
    orderBy?: NegotiationCouponOrderByWithRelationInput | NegotiationCouponOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: NegotiationCouponWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` NegotiationCoupons from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` NegotiationCoupons.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned NegotiationCoupons
    **/
    _count?: true | NegotiationCouponCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to average
    **/
    _avg?: NegotiationCouponAvgAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to sum
    **/
    _sum?: NegotiationCouponSumAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: NegotiationCouponMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: NegotiationCouponMaxAggregateInputType
  }

  export type GetNegotiationCouponAggregateType<T extends NegotiationCouponAggregateArgs> = {
        [P in keyof T & keyof AggregateNegotiationCoupon]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateNegotiationCoupon[P]>
      : GetScalarType<T[P], AggregateNegotiationCoupon[P]>
  }




  export type NegotiationCouponGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: NegotiationCouponWhereInput
    orderBy?: NegotiationCouponOrderByWithAggregationInput | NegotiationCouponOrderByWithAggregationInput[]
    by: NegotiationCouponScalarFieldEnum[] | NegotiationCouponScalarFieldEnum
    having?: NegotiationCouponScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: NegotiationCouponCountAggregateInputType | true
    _avg?: NegotiationCouponAvgAggregateInputType
    _sum?: NegotiationCouponSumAggregateInputType
    _min?: NegotiationCouponMinAggregateInputType
    _max?: NegotiationCouponMaxAggregateInputType
  }

  export type NegotiationCouponGroupByOutputType = {
    id: string
    code: string
    negotiationId: string
    finalPrice: number
    expiresAt: Date
    status: $Enums.CouponStatus
    usedAt: Date | null
    usedInOrderId: string | null
    updateHistory: string
    version: number
    createdAt: Date
    updatedAt: Date
    _count: NegotiationCouponCountAggregateOutputType | null
    _avg: NegotiationCouponAvgAggregateOutputType | null
    _sum: NegotiationCouponSumAggregateOutputType | null
    _min: NegotiationCouponMinAggregateOutputType | null
    _max: NegotiationCouponMaxAggregateOutputType | null
  }

  type GetNegotiationCouponGroupByPayload<T extends NegotiationCouponGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<NegotiationCouponGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof NegotiationCouponGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], NegotiationCouponGroupByOutputType[P]>
            : GetScalarType<T[P], NegotiationCouponGroupByOutputType[P]>
        }
      >
    >


  export type NegotiationCouponSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    code?: boolean
    negotiationId?: boolean
    finalPrice?: boolean
    expiresAt?: boolean
    status?: boolean
    usedAt?: boolean
    usedInOrderId?: boolean
    updateHistory?: boolean
    version?: boolean
    createdAt?: boolean
    updatedAt?: boolean
    negotiation?: boolean | NegotiationDefaultArgs<ExtArgs>
    cartItems?: boolean | NegotiationCoupon$cartItemsArgs<ExtArgs>
    messageCoupons?: boolean | NegotiationCoupon$messageCouponsArgs<ExtArgs>
    _count?: boolean | NegotiationCouponCountOutputTypeDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["negotiationCoupon"]>

  export type NegotiationCouponSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    code?: boolean
    negotiationId?: boolean
    finalPrice?: boolean
    expiresAt?: boolean
    status?: boolean
    usedAt?: boolean
    usedInOrderId?: boolean
    updateHistory?: boolean
    version?: boolean
    createdAt?: boolean
    updatedAt?: boolean
    negotiation?: boolean | NegotiationDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["negotiationCoupon"]>

  export type NegotiationCouponSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    code?: boolean
    negotiationId?: boolean
    finalPrice?: boolean
    expiresAt?: boolean
    status?: boolean
    usedAt?: boolean
    usedInOrderId?: boolean
    updateHistory?: boolean
    version?: boolean
    createdAt?: boolean
    updatedAt?: boolean
    negotiation?: boolean | NegotiationDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["negotiationCoupon"]>

  export type NegotiationCouponSelectScalar = {
    id?: boolean
    code?: boolean
    negotiationId?: boolean
    finalPrice?: boolean
    expiresAt?: boolean
    status?: boolean
    usedAt?: boolean
    usedInOrderId?: boolean
    updateHistory?: boolean
    version?: boolean
    createdAt?: boolean
    updatedAt?: boolean
  }

  export type NegotiationCouponOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"id" | "code" | "negotiationId" | "finalPrice" | "expiresAt" | "status" | "usedAt" | "usedInOrderId" | "updateHistory" | "version" | "createdAt" | "updatedAt", ExtArgs["result"]["negotiationCoupon"]>
  export type NegotiationCouponInclude<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    negotiation?: boolean | NegotiationDefaultArgs<ExtArgs>
    cartItems?: boolean | NegotiationCoupon$cartItemsArgs<ExtArgs>
    messageCoupons?: boolean | NegotiationCoupon$messageCouponsArgs<ExtArgs>
    _count?: boolean | NegotiationCouponCountOutputTypeDefaultArgs<ExtArgs>
  }
  export type NegotiationCouponIncludeCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    negotiation?: boolean | NegotiationDefaultArgs<ExtArgs>
  }
  export type NegotiationCouponIncludeUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    negotiation?: boolean | NegotiationDefaultArgs<ExtArgs>
  }

  export type $NegotiationCouponPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "NegotiationCoupon"
    objects: {
      negotiation: Prisma.$NegotiationPayload<ExtArgs>
      cartItems: Prisma.$CartItemPayload<ExtArgs>[]
      messageCoupons: Prisma.$MessageCouponPayload<ExtArgs>[]
    }
    scalars: $Extensions.GetPayloadResult<{
      id: string
      code: string
      negotiationId: string
      finalPrice: number
      expiresAt: Date
      status: $Enums.CouponStatus
      usedAt: Date | null
      usedInOrderId: string | null
      updateHistory: string
      version: number
      createdAt: Date
      updatedAt: Date
    }, ExtArgs["result"]["negotiationCoupon"]>
    composites: {}
  }

  type NegotiationCouponGetPayload<S extends boolean | null | undefined | NegotiationCouponDefaultArgs> = $Result.GetResult<Prisma.$NegotiationCouponPayload, S>

  type NegotiationCouponCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<NegotiationCouponFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: NegotiationCouponCountAggregateInputType | true
    }

  export interface NegotiationCouponDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['NegotiationCoupon'], meta: { name: 'NegotiationCoupon' } }
    /**
     * Find zero or one NegotiationCoupon that matches the filter.
     * @param {NegotiationCouponFindUniqueArgs} args - Arguments to find a NegotiationCoupon
     * @example
     * // Get one NegotiationCoupon
     * const negotiationCoupon = await prisma.negotiationCoupon.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends NegotiationCouponFindUniqueArgs>(args: SelectSubset<T, NegotiationCouponFindUniqueArgs<ExtArgs>>): Prisma__NegotiationCouponClient<$Result.GetResult<Prisma.$NegotiationCouponPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one NegotiationCoupon that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {NegotiationCouponFindUniqueOrThrowArgs} args - Arguments to find a NegotiationCoupon
     * @example
     * // Get one NegotiationCoupon
     * const negotiationCoupon = await prisma.negotiationCoupon.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends NegotiationCouponFindUniqueOrThrowArgs>(args: SelectSubset<T, NegotiationCouponFindUniqueOrThrowArgs<ExtArgs>>): Prisma__NegotiationCouponClient<$Result.GetResult<Prisma.$NegotiationCouponPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first NegotiationCoupon that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {NegotiationCouponFindFirstArgs} args - Arguments to find a NegotiationCoupon
     * @example
     * // Get one NegotiationCoupon
     * const negotiationCoupon = await prisma.negotiationCoupon.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends NegotiationCouponFindFirstArgs>(args?: SelectSubset<T, NegotiationCouponFindFirstArgs<ExtArgs>>): Prisma__NegotiationCouponClient<$Result.GetResult<Prisma.$NegotiationCouponPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first NegotiationCoupon that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {NegotiationCouponFindFirstOrThrowArgs} args - Arguments to find a NegotiationCoupon
     * @example
     * // Get one NegotiationCoupon
     * const negotiationCoupon = await prisma.negotiationCoupon.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends NegotiationCouponFindFirstOrThrowArgs>(args?: SelectSubset<T, NegotiationCouponFindFirstOrThrowArgs<ExtArgs>>): Prisma__NegotiationCouponClient<$Result.GetResult<Prisma.$NegotiationCouponPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more NegotiationCoupons that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {NegotiationCouponFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all NegotiationCoupons
     * const negotiationCoupons = await prisma.negotiationCoupon.findMany()
     * 
     * // Get first 10 NegotiationCoupons
     * const negotiationCoupons = await prisma.negotiationCoupon.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const negotiationCouponWithIdOnly = await prisma.negotiationCoupon.findMany({ select: { id: true } })
     * 
     */
    findMany<T extends NegotiationCouponFindManyArgs>(args?: SelectSubset<T, NegotiationCouponFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$NegotiationCouponPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a NegotiationCoupon.
     * @param {NegotiationCouponCreateArgs} args - Arguments to create a NegotiationCoupon.
     * @example
     * // Create one NegotiationCoupon
     * const NegotiationCoupon = await prisma.negotiationCoupon.create({
     *   data: {
     *     // ... data to create a NegotiationCoupon
     *   }
     * })
     * 
     */
    create<T extends NegotiationCouponCreateArgs>(args: SelectSubset<T, NegotiationCouponCreateArgs<ExtArgs>>): Prisma__NegotiationCouponClient<$Result.GetResult<Prisma.$NegotiationCouponPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many NegotiationCoupons.
     * @param {NegotiationCouponCreateManyArgs} args - Arguments to create many NegotiationCoupons.
     * @example
     * // Create many NegotiationCoupons
     * const negotiationCoupon = await prisma.negotiationCoupon.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends NegotiationCouponCreateManyArgs>(args?: SelectSubset<T, NegotiationCouponCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many NegotiationCoupons and returns the data saved in the database.
     * @param {NegotiationCouponCreateManyAndReturnArgs} args - Arguments to create many NegotiationCoupons.
     * @example
     * // Create many NegotiationCoupons
     * const negotiationCoupon = await prisma.negotiationCoupon.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many NegotiationCoupons and only return the `id`
     * const negotiationCouponWithIdOnly = await prisma.negotiationCoupon.createManyAndReturn({
     *   select: { id: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends NegotiationCouponCreateManyAndReturnArgs>(args?: SelectSubset<T, NegotiationCouponCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$NegotiationCouponPayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a NegotiationCoupon.
     * @param {NegotiationCouponDeleteArgs} args - Arguments to delete one NegotiationCoupon.
     * @example
     * // Delete one NegotiationCoupon
     * const NegotiationCoupon = await prisma.negotiationCoupon.delete({
     *   where: {
     *     // ... filter to delete one NegotiationCoupon
     *   }
     * })
     * 
     */
    delete<T extends NegotiationCouponDeleteArgs>(args: SelectSubset<T, NegotiationCouponDeleteArgs<ExtArgs>>): Prisma__NegotiationCouponClient<$Result.GetResult<Prisma.$NegotiationCouponPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one NegotiationCoupon.
     * @param {NegotiationCouponUpdateArgs} args - Arguments to update one NegotiationCoupon.
     * @example
     * // Update one NegotiationCoupon
     * const negotiationCoupon = await prisma.negotiationCoupon.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends NegotiationCouponUpdateArgs>(args: SelectSubset<T, NegotiationCouponUpdateArgs<ExtArgs>>): Prisma__NegotiationCouponClient<$Result.GetResult<Prisma.$NegotiationCouponPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more NegotiationCoupons.
     * @param {NegotiationCouponDeleteManyArgs} args - Arguments to filter NegotiationCoupons to delete.
     * @example
     * // Delete a few NegotiationCoupons
     * const { count } = await prisma.negotiationCoupon.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends NegotiationCouponDeleteManyArgs>(args?: SelectSubset<T, NegotiationCouponDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more NegotiationCoupons.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {NegotiationCouponUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many NegotiationCoupons
     * const negotiationCoupon = await prisma.negotiationCoupon.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends NegotiationCouponUpdateManyArgs>(args: SelectSubset<T, NegotiationCouponUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more NegotiationCoupons and returns the data updated in the database.
     * @param {NegotiationCouponUpdateManyAndReturnArgs} args - Arguments to update many NegotiationCoupons.
     * @example
     * // Update many NegotiationCoupons
     * const negotiationCoupon = await prisma.negotiationCoupon.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more NegotiationCoupons and only return the `id`
     * const negotiationCouponWithIdOnly = await prisma.negotiationCoupon.updateManyAndReturn({
     *   select: { id: true },
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    updateManyAndReturn<T extends NegotiationCouponUpdateManyAndReturnArgs>(args: SelectSubset<T, NegotiationCouponUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$NegotiationCouponPayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one NegotiationCoupon.
     * @param {NegotiationCouponUpsertArgs} args - Arguments to update or create a NegotiationCoupon.
     * @example
     * // Update or create a NegotiationCoupon
     * const negotiationCoupon = await prisma.negotiationCoupon.upsert({
     *   create: {
     *     // ... data to create a NegotiationCoupon
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the NegotiationCoupon we want to update
     *   }
     * })
     */
    upsert<T extends NegotiationCouponUpsertArgs>(args: SelectSubset<T, NegotiationCouponUpsertArgs<ExtArgs>>): Prisma__NegotiationCouponClient<$Result.GetResult<Prisma.$NegotiationCouponPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of NegotiationCoupons.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {NegotiationCouponCountArgs} args - Arguments to filter NegotiationCoupons to count.
     * @example
     * // Count the number of NegotiationCoupons
     * const count = await prisma.negotiationCoupon.count({
     *   where: {
     *     // ... the filter for the NegotiationCoupons we want to count
     *   }
     * })
    **/
    count<T extends NegotiationCouponCountArgs>(
      args?: Subset<T, NegotiationCouponCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], NegotiationCouponCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a NegotiationCoupon.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {NegotiationCouponAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends NegotiationCouponAggregateArgs>(args: Subset<T, NegotiationCouponAggregateArgs>): Prisma.PrismaPromise<GetNegotiationCouponAggregateType<T>>

    /**
     * Group by NegotiationCoupon.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {NegotiationCouponGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends NegotiationCouponGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: NegotiationCouponGroupByArgs['orderBy'] }
        : { orderBy?: NegotiationCouponGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, NegotiationCouponGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetNegotiationCouponGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the NegotiationCoupon model
   */
  readonly fields: NegotiationCouponFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for NegotiationCoupon.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__NegotiationCouponClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    negotiation<T extends NegotiationDefaultArgs<ExtArgs> = {}>(args?: Subset<T, NegotiationDefaultArgs<ExtArgs>>): Prisma__NegotiationClient<$Result.GetResult<Prisma.$NegotiationPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | Null, Null, ExtArgs, GlobalOmitOptions>
    cartItems<T extends NegotiationCoupon$cartItemsArgs<ExtArgs> = {}>(args?: Subset<T, NegotiationCoupon$cartItemsArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$CartItemPayload<ExtArgs>, T, "findMany", GlobalOmitOptions> | Null>
    messageCoupons<T extends NegotiationCoupon$messageCouponsArgs<ExtArgs> = {}>(args?: Subset<T, NegotiationCoupon$messageCouponsArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$MessageCouponPayload<ExtArgs>, T, "findMany", GlobalOmitOptions> | Null>
    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>
  }




  /**
   * Fields of the NegotiationCoupon model
   */
  interface NegotiationCouponFieldRefs {
    readonly id: FieldRef<"NegotiationCoupon", 'String'>
    readonly code: FieldRef<"NegotiationCoupon", 'String'>
    readonly negotiationId: FieldRef<"NegotiationCoupon", 'String'>
    readonly finalPrice: FieldRef<"NegotiationCoupon", 'Int'>
    readonly expiresAt: FieldRef<"NegotiationCoupon", 'DateTime'>
    readonly status: FieldRef<"NegotiationCoupon", 'CouponStatus'>
    readonly usedAt: FieldRef<"NegotiationCoupon", 'DateTime'>
    readonly usedInOrderId: FieldRef<"NegotiationCoupon", 'String'>
    readonly updateHistory: FieldRef<"NegotiationCoupon", 'String'>
    readonly version: FieldRef<"NegotiationCoupon", 'Int'>
    readonly createdAt: FieldRef<"NegotiationCoupon", 'DateTime'>
    readonly updatedAt: FieldRef<"NegotiationCoupon", 'DateTime'>
  }
    

  // Custom InputTypes
  /**
   * NegotiationCoupon findUnique
   */
  export type NegotiationCouponFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the NegotiationCoupon
     */
    select?: NegotiationCouponSelect<ExtArgs> | null
    /**
     * Omit specific fields from the NegotiationCoupon
     */
    omit?: NegotiationCouponOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: NegotiationCouponInclude<ExtArgs> | null
    /**
     * Filter, which NegotiationCoupon to fetch.
     */
    where: NegotiationCouponWhereUniqueInput
  }

  /**
   * NegotiationCoupon findUniqueOrThrow
   */
  export type NegotiationCouponFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the NegotiationCoupon
     */
    select?: NegotiationCouponSelect<ExtArgs> | null
    /**
     * Omit specific fields from the NegotiationCoupon
     */
    omit?: NegotiationCouponOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: NegotiationCouponInclude<ExtArgs> | null
    /**
     * Filter, which NegotiationCoupon to fetch.
     */
    where: NegotiationCouponWhereUniqueInput
  }

  /**
   * NegotiationCoupon findFirst
   */
  export type NegotiationCouponFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the NegotiationCoupon
     */
    select?: NegotiationCouponSelect<ExtArgs> | null
    /**
     * Omit specific fields from the NegotiationCoupon
     */
    omit?: NegotiationCouponOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: NegotiationCouponInclude<ExtArgs> | null
    /**
     * Filter, which NegotiationCoupon to fetch.
     */
    where?: NegotiationCouponWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of NegotiationCoupons to fetch.
     */
    orderBy?: NegotiationCouponOrderByWithRelationInput | NegotiationCouponOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for NegotiationCoupons.
     */
    cursor?: NegotiationCouponWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` NegotiationCoupons from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` NegotiationCoupons.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of NegotiationCoupons.
     */
    distinct?: NegotiationCouponScalarFieldEnum | NegotiationCouponScalarFieldEnum[]
  }

  /**
   * NegotiationCoupon findFirstOrThrow
   */
  export type NegotiationCouponFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the NegotiationCoupon
     */
    select?: NegotiationCouponSelect<ExtArgs> | null
    /**
     * Omit specific fields from the NegotiationCoupon
     */
    omit?: NegotiationCouponOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: NegotiationCouponInclude<ExtArgs> | null
    /**
     * Filter, which NegotiationCoupon to fetch.
     */
    where?: NegotiationCouponWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of NegotiationCoupons to fetch.
     */
    orderBy?: NegotiationCouponOrderByWithRelationInput | NegotiationCouponOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for NegotiationCoupons.
     */
    cursor?: NegotiationCouponWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` NegotiationCoupons from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` NegotiationCoupons.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of NegotiationCoupons.
     */
    distinct?: NegotiationCouponScalarFieldEnum | NegotiationCouponScalarFieldEnum[]
  }

  /**
   * NegotiationCoupon findMany
   */
  export type NegotiationCouponFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the NegotiationCoupon
     */
    select?: NegotiationCouponSelect<ExtArgs> | null
    /**
     * Omit specific fields from the NegotiationCoupon
     */
    omit?: NegotiationCouponOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: NegotiationCouponInclude<ExtArgs> | null
    /**
     * Filter, which NegotiationCoupons to fetch.
     */
    where?: NegotiationCouponWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of NegotiationCoupons to fetch.
     */
    orderBy?: NegotiationCouponOrderByWithRelationInput | NegotiationCouponOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing NegotiationCoupons.
     */
    cursor?: NegotiationCouponWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` NegotiationCoupons from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` NegotiationCoupons.
     */
    skip?: number
    distinct?: NegotiationCouponScalarFieldEnum | NegotiationCouponScalarFieldEnum[]
  }

  /**
   * NegotiationCoupon create
   */
  export type NegotiationCouponCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the NegotiationCoupon
     */
    select?: NegotiationCouponSelect<ExtArgs> | null
    /**
     * Omit specific fields from the NegotiationCoupon
     */
    omit?: NegotiationCouponOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: NegotiationCouponInclude<ExtArgs> | null
    /**
     * The data needed to create a NegotiationCoupon.
     */
    data: XOR<NegotiationCouponCreateInput, NegotiationCouponUncheckedCreateInput>
  }

  /**
   * NegotiationCoupon createMany
   */
  export type NegotiationCouponCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many NegotiationCoupons.
     */
    data: NegotiationCouponCreateManyInput | NegotiationCouponCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * NegotiationCoupon createManyAndReturn
   */
  export type NegotiationCouponCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the NegotiationCoupon
     */
    select?: NegotiationCouponSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the NegotiationCoupon
     */
    omit?: NegotiationCouponOmit<ExtArgs> | null
    /**
     * The data used to create many NegotiationCoupons.
     */
    data: NegotiationCouponCreateManyInput | NegotiationCouponCreateManyInput[]
    skipDuplicates?: boolean
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: NegotiationCouponIncludeCreateManyAndReturn<ExtArgs> | null
  }

  /**
   * NegotiationCoupon update
   */
  export type NegotiationCouponUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the NegotiationCoupon
     */
    select?: NegotiationCouponSelect<ExtArgs> | null
    /**
     * Omit specific fields from the NegotiationCoupon
     */
    omit?: NegotiationCouponOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: NegotiationCouponInclude<ExtArgs> | null
    /**
     * The data needed to update a NegotiationCoupon.
     */
    data: XOR<NegotiationCouponUpdateInput, NegotiationCouponUncheckedUpdateInput>
    /**
     * Choose, which NegotiationCoupon to update.
     */
    where: NegotiationCouponWhereUniqueInput
  }

  /**
   * NegotiationCoupon updateMany
   */
  export type NegotiationCouponUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update NegotiationCoupons.
     */
    data: XOR<NegotiationCouponUpdateManyMutationInput, NegotiationCouponUncheckedUpdateManyInput>
    /**
     * Filter which NegotiationCoupons to update
     */
    where?: NegotiationCouponWhereInput
    /**
     * Limit how many NegotiationCoupons to update.
     */
    limit?: number
  }

  /**
   * NegotiationCoupon updateManyAndReturn
   */
  export type NegotiationCouponUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the NegotiationCoupon
     */
    select?: NegotiationCouponSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the NegotiationCoupon
     */
    omit?: NegotiationCouponOmit<ExtArgs> | null
    /**
     * The data used to update NegotiationCoupons.
     */
    data: XOR<NegotiationCouponUpdateManyMutationInput, NegotiationCouponUncheckedUpdateManyInput>
    /**
     * Filter which NegotiationCoupons to update
     */
    where?: NegotiationCouponWhereInput
    /**
     * Limit how many NegotiationCoupons to update.
     */
    limit?: number
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: NegotiationCouponIncludeUpdateManyAndReturn<ExtArgs> | null
  }

  /**
   * NegotiationCoupon upsert
   */
  export type NegotiationCouponUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the NegotiationCoupon
     */
    select?: NegotiationCouponSelect<ExtArgs> | null
    /**
     * Omit specific fields from the NegotiationCoupon
     */
    omit?: NegotiationCouponOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: NegotiationCouponInclude<ExtArgs> | null
    /**
     * The filter to search for the NegotiationCoupon to update in case it exists.
     */
    where: NegotiationCouponWhereUniqueInput
    /**
     * In case the NegotiationCoupon found by the `where` argument doesn't exist, create a new NegotiationCoupon with this data.
     */
    create: XOR<NegotiationCouponCreateInput, NegotiationCouponUncheckedCreateInput>
    /**
     * In case the NegotiationCoupon was found with the provided `where` argument, update it with this data.
     */
    update: XOR<NegotiationCouponUpdateInput, NegotiationCouponUncheckedUpdateInput>
  }

  /**
   * NegotiationCoupon delete
   */
  export type NegotiationCouponDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the NegotiationCoupon
     */
    select?: NegotiationCouponSelect<ExtArgs> | null
    /**
     * Omit specific fields from the NegotiationCoupon
     */
    omit?: NegotiationCouponOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: NegotiationCouponInclude<ExtArgs> | null
    /**
     * Filter which NegotiationCoupon to delete.
     */
    where: NegotiationCouponWhereUniqueInput
  }

  /**
   * NegotiationCoupon deleteMany
   */
  export type NegotiationCouponDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which NegotiationCoupons to delete
     */
    where?: NegotiationCouponWhereInput
    /**
     * Limit how many NegotiationCoupons to delete.
     */
    limit?: number
  }

  /**
   * NegotiationCoupon.cartItems
   */
  export type NegotiationCoupon$cartItemsArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the CartItem
     */
    select?: CartItemSelect<ExtArgs> | null
    /**
     * Omit specific fields from the CartItem
     */
    omit?: CartItemOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CartItemInclude<ExtArgs> | null
    where?: CartItemWhereInput
    orderBy?: CartItemOrderByWithRelationInput | CartItemOrderByWithRelationInput[]
    cursor?: CartItemWhereUniqueInput
    take?: number
    skip?: number
    distinct?: CartItemScalarFieldEnum | CartItemScalarFieldEnum[]
  }

  /**
   * NegotiationCoupon.messageCoupons
   */
  export type NegotiationCoupon$messageCouponsArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the MessageCoupon
     */
    select?: MessageCouponSelect<ExtArgs> | null
    /**
     * Omit specific fields from the MessageCoupon
     */
    omit?: MessageCouponOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: MessageCouponInclude<ExtArgs> | null
    where?: MessageCouponWhereInput
    orderBy?: MessageCouponOrderByWithRelationInput | MessageCouponOrderByWithRelationInput[]
    cursor?: MessageCouponWhereUniqueInput
    take?: number
    skip?: number
    distinct?: MessageCouponScalarFieldEnum | MessageCouponScalarFieldEnum[]
  }

  /**
   * NegotiationCoupon without action
   */
  export type NegotiationCouponDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the NegotiationCoupon
     */
    select?: NegotiationCouponSelect<ExtArgs> | null
    /**
     * Omit specific fields from the NegotiationCoupon
     */
    omit?: NegotiationCouponOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: NegotiationCouponInclude<ExtArgs> | null
  }


  /**
   * Model Order
   */

  export type AggregateOrder = {
    _count: OrderCountAggregateOutputType | null
    _avg: OrderAvgAggregateOutputType | null
    _sum: OrderSumAggregateOutputType | null
    _min: OrderMinAggregateOutputType | null
    _max: OrderMaxAggregateOutputType | null
  }

  export type OrderAvgAggregateOutputType = {
    totalAmount: number | null
  }

  export type OrderSumAggregateOutputType = {
    totalAmount: number | null
  }

  export type OrderMinAggregateOutputType = {
    id: string | null
    buyerId: string | null
    totalAmount: number | null
    status: $Enums.OrderStatus | null
    buyerPhone: string | null
    buyerEmail: string | null
    relayPointId: string | null
    createdAt: Date | null
    updatedAt: Date | null
  }

  export type OrderMaxAggregateOutputType = {
    id: string | null
    buyerId: string | null
    totalAmount: number | null
    status: $Enums.OrderStatus | null
    buyerPhone: string | null
    buyerEmail: string | null
    relayPointId: string | null
    createdAt: Date | null
    updatedAt: Date | null
  }

  export type OrderCountAggregateOutputType = {
    id: number
    buyerId: number
    totalAmount: number
    status: number
    buyerPhone: number
    buyerEmail: number
    relayPointId: number
    createdAt: number
    updatedAt: number
    _all: number
  }


  export type OrderAvgAggregateInputType = {
    totalAmount?: true
  }

  export type OrderSumAggregateInputType = {
    totalAmount?: true
  }

  export type OrderMinAggregateInputType = {
    id?: true
    buyerId?: true
    totalAmount?: true
    status?: true
    buyerPhone?: true
    buyerEmail?: true
    relayPointId?: true
    createdAt?: true
    updatedAt?: true
  }

  export type OrderMaxAggregateInputType = {
    id?: true
    buyerId?: true
    totalAmount?: true
    status?: true
    buyerPhone?: true
    buyerEmail?: true
    relayPointId?: true
    createdAt?: true
    updatedAt?: true
  }

  export type OrderCountAggregateInputType = {
    id?: true
    buyerId?: true
    totalAmount?: true
    status?: true
    buyerPhone?: true
    buyerEmail?: true
    relayPointId?: true
    createdAt?: true
    updatedAt?: true
    _all?: true
  }

  export type OrderAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which Order to aggregate.
     */
    where?: OrderWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Orders to fetch.
     */
    orderBy?: OrderOrderByWithRelationInput | OrderOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: OrderWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Orders from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Orders.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned Orders
    **/
    _count?: true | OrderCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to average
    **/
    _avg?: OrderAvgAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to sum
    **/
    _sum?: OrderSumAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: OrderMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: OrderMaxAggregateInputType
  }

  export type GetOrderAggregateType<T extends OrderAggregateArgs> = {
        [P in keyof T & keyof AggregateOrder]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateOrder[P]>
      : GetScalarType<T[P], AggregateOrder[P]>
  }




  export type OrderGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: OrderWhereInput
    orderBy?: OrderOrderByWithAggregationInput | OrderOrderByWithAggregationInput[]
    by: OrderScalarFieldEnum[] | OrderScalarFieldEnum
    having?: OrderScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: OrderCountAggregateInputType | true
    _avg?: OrderAvgAggregateInputType
    _sum?: OrderSumAggregateInputType
    _min?: OrderMinAggregateInputType
    _max?: OrderMaxAggregateInputType
  }

  export type OrderGroupByOutputType = {
    id: string
    buyerId: string
    totalAmount: number
    status: $Enums.OrderStatus
    buyerPhone: string
    buyerEmail: string
    relayPointId: string
    createdAt: Date
    updatedAt: Date
    _count: OrderCountAggregateOutputType | null
    _avg: OrderAvgAggregateOutputType | null
    _sum: OrderSumAggregateOutputType | null
    _min: OrderMinAggregateOutputType | null
    _max: OrderMaxAggregateOutputType | null
  }

  type GetOrderGroupByPayload<T extends OrderGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<OrderGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof OrderGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], OrderGroupByOutputType[P]>
            : GetScalarType<T[P], OrderGroupByOutputType[P]>
        }
      >
    >


  export type OrderSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    buyerId?: boolean
    totalAmount?: boolean
    status?: boolean
    buyerPhone?: boolean
    buyerEmail?: boolean
    relayPointId?: boolean
    createdAt?: boolean
    updatedAt?: boolean
    items?: boolean | Order$itemsArgs<ExtArgs>
    escrows?: boolean | Order$escrowsArgs<ExtArgs>
    _count?: boolean | OrderCountOutputTypeDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["order"]>

  export type OrderSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    buyerId?: boolean
    totalAmount?: boolean
    status?: boolean
    buyerPhone?: boolean
    buyerEmail?: boolean
    relayPointId?: boolean
    createdAt?: boolean
    updatedAt?: boolean
  }, ExtArgs["result"]["order"]>

  export type OrderSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    buyerId?: boolean
    totalAmount?: boolean
    status?: boolean
    buyerPhone?: boolean
    buyerEmail?: boolean
    relayPointId?: boolean
    createdAt?: boolean
    updatedAt?: boolean
  }, ExtArgs["result"]["order"]>

  export type OrderSelectScalar = {
    id?: boolean
    buyerId?: boolean
    totalAmount?: boolean
    status?: boolean
    buyerPhone?: boolean
    buyerEmail?: boolean
    relayPointId?: boolean
    createdAt?: boolean
    updatedAt?: boolean
  }

  export type OrderOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"id" | "buyerId" | "totalAmount" | "status" | "buyerPhone" | "buyerEmail" | "relayPointId" | "createdAt" | "updatedAt", ExtArgs["result"]["order"]>
  export type OrderInclude<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    items?: boolean | Order$itemsArgs<ExtArgs>
    escrows?: boolean | Order$escrowsArgs<ExtArgs>
    _count?: boolean | OrderCountOutputTypeDefaultArgs<ExtArgs>
  }
  export type OrderIncludeCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {}
  export type OrderIncludeUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {}

  export type $OrderPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "Order"
    objects: {
      items: Prisma.$OrderItemPayload<ExtArgs>[]
      escrows: Prisma.$EscrowPayload<ExtArgs>[]
    }
    scalars: $Extensions.GetPayloadResult<{
      id: string
      buyerId: string
      totalAmount: number
      status: $Enums.OrderStatus
      buyerPhone: string
      buyerEmail: string
      relayPointId: string
      createdAt: Date
      updatedAt: Date
    }, ExtArgs["result"]["order"]>
    composites: {}
  }

  type OrderGetPayload<S extends boolean | null | undefined | OrderDefaultArgs> = $Result.GetResult<Prisma.$OrderPayload, S>

  type OrderCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<OrderFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: OrderCountAggregateInputType | true
    }

  export interface OrderDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['Order'], meta: { name: 'Order' } }
    /**
     * Find zero or one Order that matches the filter.
     * @param {OrderFindUniqueArgs} args - Arguments to find a Order
     * @example
     * // Get one Order
     * const order = await prisma.order.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends OrderFindUniqueArgs>(args: SelectSubset<T, OrderFindUniqueArgs<ExtArgs>>): Prisma__OrderClient<$Result.GetResult<Prisma.$OrderPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one Order that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {OrderFindUniqueOrThrowArgs} args - Arguments to find a Order
     * @example
     * // Get one Order
     * const order = await prisma.order.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends OrderFindUniqueOrThrowArgs>(args: SelectSubset<T, OrderFindUniqueOrThrowArgs<ExtArgs>>): Prisma__OrderClient<$Result.GetResult<Prisma.$OrderPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first Order that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {OrderFindFirstArgs} args - Arguments to find a Order
     * @example
     * // Get one Order
     * const order = await prisma.order.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends OrderFindFirstArgs>(args?: SelectSubset<T, OrderFindFirstArgs<ExtArgs>>): Prisma__OrderClient<$Result.GetResult<Prisma.$OrderPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first Order that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {OrderFindFirstOrThrowArgs} args - Arguments to find a Order
     * @example
     * // Get one Order
     * const order = await prisma.order.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends OrderFindFirstOrThrowArgs>(args?: SelectSubset<T, OrderFindFirstOrThrowArgs<ExtArgs>>): Prisma__OrderClient<$Result.GetResult<Prisma.$OrderPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more Orders that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {OrderFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all Orders
     * const orders = await prisma.order.findMany()
     * 
     * // Get first 10 Orders
     * const orders = await prisma.order.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const orderWithIdOnly = await prisma.order.findMany({ select: { id: true } })
     * 
     */
    findMany<T extends OrderFindManyArgs>(args?: SelectSubset<T, OrderFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$OrderPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a Order.
     * @param {OrderCreateArgs} args - Arguments to create a Order.
     * @example
     * // Create one Order
     * const Order = await prisma.order.create({
     *   data: {
     *     // ... data to create a Order
     *   }
     * })
     * 
     */
    create<T extends OrderCreateArgs>(args: SelectSubset<T, OrderCreateArgs<ExtArgs>>): Prisma__OrderClient<$Result.GetResult<Prisma.$OrderPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many Orders.
     * @param {OrderCreateManyArgs} args - Arguments to create many Orders.
     * @example
     * // Create many Orders
     * const order = await prisma.order.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends OrderCreateManyArgs>(args?: SelectSubset<T, OrderCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many Orders and returns the data saved in the database.
     * @param {OrderCreateManyAndReturnArgs} args - Arguments to create many Orders.
     * @example
     * // Create many Orders
     * const order = await prisma.order.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many Orders and only return the `id`
     * const orderWithIdOnly = await prisma.order.createManyAndReturn({
     *   select: { id: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends OrderCreateManyAndReturnArgs>(args?: SelectSubset<T, OrderCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$OrderPayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a Order.
     * @param {OrderDeleteArgs} args - Arguments to delete one Order.
     * @example
     * // Delete one Order
     * const Order = await prisma.order.delete({
     *   where: {
     *     // ... filter to delete one Order
     *   }
     * })
     * 
     */
    delete<T extends OrderDeleteArgs>(args: SelectSubset<T, OrderDeleteArgs<ExtArgs>>): Prisma__OrderClient<$Result.GetResult<Prisma.$OrderPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one Order.
     * @param {OrderUpdateArgs} args - Arguments to update one Order.
     * @example
     * // Update one Order
     * const order = await prisma.order.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends OrderUpdateArgs>(args: SelectSubset<T, OrderUpdateArgs<ExtArgs>>): Prisma__OrderClient<$Result.GetResult<Prisma.$OrderPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more Orders.
     * @param {OrderDeleteManyArgs} args - Arguments to filter Orders to delete.
     * @example
     * // Delete a few Orders
     * const { count } = await prisma.order.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends OrderDeleteManyArgs>(args?: SelectSubset<T, OrderDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more Orders.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {OrderUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many Orders
     * const order = await prisma.order.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends OrderUpdateManyArgs>(args: SelectSubset<T, OrderUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more Orders and returns the data updated in the database.
     * @param {OrderUpdateManyAndReturnArgs} args - Arguments to update many Orders.
     * @example
     * // Update many Orders
     * const order = await prisma.order.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more Orders and only return the `id`
     * const orderWithIdOnly = await prisma.order.updateManyAndReturn({
     *   select: { id: true },
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    updateManyAndReturn<T extends OrderUpdateManyAndReturnArgs>(args: SelectSubset<T, OrderUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$OrderPayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one Order.
     * @param {OrderUpsertArgs} args - Arguments to update or create a Order.
     * @example
     * // Update or create a Order
     * const order = await prisma.order.upsert({
     *   create: {
     *     // ... data to create a Order
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the Order we want to update
     *   }
     * })
     */
    upsert<T extends OrderUpsertArgs>(args: SelectSubset<T, OrderUpsertArgs<ExtArgs>>): Prisma__OrderClient<$Result.GetResult<Prisma.$OrderPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of Orders.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {OrderCountArgs} args - Arguments to filter Orders to count.
     * @example
     * // Count the number of Orders
     * const count = await prisma.order.count({
     *   where: {
     *     // ... the filter for the Orders we want to count
     *   }
     * })
    **/
    count<T extends OrderCountArgs>(
      args?: Subset<T, OrderCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], OrderCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a Order.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {OrderAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends OrderAggregateArgs>(args: Subset<T, OrderAggregateArgs>): Prisma.PrismaPromise<GetOrderAggregateType<T>>

    /**
     * Group by Order.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {OrderGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends OrderGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: OrderGroupByArgs['orderBy'] }
        : { orderBy?: OrderGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, OrderGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetOrderGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the Order model
   */
  readonly fields: OrderFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for Order.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__OrderClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    items<T extends Order$itemsArgs<ExtArgs> = {}>(args?: Subset<T, Order$itemsArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$OrderItemPayload<ExtArgs>, T, "findMany", GlobalOmitOptions> | Null>
    escrows<T extends Order$escrowsArgs<ExtArgs> = {}>(args?: Subset<T, Order$escrowsArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$EscrowPayload<ExtArgs>, T, "findMany", GlobalOmitOptions> | Null>
    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>
  }




  /**
   * Fields of the Order model
   */
  interface OrderFieldRefs {
    readonly id: FieldRef<"Order", 'String'>
    readonly buyerId: FieldRef<"Order", 'String'>
    readonly totalAmount: FieldRef<"Order", 'Int'>
    readonly status: FieldRef<"Order", 'OrderStatus'>
    readonly buyerPhone: FieldRef<"Order", 'String'>
    readonly buyerEmail: FieldRef<"Order", 'String'>
    readonly relayPointId: FieldRef<"Order", 'String'>
    readonly createdAt: FieldRef<"Order", 'DateTime'>
    readonly updatedAt: FieldRef<"Order", 'DateTime'>
  }
    

  // Custom InputTypes
  /**
   * Order findUnique
   */
  export type OrderFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Order
     */
    select?: OrderSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Order
     */
    omit?: OrderOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: OrderInclude<ExtArgs> | null
    /**
     * Filter, which Order to fetch.
     */
    where: OrderWhereUniqueInput
  }

  /**
   * Order findUniqueOrThrow
   */
  export type OrderFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Order
     */
    select?: OrderSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Order
     */
    omit?: OrderOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: OrderInclude<ExtArgs> | null
    /**
     * Filter, which Order to fetch.
     */
    where: OrderWhereUniqueInput
  }

  /**
   * Order findFirst
   */
  export type OrderFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Order
     */
    select?: OrderSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Order
     */
    omit?: OrderOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: OrderInclude<ExtArgs> | null
    /**
     * Filter, which Order to fetch.
     */
    where?: OrderWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Orders to fetch.
     */
    orderBy?: OrderOrderByWithRelationInput | OrderOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for Orders.
     */
    cursor?: OrderWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Orders from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Orders.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of Orders.
     */
    distinct?: OrderScalarFieldEnum | OrderScalarFieldEnum[]
  }

  /**
   * Order findFirstOrThrow
   */
  export type OrderFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Order
     */
    select?: OrderSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Order
     */
    omit?: OrderOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: OrderInclude<ExtArgs> | null
    /**
     * Filter, which Order to fetch.
     */
    where?: OrderWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Orders to fetch.
     */
    orderBy?: OrderOrderByWithRelationInput | OrderOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for Orders.
     */
    cursor?: OrderWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Orders from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Orders.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of Orders.
     */
    distinct?: OrderScalarFieldEnum | OrderScalarFieldEnum[]
  }

  /**
   * Order findMany
   */
  export type OrderFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Order
     */
    select?: OrderSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Order
     */
    omit?: OrderOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: OrderInclude<ExtArgs> | null
    /**
     * Filter, which Orders to fetch.
     */
    where?: OrderWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Orders to fetch.
     */
    orderBy?: OrderOrderByWithRelationInput | OrderOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing Orders.
     */
    cursor?: OrderWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Orders from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Orders.
     */
    skip?: number
    distinct?: OrderScalarFieldEnum | OrderScalarFieldEnum[]
  }

  /**
   * Order create
   */
  export type OrderCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Order
     */
    select?: OrderSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Order
     */
    omit?: OrderOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: OrderInclude<ExtArgs> | null
    /**
     * The data needed to create a Order.
     */
    data: XOR<OrderCreateInput, OrderUncheckedCreateInput>
  }

  /**
   * Order createMany
   */
  export type OrderCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many Orders.
     */
    data: OrderCreateManyInput | OrderCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * Order createManyAndReturn
   */
  export type OrderCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Order
     */
    select?: OrderSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the Order
     */
    omit?: OrderOmit<ExtArgs> | null
    /**
     * The data used to create many Orders.
     */
    data: OrderCreateManyInput | OrderCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * Order update
   */
  export type OrderUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Order
     */
    select?: OrderSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Order
     */
    omit?: OrderOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: OrderInclude<ExtArgs> | null
    /**
     * The data needed to update a Order.
     */
    data: XOR<OrderUpdateInput, OrderUncheckedUpdateInput>
    /**
     * Choose, which Order to update.
     */
    where: OrderWhereUniqueInput
  }

  /**
   * Order updateMany
   */
  export type OrderUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update Orders.
     */
    data: XOR<OrderUpdateManyMutationInput, OrderUncheckedUpdateManyInput>
    /**
     * Filter which Orders to update
     */
    where?: OrderWhereInput
    /**
     * Limit how many Orders to update.
     */
    limit?: number
  }

  /**
   * Order updateManyAndReturn
   */
  export type OrderUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Order
     */
    select?: OrderSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the Order
     */
    omit?: OrderOmit<ExtArgs> | null
    /**
     * The data used to update Orders.
     */
    data: XOR<OrderUpdateManyMutationInput, OrderUncheckedUpdateManyInput>
    /**
     * Filter which Orders to update
     */
    where?: OrderWhereInput
    /**
     * Limit how many Orders to update.
     */
    limit?: number
  }

  /**
   * Order upsert
   */
  export type OrderUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Order
     */
    select?: OrderSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Order
     */
    omit?: OrderOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: OrderInclude<ExtArgs> | null
    /**
     * The filter to search for the Order to update in case it exists.
     */
    where: OrderWhereUniqueInput
    /**
     * In case the Order found by the `where` argument doesn't exist, create a new Order with this data.
     */
    create: XOR<OrderCreateInput, OrderUncheckedCreateInput>
    /**
     * In case the Order was found with the provided `where` argument, update it with this data.
     */
    update: XOR<OrderUpdateInput, OrderUncheckedUpdateInput>
  }

  /**
   * Order delete
   */
  export type OrderDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Order
     */
    select?: OrderSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Order
     */
    omit?: OrderOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: OrderInclude<ExtArgs> | null
    /**
     * Filter which Order to delete.
     */
    where: OrderWhereUniqueInput
  }

  /**
   * Order deleteMany
   */
  export type OrderDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which Orders to delete
     */
    where?: OrderWhereInput
    /**
     * Limit how many Orders to delete.
     */
    limit?: number
  }

  /**
   * Order.items
   */
  export type Order$itemsArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the OrderItem
     */
    select?: OrderItemSelect<ExtArgs> | null
    /**
     * Omit specific fields from the OrderItem
     */
    omit?: OrderItemOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: OrderItemInclude<ExtArgs> | null
    where?: OrderItemWhereInput
    orderBy?: OrderItemOrderByWithRelationInput | OrderItemOrderByWithRelationInput[]
    cursor?: OrderItemWhereUniqueInput
    take?: number
    skip?: number
    distinct?: OrderItemScalarFieldEnum | OrderItemScalarFieldEnum[]
  }

  /**
   * Order.escrows
   */
  export type Order$escrowsArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Escrow
     */
    select?: EscrowSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Escrow
     */
    omit?: EscrowOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: EscrowInclude<ExtArgs> | null
    where?: EscrowWhereInput
    orderBy?: EscrowOrderByWithRelationInput | EscrowOrderByWithRelationInput[]
    cursor?: EscrowWhereUniqueInput
    take?: number
    skip?: number
    distinct?: EscrowScalarFieldEnum | EscrowScalarFieldEnum[]
  }

  /**
   * Order without action
   */
  export type OrderDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Order
     */
    select?: OrderSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Order
     */
    omit?: OrderOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: OrderInclude<ExtArgs> | null
  }


  /**
   * Model OrderItem
   */

  export type AggregateOrderItem = {
    _count: OrderItemCountAggregateOutputType | null
    _avg: OrderItemAvgAggregateOutputType | null
    _sum: OrderItemSumAggregateOutputType | null
    _min: OrderItemMinAggregateOutputType | null
    _max: OrderItemMaxAggregateOutputType | null
  }

  export type OrderItemAvgAggregateOutputType = {
    quantity: number | null
    unitPrice: number | null
    originalUnitPrice: number | null
    discountAmount: number | null
  }

  export type OrderItemSumAggregateOutputType = {
    quantity: number | null
    unitPrice: number | null
    originalUnitPrice: number | null
    discountAmount: number | null
  }

  export type OrderItemMinAggregateOutputType = {
    id: string | null
    orderId: string | null
    announceId: string | null
    sellerId: string | null
    name: string | null
    quantity: number | null
    unitPrice: number | null
    originalUnitPrice: number | null
    couponId: string | null
    discountAmount: number | null
    metadata: string | null
    createdAt: Date | null
  }

  export type OrderItemMaxAggregateOutputType = {
    id: string | null
    orderId: string | null
    announceId: string | null
    sellerId: string | null
    name: string | null
    quantity: number | null
    unitPrice: number | null
    originalUnitPrice: number | null
    couponId: string | null
    discountAmount: number | null
    metadata: string | null
    createdAt: Date | null
  }

  export type OrderItemCountAggregateOutputType = {
    id: number
    orderId: number
    announceId: number
    sellerId: number
    name: number
    quantity: number
    unitPrice: number
    originalUnitPrice: number
    couponId: number
    discountAmount: number
    metadata: number
    createdAt: number
    _all: number
  }


  export type OrderItemAvgAggregateInputType = {
    quantity?: true
    unitPrice?: true
    originalUnitPrice?: true
    discountAmount?: true
  }

  export type OrderItemSumAggregateInputType = {
    quantity?: true
    unitPrice?: true
    originalUnitPrice?: true
    discountAmount?: true
  }

  export type OrderItemMinAggregateInputType = {
    id?: true
    orderId?: true
    announceId?: true
    sellerId?: true
    name?: true
    quantity?: true
    unitPrice?: true
    originalUnitPrice?: true
    couponId?: true
    discountAmount?: true
    metadata?: true
    createdAt?: true
  }

  export type OrderItemMaxAggregateInputType = {
    id?: true
    orderId?: true
    announceId?: true
    sellerId?: true
    name?: true
    quantity?: true
    unitPrice?: true
    originalUnitPrice?: true
    couponId?: true
    discountAmount?: true
    metadata?: true
    createdAt?: true
  }

  export type OrderItemCountAggregateInputType = {
    id?: true
    orderId?: true
    announceId?: true
    sellerId?: true
    name?: true
    quantity?: true
    unitPrice?: true
    originalUnitPrice?: true
    couponId?: true
    discountAmount?: true
    metadata?: true
    createdAt?: true
    _all?: true
  }

  export type OrderItemAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which OrderItem to aggregate.
     */
    where?: OrderItemWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of OrderItems to fetch.
     */
    orderBy?: OrderItemOrderByWithRelationInput | OrderItemOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: OrderItemWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` OrderItems from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` OrderItems.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned OrderItems
    **/
    _count?: true | OrderItemCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to average
    **/
    _avg?: OrderItemAvgAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to sum
    **/
    _sum?: OrderItemSumAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: OrderItemMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: OrderItemMaxAggregateInputType
  }

  export type GetOrderItemAggregateType<T extends OrderItemAggregateArgs> = {
        [P in keyof T & keyof AggregateOrderItem]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateOrderItem[P]>
      : GetScalarType<T[P], AggregateOrderItem[P]>
  }




  export type OrderItemGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: OrderItemWhereInput
    orderBy?: OrderItemOrderByWithAggregationInput | OrderItemOrderByWithAggregationInput[]
    by: OrderItemScalarFieldEnum[] | OrderItemScalarFieldEnum
    having?: OrderItemScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: OrderItemCountAggregateInputType | true
    _avg?: OrderItemAvgAggregateInputType
    _sum?: OrderItemSumAggregateInputType
    _min?: OrderItemMinAggregateInputType
    _max?: OrderItemMaxAggregateInputType
  }

  export type OrderItemGroupByOutputType = {
    id: string
    orderId: string
    announceId: string
    sellerId: string
    name: string
    quantity: number
    unitPrice: number
    originalUnitPrice: number
    couponId: string | null
    discountAmount: number
    metadata: string
    createdAt: Date
    _count: OrderItemCountAggregateOutputType | null
    _avg: OrderItemAvgAggregateOutputType | null
    _sum: OrderItemSumAggregateOutputType | null
    _min: OrderItemMinAggregateOutputType | null
    _max: OrderItemMaxAggregateOutputType | null
  }

  type GetOrderItemGroupByPayload<T extends OrderItemGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<OrderItemGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof OrderItemGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], OrderItemGroupByOutputType[P]>
            : GetScalarType<T[P], OrderItemGroupByOutputType[P]>
        }
      >
    >


  export type OrderItemSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    orderId?: boolean
    announceId?: boolean
    sellerId?: boolean
    name?: boolean
    quantity?: boolean
    unitPrice?: boolean
    originalUnitPrice?: boolean
    couponId?: boolean
    discountAmount?: boolean
    metadata?: boolean
    createdAt?: boolean
    order?: boolean | OrderDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["orderItem"]>

  export type OrderItemSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    orderId?: boolean
    announceId?: boolean
    sellerId?: boolean
    name?: boolean
    quantity?: boolean
    unitPrice?: boolean
    originalUnitPrice?: boolean
    couponId?: boolean
    discountAmount?: boolean
    metadata?: boolean
    createdAt?: boolean
    order?: boolean | OrderDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["orderItem"]>

  export type OrderItemSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    orderId?: boolean
    announceId?: boolean
    sellerId?: boolean
    name?: boolean
    quantity?: boolean
    unitPrice?: boolean
    originalUnitPrice?: boolean
    couponId?: boolean
    discountAmount?: boolean
    metadata?: boolean
    createdAt?: boolean
    order?: boolean | OrderDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["orderItem"]>

  export type OrderItemSelectScalar = {
    id?: boolean
    orderId?: boolean
    announceId?: boolean
    sellerId?: boolean
    name?: boolean
    quantity?: boolean
    unitPrice?: boolean
    originalUnitPrice?: boolean
    couponId?: boolean
    discountAmount?: boolean
    metadata?: boolean
    createdAt?: boolean
  }

  export type OrderItemOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"id" | "orderId" | "announceId" | "sellerId" | "name" | "quantity" | "unitPrice" | "originalUnitPrice" | "couponId" | "discountAmount" | "metadata" | "createdAt", ExtArgs["result"]["orderItem"]>
  export type OrderItemInclude<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    order?: boolean | OrderDefaultArgs<ExtArgs>
  }
  export type OrderItemIncludeCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    order?: boolean | OrderDefaultArgs<ExtArgs>
  }
  export type OrderItemIncludeUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    order?: boolean | OrderDefaultArgs<ExtArgs>
  }

  export type $OrderItemPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "OrderItem"
    objects: {
      order: Prisma.$OrderPayload<ExtArgs>
    }
    scalars: $Extensions.GetPayloadResult<{
      id: string
      orderId: string
      announceId: string
      sellerId: string
      name: string
      quantity: number
      unitPrice: number
      originalUnitPrice: number
      couponId: string | null
      discountAmount: number
      metadata: string
      createdAt: Date
    }, ExtArgs["result"]["orderItem"]>
    composites: {}
  }

  type OrderItemGetPayload<S extends boolean | null | undefined | OrderItemDefaultArgs> = $Result.GetResult<Prisma.$OrderItemPayload, S>

  type OrderItemCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<OrderItemFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: OrderItemCountAggregateInputType | true
    }

  export interface OrderItemDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['OrderItem'], meta: { name: 'OrderItem' } }
    /**
     * Find zero or one OrderItem that matches the filter.
     * @param {OrderItemFindUniqueArgs} args - Arguments to find a OrderItem
     * @example
     * // Get one OrderItem
     * const orderItem = await prisma.orderItem.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends OrderItemFindUniqueArgs>(args: SelectSubset<T, OrderItemFindUniqueArgs<ExtArgs>>): Prisma__OrderItemClient<$Result.GetResult<Prisma.$OrderItemPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one OrderItem that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {OrderItemFindUniqueOrThrowArgs} args - Arguments to find a OrderItem
     * @example
     * // Get one OrderItem
     * const orderItem = await prisma.orderItem.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends OrderItemFindUniqueOrThrowArgs>(args: SelectSubset<T, OrderItemFindUniqueOrThrowArgs<ExtArgs>>): Prisma__OrderItemClient<$Result.GetResult<Prisma.$OrderItemPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first OrderItem that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {OrderItemFindFirstArgs} args - Arguments to find a OrderItem
     * @example
     * // Get one OrderItem
     * const orderItem = await prisma.orderItem.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends OrderItemFindFirstArgs>(args?: SelectSubset<T, OrderItemFindFirstArgs<ExtArgs>>): Prisma__OrderItemClient<$Result.GetResult<Prisma.$OrderItemPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first OrderItem that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {OrderItemFindFirstOrThrowArgs} args - Arguments to find a OrderItem
     * @example
     * // Get one OrderItem
     * const orderItem = await prisma.orderItem.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends OrderItemFindFirstOrThrowArgs>(args?: SelectSubset<T, OrderItemFindFirstOrThrowArgs<ExtArgs>>): Prisma__OrderItemClient<$Result.GetResult<Prisma.$OrderItemPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more OrderItems that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {OrderItemFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all OrderItems
     * const orderItems = await prisma.orderItem.findMany()
     * 
     * // Get first 10 OrderItems
     * const orderItems = await prisma.orderItem.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const orderItemWithIdOnly = await prisma.orderItem.findMany({ select: { id: true } })
     * 
     */
    findMany<T extends OrderItemFindManyArgs>(args?: SelectSubset<T, OrderItemFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$OrderItemPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a OrderItem.
     * @param {OrderItemCreateArgs} args - Arguments to create a OrderItem.
     * @example
     * // Create one OrderItem
     * const OrderItem = await prisma.orderItem.create({
     *   data: {
     *     // ... data to create a OrderItem
     *   }
     * })
     * 
     */
    create<T extends OrderItemCreateArgs>(args: SelectSubset<T, OrderItemCreateArgs<ExtArgs>>): Prisma__OrderItemClient<$Result.GetResult<Prisma.$OrderItemPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many OrderItems.
     * @param {OrderItemCreateManyArgs} args - Arguments to create many OrderItems.
     * @example
     * // Create many OrderItems
     * const orderItem = await prisma.orderItem.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends OrderItemCreateManyArgs>(args?: SelectSubset<T, OrderItemCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many OrderItems and returns the data saved in the database.
     * @param {OrderItemCreateManyAndReturnArgs} args - Arguments to create many OrderItems.
     * @example
     * // Create many OrderItems
     * const orderItem = await prisma.orderItem.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many OrderItems and only return the `id`
     * const orderItemWithIdOnly = await prisma.orderItem.createManyAndReturn({
     *   select: { id: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends OrderItemCreateManyAndReturnArgs>(args?: SelectSubset<T, OrderItemCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$OrderItemPayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a OrderItem.
     * @param {OrderItemDeleteArgs} args - Arguments to delete one OrderItem.
     * @example
     * // Delete one OrderItem
     * const OrderItem = await prisma.orderItem.delete({
     *   where: {
     *     // ... filter to delete one OrderItem
     *   }
     * })
     * 
     */
    delete<T extends OrderItemDeleteArgs>(args: SelectSubset<T, OrderItemDeleteArgs<ExtArgs>>): Prisma__OrderItemClient<$Result.GetResult<Prisma.$OrderItemPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one OrderItem.
     * @param {OrderItemUpdateArgs} args - Arguments to update one OrderItem.
     * @example
     * // Update one OrderItem
     * const orderItem = await prisma.orderItem.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends OrderItemUpdateArgs>(args: SelectSubset<T, OrderItemUpdateArgs<ExtArgs>>): Prisma__OrderItemClient<$Result.GetResult<Prisma.$OrderItemPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more OrderItems.
     * @param {OrderItemDeleteManyArgs} args - Arguments to filter OrderItems to delete.
     * @example
     * // Delete a few OrderItems
     * const { count } = await prisma.orderItem.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends OrderItemDeleteManyArgs>(args?: SelectSubset<T, OrderItemDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more OrderItems.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {OrderItemUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many OrderItems
     * const orderItem = await prisma.orderItem.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends OrderItemUpdateManyArgs>(args: SelectSubset<T, OrderItemUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more OrderItems and returns the data updated in the database.
     * @param {OrderItemUpdateManyAndReturnArgs} args - Arguments to update many OrderItems.
     * @example
     * // Update many OrderItems
     * const orderItem = await prisma.orderItem.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more OrderItems and only return the `id`
     * const orderItemWithIdOnly = await prisma.orderItem.updateManyAndReturn({
     *   select: { id: true },
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    updateManyAndReturn<T extends OrderItemUpdateManyAndReturnArgs>(args: SelectSubset<T, OrderItemUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$OrderItemPayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one OrderItem.
     * @param {OrderItemUpsertArgs} args - Arguments to update or create a OrderItem.
     * @example
     * // Update or create a OrderItem
     * const orderItem = await prisma.orderItem.upsert({
     *   create: {
     *     // ... data to create a OrderItem
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the OrderItem we want to update
     *   }
     * })
     */
    upsert<T extends OrderItemUpsertArgs>(args: SelectSubset<T, OrderItemUpsertArgs<ExtArgs>>): Prisma__OrderItemClient<$Result.GetResult<Prisma.$OrderItemPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of OrderItems.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {OrderItemCountArgs} args - Arguments to filter OrderItems to count.
     * @example
     * // Count the number of OrderItems
     * const count = await prisma.orderItem.count({
     *   where: {
     *     // ... the filter for the OrderItems we want to count
     *   }
     * })
    **/
    count<T extends OrderItemCountArgs>(
      args?: Subset<T, OrderItemCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], OrderItemCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a OrderItem.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {OrderItemAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends OrderItemAggregateArgs>(args: Subset<T, OrderItemAggregateArgs>): Prisma.PrismaPromise<GetOrderItemAggregateType<T>>

    /**
     * Group by OrderItem.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {OrderItemGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends OrderItemGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: OrderItemGroupByArgs['orderBy'] }
        : { orderBy?: OrderItemGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, OrderItemGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetOrderItemGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the OrderItem model
   */
  readonly fields: OrderItemFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for OrderItem.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__OrderItemClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    order<T extends OrderDefaultArgs<ExtArgs> = {}>(args?: Subset<T, OrderDefaultArgs<ExtArgs>>): Prisma__OrderClient<$Result.GetResult<Prisma.$OrderPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | Null, Null, ExtArgs, GlobalOmitOptions>
    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>
  }




  /**
   * Fields of the OrderItem model
   */
  interface OrderItemFieldRefs {
    readonly id: FieldRef<"OrderItem", 'String'>
    readonly orderId: FieldRef<"OrderItem", 'String'>
    readonly announceId: FieldRef<"OrderItem", 'String'>
    readonly sellerId: FieldRef<"OrderItem", 'String'>
    readonly name: FieldRef<"OrderItem", 'String'>
    readonly quantity: FieldRef<"OrderItem", 'Int'>
    readonly unitPrice: FieldRef<"OrderItem", 'Int'>
    readonly originalUnitPrice: FieldRef<"OrderItem", 'Int'>
    readonly couponId: FieldRef<"OrderItem", 'String'>
    readonly discountAmount: FieldRef<"OrderItem", 'Int'>
    readonly metadata: FieldRef<"OrderItem", 'String'>
    readonly createdAt: FieldRef<"OrderItem", 'DateTime'>
  }
    

  // Custom InputTypes
  /**
   * OrderItem findUnique
   */
  export type OrderItemFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the OrderItem
     */
    select?: OrderItemSelect<ExtArgs> | null
    /**
     * Omit specific fields from the OrderItem
     */
    omit?: OrderItemOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: OrderItemInclude<ExtArgs> | null
    /**
     * Filter, which OrderItem to fetch.
     */
    where: OrderItemWhereUniqueInput
  }

  /**
   * OrderItem findUniqueOrThrow
   */
  export type OrderItemFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the OrderItem
     */
    select?: OrderItemSelect<ExtArgs> | null
    /**
     * Omit specific fields from the OrderItem
     */
    omit?: OrderItemOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: OrderItemInclude<ExtArgs> | null
    /**
     * Filter, which OrderItem to fetch.
     */
    where: OrderItemWhereUniqueInput
  }

  /**
   * OrderItem findFirst
   */
  export type OrderItemFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the OrderItem
     */
    select?: OrderItemSelect<ExtArgs> | null
    /**
     * Omit specific fields from the OrderItem
     */
    omit?: OrderItemOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: OrderItemInclude<ExtArgs> | null
    /**
     * Filter, which OrderItem to fetch.
     */
    where?: OrderItemWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of OrderItems to fetch.
     */
    orderBy?: OrderItemOrderByWithRelationInput | OrderItemOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for OrderItems.
     */
    cursor?: OrderItemWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` OrderItems from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` OrderItems.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of OrderItems.
     */
    distinct?: OrderItemScalarFieldEnum | OrderItemScalarFieldEnum[]
  }

  /**
   * OrderItem findFirstOrThrow
   */
  export type OrderItemFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the OrderItem
     */
    select?: OrderItemSelect<ExtArgs> | null
    /**
     * Omit specific fields from the OrderItem
     */
    omit?: OrderItemOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: OrderItemInclude<ExtArgs> | null
    /**
     * Filter, which OrderItem to fetch.
     */
    where?: OrderItemWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of OrderItems to fetch.
     */
    orderBy?: OrderItemOrderByWithRelationInput | OrderItemOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for OrderItems.
     */
    cursor?: OrderItemWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` OrderItems from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` OrderItems.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of OrderItems.
     */
    distinct?: OrderItemScalarFieldEnum | OrderItemScalarFieldEnum[]
  }

  /**
   * OrderItem findMany
   */
  export type OrderItemFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the OrderItem
     */
    select?: OrderItemSelect<ExtArgs> | null
    /**
     * Omit specific fields from the OrderItem
     */
    omit?: OrderItemOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: OrderItemInclude<ExtArgs> | null
    /**
     * Filter, which OrderItems to fetch.
     */
    where?: OrderItemWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of OrderItems to fetch.
     */
    orderBy?: OrderItemOrderByWithRelationInput | OrderItemOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing OrderItems.
     */
    cursor?: OrderItemWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` OrderItems from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` OrderItems.
     */
    skip?: number
    distinct?: OrderItemScalarFieldEnum | OrderItemScalarFieldEnum[]
  }

  /**
   * OrderItem create
   */
  export type OrderItemCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the OrderItem
     */
    select?: OrderItemSelect<ExtArgs> | null
    /**
     * Omit specific fields from the OrderItem
     */
    omit?: OrderItemOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: OrderItemInclude<ExtArgs> | null
    /**
     * The data needed to create a OrderItem.
     */
    data: XOR<OrderItemCreateInput, OrderItemUncheckedCreateInput>
  }

  /**
   * OrderItem createMany
   */
  export type OrderItemCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many OrderItems.
     */
    data: OrderItemCreateManyInput | OrderItemCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * OrderItem createManyAndReturn
   */
  export type OrderItemCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the OrderItem
     */
    select?: OrderItemSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the OrderItem
     */
    omit?: OrderItemOmit<ExtArgs> | null
    /**
     * The data used to create many OrderItems.
     */
    data: OrderItemCreateManyInput | OrderItemCreateManyInput[]
    skipDuplicates?: boolean
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: OrderItemIncludeCreateManyAndReturn<ExtArgs> | null
  }

  /**
   * OrderItem update
   */
  export type OrderItemUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the OrderItem
     */
    select?: OrderItemSelect<ExtArgs> | null
    /**
     * Omit specific fields from the OrderItem
     */
    omit?: OrderItemOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: OrderItemInclude<ExtArgs> | null
    /**
     * The data needed to update a OrderItem.
     */
    data: XOR<OrderItemUpdateInput, OrderItemUncheckedUpdateInput>
    /**
     * Choose, which OrderItem to update.
     */
    where: OrderItemWhereUniqueInput
  }

  /**
   * OrderItem updateMany
   */
  export type OrderItemUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update OrderItems.
     */
    data: XOR<OrderItemUpdateManyMutationInput, OrderItemUncheckedUpdateManyInput>
    /**
     * Filter which OrderItems to update
     */
    where?: OrderItemWhereInput
    /**
     * Limit how many OrderItems to update.
     */
    limit?: number
  }

  /**
   * OrderItem updateManyAndReturn
   */
  export type OrderItemUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the OrderItem
     */
    select?: OrderItemSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the OrderItem
     */
    omit?: OrderItemOmit<ExtArgs> | null
    /**
     * The data used to update OrderItems.
     */
    data: XOR<OrderItemUpdateManyMutationInput, OrderItemUncheckedUpdateManyInput>
    /**
     * Filter which OrderItems to update
     */
    where?: OrderItemWhereInput
    /**
     * Limit how many OrderItems to update.
     */
    limit?: number
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: OrderItemIncludeUpdateManyAndReturn<ExtArgs> | null
  }

  /**
   * OrderItem upsert
   */
  export type OrderItemUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the OrderItem
     */
    select?: OrderItemSelect<ExtArgs> | null
    /**
     * Omit specific fields from the OrderItem
     */
    omit?: OrderItemOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: OrderItemInclude<ExtArgs> | null
    /**
     * The filter to search for the OrderItem to update in case it exists.
     */
    where: OrderItemWhereUniqueInput
    /**
     * In case the OrderItem found by the `where` argument doesn't exist, create a new OrderItem with this data.
     */
    create: XOR<OrderItemCreateInput, OrderItemUncheckedCreateInput>
    /**
     * In case the OrderItem was found with the provided `where` argument, update it with this data.
     */
    update: XOR<OrderItemUpdateInput, OrderItemUncheckedUpdateInput>
  }

  /**
   * OrderItem delete
   */
  export type OrderItemDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the OrderItem
     */
    select?: OrderItemSelect<ExtArgs> | null
    /**
     * Omit specific fields from the OrderItem
     */
    omit?: OrderItemOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: OrderItemInclude<ExtArgs> | null
    /**
     * Filter which OrderItem to delete.
     */
    where: OrderItemWhereUniqueInput
  }

  /**
   * OrderItem deleteMany
   */
  export type OrderItemDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which OrderItems to delete
     */
    where?: OrderItemWhereInput
    /**
     * Limit how many OrderItems to delete.
     */
    limit?: number
  }

  /**
   * OrderItem without action
   */
  export type OrderItemDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the OrderItem
     */
    select?: OrderItemSelect<ExtArgs> | null
    /**
     * Omit specific fields from the OrderItem
     */
    omit?: OrderItemOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: OrderItemInclude<ExtArgs> | null
  }


  /**
   * Model Escrow
   */

  export type AggregateEscrow = {
    _count: EscrowCountAggregateOutputType | null
    _avg: EscrowAvgAggregateOutputType | null
    _sum: EscrowSumAggregateOutputType | null
    _min: EscrowMinAggregateOutputType | null
    _max: EscrowMaxAggregateOutputType | null
  }

  export type EscrowAvgAggregateOutputType = {
    amount: number | null
  }

  export type EscrowSumAggregateOutputType = {
    amount: number | null
  }

  export type EscrowMinAggregateOutputType = {
    id: string | null
    orderId: string | null
    buyerId: string | null
    sellerId: string | null
    amount: number | null
    status: $Enums.EscrowStatus | null
    shippingId: string | null
    fundsLockedAt: Date | null
    fundsReleasedAt: Date | null
    createdAt: Date | null
    updatedAt: Date | null
  }

  export type EscrowMaxAggregateOutputType = {
    id: string | null
    orderId: string | null
    buyerId: string | null
    sellerId: string | null
    amount: number | null
    status: $Enums.EscrowStatus | null
    shippingId: string | null
    fundsLockedAt: Date | null
    fundsReleasedAt: Date | null
    createdAt: Date | null
    updatedAt: Date | null
  }

  export type EscrowCountAggregateOutputType = {
    id: number
    orderId: number
    buyerId: number
    sellerId: number
    amount: number
    status: number
    shippingId: number
    fundsLockedAt: number
    fundsReleasedAt: number
    createdAt: number
    updatedAt: number
    _all: number
  }


  export type EscrowAvgAggregateInputType = {
    amount?: true
  }

  export type EscrowSumAggregateInputType = {
    amount?: true
  }

  export type EscrowMinAggregateInputType = {
    id?: true
    orderId?: true
    buyerId?: true
    sellerId?: true
    amount?: true
    status?: true
    shippingId?: true
    fundsLockedAt?: true
    fundsReleasedAt?: true
    createdAt?: true
    updatedAt?: true
  }

  export type EscrowMaxAggregateInputType = {
    id?: true
    orderId?: true
    buyerId?: true
    sellerId?: true
    amount?: true
    status?: true
    shippingId?: true
    fundsLockedAt?: true
    fundsReleasedAt?: true
    createdAt?: true
    updatedAt?: true
  }

  export type EscrowCountAggregateInputType = {
    id?: true
    orderId?: true
    buyerId?: true
    sellerId?: true
    amount?: true
    status?: true
    shippingId?: true
    fundsLockedAt?: true
    fundsReleasedAt?: true
    createdAt?: true
    updatedAt?: true
    _all?: true
  }

  export type EscrowAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which Escrow to aggregate.
     */
    where?: EscrowWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Escrows to fetch.
     */
    orderBy?: EscrowOrderByWithRelationInput | EscrowOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: EscrowWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Escrows from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Escrows.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned Escrows
    **/
    _count?: true | EscrowCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to average
    **/
    _avg?: EscrowAvgAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to sum
    **/
    _sum?: EscrowSumAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: EscrowMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: EscrowMaxAggregateInputType
  }

  export type GetEscrowAggregateType<T extends EscrowAggregateArgs> = {
        [P in keyof T & keyof AggregateEscrow]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateEscrow[P]>
      : GetScalarType<T[P], AggregateEscrow[P]>
  }




  export type EscrowGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: EscrowWhereInput
    orderBy?: EscrowOrderByWithAggregationInput | EscrowOrderByWithAggregationInput[]
    by: EscrowScalarFieldEnum[] | EscrowScalarFieldEnum
    having?: EscrowScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: EscrowCountAggregateInputType | true
    _avg?: EscrowAvgAggregateInputType
    _sum?: EscrowSumAggregateInputType
    _min?: EscrowMinAggregateInputType
    _max?: EscrowMaxAggregateInputType
  }

  export type EscrowGroupByOutputType = {
    id: string
    orderId: string
    buyerId: string
    sellerId: string
    amount: number
    status: $Enums.EscrowStatus
    shippingId: string | null
    fundsLockedAt: Date | null
    fundsReleasedAt: Date | null
    createdAt: Date
    updatedAt: Date
    _count: EscrowCountAggregateOutputType | null
    _avg: EscrowAvgAggregateOutputType | null
    _sum: EscrowSumAggregateOutputType | null
    _min: EscrowMinAggregateOutputType | null
    _max: EscrowMaxAggregateOutputType | null
  }

  type GetEscrowGroupByPayload<T extends EscrowGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<EscrowGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof EscrowGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], EscrowGroupByOutputType[P]>
            : GetScalarType<T[P], EscrowGroupByOutputType[P]>
        }
      >
    >


  export type EscrowSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    orderId?: boolean
    buyerId?: boolean
    sellerId?: boolean
    amount?: boolean
    status?: boolean
    shippingId?: boolean
    fundsLockedAt?: boolean
    fundsReleasedAt?: boolean
    createdAt?: boolean
    updatedAt?: boolean
    order?: boolean | OrderDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["escrow"]>

  export type EscrowSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    orderId?: boolean
    buyerId?: boolean
    sellerId?: boolean
    amount?: boolean
    status?: boolean
    shippingId?: boolean
    fundsLockedAt?: boolean
    fundsReleasedAt?: boolean
    createdAt?: boolean
    updatedAt?: boolean
    order?: boolean | OrderDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["escrow"]>

  export type EscrowSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    orderId?: boolean
    buyerId?: boolean
    sellerId?: boolean
    amount?: boolean
    status?: boolean
    shippingId?: boolean
    fundsLockedAt?: boolean
    fundsReleasedAt?: boolean
    createdAt?: boolean
    updatedAt?: boolean
    order?: boolean | OrderDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["escrow"]>

  export type EscrowSelectScalar = {
    id?: boolean
    orderId?: boolean
    buyerId?: boolean
    sellerId?: boolean
    amount?: boolean
    status?: boolean
    shippingId?: boolean
    fundsLockedAt?: boolean
    fundsReleasedAt?: boolean
    createdAt?: boolean
    updatedAt?: boolean
  }

  export type EscrowOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"id" | "orderId" | "buyerId" | "sellerId" | "amount" | "status" | "shippingId" | "fundsLockedAt" | "fundsReleasedAt" | "createdAt" | "updatedAt", ExtArgs["result"]["escrow"]>
  export type EscrowInclude<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    order?: boolean | OrderDefaultArgs<ExtArgs>
  }
  export type EscrowIncludeCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    order?: boolean | OrderDefaultArgs<ExtArgs>
  }
  export type EscrowIncludeUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    order?: boolean | OrderDefaultArgs<ExtArgs>
  }

  export type $EscrowPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "Escrow"
    objects: {
      order: Prisma.$OrderPayload<ExtArgs>
    }
    scalars: $Extensions.GetPayloadResult<{
      id: string
      orderId: string
      buyerId: string
      sellerId: string
      amount: number
      status: $Enums.EscrowStatus
      shippingId: string | null
      fundsLockedAt: Date | null
      fundsReleasedAt: Date | null
      createdAt: Date
      updatedAt: Date
    }, ExtArgs["result"]["escrow"]>
    composites: {}
  }

  type EscrowGetPayload<S extends boolean | null | undefined | EscrowDefaultArgs> = $Result.GetResult<Prisma.$EscrowPayload, S>

  type EscrowCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<EscrowFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: EscrowCountAggregateInputType | true
    }

  export interface EscrowDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['Escrow'], meta: { name: 'Escrow' } }
    /**
     * Find zero or one Escrow that matches the filter.
     * @param {EscrowFindUniqueArgs} args - Arguments to find a Escrow
     * @example
     * // Get one Escrow
     * const escrow = await prisma.escrow.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends EscrowFindUniqueArgs>(args: SelectSubset<T, EscrowFindUniqueArgs<ExtArgs>>): Prisma__EscrowClient<$Result.GetResult<Prisma.$EscrowPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one Escrow that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {EscrowFindUniqueOrThrowArgs} args - Arguments to find a Escrow
     * @example
     * // Get one Escrow
     * const escrow = await prisma.escrow.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends EscrowFindUniqueOrThrowArgs>(args: SelectSubset<T, EscrowFindUniqueOrThrowArgs<ExtArgs>>): Prisma__EscrowClient<$Result.GetResult<Prisma.$EscrowPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first Escrow that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {EscrowFindFirstArgs} args - Arguments to find a Escrow
     * @example
     * // Get one Escrow
     * const escrow = await prisma.escrow.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends EscrowFindFirstArgs>(args?: SelectSubset<T, EscrowFindFirstArgs<ExtArgs>>): Prisma__EscrowClient<$Result.GetResult<Prisma.$EscrowPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first Escrow that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {EscrowFindFirstOrThrowArgs} args - Arguments to find a Escrow
     * @example
     * // Get one Escrow
     * const escrow = await prisma.escrow.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends EscrowFindFirstOrThrowArgs>(args?: SelectSubset<T, EscrowFindFirstOrThrowArgs<ExtArgs>>): Prisma__EscrowClient<$Result.GetResult<Prisma.$EscrowPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more Escrows that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {EscrowFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all Escrows
     * const escrows = await prisma.escrow.findMany()
     * 
     * // Get first 10 Escrows
     * const escrows = await prisma.escrow.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const escrowWithIdOnly = await prisma.escrow.findMany({ select: { id: true } })
     * 
     */
    findMany<T extends EscrowFindManyArgs>(args?: SelectSubset<T, EscrowFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$EscrowPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a Escrow.
     * @param {EscrowCreateArgs} args - Arguments to create a Escrow.
     * @example
     * // Create one Escrow
     * const Escrow = await prisma.escrow.create({
     *   data: {
     *     // ... data to create a Escrow
     *   }
     * })
     * 
     */
    create<T extends EscrowCreateArgs>(args: SelectSubset<T, EscrowCreateArgs<ExtArgs>>): Prisma__EscrowClient<$Result.GetResult<Prisma.$EscrowPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many Escrows.
     * @param {EscrowCreateManyArgs} args - Arguments to create many Escrows.
     * @example
     * // Create many Escrows
     * const escrow = await prisma.escrow.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends EscrowCreateManyArgs>(args?: SelectSubset<T, EscrowCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many Escrows and returns the data saved in the database.
     * @param {EscrowCreateManyAndReturnArgs} args - Arguments to create many Escrows.
     * @example
     * // Create many Escrows
     * const escrow = await prisma.escrow.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many Escrows and only return the `id`
     * const escrowWithIdOnly = await prisma.escrow.createManyAndReturn({
     *   select: { id: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends EscrowCreateManyAndReturnArgs>(args?: SelectSubset<T, EscrowCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$EscrowPayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a Escrow.
     * @param {EscrowDeleteArgs} args - Arguments to delete one Escrow.
     * @example
     * // Delete one Escrow
     * const Escrow = await prisma.escrow.delete({
     *   where: {
     *     // ... filter to delete one Escrow
     *   }
     * })
     * 
     */
    delete<T extends EscrowDeleteArgs>(args: SelectSubset<T, EscrowDeleteArgs<ExtArgs>>): Prisma__EscrowClient<$Result.GetResult<Prisma.$EscrowPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one Escrow.
     * @param {EscrowUpdateArgs} args - Arguments to update one Escrow.
     * @example
     * // Update one Escrow
     * const escrow = await prisma.escrow.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends EscrowUpdateArgs>(args: SelectSubset<T, EscrowUpdateArgs<ExtArgs>>): Prisma__EscrowClient<$Result.GetResult<Prisma.$EscrowPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more Escrows.
     * @param {EscrowDeleteManyArgs} args - Arguments to filter Escrows to delete.
     * @example
     * // Delete a few Escrows
     * const { count } = await prisma.escrow.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends EscrowDeleteManyArgs>(args?: SelectSubset<T, EscrowDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more Escrows.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {EscrowUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many Escrows
     * const escrow = await prisma.escrow.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends EscrowUpdateManyArgs>(args: SelectSubset<T, EscrowUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more Escrows and returns the data updated in the database.
     * @param {EscrowUpdateManyAndReturnArgs} args - Arguments to update many Escrows.
     * @example
     * // Update many Escrows
     * const escrow = await prisma.escrow.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more Escrows and only return the `id`
     * const escrowWithIdOnly = await prisma.escrow.updateManyAndReturn({
     *   select: { id: true },
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    updateManyAndReturn<T extends EscrowUpdateManyAndReturnArgs>(args: SelectSubset<T, EscrowUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$EscrowPayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one Escrow.
     * @param {EscrowUpsertArgs} args - Arguments to update or create a Escrow.
     * @example
     * // Update or create a Escrow
     * const escrow = await prisma.escrow.upsert({
     *   create: {
     *     // ... data to create a Escrow
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the Escrow we want to update
     *   }
     * })
     */
    upsert<T extends EscrowUpsertArgs>(args: SelectSubset<T, EscrowUpsertArgs<ExtArgs>>): Prisma__EscrowClient<$Result.GetResult<Prisma.$EscrowPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of Escrows.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {EscrowCountArgs} args - Arguments to filter Escrows to count.
     * @example
     * // Count the number of Escrows
     * const count = await prisma.escrow.count({
     *   where: {
     *     // ... the filter for the Escrows we want to count
     *   }
     * })
    **/
    count<T extends EscrowCountArgs>(
      args?: Subset<T, EscrowCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], EscrowCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a Escrow.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {EscrowAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends EscrowAggregateArgs>(args: Subset<T, EscrowAggregateArgs>): Prisma.PrismaPromise<GetEscrowAggregateType<T>>

    /**
     * Group by Escrow.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {EscrowGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends EscrowGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: EscrowGroupByArgs['orderBy'] }
        : { orderBy?: EscrowGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, EscrowGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetEscrowGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the Escrow model
   */
  readonly fields: EscrowFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for Escrow.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__EscrowClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    order<T extends OrderDefaultArgs<ExtArgs> = {}>(args?: Subset<T, OrderDefaultArgs<ExtArgs>>): Prisma__OrderClient<$Result.GetResult<Prisma.$OrderPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | Null, Null, ExtArgs, GlobalOmitOptions>
    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>
  }




  /**
   * Fields of the Escrow model
   */
  interface EscrowFieldRefs {
    readonly id: FieldRef<"Escrow", 'String'>
    readonly orderId: FieldRef<"Escrow", 'String'>
    readonly buyerId: FieldRef<"Escrow", 'String'>
    readonly sellerId: FieldRef<"Escrow", 'String'>
    readonly amount: FieldRef<"Escrow", 'Int'>
    readonly status: FieldRef<"Escrow", 'EscrowStatus'>
    readonly shippingId: FieldRef<"Escrow", 'String'>
    readonly fundsLockedAt: FieldRef<"Escrow", 'DateTime'>
    readonly fundsReleasedAt: FieldRef<"Escrow", 'DateTime'>
    readonly createdAt: FieldRef<"Escrow", 'DateTime'>
    readonly updatedAt: FieldRef<"Escrow", 'DateTime'>
  }
    

  // Custom InputTypes
  /**
   * Escrow findUnique
   */
  export type EscrowFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Escrow
     */
    select?: EscrowSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Escrow
     */
    omit?: EscrowOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: EscrowInclude<ExtArgs> | null
    /**
     * Filter, which Escrow to fetch.
     */
    where: EscrowWhereUniqueInput
  }

  /**
   * Escrow findUniqueOrThrow
   */
  export type EscrowFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Escrow
     */
    select?: EscrowSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Escrow
     */
    omit?: EscrowOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: EscrowInclude<ExtArgs> | null
    /**
     * Filter, which Escrow to fetch.
     */
    where: EscrowWhereUniqueInput
  }

  /**
   * Escrow findFirst
   */
  export type EscrowFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Escrow
     */
    select?: EscrowSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Escrow
     */
    omit?: EscrowOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: EscrowInclude<ExtArgs> | null
    /**
     * Filter, which Escrow to fetch.
     */
    where?: EscrowWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Escrows to fetch.
     */
    orderBy?: EscrowOrderByWithRelationInput | EscrowOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for Escrows.
     */
    cursor?: EscrowWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Escrows from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Escrows.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of Escrows.
     */
    distinct?: EscrowScalarFieldEnum | EscrowScalarFieldEnum[]
  }

  /**
   * Escrow findFirstOrThrow
   */
  export type EscrowFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Escrow
     */
    select?: EscrowSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Escrow
     */
    omit?: EscrowOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: EscrowInclude<ExtArgs> | null
    /**
     * Filter, which Escrow to fetch.
     */
    where?: EscrowWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Escrows to fetch.
     */
    orderBy?: EscrowOrderByWithRelationInput | EscrowOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for Escrows.
     */
    cursor?: EscrowWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Escrows from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Escrows.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of Escrows.
     */
    distinct?: EscrowScalarFieldEnum | EscrowScalarFieldEnum[]
  }

  /**
   * Escrow findMany
   */
  export type EscrowFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Escrow
     */
    select?: EscrowSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Escrow
     */
    omit?: EscrowOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: EscrowInclude<ExtArgs> | null
    /**
     * Filter, which Escrows to fetch.
     */
    where?: EscrowWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Escrows to fetch.
     */
    orderBy?: EscrowOrderByWithRelationInput | EscrowOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing Escrows.
     */
    cursor?: EscrowWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Escrows from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Escrows.
     */
    skip?: number
    distinct?: EscrowScalarFieldEnum | EscrowScalarFieldEnum[]
  }

  /**
   * Escrow create
   */
  export type EscrowCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Escrow
     */
    select?: EscrowSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Escrow
     */
    omit?: EscrowOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: EscrowInclude<ExtArgs> | null
    /**
     * The data needed to create a Escrow.
     */
    data: XOR<EscrowCreateInput, EscrowUncheckedCreateInput>
  }

  /**
   * Escrow createMany
   */
  export type EscrowCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many Escrows.
     */
    data: EscrowCreateManyInput | EscrowCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * Escrow createManyAndReturn
   */
  export type EscrowCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Escrow
     */
    select?: EscrowSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the Escrow
     */
    omit?: EscrowOmit<ExtArgs> | null
    /**
     * The data used to create many Escrows.
     */
    data: EscrowCreateManyInput | EscrowCreateManyInput[]
    skipDuplicates?: boolean
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: EscrowIncludeCreateManyAndReturn<ExtArgs> | null
  }

  /**
   * Escrow update
   */
  export type EscrowUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Escrow
     */
    select?: EscrowSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Escrow
     */
    omit?: EscrowOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: EscrowInclude<ExtArgs> | null
    /**
     * The data needed to update a Escrow.
     */
    data: XOR<EscrowUpdateInput, EscrowUncheckedUpdateInput>
    /**
     * Choose, which Escrow to update.
     */
    where: EscrowWhereUniqueInput
  }

  /**
   * Escrow updateMany
   */
  export type EscrowUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update Escrows.
     */
    data: XOR<EscrowUpdateManyMutationInput, EscrowUncheckedUpdateManyInput>
    /**
     * Filter which Escrows to update
     */
    where?: EscrowWhereInput
    /**
     * Limit how many Escrows to update.
     */
    limit?: number
  }

  /**
   * Escrow updateManyAndReturn
   */
  export type EscrowUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Escrow
     */
    select?: EscrowSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the Escrow
     */
    omit?: EscrowOmit<ExtArgs> | null
    /**
     * The data used to update Escrows.
     */
    data: XOR<EscrowUpdateManyMutationInput, EscrowUncheckedUpdateManyInput>
    /**
     * Filter which Escrows to update
     */
    where?: EscrowWhereInput
    /**
     * Limit how many Escrows to update.
     */
    limit?: number
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: EscrowIncludeUpdateManyAndReturn<ExtArgs> | null
  }

  /**
   * Escrow upsert
   */
  export type EscrowUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Escrow
     */
    select?: EscrowSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Escrow
     */
    omit?: EscrowOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: EscrowInclude<ExtArgs> | null
    /**
     * The filter to search for the Escrow to update in case it exists.
     */
    where: EscrowWhereUniqueInput
    /**
     * In case the Escrow found by the `where` argument doesn't exist, create a new Escrow with this data.
     */
    create: XOR<EscrowCreateInput, EscrowUncheckedCreateInput>
    /**
     * In case the Escrow was found with the provided `where` argument, update it with this data.
     */
    update: XOR<EscrowUpdateInput, EscrowUncheckedUpdateInput>
  }

  /**
   * Escrow delete
   */
  export type EscrowDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Escrow
     */
    select?: EscrowSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Escrow
     */
    omit?: EscrowOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: EscrowInclude<ExtArgs> | null
    /**
     * Filter which Escrow to delete.
     */
    where: EscrowWhereUniqueInput
  }

  /**
   * Escrow deleteMany
   */
  export type EscrowDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which Escrows to delete
     */
    where?: EscrowWhereInput
    /**
     * Limit how many Escrows to delete.
     */
    limit?: number
  }

  /**
   * Escrow without action
   */
  export type EscrowDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Escrow
     */
    select?: EscrowSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Escrow
     */
    omit?: EscrowOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: EscrowInclude<ExtArgs> | null
  }


  /**
   * Enums
   */

  export const TransactionIsolationLevel: {
    ReadUncommitted: 'ReadUncommitted',
    ReadCommitted: 'ReadCommitted',
    RepeatableRead: 'RepeatableRead',
    Serializable: 'Serializable'
  };

  export type TransactionIsolationLevel = (typeof TransactionIsolationLevel)[keyof typeof TransactionIsolationLevel]


  export const CartScalarFieldEnum: {
    id: 'id',
    buyerId: 'buyerId',
    createdAt: 'createdAt',
    updatedAt: 'updatedAt'
  };

  export type CartScalarFieldEnum = (typeof CartScalarFieldEnum)[keyof typeof CartScalarFieldEnum]


  export const CartItemScalarFieldEnum: {
    id: 'id',
    cartId: 'cartId',
    announceId: 'announceId',
    quantity: 'quantity',
    unitPrice: 'unitPrice',
    couponId: 'couponId',
    createdAt: 'createdAt',
    updatedAt: 'updatedAt'
  };

  export type CartItemScalarFieldEnum = (typeof CartItemScalarFieldEnum)[keyof typeof CartItemScalarFieldEnum]


  export const ConversationScalarFieldEnum: {
    id: 'id',
    buyerId: 'buyerId',
    sellerId: 'sellerId',
    archivedByBuyer: 'archivedByBuyer',
    archivedBySeller: 'archivedBySeller',
    archivedAt: 'archivedAt',
    createdAt: 'createdAt',
    updatedAt: 'updatedAt'
  };

  export type ConversationScalarFieldEnum = (typeof ConversationScalarFieldEnum)[keyof typeof ConversationScalarFieldEnum]


  export const NegotiationScalarFieldEnum: {
    id: 'id',
    conversationId: 'conversationId',
    announceId: 'announceId',
    proposedPrice: 'proposedPrice',
    status: 'status',
    createdAt: 'createdAt',
    updatedAt: 'updatedAt'
  };

  export type NegotiationScalarFieldEnum = (typeof NegotiationScalarFieldEnum)[keyof typeof NegotiationScalarFieldEnum]


  export const MessageScalarFieldEnum: {
    id: 'id',
    conversationId: 'conversationId',
    senderId: 'senderId',
    content: 'content',
    type: 'type',
    createdAt: 'createdAt'
  };

  export type MessageScalarFieldEnum = (typeof MessageScalarFieldEnum)[keyof typeof MessageScalarFieldEnum]


  export const MessageNegotiationScalarFieldEnum: {
    id: 'id',
    messageId: 'messageId',
    negotiationId: 'negotiationId',
    createdAt: 'createdAt'
  };

  export type MessageNegotiationScalarFieldEnum = (typeof MessageNegotiationScalarFieldEnum)[keyof typeof MessageNegotiationScalarFieldEnum]


  export const MessageCouponScalarFieldEnum: {
    id: 'id',
    messageId: 'messageId',
    couponId: 'couponId',
    couponVersion: 'couponVersion',
    createdAt: 'createdAt'
  };

  export type MessageCouponScalarFieldEnum = (typeof MessageCouponScalarFieldEnum)[keyof typeof MessageCouponScalarFieldEnum]


  export const NegotiationCouponScalarFieldEnum: {
    id: 'id',
    code: 'code',
    negotiationId: 'negotiationId',
    finalPrice: 'finalPrice',
    expiresAt: 'expiresAt',
    status: 'status',
    usedAt: 'usedAt',
    usedInOrderId: 'usedInOrderId',
    updateHistory: 'updateHistory',
    version: 'version',
    createdAt: 'createdAt',
    updatedAt: 'updatedAt'
  };

  export type NegotiationCouponScalarFieldEnum = (typeof NegotiationCouponScalarFieldEnum)[keyof typeof NegotiationCouponScalarFieldEnum]


  export const OrderScalarFieldEnum: {
    id: 'id',
    buyerId: 'buyerId',
    totalAmount: 'totalAmount',
    status: 'status',
    buyerPhone: 'buyerPhone',
    buyerEmail: 'buyerEmail',
    relayPointId: 'relayPointId',
    createdAt: 'createdAt',
    updatedAt: 'updatedAt'
  };

  export type OrderScalarFieldEnum = (typeof OrderScalarFieldEnum)[keyof typeof OrderScalarFieldEnum]


  export const OrderItemScalarFieldEnum: {
    id: 'id',
    orderId: 'orderId',
    announceId: 'announceId',
    sellerId: 'sellerId',
    name: 'name',
    quantity: 'quantity',
    unitPrice: 'unitPrice',
    originalUnitPrice: 'originalUnitPrice',
    couponId: 'couponId',
    discountAmount: 'discountAmount',
    metadata: 'metadata',
    createdAt: 'createdAt'
  };

  export type OrderItemScalarFieldEnum = (typeof OrderItemScalarFieldEnum)[keyof typeof OrderItemScalarFieldEnum]


  export const EscrowScalarFieldEnum: {
    id: 'id',
    orderId: 'orderId',
    buyerId: 'buyerId',
    sellerId: 'sellerId',
    amount: 'amount',
    status: 'status',
    shippingId: 'shippingId',
    fundsLockedAt: 'fundsLockedAt',
    fundsReleasedAt: 'fundsReleasedAt',
    createdAt: 'createdAt',
    updatedAt: 'updatedAt'
  };

  export type EscrowScalarFieldEnum = (typeof EscrowScalarFieldEnum)[keyof typeof EscrowScalarFieldEnum]


  export const SortOrder: {
    asc: 'asc',
    desc: 'desc'
  };

  export type SortOrder = (typeof SortOrder)[keyof typeof SortOrder]


  export const QueryMode: {
    default: 'default',
    insensitive: 'insensitive'
  };

  export type QueryMode = (typeof QueryMode)[keyof typeof QueryMode]


  export const NullsOrder: {
    first: 'first',
    last: 'last'
  };

  export type NullsOrder = (typeof NullsOrder)[keyof typeof NullsOrder]


  /**
   * Field references
   */


  /**
   * Reference to a field of type 'String'
   */
  export type StringFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'String'>
    


  /**
   * Reference to a field of type 'String[]'
   */
  export type ListStringFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'String[]'>
    


  /**
   * Reference to a field of type 'DateTime'
   */
  export type DateTimeFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'DateTime'>
    


  /**
   * Reference to a field of type 'DateTime[]'
   */
  export type ListDateTimeFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'DateTime[]'>
    


  /**
   * Reference to a field of type 'Int'
   */
  export type IntFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'Int'>
    


  /**
   * Reference to a field of type 'Int[]'
   */
  export type ListIntFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'Int[]'>
    


  /**
   * Reference to a field of type 'Boolean'
   */
  export type BooleanFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'Boolean'>
    


  /**
   * Reference to a field of type 'NegotiationStatus'
   */
  export type EnumNegotiationStatusFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'NegotiationStatus'>
    


  /**
   * Reference to a field of type 'NegotiationStatus[]'
   */
  export type ListEnumNegotiationStatusFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'NegotiationStatus[]'>
    


  /**
   * Reference to a field of type 'MessageType'
   */
  export type EnumMessageTypeFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'MessageType'>
    


  /**
   * Reference to a field of type 'MessageType[]'
   */
  export type ListEnumMessageTypeFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'MessageType[]'>
    


  /**
   * Reference to a field of type 'CouponStatus'
   */
  export type EnumCouponStatusFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'CouponStatus'>
    


  /**
   * Reference to a field of type 'CouponStatus[]'
   */
  export type ListEnumCouponStatusFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'CouponStatus[]'>
    


  /**
   * Reference to a field of type 'OrderStatus'
   */
  export type EnumOrderStatusFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'OrderStatus'>
    


  /**
   * Reference to a field of type 'OrderStatus[]'
   */
  export type ListEnumOrderStatusFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'OrderStatus[]'>
    


  /**
   * Reference to a field of type 'EscrowStatus'
   */
  export type EnumEscrowStatusFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'EscrowStatus'>
    


  /**
   * Reference to a field of type 'EscrowStatus[]'
   */
  export type ListEnumEscrowStatusFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'EscrowStatus[]'>
    


  /**
   * Reference to a field of type 'Float'
   */
  export type FloatFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'Float'>
    


  /**
   * Reference to a field of type 'Float[]'
   */
  export type ListFloatFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'Float[]'>
    
  /**
   * Deep Input Types
   */


  export type CartWhereInput = {
    AND?: CartWhereInput | CartWhereInput[]
    OR?: CartWhereInput[]
    NOT?: CartWhereInput | CartWhereInput[]
    id?: StringFilter<"Cart"> | string
    buyerId?: StringFilter<"Cart"> | string
    createdAt?: DateTimeFilter<"Cart"> | Date | string
    updatedAt?: DateTimeFilter<"Cart"> | Date | string
    items?: CartItemListRelationFilter
  }

  export type CartOrderByWithRelationInput = {
    id?: SortOrder
    buyerId?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
    items?: CartItemOrderByRelationAggregateInput
  }

  export type CartWhereUniqueInput = Prisma.AtLeast<{
    id?: string
    AND?: CartWhereInput | CartWhereInput[]
    OR?: CartWhereInput[]
    NOT?: CartWhereInput | CartWhereInput[]
    buyerId?: StringFilter<"Cart"> | string
    createdAt?: DateTimeFilter<"Cart"> | Date | string
    updatedAt?: DateTimeFilter<"Cart"> | Date | string
    items?: CartItemListRelationFilter
  }, "id">

  export type CartOrderByWithAggregationInput = {
    id?: SortOrder
    buyerId?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
    _count?: CartCountOrderByAggregateInput
    _max?: CartMaxOrderByAggregateInput
    _min?: CartMinOrderByAggregateInput
  }

  export type CartScalarWhereWithAggregatesInput = {
    AND?: CartScalarWhereWithAggregatesInput | CartScalarWhereWithAggregatesInput[]
    OR?: CartScalarWhereWithAggregatesInput[]
    NOT?: CartScalarWhereWithAggregatesInput | CartScalarWhereWithAggregatesInput[]
    id?: StringWithAggregatesFilter<"Cart"> | string
    buyerId?: StringWithAggregatesFilter<"Cart"> | string
    createdAt?: DateTimeWithAggregatesFilter<"Cart"> | Date | string
    updatedAt?: DateTimeWithAggregatesFilter<"Cart"> | Date | string
  }

  export type CartItemWhereInput = {
    AND?: CartItemWhereInput | CartItemWhereInput[]
    OR?: CartItemWhereInput[]
    NOT?: CartItemWhereInput | CartItemWhereInput[]
    id?: StringFilter<"CartItem"> | string
    cartId?: StringFilter<"CartItem"> | string
    announceId?: StringFilter<"CartItem"> | string
    quantity?: IntFilter<"CartItem"> | number
    unitPrice?: IntFilter<"CartItem"> | number
    couponId?: StringNullableFilter<"CartItem"> | string | null
    createdAt?: DateTimeFilter<"CartItem"> | Date | string
    updatedAt?: DateTimeFilter<"CartItem"> | Date | string
    cart?: XOR<CartScalarRelationFilter, CartWhereInput>
    coupon?: XOR<NegotiationCouponNullableScalarRelationFilter, NegotiationCouponWhereInput> | null
  }

  export type CartItemOrderByWithRelationInput = {
    id?: SortOrder
    cartId?: SortOrder
    announceId?: SortOrder
    quantity?: SortOrder
    unitPrice?: SortOrder
    couponId?: SortOrderInput | SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
    cart?: CartOrderByWithRelationInput
    coupon?: NegotiationCouponOrderByWithRelationInput
  }

  export type CartItemWhereUniqueInput = Prisma.AtLeast<{
    id?: string
    AND?: CartItemWhereInput | CartItemWhereInput[]
    OR?: CartItemWhereInput[]
    NOT?: CartItemWhereInput | CartItemWhereInput[]
    cartId?: StringFilter<"CartItem"> | string
    announceId?: StringFilter<"CartItem"> | string
    quantity?: IntFilter<"CartItem"> | number
    unitPrice?: IntFilter<"CartItem"> | number
    couponId?: StringNullableFilter<"CartItem"> | string | null
    createdAt?: DateTimeFilter<"CartItem"> | Date | string
    updatedAt?: DateTimeFilter<"CartItem"> | Date | string
    cart?: XOR<CartScalarRelationFilter, CartWhereInput>
    coupon?: XOR<NegotiationCouponNullableScalarRelationFilter, NegotiationCouponWhereInput> | null
  }, "id">

  export type CartItemOrderByWithAggregationInput = {
    id?: SortOrder
    cartId?: SortOrder
    announceId?: SortOrder
    quantity?: SortOrder
    unitPrice?: SortOrder
    couponId?: SortOrderInput | SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
    _count?: CartItemCountOrderByAggregateInput
    _avg?: CartItemAvgOrderByAggregateInput
    _max?: CartItemMaxOrderByAggregateInput
    _min?: CartItemMinOrderByAggregateInput
    _sum?: CartItemSumOrderByAggregateInput
  }

  export type CartItemScalarWhereWithAggregatesInput = {
    AND?: CartItemScalarWhereWithAggregatesInput | CartItemScalarWhereWithAggregatesInput[]
    OR?: CartItemScalarWhereWithAggregatesInput[]
    NOT?: CartItemScalarWhereWithAggregatesInput | CartItemScalarWhereWithAggregatesInput[]
    id?: StringWithAggregatesFilter<"CartItem"> | string
    cartId?: StringWithAggregatesFilter<"CartItem"> | string
    announceId?: StringWithAggregatesFilter<"CartItem"> | string
    quantity?: IntWithAggregatesFilter<"CartItem"> | number
    unitPrice?: IntWithAggregatesFilter<"CartItem"> | number
    couponId?: StringNullableWithAggregatesFilter<"CartItem"> | string | null
    createdAt?: DateTimeWithAggregatesFilter<"CartItem"> | Date | string
    updatedAt?: DateTimeWithAggregatesFilter<"CartItem"> | Date | string
  }

  export type ConversationWhereInput = {
    AND?: ConversationWhereInput | ConversationWhereInput[]
    OR?: ConversationWhereInput[]
    NOT?: ConversationWhereInput | ConversationWhereInput[]
    id?: StringFilter<"Conversation"> | string
    buyerId?: StringFilter<"Conversation"> | string
    sellerId?: StringFilter<"Conversation"> | string
    archivedByBuyer?: BoolFilter<"Conversation"> | boolean
    archivedBySeller?: BoolFilter<"Conversation"> | boolean
    archivedAt?: DateTimeNullableFilter<"Conversation"> | Date | string | null
    createdAt?: DateTimeFilter<"Conversation"> | Date | string
    updatedAt?: DateTimeFilter<"Conversation"> | Date | string
    messages?: MessageListRelationFilter
    negotiations?: NegotiationListRelationFilter
  }

  export type ConversationOrderByWithRelationInput = {
    id?: SortOrder
    buyerId?: SortOrder
    sellerId?: SortOrder
    archivedByBuyer?: SortOrder
    archivedBySeller?: SortOrder
    archivedAt?: SortOrderInput | SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
    messages?: MessageOrderByRelationAggregateInput
    negotiations?: NegotiationOrderByRelationAggregateInput
  }

  export type ConversationWhereUniqueInput = Prisma.AtLeast<{
    id?: string
    buyerId_sellerId?: ConversationBuyerIdSellerIdCompoundUniqueInput
    AND?: ConversationWhereInput | ConversationWhereInput[]
    OR?: ConversationWhereInput[]
    NOT?: ConversationWhereInput | ConversationWhereInput[]
    buyerId?: StringFilter<"Conversation"> | string
    sellerId?: StringFilter<"Conversation"> | string
    archivedByBuyer?: BoolFilter<"Conversation"> | boolean
    archivedBySeller?: BoolFilter<"Conversation"> | boolean
    archivedAt?: DateTimeNullableFilter<"Conversation"> | Date | string | null
    createdAt?: DateTimeFilter<"Conversation"> | Date | string
    updatedAt?: DateTimeFilter<"Conversation"> | Date | string
    messages?: MessageListRelationFilter
    negotiations?: NegotiationListRelationFilter
  }, "id" | "buyerId_sellerId">

  export type ConversationOrderByWithAggregationInput = {
    id?: SortOrder
    buyerId?: SortOrder
    sellerId?: SortOrder
    archivedByBuyer?: SortOrder
    archivedBySeller?: SortOrder
    archivedAt?: SortOrderInput | SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
    _count?: ConversationCountOrderByAggregateInput
    _max?: ConversationMaxOrderByAggregateInput
    _min?: ConversationMinOrderByAggregateInput
  }

  export type ConversationScalarWhereWithAggregatesInput = {
    AND?: ConversationScalarWhereWithAggregatesInput | ConversationScalarWhereWithAggregatesInput[]
    OR?: ConversationScalarWhereWithAggregatesInput[]
    NOT?: ConversationScalarWhereWithAggregatesInput | ConversationScalarWhereWithAggregatesInput[]
    id?: StringWithAggregatesFilter<"Conversation"> | string
    buyerId?: StringWithAggregatesFilter<"Conversation"> | string
    sellerId?: StringWithAggregatesFilter<"Conversation"> | string
    archivedByBuyer?: BoolWithAggregatesFilter<"Conversation"> | boolean
    archivedBySeller?: BoolWithAggregatesFilter<"Conversation"> | boolean
    archivedAt?: DateTimeNullableWithAggregatesFilter<"Conversation"> | Date | string | null
    createdAt?: DateTimeWithAggregatesFilter<"Conversation"> | Date | string
    updatedAt?: DateTimeWithAggregatesFilter<"Conversation"> | Date | string
  }

  export type NegotiationWhereInput = {
    AND?: NegotiationWhereInput | NegotiationWhereInput[]
    OR?: NegotiationWhereInput[]
    NOT?: NegotiationWhereInput | NegotiationWhereInput[]
    id?: StringFilter<"Negotiation"> | string
    conversationId?: StringFilter<"Negotiation"> | string
    announceId?: StringFilter<"Negotiation"> | string
    proposedPrice?: IntFilter<"Negotiation"> | number
    status?: EnumNegotiationStatusFilter<"Negotiation"> | $Enums.NegotiationStatus
    createdAt?: DateTimeFilter<"Negotiation"> | Date | string
    updatedAt?: DateTimeFilter<"Negotiation"> | Date | string
    conversation?: XOR<ConversationScalarRelationFilter, ConversationWhereInput>
    coupon?: XOR<NegotiationCouponNullableScalarRelationFilter, NegotiationCouponWhereInput> | null
    messageNegotiations?: MessageNegotiationListRelationFilter
  }

  export type NegotiationOrderByWithRelationInput = {
    id?: SortOrder
    conversationId?: SortOrder
    announceId?: SortOrder
    proposedPrice?: SortOrder
    status?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
    conversation?: ConversationOrderByWithRelationInput
    coupon?: NegotiationCouponOrderByWithRelationInput
    messageNegotiations?: MessageNegotiationOrderByRelationAggregateInput
  }

  export type NegotiationWhereUniqueInput = Prisma.AtLeast<{
    id?: string
    AND?: NegotiationWhereInput | NegotiationWhereInput[]
    OR?: NegotiationWhereInput[]
    NOT?: NegotiationWhereInput | NegotiationWhereInput[]
    conversationId?: StringFilter<"Negotiation"> | string
    announceId?: StringFilter<"Negotiation"> | string
    proposedPrice?: IntFilter<"Negotiation"> | number
    status?: EnumNegotiationStatusFilter<"Negotiation"> | $Enums.NegotiationStatus
    createdAt?: DateTimeFilter<"Negotiation"> | Date | string
    updatedAt?: DateTimeFilter<"Negotiation"> | Date | string
    conversation?: XOR<ConversationScalarRelationFilter, ConversationWhereInput>
    coupon?: XOR<NegotiationCouponNullableScalarRelationFilter, NegotiationCouponWhereInput> | null
    messageNegotiations?: MessageNegotiationListRelationFilter
  }, "id">

  export type NegotiationOrderByWithAggregationInput = {
    id?: SortOrder
    conversationId?: SortOrder
    announceId?: SortOrder
    proposedPrice?: SortOrder
    status?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
    _count?: NegotiationCountOrderByAggregateInput
    _avg?: NegotiationAvgOrderByAggregateInput
    _max?: NegotiationMaxOrderByAggregateInput
    _min?: NegotiationMinOrderByAggregateInput
    _sum?: NegotiationSumOrderByAggregateInput
  }

  export type NegotiationScalarWhereWithAggregatesInput = {
    AND?: NegotiationScalarWhereWithAggregatesInput | NegotiationScalarWhereWithAggregatesInput[]
    OR?: NegotiationScalarWhereWithAggregatesInput[]
    NOT?: NegotiationScalarWhereWithAggregatesInput | NegotiationScalarWhereWithAggregatesInput[]
    id?: StringWithAggregatesFilter<"Negotiation"> | string
    conversationId?: StringWithAggregatesFilter<"Negotiation"> | string
    announceId?: StringWithAggregatesFilter<"Negotiation"> | string
    proposedPrice?: IntWithAggregatesFilter<"Negotiation"> | number
    status?: EnumNegotiationStatusWithAggregatesFilter<"Negotiation"> | $Enums.NegotiationStatus
    createdAt?: DateTimeWithAggregatesFilter<"Negotiation"> | Date | string
    updatedAt?: DateTimeWithAggregatesFilter<"Negotiation"> | Date | string
  }

  export type MessageWhereInput = {
    AND?: MessageWhereInput | MessageWhereInput[]
    OR?: MessageWhereInput[]
    NOT?: MessageWhereInput | MessageWhereInput[]
    id?: StringFilter<"Message"> | string
    conversationId?: StringFilter<"Message"> | string
    senderId?: StringFilter<"Message"> | string
    content?: StringFilter<"Message"> | string
    type?: EnumMessageTypeFilter<"Message"> | $Enums.MessageType
    createdAt?: DateTimeFilter<"Message"> | Date | string
    conversation?: XOR<ConversationScalarRelationFilter, ConversationWhereInput>
    messageCoupon?: XOR<MessageCouponNullableScalarRelationFilter, MessageCouponWhereInput> | null
    messageNegotiations?: MessageNegotiationListRelationFilter
  }

  export type MessageOrderByWithRelationInput = {
    id?: SortOrder
    conversationId?: SortOrder
    senderId?: SortOrder
    content?: SortOrder
    type?: SortOrder
    createdAt?: SortOrder
    conversation?: ConversationOrderByWithRelationInput
    messageCoupon?: MessageCouponOrderByWithRelationInput
    messageNegotiations?: MessageNegotiationOrderByRelationAggregateInput
  }

  export type MessageWhereUniqueInput = Prisma.AtLeast<{
    id?: string
    AND?: MessageWhereInput | MessageWhereInput[]
    OR?: MessageWhereInput[]
    NOT?: MessageWhereInput | MessageWhereInput[]
    conversationId?: StringFilter<"Message"> | string
    senderId?: StringFilter<"Message"> | string
    content?: StringFilter<"Message"> | string
    type?: EnumMessageTypeFilter<"Message"> | $Enums.MessageType
    createdAt?: DateTimeFilter<"Message"> | Date | string
    conversation?: XOR<ConversationScalarRelationFilter, ConversationWhereInput>
    messageCoupon?: XOR<MessageCouponNullableScalarRelationFilter, MessageCouponWhereInput> | null
    messageNegotiations?: MessageNegotiationListRelationFilter
  }, "id">

  export type MessageOrderByWithAggregationInput = {
    id?: SortOrder
    conversationId?: SortOrder
    senderId?: SortOrder
    content?: SortOrder
    type?: SortOrder
    createdAt?: SortOrder
    _count?: MessageCountOrderByAggregateInput
    _max?: MessageMaxOrderByAggregateInput
    _min?: MessageMinOrderByAggregateInput
  }

  export type MessageScalarWhereWithAggregatesInput = {
    AND?: MessageScalarWhereWithAggregatesInput | MessageScalarWhereWithAggregatesInput[]
    OR?: MessageScalarWhereWithAggregatesInput[]
    NOT?: MessageScalarWhereWithAggregatesInput | MessageScalarWhereWithAggregatesInput[]
    id?: StringWithAggregatesFilter<"Message"> | string
    conversationId?: StringWithAggregatesFilter<"Message"> | string
    senderId?: StringWithAggregatesFilter<"Message"> | string
    content?: StringWithAggregatesFilter<"Message"> | string
    type?: EnumMessageTypeWithAggregatesFilter<"Message"> | $Enums.MessageType
    createdAt?: DateTimeWithAggregatesFilter<"Message"> | Date | string
  }

  export type MessageNegotiationWhereInput = {
    AND?: MessageNegotiationWhereInput | MessageNegotiationWhereInput[]
    OR?: MessageNegotiationWhereInput[]
    NOT?: MessageNegotiationWhereInput | MessageNegotiationWhereInput[]
    id?: StringFilter<"MessageNegotiation"> | string
    messageId?: StringFilter<"MessageNegotiation"> | string
    negotiationId?: StringFilter<"MessageNegotiation"> | string
    createdAt?: DateTimeFilter<"MessageNegotiation"> | Date | string
    message?: XOR<MessageScalarRelationFilter, MessageWhereInput>
    negotiation?: XOR<NegotiationScalarRelationFilter, NegotiationWhereInput>
  }

  export type MessageNegotiationOrderByWithRelationInput = {
    id?: SortOrder
    messageId?: SortOrder
    negotiationId?: SortOrder
    createdAt?: SortOrder
    message?: MessageOrderByWithRelationInput
    negotiation?: NegotiationOrderByWithRelationInput
  }

  export type MessageNegotiationWhereUniqueInput = Prisma.AtLeast<{
    id?: string
    messageId_negotiationId?: MessageNegotiationMessageIdNegotiationIdCompoundUniqueInput
    AND?: MessageNegotiationWhereInput | MessageNegotiationWhereInput[]
    OR?: MessageNegotiationWhereInput[]
    NOT?: MessageNegotiationWhereInput | MessageNegotiationWhereInput[]
    messageId?: StringFilter<"MessageNegotiation"> | string
    negotiationId?: StringFilter<"MessageNegotiation"> | string
    createdAt?: DateTimeFilter<"MessageNegotiation"> | Date | string
    message?: XOR<MessageScalarRelationFilter, MessageWhereInput>
    negotiation?: XOR<NegotiationScalarRelationFilter, NegotiationWhereInput>
  }, "id" | "messageId_negotiationId">

  export type MessageNegotiationOrderByWithAggregationInput = {
    id?: SortOrder
    messageId?: SortOrder
    negotiationId?: SortOrder
    createdAt?: SortOrder
    _count?: MessageNegotiationCountOrderByAggregateInput
    _max?: MessageNegotiationMaxOrderByAggregateInput
    _min?: MessageNegotiationMinOrderByAggregateInput
  }

  export type MessageNegotiationScalarWhereWithAggregatesInput = {
    AND?: MessageNegotiationScalarWhereWithAggregatesInput | MessageNegotiationScalarWhereWithAggregatesInput[]
    OR?: MessageNegotiationScalarWhereWithAggregatesInput[]
    NOT?: MessageNegotiationScalarWhereWithAggregatesInput | MessageNegotiationScalarWhereWithAggregatesInput[]
    id?: StringWithAggregatesFilter<"MessageNegotiation"> | string
    messageId?: StringWithAggregatesFilter<"MessageNegotiation"> | string
    negotiationId?: StringWithAggregatesFilter<"MessageNegotiation"> | string
    createdAt?: DateTimeWithAggregatesFilter<"MessageNegotiation"> | Date | string
  }

  export type MessageCouponWhereInput = {
    AND?: MessageCouponWhereInput | MessageCouponWhereInput[]
    OR?: MessageCouponWhereInput[]
    NOT?: MessageCouponWhereInput | MessageCouponWhereInput[]
    id?: StringFilter<"MessageCoupon"> | string
    messageId?: StringFilter<"MessageCoupon"> | string
    couponId?: StringFilter<"MessageCoupon"> | string
    couponVersion?: IntFilter<"MessageCoupon"> | number
    createdAt?: DateTimeFilter<"MessageCoupon"> | Date | string
    message?: XOR<MessageScalarRelationFilter, MessageWhereInput>
    coupon?: XOR<NegotiationCouponScalarRelationFilter, NegotiationCouponWhereInput>
  }

  export type MessageCouponOrderByWithRelationInput = {
    id?: SortOrder
    messageId?: SortOrder
    couponId?: SortOrder
    couponVersion?: SortOrder
    createdAt?: SortOrder
    message?: MessageOrderByWithRelationInput
    coupon?: NegotiationCouponOrderByWithRelationInput
  }

  export type MessageCouponWhereUniqueInput = Prisma.AtLeast<{
    id?: string
    messageId?: string
    AND?: MessageCouponWhereInput | MessageCouponWhereInput[]
    OR?: MessageCouponWhereInput[]
    NOT?: MessageCouponWhereInput | MessageCouponWhereInput[]
    couponId?: StringFilter<"MessageCoupon"> | string
    couponVersion?: IntFilter<"MessageCoupon"> | number
    createdAt?: DateTimeFilter<"MessageCoupon"> | Date | string
    message?: XOR<MessageScalarRelationFilter, MessageWhereInput>
    coupon?: XOR<NegotiationCouponScalarRelationFilter, NegotiationCouponWhereInput>
  }, "id" | "messageId">

  export type MessageCouponOrderByWithAggregationInput = {
    id?: SortOrder
    messageId?: SortOrder
    couponId?: SortOrder
    couponVersion?: SortOrder
    createdAt?: SortOrder
    _count?: MessageCouponCountOrderByAggregateInput
    _avg?: MessageCouponAvgOrderByAggregateInput
    _max?: MessageCouponMaxOrderByAggregateInput
    _min?: MessageCouponMinOrderByAggregateInput
    _sum?: MessageCouponSumOrderByAggregateInput
  }

  export type MessageCouponScalarWhereWithAggregatesInput = {
    AND?: MessageCouponScalarWhereWithAggregatesInput | MessageCouponScalarWhereWithAggregatesInput[]
    OR?: MessageCouponScalarWhereWithAggregatesInput[]
    NOT?: MessageCouponScalarWhereWithAggregatesInput | MessageCouponScalarWhereWithAggregatesInput[]
    id?: StringWithAggregatesFilter<"MessageCoupon"> | string
    messageId?: StringWithAggregatesFilter<"MessageCoupon"> | string
    couponId?: StringWithAggregatesFilter<"MessageCoupon"> | string
    couponVersion?: IntWithAggregatesFilter<"MessageCoupon"> | number
    createdAt?: DateTimeWithAggregatesFilter<"MessageCoupon"> | Date | string
  }

  export type NegotiationCouponWhereInput = {
    AND?: NegotiationCouponWhereInput | NegotiationCouponWhereInput[]
    OR?: NegotiationCouponWhereInput[]
    NOT?: NegotiationCouponWhereInput | NegotiationCouponWhereInput[]
    id?: StringFilter<"NegotiationCoupon"> | string
    code?: StringFilter<"NegotiationCoupon"> | string
    negotiationId?: StringFilter<"NegotiationCoupon"> | string
    finalPrice?: IntFilter<"NegotiationCoupon"> | number
    expiresAt?: DateTimeFilter<"NegotiationCoupon"> | Date | string
    status?: EnumCouponStatusFilter<"NegotiationCoupon"> | $Enums.CouponStatus
    usedAt?: DateTimeNullableFilter<"NegotiationCoupon"> | Date | string | null
    usedInOrderId?: StringNullableFilter<"NegotiationCoupon"> | string | null
    updateHistory?: StringFilter<"NegotiationCoupon"> | string
    version?: IntFilter<"NegotiationCoupon"> | number
    createdAt?: DateTimeFilter<"NegotiationCoupon"> | Date | string
    updatedAt?: DateTimeFilter<"NegotiationCoupon"> | Date | string
    negotiation?: XOR<NegotiationScalarRelationFilter, NegotiationWhereInput>
    cartItems?: CartItemListRelationFilter
    messageCoupons?: MessageCouponListRelationFilter
  }

  export type NegotiationCouponOrderByWithRelationInput = {
    id?: SortOrder
    code?: SortOrder
    negotiationId?: SortOrder
    finalPrice?: SortOrder
    expiresAt?: SortOrder
    status?: SortOrder
    usedAt?: SortOrderInput | SortOrder
    usedInOrderId?: SortOrderInput | SortOrder
    updateHistory?: SortOrder
    version?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
    negotiation?: NegotiationOrderByWithRelationInput
    cartItems?: CartItemOrderByRelationAggregateInput
    messageCoupons?: MessageCouponOrderByRelationAggregateInput
  }

  export type NegotiationCouponWhereUniqueInput = Prisma.AtLeast<{
    id?: string
    code?: string
    negotiationId?: string
    AND?: NegotiationCouponWhereInput | NegotiationCouponWhereInput[]
    OR?: NegotiationCouponWhereInput[]
    NOT?: NegotiationCouponWhereInput | NegotiationCouponWhereInput[]
    finalPrice?: IntFilter<"NegotiationCoupon"> | number
    expiresAt?: DateTimeFilter<"NegotiationCoupon"> | Date | string
    status?: EnumCouponStatusFilter<"NegotiationCoupon"> | $Enums.CouponStatus
    usedAt?: DateTimeNullableFilter<"NegotiationCoupon"> | Date | string | null
    usedInOrderId?: StringNullableFilter<"NegotiationCoupon"> | string | null
    updateHistory?: StringFilter<"NegotiationCoupon"> | string
    version?: IntFilter<"NegotiationCoupon"> | number
    createdAt?: DateTimeFilter<"NegotiationCoupon"> | Date | string
    updatedAt?: DateTimeFilter<"NegotiationCoupon"> | Date | string
    negotiation?: XOR<NegotiationScalarRelationFilter, NegotiationWhereInput>
    cartItems?: CartItemListRelationFilter
    messageCoupons?: MessageCouponListRelationFilter
  }, "id" | "code" | "negotiationId">

  export type NegotiationCouponOrderByWithAggregationInput = {
    id?: SortOrder
    code?: SortOrder
    negotiationId?: SortOrder
    finalPrice?: SortOrder
    expiresAt?: SortOrder
    status?: SortOrder
    usedAt?: SortOrderInput | SortOrder
    usedInOrderId?: SortOrderInput | SortOrder
    updateHistory?: SortOrder
    version?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
    _count?: NegotiationCouponCountOrderByAggregateInput
    _avg?: NegotiationCouponAvgOrderByAggregateInput
    _max?: NegotiationCouponMaxOrderByAggregateInput
    _min?: NegotiationCouponMinOrderByAggregateInput
    _sum?: NegotiationCouponSumOrderByAggregateInput
  }

  export type NegotiationCouponScalarWhereWithAggregatesInput = {
    AND?: NegotiationCouponScalarWhereWithAggregatesInput | NegotiationCouponScalarWhereWithAggregatesInput[]
    OR?: NegotiationCouponScalarWhereWithAggregatesInput[]
    NOT?: NegotiationCouponScalarWhereWithAggregatesInput | NegotiationCouponScalarWhereWithAggregatesInput[]
    id?: StringWithAggregatesFilter<"NegotiationCoupon"> | string
    code?: StringWithAggregatesFilter<"NegotiationCoupon"> | string
    negotiationId?: StringWithAggregatesFilter<"NegotiationCoupon"> | string
    finalPrice?: IntWithAggregatesFilter<"NegotiationCoupon"> | number
    expiresAt?: DateTimeWithAggregatesFilter<"NegotiationCoupon"> | Date | string
    status?: EnumCouponStatusWithAggregatesFilter<"NegotiationCoupon"> | $Enums.CouponStatus
    usedAt?: DateTimeNullableWithAggregatesFilter<"NegotiationCoupon"> | Date | string | null
    usedInOrderId?: StringNullableWithAggregatesFilter<"NegotiationCoupon"> | string | null
    updateHistory?: StringWithAggregatesFilter<"NegotiationCoupon"> | string
    version?: IntWithAggregatesFilter<"NegotiationCoupon"> | number
    createdAt?: DateTimeWithAggregatesFilter<"NegotiationCoupon"> | Date | string
    updatedAt?: DateTimeWithAggregatesFilter<"NegotiationCoupon"> | Date | string
  }

  export type OrderWhereInput = {
    AND?: OrderWhereInput | OrderWhereInput[]
    OR?: OrderWhereInput[]
    NOT?: OrderWhereInput | OrderWhereInput[]
    id?: StringFilter<"Order"> | string
    buyerId?: StringFilter<"Order"> | string
    totalAmount?: IntFilter<"Order"> | number
    status?: EnumOrderStatusFilter<"Order"> | $Enums.OrderStatus
    buyerPhone?: StringFilter<"Order"> | string
    buyerEmail?: StringFilter<"Order"> | string
    relayPointId?: StringFilter<"Order"> | string
    createdAt?: DateTimeFilter<"Order"> | Date | string
    updatedAt?: DateTimeFilter<"Order"> | Date | string
    items?: OrderItemListRelationFilter
    escrows?: EscrowListRelationFilter
  }

  export type OrderOrderByWithRelationInput = {
    id?: SortOrder
    buyerId?: SortOrder
    totalAmount?: SortOrder
    status?: SortOrder
    buyerPhone?: SortOrder
    buyerEmail?: SortOrder
    relayPointId?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
    items?: OrderItemOrderByRelationAggregateInput
    escrows?: EscrowOrderByRelationAggregateInput
  }

  export type OrderWhereUniqueInput = Prisma.AtLeast<{
    id?: string
    AND?: OrderWhereInput | OrderWhereInput[]
    OR?: OrderWhereInput[]
    NOT?: OrderWhereInput | OrderWhereInput[]
    buyerId?: StringFilter<"Order"> | string
    totalAmount?: IntFilter<"Order"> | number
    status?: EnumOrderStatusFilter<"Order"> | $Enums.OrderStatus
    buyerPhone?: StringFilter<"Order"> | string
    buyerEmail?: StringFilter<"Order"> | string
    relayPointId?: StringFilter<"Order"> | string
    createdAt?: DateTimeFilter<"Order"> | Date | string
    updatedAt?: DateTimeFilter<"Order"> | Date | string
    items?: OrderItemListRelationFilter
    escrows?: EscrowListRelationFilter
  }, "id">

  export type OrderOrderByWithAggregationInput = {
    id?: SortOrder
    buyerId?: SortOrder
    totalAmount?: SortOrder
    status?: SortOrder
    buyerPhone?: SortOrder
    buyerEmail?: SortOrder
    relayPointId?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
    _count?: OrderCountOrderByAggregateInput
    _avg?: OrderAvgOrderByAggregateInput
    _max?: OrderMaxOrderByAggregateInput
    _min?: OrderMinOrderByAggregateInput
    _sum?: OrderSumOrderByAggregateInput
  }

  export type OrderScalarWhereWithAggregatesInput = {
    AND?: OrderScalarWhereWithAggregatesInput | OrderScalarWhereWithAggregatesInput[]
    OR?: OrderScalarWhereWithAggregatesInput[]
    NOT?: OrderScalarWhereWithAggregatesInput | OrderScalarWhereWithAggregatesInput[]
    id?: StringWithAggregatesFilter<"Order"> | string
    buyerId?: StringWithAggregatesFilter<"Order"> | string
    totalAmount?: IntWithAggregatesFilter<"Order"> | number
    status?: EnumOrderStatusWithAggregatesFilter<"Order"> | $Enums.OrderStatus
    buyerPhone?: StringWithAggregatesFilter<"Order"> | string
    buyerEmail?: StringWithAggregatesFilter<"Order"> | string
    relayPointId?: StringWithAggregatesFilter<"Order"> | string
    createdAt?: DateTimeWithAggregatesFilter<"Order"> | Date | string
    updatedAt?: DateTimeWithAggregatesFilter<"Order"> | Date | string
  }

  export type OrderItemWhereInput = {
    AND?: OrderItemWhereInput | OrderItemWhereInput[]
    OR?: OrderItemWhereInput[]
    NOT?: OrderItemWhereInput | OrderItemWhereInput[]
    id?: StringFilter<"OrderItem"> | string
    orderId?: StringFilter<"OrderItem"> | string
    announceId?: StringFilter<"OrderItem"> | string
    sellerId?: StringFilter<"OrderItem"> | string
    name?: StringFilter<"OrderItem"> | string
    quantity?: IntFilter<"OrderItem"> | number
    unitPrice?: IntFilter<"OrderItem"> | number
    originalUnitPrice?: IntFilter<"OrderItem"> | number
    couponId?: StringNullableFilter<"OrderItem"> | string | null
    discountAmount?: IntFilter<"OrderItem"> | number
    metadata?: StringFilter<"OrderItem"> | string
    createdAt?: DateTimeFilter<"OrderItem"> | Date | string
    order?: XOR<OrderScalarRelationFilter, OrderWhereInput>
  }

  export type OrderItemOrderByWithRelationInput = {
    id?: SortOrder
    orderId?: SortOrder
    announceId?: SortOrder
    sellerId?: SortOrder
    name?: SortOrder
    quantity?: SortOrder
    unitPrice?: SortOrder
    originalUnitPrice?: SortOrder
    couponId?: SortOrderInput | SortOrder
    discountAmount?: SortOrder
    metadata?: SortOrder
    createdAt?: SortOrder
    order?: OrderOrderByWithRelationInput
  }

  export type OrderItemWhereUniqueInput = Prisma.AtLeast<{
    id?: string
    AND?: OrderItemWhereInput | OrderItemWhereInput[]
    OR?: OrderItemWhereInput[]
    NOT?: OrderItemWhereInput | OrderItemWhereInput[]
    orderId?: StringFilter<"OrderItem"> | string
    announceId?: StringFilter<"OrderItem"> | string
    sellerId?: StringFilter<"OrderItem"> | string
    name?: StringFilter<"OrderItem"> | string
    quantity?: IntFilter<"OrderItem"> | number
    unitPrice?: IntFilter<"OrderItem"> | number
    originalUnitPrice?: IntFilter<"OrderItem"> | number
    couponId?: StringNullableFilter<"OrderItem"> | string | null
    discountAmount?: IntFilter<"OrderItem"> | number
    metadata?: StringFilter<"OrderItem"> | string
    createdAt?: DateTimeFilter<"OrderItem"> | Date | string
    order?: XOR<OrderScalarRelationFilter, OrderWhereInput>
  }, "id">

  export type OrderItemOrderByWithAggregationInput = {
    id?: SortOrder
    orderId?: SortOrder
    announceId?: SortOrder
    sellerId?: SortOrder
    name?: SortOrder
    quantity?: SortOrder
    unitPrice?: SortOrder
    originalUnitPrice?: SortOrder
    couponId?: SortOrderInput | SortOrder
    discountAmount?: SortOrder
    metadata?: SortOrder
    createdAt?: SortOrder
    _count?: OrderItemCountOrderByAggregateInput
    _avg?: OrderItemAvgOrderByAggregateInput
    _max?: OrderItemMaxOrderByAggregateInput
    _min?: OrderItemMinOrderByAggregateInput
    _sum?: OrderItemSumOrderByAggregateInput
  }

  export type OrderItemScalarWhereWithAggregatesInput = {
    AND?: OrderItemScalarWhereWithAggregatesInput | OrderItemScalarWhereWithAggregatesInput[]
    OR?: OrderItemScalarWhereWithAggregatesInput[]
    NOT?: OrderItemScalarWhereWithAggregatesInput | OrderItemScalarWhereWithAggregatesInput[]
    id?: StringWithAggregatesFilter<"OrderItem"> | string
    orderId?: StringWithAggregatesFilter<"OrderItem"> | string
    announceId?: StringWithAggregatesFilter<"OrderItem"> | string
    sellerId?: StringWithAggregatesFilter<"OrderItem"> | string
    name?: StringWithAggregatesFilter<"OrderItem"> | string
    quantity?: IntWithAggregatesFilter<"OrderItem"> | number
    unitPrice?: IntWithAggregatesFilter<"OrderItem"> | number
    originalUnitPrice?: IntWithAggregatesFilter<"OrderItem"> | number
    couponId?: StringNullableWithAggregatesFilter<"OrderItem"> | string | null
    discountAmount?: IntWithAggregatesFilter<"OrderItem"> | number
    metadata?: StringWithAggregatesFilter<"OrderItem"> | string
    createdAt?: DateTimeWithAggregatesFilter<"OrderItem"> | Date | string
  }

  export type EscrowWhereInput = {
    AND?: EscrowWhereInput | EscrowWhereInput[]
    OR?: EscrowWhereInput[]
    NOT?: EscrowWhereInput | EscrowWhereInput[]
    id?: StringFilter<"Escrow"> | string
    orderId?: StringFilter<"Escrow"> | string
    buyerId?: StringFilter<"Escrow"> | string
    sellerId?: StringFilter<"Escrow"> | string
    amount?: IntFilter<"Escrow"> | number
    status?: EnumEscrowStatusFilter<"Escrow"> | $Enums.EscrowStatus
    shippingId?: StringNullableFilter<"Escrow"> | string | null
    fundsLockedAt?: DateTimeNullableFilter<"Escrow"> | Date | string | null
    fundsReleasedAt?: DateTimeNullableFilter<"Escrow"> | Date | string | null
    createdAt?: DateTimeFilter<"Escrow"> | Date | string
    updatedAt?: DateTimeFilter<"Escrow"> | Date | string
    order?: XOR<OrderScalarRelationFilter, OrderWhereInput>
  }

  export type EscrowOrderByWithRelationInput = {
    id?: SortOrder
    orderId?: SortOrder
    buyerId?: SortOrder
    sellerId?: SortOrder
    amount?: SortOrder
    status?: SortOrder
    shippingId?: SortOrderInput | SortOrder
    fundsLockedAt?: SortOrderInput | SortOrder
    fundsReleasedAt?: SortOrderInput | SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
    order?: OrderOrderByWithRelationInput
  }

  export type EscrowWhereUniqueInput = Prisma.AtLeast<{
    id?: string
    orderId_sellerId?: EscrowOrderIdSellerIdCompoundUniqueInput
    AND?: EscrowWhereInput | EscrowWhereInput[]
    OR?: EscrowWhereInput[]
    NOT?: EscrowWhereInput | EscrowWhereInput[]
    orderId?: StringFilter<"Escrow"> | string
    buyerId?: StringFilter<"Escrow"> | string
    sellerId?: StringFilter<"Escrow"> | string
    amount?: IntFilter<"Escrow"> | number
    status?: EnumEscrowStatusFilter<"Escrow"> | $Enums.EscrowStatus
    shippingId?: StringNullableFilter<"Escrow"> | string | null
    fundsLockedAt?: DateTimeNullableFilter<"Escrow"> | Date | string | null
    fundsReleasedAt?: DateTimeNullableFilter<"Escrow"> | Date | string | null
    createdAt?: DateTimeFilter<"Escrow"> | Date | string
    updatedAt?: DateTimeFilter<"Escrow"> | Date | string
    order?: XOR<OrderScalarRelationFilter, OrderWhereInput>
  }, "id" | "orderId_sellerId">

  export type EscrowOrderByWithAggregationInput = {
    id?: SortOrder
    orderId?: SortOrder
    buyerId?: SortOrder
    sellerId?: SortOrder
    amount?: SortOrder
    status?: SortOrder
    shippingId?: SortOrderInput | SortOrder
    fundsLockedAt?: SortOrderInput | SortOrder
    fundsReleasedAt?: SortOrderInput | SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
    _count?: EscrowCountOrderByAggregateInput
    _avg?: EscrowAvgOrderByAggregateInput
    _max?: EscrowMaxOrderByAggregateInput
    _min?: EscrowMinOrderByAggregateInput
    _sum?: EscrowSumOrderByAggregateInput
  }

  export type EscrowScalarWhereWithAggregatesInput = {
    AND?: EscrowScalarWhereWithAggregatesInput | EscrowScalarWhereWithAggregatesInput[]
    OR?: EscrowScalarWhereWithAggregatesInput[]
    NOT?: EscrowScalarWhereWithAggregatesInput | EscrowScalarWhereWithAggregatesInput[]
    id?: StringWithAggregatesFilter<"Escrow"> | string
    orderId?: StringWithAggregatesFilter<"Escrow"> | string
    buyerId?: StringWithAggregatesFilter<"Escrow"> | string
    sellerId?: StringWithAggregatesFilter<"Escrow"> | string
    amount?: IntWithAggregatesFilter<"Escrow"> | number
    status?: EnumEscrowStatusWithAggregatesFilter<"Escrow"> | $Enums.EscrowStatus
    shippingId?: StringNullableWithAggregatesFilter<"Escrow"> | string | null
    fundsLockedAt?: DateTimeNullableWithAggregatesFilter<"Escrow"> | Date | string | null
    fundsReleasedAt?: DateTimeNullableWithAggregatesFilter<"Escrow"> | Date | string | null
    createdAt?: DateTimeWithAggregatesFilter<"Escrow"> | Date | string
    updatedAt?: DateTimeWithAggregatesFilter<"Escrow"> | Date | string
  }

  export type CartCreateInput = {
    id?: string
    buyerId: string
    createdAt?: Date | string
    updatedAt?: Date | string
    items?: CartItemCreateNestedManyWithoutCartInput
  }

  export type CartUncheckedCreateInput = {
    id?: string
    buyerId: string
    createdAt?: Date | string
    updatedAt?: Date | string
    items?: CartItemUncheckedCreateNestedManyWithoutCartInput
  }

  export type CartUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    buyerId?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    items?: CartItemUpdateManyWithoutCartNestedInput
  }

  export type CartUncheckedUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    buyerId?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    items?: CartItemUncheckedUpdateManyWithoutCartNestedInput
  }

  export type CartCreateManyInput = {
    id?: string
    buyerId: string
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type CartUpdateManyMutationInput = {
    id?: StringFieldUpdateOperationsInput | string
    buyerId?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type CartUncheckedUpdateManyInput = {
    id?: StringFieldUpdateOperationsInput | string
    buyerId?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type CartItemCreateInput = {
    id?: string
    announceId: string
    quantity?: number
    unitPrice: number
    createdAt?: Date | string
    updatedAt?: Date | string
    cart: CartCreateNestedOneWithoutItemsInput
    coupon?: NegotiationCouponCreateNestedOneWithoutCartItemsInput
  }

  export type CartItemUncheckedCreateInput = {
    id?: string
    cartId: string
    announceId: string
    quantity?: number
    unitPrice: number
    couponId?: string | null
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type CartItemUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    announceId?: StringFieldUpdateOperationsInput | string
    quantity?: IntFieldUpdateOperationsInput | number
    unitPrice?: IntFieldUpdateOperationsInput | number
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    cart?: CartUpdateOneRequiredWithoutItemsNestedInput
    coupon?: NegotiationCouponUpdateOneWithoutCartItemsNestedInput
  }

  export type CartItemUncheckedUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    cartId?: StringFieldUpdateOperationsInput | string
    announceId?: StringFieldUpdateOperationsInput | string
    quantity?: IntFieldUpdateOperationsInput | number
    unitPrice?: IntFieldUpdateOperationsInput | number
    couponId?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type CartItemCreateManyInput = {
    id?: string
    cartId: string
    announceId: string
    quantity?: number
    unitPrice: number
    couponId?: string | null
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type CartItemUpdateManyMutationInput = {
    id?: StringFieldUpdateOperationsInput | string
    announceId?: StringFieldUpdateOperationsInput | string
    quantity?: IntFieldUpdateOperationsInput | number
    unitPrice?: IntFieldUpdateOperationsInput | number
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type CartItemUncheckedUpdateManyInput = {
    id?: StringFieldUpdateOperationsInput | string
    cartId?: StringFieldUpdateOperationsInput | string
    announceId?: StringFieldUpdateOperationsInput | string
    quantity?: IntFieldUpdateOperationsInput | number
    unitPrice?: IntFieldUpdateOperationsInput | number
    couponId?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type ConversationCreateInput = {
    id?: string
    buyerId: string
    sellerId: string
    archivedByBuyer?: boolean
    archivedBySeller?: boolean
    archivedAt?: Date | string | null
    createdAt?: Date | string
    updatedAt?: Date | string
    messages?: MessageCreateNestedManyWithoutConversationInput
    negotiations?: NegotiationCreateNestedManyWithoutConversationInput
  }

  export type ConversationUncheckedCreateInput = {
    id?: string
    buyerId: string
    sellerId: string
    archivedByBuyer?: boolean
    archivedBySeller?: boolean
    archivedAt?: Date | string | null
    createdAt?: Date | string
    updatedAt?: Date | string
    messages?: MessageUncheckedCreateNestedManyWithoutConversationInput
    negotiations?: NegotiationUncheckedCreateNestedManyWithoutConversationInput
  }

  export type ConversationUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    buyerId?: StringFieldUpdateOperationsInput | string
    sellerId?: StringFieldUpdateOperationsInput | string
    archivedByBuyer?: BoolFieldUpdateOperationsInput | boolean
    archivedBySeller?: BoolFieldUpdateOperationsInput | boolean
    archivedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    messages?: MessageUpdateManyWithoutConversationNestedInput
    negotiations?: NegotiationUpdateManyWithoutConversationNestedInput
  }

  export type ConversationUncheckedUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    buyerId?: StringFieldUpdateOperationsInput | string
    sellerId?: StringFieldUpdateOperationsInput | string
    archivedByBuyer?: BoolFieldUpdateOperationsInput | boolean
    archivedBySeller?: BoolFieldUpdateOperationsInput | boolean
    archivedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    messages?: MessageUncheckedUpdateManyWithoutConversationNestedInput
    negotiations?: NegotiationUncheckedUpdateManyWithoutConversationNestedInput
  }

  export type ConversationCreateManyInput = {
    id?: string
    buyerId: string
    sellerId: string
    archivedByBuyer?: boolean
    archivedBySeller?: boolean
    archivedAt?: Date | string | null
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type ConversationUpdateManyMutationInput = {
    id?: StringFieldUpdateOperationsInput | string
    buyerId?: StringFieldUpdateOperationsInput | string
    sellerId?: StringFieldUpdateOperationsInput | string
    archivedByBuyer?: BoolFieldUpdateOperationsInput | boolean
    archivedBySeller?: BoolFieldUpdateOperationsInput | boolean
    archivedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type ConversationUncheckedUpdateManyInput = {
    id?: StringFieldUpdateOperationsInput | string
    buyerId?: StringFieldUpdateOperationsInput | string
    sellerId?: StringFieldUpdateOperationsInput | string
    archivedByBuyer?: BoolFieldUpdateOperationsInput | boolean
    archivedBySeller?: BoolFieldUpdateOperationsInput | boolean
    archivedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type NegotiationCreateInput = {
    id?: string
    announceId: string
    proposedPrice: number
    status?: $Enums.NegotiationStatus
    createdAt?: Date | string
    updatedAt?: Date | string
    conversation: ConversationCreateNestedOneWithoutNegotiationsInput
    coupon?: NegotiationCouponCreateNestedOneWithoutNegotiationInput
    messageNegotiations?: MessageNegotiationCreateNestedManyWithoutNegotiationInput
  }

  export type NegotiationUncheckedCreateInput = {
    id?: string
    conversationId: string
    announceId: string
    proposedPrice: number
    status?: $Enums.NegotiationStatus
    createdAt?: Date | string
    updatedAt?: Date | string
    coupon?: NegotiationCouponUncheckedCreateNestedOneWithoutNegotiationInput
    messageNegotiations?: MessageNegotiationUncheckedCreateNestedManyWithoutNegotiationInput
  }

  export type NegotiationUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    announceId?: StringFieldUpdateOperationsInput | string
    proposedPrice?: IntFieldUpdateOperationsInput | number
    status?: EnumNegotiationStatusFieldUpdateOperationsInput | $Enums.NegotiationStatus
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    conversation?: ConversationUpdateOneRequiredWithoutNegotiationsNestedInput
    coupon?: NegotiationCouponUpdateOneWithoutNegotiationNestedInput
    messageNegotiations?: MessageNegotiationUpdateManyWithoutNegotiationNestedInput
  }

  export type NegotiationUncheckedUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    conversationId?: StringFieldUpdateOperationsInput | string
    announceId?: StringFieldUpdateOperationsInput | string
    proposedPrice?: IntFieldUpdateOperationsInput | number
    status?: EnumNegotiationStatusFieldUpdateOperationsInput | $Enums.NegotiationStatus
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    coupon?: NegotiationCouponUncheckedUpdateOneWithoutNegotiationNestedInput
    messageNegotiations?: MessageNegotiationUncheckedUpdateManyWithoutNegotiationNestedInput
  }

  export type NegotiationCreateManyInput = {
    id?: string
    conversationId: string
    announceId: string
    proposedPrice: number
    status?: $Enums.NegotiationStatus
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type NegotiationUpdateManyMutationInput = {
    id?: StringFieldUpdateOperationsInput | string
    announceId?: StringFieldUpdateOperationsInput | string
    proposedPrice?: IntFieldUpdateOperationsInput | number
    status?: EnumNegotiationStatusFieldUpdateOperationsInput | $Enums.NegotiationStatus
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type NegotiationUncheckedUpdateManyInput = {
    id?: StringFieldUpdateOperationsInput | string
    conversationId?: StringFieldUpdateOperationsInput | string
    announceId?: StringFieldUpdateOperationsInput | string
    proposedPrice?: IntFieldUpdateOperationsInput | number
    status?: EnumNegotiationStatusFieldUpdateOperationsInput | $Enums.NegotiationStatus
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type MessageCreateInput = {
    id?: string
    senderId: string
    content: string
    type?: $Enums.MessageType
    createdAt?: Date | string
    conversation: ConversationCreateNestedOneWithoutMessagesInput
    messageCoupon?: MessageCouponCreateNestedOneWithoutMessageInput
    messageNegotiations?: MessageNegotiationCreateNestedManyWithoutMessageInput
  }

  export type MessageUncheckedCreateInput = {
    id?: string
    conversationId: string
    senderId: string
    content: string
    type?: $Enums.MessageType
    createdAt?: Date | string
    messageCoupon?: MessageCouponUncheckedCreateNestedOneWithoutMessageInput
    messageNegotiations?: MessageNegotiationUncheckedCreateNestedManyWithoutMessageInput
  }

  export type MessageUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    senderId?: StringFieldUpdateOperationsInput | string
    content?: StringFieldUpdateOperationsInput | string
    type?: EnumMessageTypeFieldUpdateOperationsInput | $Enums.MessageType
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    conversation?: ConversationUpdateOneRequiredWithoutMessagesNestedInput
    messageCoupon?: MessageCouponUpdateOneWithoutMessageNestedInput
    messageNegotiations?: MessageNegotiationUpdateManyWithoutMessageNestedInput
  }

  export type MessageUncheckedUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    conversationId?: StringFieldUpdateOperationsInput | string
    senderId?: StringFieldUpdateOperationsInput | string
    content?: StringFieldUpdateOperationsInput | string
    type?: EnumMessageTypeFieldUpdateOperationsInput | $Enums.MessageType
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    messageCoupon?: MessageCouponUncheckedUpdateOneWithoutMessageNestedInput
    messageNegotiations?: MessageNegotiationUncheckedUpdateManyWithoutMessageNestedInput
  }

  export type MessageCreateManyInput = {
    id?: string
    conversationId: string
    senderId: string
    content: string
    type?: $Enums.MessageType
    createdAt?: Date | string
  }

  export type MessageUpdateManyMutationInput = {
    id?: StringFieldUpdateOperationsInput | string
    senderId?: StringFieldUpdateOperationsInput | string
    content?: StringFieldUpdateOperationsInput | string
    type?: EnumMessageTypeFieldUpdateOperationsInput | $Enums.MessageType
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type MessageUncheckedUpdateManyInput = {
    id?: StringFieldUpdateOperationsInput | string
    conversationId?: StringFieldUpdateOperationsInput | string
    senderId?: StringFieldUpdateOperationsInput | string
    content?: StringFieldUpdateOperationsInput | string
    type?: EnumMessageTypeFieldUpdateOperationsInput | $Enums.MessageType
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type MessageNegotiationCreateInput = {
    id?: string
    createdAt?: Date | string
    message: MessageCreateNestedOneWithoutMessageNegotiationsInput
    negotiation: NegotiationCreateNestedOneWithoutMessageNegotiationsInput
  }

  export type MessageNegotiationUncheckedCreateInput = {
    id?: string
    messageId: string
    negotiationId: string
    createdAt?: Date | string
  }

  export type MessageNegotiationUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    message?: MessageUpdateOneRequiredWithoutMessageNegotiationsNestedInput
    negotiation?: NegotiationUpdateOneRequiredWithoutMessageNegotiationsNestedInput
  }

  export type MessageNegotiationUncheckedUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    messageId?: StringFieldUpdateOperationsInput | string
    negotiationId?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type MessageNegotiationCreateManyInput = {
    id?: string
    messageId: string
    negotiationId: string
    createdAt?: Date | string
  }

  export type MessageNegotiationUpdateManyMutationInput = {
    id?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type MessageNegotiationUncheckedUpdateManyInput = {
    id?: StringFieldUpdateOperationsInput | string
    messageId?: StringFieldUpdateOperationsInput | string
    negotiationId?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type MessageCouponCreateInput = {
    id?: string
    couponVersion: number
    createdAt?: Date | string
    message: MessageCreateNestedOneWithoutMessageCouponInput
    coupon: NegotiationCouponCreateNestedOneWithoutMessageCouponsInput
  }

  export type MessageCouponUncheckedCreateInput = {
    id?: string
    messageId: string
    couponId: string
    couponVersion: number
    createdAt?: Date | string
  }

  export type MessageCouponUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    couponVersion?: IntFieldUpdateOperationsInput | number
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    message?: MessageUpdateOneRequiredWithoutMessageCouponNestedInput
    coupon?: NegotiationCouponUpdateOneRequiredWithoutMessageCouponsNestedInput
  }

  export type MessageCouponUncheckedUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    messageId?: StringFieldUpdateOperationsInput | string
    couponId?: StringFieldUpdateOperationsInput | string
    couponVersion?: IntFieldUpdateOperationsInput | number
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type MessageCouponCreateManyInput = {
    id?: string
    messageId: string
    couponId: string
    couponVersion: number
    createdAt?: Date | string
  }

  export type MessageCouponUpdateManyMutationInput = {
    id?: StringFieldUpdateOperationsInput | string
    couponVersion?: IntFieldUpdateOperationsInput | number
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type MessageCouponUncheckedUpdateManyInput = {
    id?: StringFieldUpdateOperationsInput | string
    messageId?: StringFieldUpdateOperationsInput | string
    couponId?: StringFieldUpdateOperationsInput | string
    couponVersion?: IntFieldUpdateOperationsInput | number
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type NegotiationCouponCreateInput = {
    id?: string
    code: string
    finalPrice: number
    expiresAt: Date | string
    status?: $Enums.CouponStatus
    usedAt?: Date | string | null
    usedInOrderId?: string | null
    updateHistory?: string
    version?: number
    createdAt?: Date | string
    updatedAt?: Date | string
    negotiation: NegotiationCreateNestedOneWithoutCouponInput
    cartItems?: CartItemCreateNestedManyWithoutCouponInput
    messageCoupons?: MessageCouponCreateNestedManyWithoutCouponInput
  }

  export type NegotiationCouponUncheckedCreateInput = {
    id?: string
    code: string
    negotiationId: string
    finalPrice: number
    expiresAt: Date | string
    status?: $Enums.CouponStatus
    usedAt?: Date | string | null
    usedInOrderId?: string | null
    updateHistory?: string
    version?: number
    createdAt?: Date | string
    updatedAt?: Date | string
    cartItems?: CartItemUncheckedCreateNestedManyWithoutCouponInput
    messageCoupons?: MessageCouponUncheckedCreateNestedManyWithoutCouponInput
  }

  export type NegotiationCouponUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    code?: StringFieldUpdateOperationsInput | string
    finalPrice?: IntFieldUpdateOperationsInput | number
    expiresAt?: DateTimeFieldUpdateOperationsInput | Date | string
    status?: EnumCouponStatusFieldUpdateOperationsInput | $Enums.CouponStatus
    usedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    usedInOrderId?: NullableStringFieldUpdateOperationsInput | string | null
    updateHistory?: StringFieldUpdateOperationsInput | string
    version?: IntFieldUpdateOperationsInput | number
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    negotiation?: NegotiationUpdateOneRequiredWithoutCouponNestedInput
    cartItems?: CartItemUpdateManyWithoutCouponNestedInput
    messageCoupons?: MessageCouponUpdateManyWithoutCouponNestedInput
  }

  export type NegotiationCouponUncheckedUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    code?: StringFieldUpdateOperationsInput | string
    negotiationId?: StringFieldUpdateOperationsInput | string
    finalPrice?: IntFieldUpdateOperationsInput | number
    expiresAt?: DateTimeFieldUpdateOperationsInput | Date | string
    status?: EnumCouponStatusFieldUpdateOperationsInput | $Enums.CouponStatus
    usedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    usedInOrderId?: NullableStringFieldUpdateOperationsInput | string | null
    updateHistory?: StringFieldUpdateOperationsInput | string
    version?: IntFieldUpdateOperationsInput | number
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    cartItems?: CartItemUncheckedUpdateManyWithoutCouponNestedInput
    messageCoupons?: MessageCouponUncheckedUpdateManyWithoutCouponNestedInput
  }

  export type NegotiationCouponCreateManyInput = {
    id?: string
    code: string
    negotiationId: string
    finalPrice: number
    expiresAt: Date | string
    status?: $Enums.CouponStatus
    usedAt?: Date | string | null
    usedInOrderId?: string | null
    updateHistory?: string
    version?: number
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type NegotiationCouponUpdateManyMutationInput = {
    id?: StringFieldUpdateOperationsInput | string
    code?: StringFieldUpdateOperationsInput | string
    finalPrice?: IntFieldUpdateOperationsInput | number
    expiresAt?: DateTimeFieldUpdateOperationsInput | Date | string
    status?: EnumCouponStatusFieldUpdateOperationsInput | $Enums.CouponStatus
    usedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    usedInOrderId?: NullableStringFieldUpdateOperationsInput | string | null
    updateHistory?: StringFieldUpdateOperationsInput | string
    version?: IntFieldUpdateOperationsInput | number
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type NegotiationCouponUncheckedUpdateManyInput = {
    id?: StringFieldUpdateOperationsInput | string
    code?: StringFieldUpdateOperationsInput | string
    negotiationId?: StringFieldUpdateOperationsInput | string
    finalPrice?: IntFieldUpdateOperationsInput | number
    expiresAt?: DateTimeFieldUpdateOperationsInput | Date | string
    status?: EnumCouponStatusFieldUpdateOperationsInput | $Enums.CouponStatus
    usedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    usedInOrderId?: NullableStringFieldUpdateOperationsInput | string | null
    updateHistory?: StringFieldUpdateOperationsInput | string
    version?: IntFieldUpdateOperationsInput | number
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type OrderCreateInput = {
    id?: string
    buyerId: string
    totalAmount: number
    status?: $Enums.OrderStatus
    buyerPhone: string
    buyerEmail: string
    relayPointId: string
    createdAt?: Date | string
    updatedAt?: Date | string
    items?: OrderItemCreateNestedManyWithoutOrderInput
    escrows?: EscrowCreateNestedManyWithoutOrderInput
  }

  export type OrderUncheckedCreateInput = {
    id?: string
    buyerId: string
    totalAmount: number
    status?: $Enums.OrderStatus
    buyerPhone: string
    buyerEmail: string
    relayPointId: string
    createdAt?: Date | string
    updatedAt?: Date | string
    items?: OrderItemUncheckedCreateNestedManyWithoutOrderInput
    escrows?: EscrowUncheckedCreateNestedManyWithoutOrderInput
  }

  export type OrderUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    buyerId?: StringFieldUpdateOperationsInput | string
    totalAmount?: IntFieldUpdateOperationsInput | number
    status?: EnumOrderStatusFieldUpdateOperationsInput | $Enums.OrderStatus
    buyerPhone?: StringFieldUpdateOperationsInput | string
    buyerEmail?: StringFieldUpdateOperationsInput | string
    relayPointId?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    items?: OrderItemUpdateManyWithoutOrderNestedInput
    escrows?: EscrowUpdateManyWithoutOrderNestedInput
  }

  export type OrderUncheckedUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    buyerId?: StringFieldUpdateOperationsInput | string
    totalAmount?: IntFieldUpdateOperationsInput | number
    status?: EnumOrderStatusFieldUpdateOperationsInput | $Enums.OrderStatus
    buyerPhone?: StringFieldUpdateOperationsInput | string
    buyerEmail?: StringFieldUpdateOperationsInput | string
    relayPointId?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    items?: OrderItemUncheckedUpdateManyWithoutOrderNestedInput
    escrows?: EscrowUncheckedUpdateManyWithoutOrderNestedInput
  }

  export type OrderCreateManyInput = {
    id?: string
    buyerId: string
    totalAmount: number
    status?: $Enums.OrderStatus
    buyerPhone: string
    buyerEmail: string
    relayPointId: string
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type OrderUpdateManyMutationInput = {
    id?: StringFieldUpdateOperationsInput | string
    buyerId?: StringFieldUpdateOperationsInput | string
    totalAmount?: IntFieldUpdateOperationsInput | number
    status?: EnumOrderStatusFieldUpdateOperationsInput | $Enums.OrderStatus
    buyerPhone?: StringFieldUpdateOperationsInput | string
    buyerEmail?: StringFieldUpdateOperationsInput | string
    relayPointId?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type OrderUncheckedUpdateManyInput = {
    id?: StringFieldUpdateOperationsInput | string
    buyerId?: StringFieldUpdateOperationsInput | string
    totalAmount?: IntFieldUpdateOperationsInput | number
    status?: EnumOrderStatusFieldUpdateOperationsInput | $Enums.OrderStatus
    buyerPhone?: StringFieldUpdateOperationsInput | string
    buyerEmail?: StringFieldUpdateOperationsInput | string
    relayPointId?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type OrderItemCreateInput = {
    id?: string
    announceId: string
    sellerId: string
    name: string
    quantity: number
    unitPrice: number
    originalUnitPrice: number
    couponId?: string | null
    discountAmount?: number
    metadata?: string
    createdAt?: Date | string
    order: OrderCreateNestedOneWithoutItemsInput
  }

  export type OrderItemUncheckedCreateInput = {
    id?: string
    orderId: string
    announceId: string
    sellerId: string
    name: string
    quantity: number
    unitPrice: number
    originalUnitPrice: number
    couponId?: string | null
    discountAmount?: number
    metadata?: string
    createdAt?: Date | string
  }

  export type OrderItemUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    announceId?: StringFieldUpdateOperationsInput | string
    sellerId?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    quantity?: IntFieldUpdateOperationsInput | number
    unitPrice?: IntFieldUpdateOperationsInput | number
    originalUnitPrice?: IntFieldUpdateOperationsInput | number
    couponId?: NullableStringFieldUpdateOperationsInput | string | null
    discountAmount?: IntFieldUpdateOperationsInput | number
    metadata?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    order?: OrderUpdateOneRequiredWithoutItemsNestedInput
  }

  export type OrderItemUncheckedUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    orderId?: StringFieldUpdateOperationsInput | string
    announceId?: StringFieldUpdateOperationsInput | string
    sellerId?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    quantity?: IntFieldUpdateOperationsInput | number
    unitPrice?: IntFieldUpdateOperationsInput | number
    originalUnitPrice?: IntFieldUpdateOperationsInput | number
    couponId?: NullableStringFieldUpdateOperationsInput | string | null
    discountAmount?: IntFieldUpdateOperationsInput | number
    metadata?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type OrderItemCreateManyInput = {
    id?: string
    orderId: string
    announceId: string
    sellerId: string
    name: string
    quantity: number
    unitPrice: number
    originalUnitPrice: number
    couponId?: string | null
    discountAmount?: number
    metadata?: string
    createdAt?: Date | string
  }

  export type OrderItemUpdateManyMutationInput = {
    id?: StringFieldUpdateOperationsInput | string
    announceId?: StringFieldUpdateOperationsInput | string
    sellerId?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    quantity?: IntFieldUpdateOperationsInput | number
    unitPrice?: IntFieldUpdateOperationsInput | number
    originalUnitPrice?: IntFieldUpdateOperationsInput | number
    couponId?: NullableStringFieldUpdateOperationsInput | string | null
    discountAmount?: IntFieldUpdateOperationsInput | number
    metadata?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type OrderItemUncheckedUpdateManyInput = {
    id?: StringFieldUpdateOperationsInput | string
    orderId?: StringFieldUpdateOperationsInput | string
    announceId?: StringFieldUpdateOperationsInput | string
    sellerId?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    quantity?: IntFieldUpdateOperationsInput | number
    unitPrice?: IntFieldUpdateOperationsInput | number
    originalUnitPrice?: IntFieldUpdateOperationsInput | number
    couponId?: NullableStringFieldUpdateOperationsInput | string | null
    discountAmount?: IntFieldUpdateOperationsInput | number
    metadata?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type EscrowCreateInput = {
    id?: string
    buyerId: string
    sellerId: string
    amount: number
    status?: $Enums.EscrowStatus
    shippingId?: string | null
    fundsLockedAt?: Date | string | null
    fundsReleasedAt?: Date | string | null
    createdAt?: Date | string
    updatedAt?: Date | string
    order: OrderCreateNestedOneWithoutEscrowsInput
  }

  export type EscrowUncheckedCreateInput = {
    id?: string
    orderId: string
    buyerId: string
    sellerId: string
    amount: number
    status?: $Enums.EscrowStatus
    shippingId?: string | null
    fundsLockedAt?: Date | string | null
    fundsReleasedAt?: Date | string | null
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type EscrowUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    buyerId?: StringFieldUpdateOperationsInput | string
    sellerId?: StringFieldUpdateOperationsInput | string
    amount?: IntFieldUpdateOperationsInput | number
    status?: EnumEscrowStatusFieldUpdateOperationsInput | $Enums.EscrowStatus
    shippingId?: NullableStringFieldUpdateOperationsInput | string | null
    fundsLockedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    fundsReleasedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    order?: OrderUpdateOneRequiredWithoutEscrowsNestedInput
  }

  export type EscrowUncheckedUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    orderId?: StringFieldUpdateOperationsInput | string
    buyerId?: StringFieldUpdateOperationsInput | string
    sellerId?: StringFieldUpdateOperationsInput | string
    amount?: IntFieldUpdateOperationsInput | number
    status?: EnumEscrowStatusFieldUpdateOperationsInput | $Enums.EscrowStatus
    shippingId?: NullableStringFieldUpdateOperationsInput | string | null
    fundsLockedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    fundsReleasedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type EscrowCreateManyInput = {
    id?: string
    orderId: string
    buyerId: string
    sellerId: string
    amount: number
    status?: $Enums.EscrowStatus
    shippingId?: string | null
    fundsLockedAt?: Date | string | null
    fundsReleasedAt?: Date | string | null
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type EscrowUpdateManyMutationInput = {
    id?: StringFieldUpdateOperationsInput | string
    buyerId?: StringFieldUpdateOperationsInput | string
    sellerId?: StringFieldUpdateOperationsInput | string
    amount?: IntFieldUpdateOperationsInput | number
    status?: EnumEscrowStatusFieldUpdateOperationsInput | $Enums.EscrowStatus
    shippingId?: NullableStringFieldUpdateOperationsInput | string | null
    fundsLockedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    fundsReleasedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type EscrowUncheckedUpdateManyInput = {
    id?: StringFieldUpdateOperationsInput | string
    orderId?: StringFieldUpdateOperationsInput | string
    buyerId?: StringFieldUpdateOperationsInput | string
    sellerId?: StringFieldUpdateOperationsInput | string
    amount?: IntFieldUpdateOperationsInput | number
    status?: EnumEscrowStatusFieldUpdateOperationsInput | $Enums.EscrowStatus
    shippingId?: NullableStringFieldUpdateOperationsInput | string | null
    fundsLockedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    fundsReleasedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type StringFilter<$PrismaModel = never> = {
    equals?: string | StringFieldRefInput<$PrismaModel>
    in?: string[] | ListStringFieldRefInput<$PrismaModel>
    notIn?: string[] | ListStringFieldRefInput<$PrismaModel>
    lt?: string | StringFieldRefInput<$PrismaModel>
    lte?: string | StringFieldRefInput<$PrismaModel>
    gt?: string | StringFieldRefInput<$PrismaModel>
    gte?: string | StringFieldRefInput<$PrismaModel>
    contains?: string | StringFieldRefInput<$PrismaModel>
    startsWith?: string | StringFieldRefInput<$PrismaModel>
    endsWith?: string | StringFieldRefInput<$PrismaModel>
    mode?: QueryMode
    not?: NestedStringFilter<$PrismaModel> | string
  }

  export type DateTimeFilter<$PrismaModel = never> = {
    equals?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    in?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel>
    notIn?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel>
    lt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    lte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    not?: NestedDateTimeFilter<$PrismaModel> | Date | string
  }

  export type CartItemListRelationFilter = {
    every?: CartItemWhereInput
    some?: CartItemWhereInput
    none?: CartItemWhereInput
  }

  export type CartItemOrderByRelationAggregateInput = {
    _count?: SortOrder
  }

  export type CartCountOrderByAggregateInput = {
    id?: SortOrder
    buyerId?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type CartMaxOrderByAggregateInput = {
    id?: SortOrder
    buyerId?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type CartMinOrderByAggregateInput = {
    id?: SortOrder
    buyerId?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type StringWithAggregatesFilter<$PrismaModel = never> = {
    equals?: string | StringFieldRefInput<$PrismaModel>
    in?: string[] | ListStringFieldRefInput<$PrismaModel>
    notIn?: string[] | ListStringFieldRefInput<$PrismaModel>
    lt?: string | StringFieldRefInput<$PrismaModel>
    lte?: string | StringFieldRefInput<$PrismaModel>
    gt?: string | StringFieldRefInput<$PrismaModel>
    gte?: string | StringFieldRefInput<$PrismaModel>
    contains?: string | StringFieldRefInput<$PrismaModel>
    startsWith?: string | StringFieldRefInput<$PrismaModel>
    endsWith?: string | StringFieldRefInput<$PrismaModel>
    mode?: QueryMode
    not?: NestedStringWithAggregatesFilter<$PrismaModel> | string
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedStringFilter<$PrismaModel>
    _max?: NestedStringFilter<$PrismaModel>
  }

  export type DateTimeWithAggregatesFilter<$PrismaModel = never> = {
    equals?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    in?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel>
    notIn?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel>
    lt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    lte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    not?: NestedDateTimeWithAggregatesFilter<$PrismaModel> | Date | string
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedDateTimeFilter<$PrismaModel>
    _max?: NestedDateTimeFilter<$PrismaModel>
  }

  export type IntFilter<$PrismaModel = never> = {
    equals?: number | IntFieldRefInput<$PrismaModel>
    in?: number[] | ListIntFieldRefInput<$PrismaModel>
    notIn?: number[] | ListIntFieldRefInput<$PrismaModel>
    lt?: number | IntFieldRefInput<$PrismaModel>
    lte?: number | IntFieldRefInput<$PrismaModel>
    gt?: number | IntFieldRefInput<$PrismaModel>
    gte?: number | IntFieldRefInput<$PrismaModel>
    not?: NestedIntFilter<$PrismaModel> | number
  }

  export type StringNullableFilter<$PrismaModel = never> = {
    equals?: string | StringFieldRefInput<$PrismaModel> | null
    in?: string[] | ListStringFieldRefInput<$PrismaModel> | null
    notIn?: string[] | ListStringFieldRefInput<$PrismaModel> | null
    lt?: string | StringFieldRefInput<$PrismaModel>
    lte?: string | StringFieldRefInput<$PrismaModel>
    gt?: string | StringFieldRefInput<$PrismaModel>
    gte?: string | StringFieldRefInput<$PrismaModel>
    contains?: string | StringFieldRefInput<$PrismaModel>
    startsWith?: string | StringFieldRefInput<$PrismaModel>
    endsWith?: string | StringFieldRefInput<$PrismaModel>
    mode?: QueryMode
    not?: NestedStringNullableFilter<$PrismaModel> | string | null
  }

  export type CartScalarRelationFilter = {
    is?: CartWhereInput
    isNot?: CartWhereInput
  }

  export type NegotiationCouponNullableScalarRelationFilter = {
    is?: NegotiationCouponWhereInput | null
    isNot?: NegotiationCouponWhereInput | null
  }

  export type SortOrderInput = {
    sort: SortOrder
    nulls?: NullsOrder
  }

  export type CartItemCountOrderByAggregateInput = {
    id?: SortOrder
    cartId?: SortOrder
    announceId?: SortOrder
    quantity?: SortOrder
    unitPrice?: SortOrder
    couponId?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type CartItemAvgOrderByAggregateInput = {
    quantity?: SortOrder
    unitPrice?: SortOrder
  }

  export type CartItemMaxOrderByAggregateInput = {
    id?: SortOrder
    cartId?: SortOrder
    announceId?: SortOrder
    quantity?: SortOrder
    unitPrice?: SortOrder
    couponId?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type CartItemMinOrderByAggregateInput = {
    id?: SortOrder
    cartId?: SortOrder
    announceId?: SortOrder
    quantity?: SortOrder
    unitPrice?: SortOrder
    couponId?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type CartItemSumOrderByAggregateInput = {
    quantity?: SortOrder
    unitPrice?: SortOrder
  }

  export type IntWithAggregatesFilter<$PrismaModel = never> = {
    equals?: number | IntFieldRefInput<$PrismaModel>
    in?: number[] | ListIntFieldRefInput<$PrismaModel>
    notIn?: number[] | ListIntFieldRefInput<$PrismaModel>
    lt?: number | IntFieldRefInput<$PrismaModel>
    lte?: number | IntFieldRefInput<$PrismaModel>
    gt?: number | IntFieldRefInput<$PrismaModel>
    gte?: number | IntFieldRefInput<$PrismaModel>
    not?: NestedIntWithAggregatesFilter<$PrismaModel> | number
    _count?: NestedIntFilter<$PrismaModel>
    _avg?: NestedFloatFilter<$PrismaModel>
    _sum?: NestedIntFilter<$PrismaModel>
    _min?: NestedIntFilter<$PrismaModel>
    _max?: NestedIntFilter<$PrismaModel>
  }

  export type StringNullableWithAggregatesFilter<$PrismaModel = never> = {
    equals?: string | StringFieldRefInput<$PrismaModel> | null
    in?: string[] | ListStringFieldRefInput<$PrismaModel> | null
    notIn?: string[] | ListStringFieldRefInput<$PrismaModel> | null
    lt?: string | StringFieldRefInput<$PrismaModel>
    lte?: string | StringFieldRefInput<$PrismaModel>
    gt?: string | StringFieldRefInput<$PrismaModel>
    gte?: string | StringFieldRefInput<$PrismaModel>
    contains?: string | StringFieldRefInput<$PrismaModel>
    startsWith?: string | StringFieldRefInput<$PrismaModel>
    endsWith?: string | StringFieldRefInput<$PrismaModel>
    mode?: QueryMode
    not?: NestedStringNullableWithAggregatesFilter<$PrismaModel> | string | null
    _count?: NestedIntNullableFilter<$PrismaModel>
    _min?: NestedStringNullableFilter<$PrismaModel>
    _max?: NestedStringNullableFilter<$PrismaModel>
  }

  export type BoolFilter<$PrismaModel = never> = {
    equals?: boolean | BooleanFieldRefInput<$PrismaModel>
    not?: NestedBoolFilter<$PrismaModel> | boolean
  }

  export type DateTimeNullableFilter<$PrismaModel = never> = {
    equals?: Date | string | DateTimeFieldRefInput<$PrismaModel> | null
    in?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel> | null
    notIn?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel> | null
    lt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    lte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    not?: NestedDateTimeNullableFilter<$PrismaModel> | Date | string | null
  }

  export type MessageListRelationFilter = {
    every?: MessageWhereInput
    some?: MessageWhereInput
    none?: MessageWhereInput
  }

  export type NegotiationListRelationFilter = {
    every?: NegotiationWhereInput
    some?: NegotiationWhereInput
    none?: NegotiationWhereInput
  }

  export type MessageOrderByRelationAggregateInput = {
    _count?: SortOrder
  }

  export type NegotiationOrderByRelationAggregateInput = {
    _count?: SortOrder
  }

  export type ConversationBuyerIdSellerIdCompoundUniqueInput = {
    buyerId: string
    sellerId: string
  }

  export type ConversationCountOrderByAggregateInput = {
    id?: SortOrder
    buyerId?: SortOrder
    sellerId?: SortOrder
    archivedByBuyer?: SortOrder
    archivedBySeller?: SortOrder
    archivedAt?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type ConversationMaxOrderByAggregateInput = {
    id?: SortOrder
    buyerId?: SortOrder
    sellerId?: SortOrder
    archivedByBuyer?: SortOrder
    archivedBySeller?: SortOrder
    archivedAt?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type ConversationMinOrderByAggregateInput = {
    id?: SortOrder
    buyerId?: SortOrder
    sellerId?: SortOrder
    archivedByBuyer?: SortOrder
    archivedBySeller?: SortOrder
    archivedAt?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type BoolWithAggregatesFilter<$PrismaModel = never> = {
    equals?: boolean | BooleanFieldRefInput<$PrismaModel>
    not?: NestedBoolWithAggregatesFilter<$PrismaModel> | boolean
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedBoolFilter<$PrismaModel>
    _max?: NestedBoolFilter<$PrismaModel>
  }

  export type DateTimeNullableWithAggregatesFilter<$PrismaModel = never> = {
    equals?: Date | string | DateTimeFieldRefInput<$PrismaModel> | null
    in?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel> | null
    notIn?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel> | null
    lt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    lte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    not?: NestedDateTimeNullableWithAggregatesFilter<$PrismaModel> | Date | string | null
    _count?: NestedIntNullableFilter<$PrismaModel>
    _min?: NestedDateTimeNullableFilter<$PrismaModel>
    _max?: NestedDateTimeNullableFilter<$PrismaModel>
  }

  export type EnumNegotiationStatusFilter<$PrismaModel = never> = {
    equals?: $Enums.NegotiationStatus | EnumNegotiationStatusFieldRefInput<$PrismaModel>
    in?: $Enums.NegotiationStatus[] | ListEnumNegotiationStatusFieldRefInput<$PrismaModel>
    notIn?: $Enums.NegotiationStatus[] | ListEnumNegotiationStatusFieldRefInput<$PrismaModel>
    not?: NestedEnumNegotiationStatusFilter<$PrismaModel> | $Enums.NegotiationStatus
  }

  export type ConversationScalarRelationFilter = {
    is?: ConversationWhereInput
    isNot?: ConversationWhereInput
  }

  export type MessageNegotiationListRelationFilter = {
    every?: MessageNegotiationWhereInput
    some?: MessageNegotiationWhereInput
    none?: MessageNegotiationWhereInput
  }

  export type MessageNegotiationOrderByRelationAggregateInput = {
    _count?: SortOrder
  }

  export type NegotiationCountOrderByAggregateInput = {
    id?: SortOrder
    conversationId?: SortOrder
    announceId?: SortOrder
    proposedPrice?: SortOrder
    status?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type NegotiationAvgOrderByAggregateInput = {
    proposedPrice?: SortOrder
  }

  export type NegotiationMaxOrderByAggregateInput = {
    id?: SortOrder
    conversationId?: SortOrder
    announceId?: SortOrder
    proposedPrice?: SortOrder
    status?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type NegotiationMinOrderByAggregateInput = {
    id?: SortOrder
    conversationId?: SortOrder
    announceId?: SortOrder
    proposedPrice?: SortOrder
    status?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type NegotiationSumOrderByAggregateInput = {
    proposedPrice?: SortOrder
  }

  export type EnumNegotiationStatusWithAggregatesFilter<$PrismaModel = never> = {
    equals?: $Enums.NegotiationStatus | EnumNegotiationStatusFieldRefInput<$PrismaModel>
    in?: $Enums.NegotiationStatus[] | ListEnumNegotiationStatusFieldRefInput<$PrismaModel>
    notIn?: $Enums.NegotiationStatus[] | ListEnumNegotiationStatusFieldRefInput<$PrismaModel>
    not?: NestedEnumNegotiationStatusWithAggregatesFilter<$PrismaModel> | $Enums.NegotiationStatus
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedEnumNegotiationStatusFilter<$PrismaModel>
    _max?: NestedEnumNegotiationStatusFilter<$PrismaModel>
  }

  export type EnumMessageTypeFilter<$PrismaModel = never> = {
    equals?: $Enums.MessageType | EnumMessageTypeFieldRefInput<$PrismaModel>
    in?: $Enums.MessageType[] | ListEnumMessageTypeFieldRefInput<$PrismaModel>
    notIn?: $Enums.MessageType[] | ListEnumMessageTypeFieldRefInput<$PrismaModel>
    not?: NestedEnumMessageTypeFilter<$PrismaModel> | $Enums.MessageType
  }

  export type MessageCouponNullableScalarRelationFilter = {
    is?: MessageCouponWhereInput | null
    isNot?: MessageCouponWhereInput | null
  }

  export type MessageCountOrderByAggregateInput = {
    id?: SortOrder
    conversationId?: SortOrder
    senderId?: SortOrder
    content?: SortOrder
    type?: SortOrder
    createdAt?: SortOrder
  }

  export type MessageMaxOrderByAggregateInput = {
    id?: SortOrder
    conversationId?: SortOrder
    senderId?: SortOrder
    content?: SortOrder
    type?: SortOrder
    createdAt?: SortOrder
  }

  export type MessageMinOrderByAggregateInput = {
    id?: SortOrder
    conversationId?: SortOrder
    senderId?: SortOrder
    content?: SortOrder
    type?: SortOrder
    createdAt?: SortOrder
  }

  export type EnumMessageTypeWithAggregatesFilter<$PrismaModel = never> = {
    equals?: $Enums.MessageType | EnumMessageTypeFieldRefInput<$PrismaModel>
    in?: $Enums.MessageType[] | ListEnumMessageTypeFieldRefInput<$PrismaModel>
    notIn?: $Enums.MessageType[] | ListEnumMessageTypeFieldRefInput<$PrismaModel>
    not?: NestedEnumMessageTypeWithAggregatesFilter<$PrismaModel> | $Enums.MessageType
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedEnumMessageTypeFilter<$PrismaModel>
    _max?: NestedEnumMessageTypeFilter<$PrismaModel>
  }

  export type MessageScalarRelationFilter = {
    is?: MessageWhereInput
    isNot?: MessageWhereInput
  }

  export type NegotiationScalarRelationFilter = {
    is?: NegotiationWhereInput
    isNot?: NegotiationWhereInput
  }

  export type MessageNegotiationMessageIdNegotiationIdCompoundUniqueInput = {
    messageId: string
    negotiationId: string
  }

  export type MessageNegotiationCountOrderByAggregateInput = {
    id?: SortOrder
    messageId?: SortOrder
    negotiationId?: SortOrder
    createdAt?: SortOrder
  }

  export type MessageNegotiationMaxOrderByAggregateInput = {
    id?: SortOrder
    messageId?: SortOrder
    negotiationId?: SortOrder
    createdAt?: SortOrder
  }

  export type MessageNegotiationMinOrderByAggregateInput = {
    id?: SortOrder
    messageId?: SortOrder
    negotiationId?: SortOrder
    createdAt?: SortOrder
  }

  export type NegotiationCouponScalarRelationFilter = {
    is?: NegotiationCouponWhereInput
    isNot?: NegotiationCouponWhereInput
  }

  export type MessageCouponCountOrderByAggregateInput = {
    id?: SortOrder
    messageId?: SortOrder
    couponId?: SortOrder
    couponVersion?: SortOrder
    createdAt?: SortOrder
  }

  export type MessageCouponAvgOrderByAggregateInput = {
    couponVersion?: SortOrder
  }

  export type MessageCouponMaxOrderByAggregateInput = {
    id?: SortOrder
    messageId?: SortOrder
    couponId?: SortOrder
    couponVersion?: SortOrder
    createdAt?: SortOrder
  }

  export type MessageCouponMinOrderByAggregateInput = {
    id?: SortOrder
    messageId?: SortOrder
    couponId?: SortOrder
    couponVersion?: SortOrder
    createdAt?: SortOrder
  }

  export type MessageCouponSumOrderByAggregateInput = {
    couponVersion?: SortOrder
  }

  export type EnumCouponStatusFilter<$PrismaModel = never> = {
    equals?: $Enums.CouponStatus | EnumCouponStatusFieldRefInput<$PrismaModel>
    in?: $Enums.CouponStatus[] | ListEnumCouponStatusFieldRefInput<$PrismaModel>
    notIn?: $Enums.CouponStatus[] | ListEnumCouponStatusFieldRefInput<$PrismaModel>
    not?: NestedEnumCouponStatusFilter<$PrismaModel> | $Enums.CouponStatus
  }

  export type MessageCouponListRelationFilter = {
    every?: MessageCouponWhereInput
    some?: MessageCouponWhereInput
    none?: MessageCouponWhereInput
  }

  export type MessageCouponOrderByRelationAggregateInput = {
    _count?: SortOrder
  }

  export type NegotiationCouponCountOrderByAggregateInput = {
    id?: SortOrder
    code?: SortOrder
    negotiationId?: SortOrder
    finalPrice?: SortOrder
    expiresAt?: SortOrder
    status?: SortOrder
    usedAt?: SortOrder
    usedInOrderId?: SortOrder
    updateHistory?: SortOrder
    version?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type NegotiationCouponAvgOrderByAggregateInput = {
    finalPrice?: SortOrder
    version?: SortOrder
  }

  export type NegotiationCouponMaxOrderByAggregateInput = {
    id?: SortOrder
    code?: SortOrder
    negotiationId?: SortOrder
    finalPrice?: SortOrder
    expiresAt?: SortOrder
    status?: SortOrder
    usedAt?: SortOrder
    usedInOrderId?: SortOrder
    updateHistory?: SortOrder
    version?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type NegotiationCouponMinOrderByAggregateInput = {
    id?: SortOrder
    code?: SortOrder
    negotiationId?: SortOrder
    finalPrice?: SortOrder
    expiresAt?: SortOrder
    status?: SortOrder
    usedAt?: SortOrder
    usedInOrderId?: SortOrder
    updateHistory?: SortOrder
    version?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type NegotiationCouponSumOrderByAggregateInput = {
    finalPrice?: SortOrder
    version?: SortOrder
  }

  export type EnumCouponStatusWithAggregatesFilter<$PrismaModel = never> = {
    equals?: $Enums.CouponStatus | EnumCouponStatusFieldRefInput<$PrismaModel>
    in?: $Enums.CouponStatus[] | ListEnumCouponStatusFieldRefInput<$PrismaModel>
    notIn?: $Enums.CouponStatus[] | ListEnumCouponStatusFieldRefInput<$PrismaModel>
    not?: NestedEnumCouponStatusWithAggregatesFilter<$PrismaModel> | $Enums.CouponStatus
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedEnumCouponStatusFilter<$PrismaModel>
    _max?: NestedEnumCouponStatusFilter<$PrismaModel>
  }

  export type EnumOrderStatusFilter<$PrismaModel = never> = {
    equals?: $Enums.OrderStatus | EnumOrderStatusFieldRefInput<$PrismaModel>
    in?: $Enums.OrderStatus[] | ListEnumOrderStatusFieldRefInput<$PrismaModel>
    notIn?: $Enums.OrderStatus[] | ListEnumOrderStatusFieldRefInput<$PrismaModel>
    not?: NestedEnumOrderStatusFilter<$PrismaModel> | $Enums.OrderStatus
  }

  export type OrderItemListRelationFilter = {
    every?: OrderItemWhereInput
    some?: OrderItemWhereInput
    none?: OrderItemWhereInput
  }

  export type EscrowListRelationFilter = {
    every?: EscrowWhereInput
    some?: EscrowWhereInput
    none?: EscrowWhereInput
  }

  export type OrderItemOrderByRelationAggregateInput = {
    _count?: SortOrder
  }

  export type EscrowOrderByRelationAggregateInput = {
    _count?: SortOrder
  }

  export type OrderCountOrderByAggregateInput = {
    id?: SortOrder
    buyerId?: SortOrder
    totalAmount?: SortOrder
    status?: SortOrder
    buyerPhone?: SortOrder
    buyerEmail?: SortOrder
    relayPointId?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type OrderAvgOrderByAggregateInput = {
    totalAmount?: SortOrder
  }

  export type OrderMaxOrderByAggregateInput = {
    id?: SortOrder
    buyerId?: SortOrder
    totalAmount?: SortOrder
    status?: SortOrder
    buyerPhone?: SortOrder
    buyerEmail?: SortOrder
    relayPointId?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type OrderMinOrderByAggregateInput = {
    id?: SortOrder
    buyerId?: SortOrder
    totalAmount?: SortOrder
    status?: SortOrder
    buyerPhone?: SortOrder
    buyerEmail?: SortOrder
    relayPointId?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type OrderSumOrderByAggregateInput = {
    totalAmount?: SortOrder
  }

  export type EnumOrderStatusWithAggregatesFilter<$PrismaModel = never> = {
    equals?: $Enums.OrderStatus | EnumOrderStatusFieldRefInput<$PrismaModel>
    in?: $Enums.OrderStatus[] | ListEnumOrderStatusFieldRefInput<$PrismaModel>
    notIn?: $Enums.OrderStatus[] | ListEnumOrderStatusFieldRefInput<$PrismaModel>
    not?: NestedEnumOrderStatusWithAggregatesFilter<$PrismaModel> | $Enums.OrderStatus
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedEnumOrderStatusFilter<$PrismaModel>
    _max?: NestedEnumOrderStatusFilter<$PrismaModel>
  }

  export type OrderScalarRelationFilter = {
    is?: OrderWhereInput
    isNot?: OrderWhereInput
  }

  export type OrderItemCountOrderByAggregateInput = {
    id?: SortOrder
    orderId?: SortOrder
    announceId?: SortOrder
    sellerId?: SortOrder
    name?: SortOrder
    quantity?: SortOrder
    unitPrice?: SortOrder
    originalUnitPrice?: SortOrder
    couponId?: SortOrder
    discountAmount?: SortOrder
    metadata?: SortOrder
    createdAt?: SortOrder
  }

  export type OrderItemAvgOrderByAggregateInput = {
    quantity?: SortOrder
    unitPrice?: SortOrder
    originalUnitPrice?: SortOrder
    discountAmount?: SortOrder
  }

  export type OrderItemMaxOrderByAggregateInput = {
    id?: SortOrder
    orderId?: SortOrder
    announceId?: SortOrder
    sellerId?: SortOrder
    name?: SortOrder
    quantity?: SortOrder
    unitPrice?: SortOrder
    originalUnitPrice?: SortOrder
    couponId?: SortOrder
    discountAmount?: SortOrder
    metadata?: SortOrder
    createdAt?: SortOrder
  }

  export type OrderItemMinOrderByAggregateInput = {
    id?: SortOrder
    orderId?: SortOrder
    announceId?: SortOrder
    sellerId?: SortOrder
    name?: SortOrder
    quantity?: SortOrder
    unitPrice?: SortOrder
    originalUnitPrice?: SortOrder
    couponId?: SortOrder
    discountAmount?: SortOrder
    metadata?: SortOrder
    createdAt?: SortOrder
  }

  export type OrderItemSumOrderByAggregateInput = {
    quantity?: SortOrder
    unitPrice?: SortOrder
    originalUnitPrice?: SortOrder
    discountAmount?: SortOrder
  }

  export type EnumEscrowStatusFilter<$PrismaModel = never> = {
    equals?: $Enums.EscrowStatus | EnumEscrowStatusFieldRefInput<$PrismaModel>
    in?: $Enums.EscrowStatus[] | ListEnumEscrowStatusFieldRefInput<$PrismaModel>
    notIn?: $Enums.EscrowStatus[] | ListEnumEscrowStatusFieldRefInput<$PrismaModel>
    not?: NestedEnumEscrowStatusFilter<$PrismaModel> | $Enums.EscrowStatus
  }

  export type EscrowOrderIdSellerIdCompoundUniqueInput = {
    orderId: string
    sellerId: string
  }

  export type EscrowCountOrderByAggregateInput = {
    id?: SortOrder
    orderId?: SortOrder
    buyerId?: SortOrder
    sellerId?: SortOrder
    amount?: SortOrder
    status?: SortOrder
    shippingId?: SortOrder
    fundsLockedAt?: SortOrder
    fundsReleasedAt?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type EscrowAvgOrderByAggregateInput = {
    amount?: SortOrder
  }

  export type EscrowMaxOrderByAggregateInput = {
    id?: SortOrder
    orderId?: SortOrder
    buyerId?: SortOrder
    sellerId?: SortOrder
    amount?: SortOrder
    status?: SortOrder
    shippingId?: SortOrder
    fundsLockedAt?: SortOrder
    fundsReleasedAt?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type EscrowMinOrderByAggregateInput = {
    id?: SortOrder
    orderId?: SortOrder
    buyerId?: SortOrder
    sellerId?: SortOrder
    amount?: SortOrder
    status?: SortOrder
    shippingId?: SortOrder
    fundsLockedAt?: SortOrder
    fundsReleasedAt?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type EscrowSumOrderByAggregateInput = {
    amount?: SortOrder
  }

  export type EnumEscrowStatusWithAggregatesFilter<$PrismaModel = never> = {
    equals?: $Enums.EscrowStatus | EnumEscrowStatusFieldRefInput<$PrismaModel>
    in?: $Enums.EscrowStatus[] | ListEnumEscrowStatusFieldRefInput<$PrismaModel>
    notIn?: $Enums.EscrowStatus[] | ListEnumEscrowStatusFieldRefInput<$PrismaModel>
    not?: NestedEnumEscrowStatusWithAggregatesFilter<$PrismaModel> | $Enums.EscrowStatus
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedEnumEscrowStatusFilter<$PrismaModel>
    _max?: NestedEnumEscrowStatusFilter<$PrismaModel>
  }

  export type CartItemCreateNestedManyWithoutCartInput = {
    create?: XOR<CartItemCreateWithoutCartInput, CartItemUncheckedCreateWithoutCartInput> | CartItemCreateWithoutCartInput[] | CartItemUncheckedCreateWithoutCartInput[]
    connectOrCreate?: CartItemCreateOrConnectWithoutCartInput | CartItemCreateOrConnectWithoutCartInput[]
    createMany?: CartItemCreateManyCartInputEnvelope
    connect?: CartItemWhereUniqueInput | CartItemWhereUniqueInput[]
  }

  export type CartItemUncheckedCreateNestedManyWithoutCartInput = {
    create?: XOR<CartItemCreateWithoutCartInput, CartItemUncheckedCreateWithoutCartInput> | CartItemCreateWithoutCartInput[] | CartItemUncheckedCreateWithoutCartInput[]
    connectOrCreate?: CartItemCreateOrConnectWithoutCartInput | CartItemCreateOrConnectWithoutCartInput[]
    createMany?: CartItemCreateManyCartInputEnvelope
    connect?: CartItemWhereUniqueInput | CartItemWhereUniqueInput[]
  }

  export type StringFieldUpdateOperationsInput = {
    set?: string
  }

  export type DateTimeFieldUpdateOperationsInput = {
    set?: Date | string
  }

  export type CartItemUpdateManyWithoutCartNestedInput = {
    create?: XOR<CartItemCreateWithoutCartInput, CartItemUncheckedCreateWithoutCartInput> | CartItemCreateWithoutCartInput[] | CartItemUncheckedCreateWithoutCartInput[]
    connectOrCreate?: CartItemCreateOrConnectWithoutCartInput | CartItemCreateOrConnectWithoutCartInput[]
    upsert?: CartItemUpsertWithWhereUniqueWithoutCartInput | CartItemUpsertWithWhereUniqueWithoutCartInput[]
    createMany?: CartItemCreateManyCartInputEnvelope
    set?: CartItemWhereUniqueInput | CartItemWhereUniqueInput[]
    disconnect?: CartItemWhereUniqueInput | CartItemWhereUniqueInput[]
    delete?: CartItemWhereUniqueInput | CartItemWhereUniqueInput[]
    connect?: CartItemWhereUniqueInput | CartItemWhereUniqueInput[]
    update?: CartItemUpdateWithWhereUniqueWithoutCartInput | CartItemUpdateWithWhereUniqueWithoutCartInput[]
    updateMany?: CartItemUpdateManyWithWhereWithoutCartInput | CartItemUpdateManyWithWhereWithoutCartInput[]
    deleteMany?: CartItemScalarWhereInput | CartItemScalarWhereInput[]
  }

  export type CartItemUncheckedUpdateManyWithoutCartNestedInput = {
    create?: XOR<CartItemCreateWithoutCartInput, CartItemUncheckedCreateWithoutCartInput> | CartItemCreateWithoutCartInput[] | CartItemUncheckedCreateWithoutCartInput[]
    connectOrCreate?: CartItemCreateOrConnectWithoutCartInput | CartItemCreateOrConnectWithoutCartInput[]
    upsert?: CartItemUpsertWithWhereUniqueWithoutCartInput | CartItemUpsertWithWhereUniqueWithoutCartInput[]
    createMany?: CartItemCreateManyCartInputEnvelope
    set?: CartItemWhereUniqueInput | CartItemWhereUniqueInput[]
    disconnect?: CartItemWhereUniqueInput | CartItemWhereUniqueInput[]
    delete?: CartItemWhereUniqueInput | CartItemWhereUniqueInput[]
    connect?: CartItemWhereUniqueInput | CartItemWhereUniqueInput[]
    update?: CartItemUpdateWithWhereUniqueWithoutCartInput | CartItemUpdateWithWhereUniqueWithoutCartInput[]
    updateMany?: CartItemUpdateManyWithWhereWithoutCartInput | CartItemUpdateManyWithWhereWithoutCartInput[]
    deleteMany?: CartItemScalarWhereInput | CartItemScalarWhereInput[]
  }

  export type CartCreateNestedOneWithoutItemsInput = {
    create?: XOR<CartCreateWithoutItemsInput, CartUncheckedCreateWithoutItemsInput>
    connectOrCreate?: CartCreateOrConnectWithoutItemsInput
    connect?: CartWhereUniqueInput
  }

  export type NegotiationCouponCreateNestedOneWithoutCartItemsInput = {
    create?: XOR<NegotiationCouponCreateWithoutCartItemsInput, NegotiationCouponUncheckedCreateWithoutCartItemsInput>
    connectOrCreate?: NegotiationCouponCreateOrConnectWithoutCartItemsInput
    connect?: NegotiationCouponWhereUniqueInput
  }

  export type IntFieldUpdateOperationsInput = {
    set?: number
    increment?: number
    decrement?: number
    multiply?: number
    divide?: number
  }

  export type CartUpdateOneRequiredWithoutItemsNestedInput = {
    create?: XOR<CartCreateWithoutItemsInput, CartUncheckedCreateWithoutItemsInput>
    connectOrCreate?: CartCreateOrConnectWithoutItemsInput
    upsert?: CartUpsertWithoutItemsInput
    connect?: CartWhereUniqueInput
    update?: XOR<XOR<CartUpdateToOneWithWhereWithoutItemsInput, CartUpdateWithoutItemsInput>, CartUncheckedUpdateWithoutItemsInput>
  }

  export type NegotiationCouponUpdateOneWithoutCartItemsNestedInput = {
    create?: XOR<NegotiationCouponCreateWithoutCartItemsInput, NegotiationCouponUncheckedCreateWithoutCartItemsInput>
    connectOrCreate?: NegotiationCouponCreateOrConnectWithoutCartItemsInput
    upsert?: NegotiationCouponUpsertWithoutCartItemsInput
    disconnect?: NegotiationCouponWhereInput | boolean
    delete?: NegotiationCouponWhereInput | boolean
    connect?: NegotiationCouponWhereUniqueInput
    update?: XOR<XOR<NegotiationCouponUpdateToOneWithWhereWithoutCartItemsInput, NegotiationCouponUpdateWithoutCartItemsInput>, NegotiationCouponUncheckedUpdateWithoutCartItemsInput>
  }

  export type NullableStringFieldUpdateOperationsInput = {
    set?: string | null
  }

  export type MessageCreateNestedManyWithoutConversationInput = {
    create?: XOR<MessageCreateWithoutConversationInput, MessageUncheckedCreateWithoutConversationInput> | MessageCreateWithoutConversationInput[] | MessageUncheckedCreateWithoutConversationInput[]
    connectOrCreate?: MessageCreateOrConnectWithoutConversationInput | MessageCreateOrConnectWithoutConversationInput[]
    createMany?: MessageCreateManyConversationInputEnvelope
    connect?: MessageWhereUniqueInput | MessageWhereUniqueInput[]
  }

  export type NegotiationCreateNestedManyWithoutConversationInput = {
    create?: XOR<NegotiationCreateWithoutConversationInput, NegotiationUncheckedCreateWithoutConversationInput> | NegotiationCreateWithoutConversationInput[] | NegotiationUncheckedCreateWithoutConversationInput[]
    connectOrCreate?: NegotiationCreateOrConnectWithoutConversationInput | NegotiationCreateOrConnectWithoutConversationInput[]
    createMany?: NegotiationCreateManyConversationInputEnvelope
    connect?: NegotiationWhereUniqueInput | NegotiationWhereUniqueInput[]
  }

  export type MessageUncheckedCreateNestedManyWithoutConversationInput = {
    create?: XOR<MessageCreateWithoutConversationInput, MessageUncheckedCreateWithoutConversationInput> | MessageCreateWithoutConversationInput[] | MessageUncheckedCreateWithoutConversationInput[]
    connectOrCreate?: MessageCreateOrConnectWithoutConversationInput | MessageCreateOrConnectWithoutConversationInput[]
    createMany?: MessageCreateManyConversationInputEnvelope
    connect?: MessageWhereUniqueInput | MessageWhereUniqueInput[]
  }

  export type NegotiationUncheckedCreateNestedManyWithoutConversationInput = {
    create?: XOR<NegotiationCreateWithoutConversationInput, NegotiationUncheckedCreateWithoutConversationInput> | NegotiationCreateWithoutConversationInput[] | NegotiationUncheckedCreateWithoutConversationInput[]
    connectOrCreate?: NegotiationCreateOrConnectWithoutConversationInput | NegotiationCreateOrConnectWithoutConversationInput[]
    createMany?: NegotiationCreateManyConversationInputEnvelope
    connect?: NegotiationWhereUniqueInput | NegotiationWhereUniqueInput[]
  }

  export type BoolFieldUpdateOperationsInput = {
    set?: boolean
  }

  export type NullableDateTimeFieldUpdateOperationsInput = {
    set?: Date | string | null
  }

  export type MessageUpdateManyWithoutConversationNestedInput = {
    create?: XOR<MessageCreateWithoutConversationInput, MessageUncheckedCreateWithoutConversationInput> | MessageCreateWithoutConversationInput[] | MessageUncheckedCreateWithoutConversationInput[]
    connectOrCreate?: MessageCreateOrConnectWithoutConversationInput | MessageCreateOrConnectWithoutConversationInput[]
    upsert?: MessageUpsertWithWhereUniqueWithoutConversationInput | MessageUpsertWithWhereUniqueWithoutConversationInput[]
    createMany?: MessageCreateManyConversationInputEnvelope
    set?: MessageWhereUniqueInput | MessageWhereUniqueInput[]
    disconnect?: MessageWhereUniqueInput | MessageWhereUniqueInput[]
    delete?: MessageWhereUniqueInput | MessageWhereUniqueInput[]
    connect?: MessageWhereUniqueInput | MessageWhereUniqueInput[]
    update?: MessageUpdateWithWhereUniqueWithoutConversationInput | MessageUpdateWithWhereUniqueWithoutConversationInput[]
    updateMany?: MessageUpdateManyWithWhereWithoutConversationInput | MessageUpdateManyWithWhereWithoutConversationInput[]
    deleteMany?: MessageScalarWhereInput | MessageScalarWhereInput[]
  }

  export type NegotiationUpdateManyWithoutConversationNestedInput = {
    create?: XOR<NegotiationCreateWithoutConversationInput, NegotiationUncheckedCreateWithoutConversationInput> | NegotiationCreateWithoutConversationInput[] | NegotiationUncheckedCreateWithoutConversationInput[]
    connectOrCreate?: NegotiationCreateOrConnectWithoutConversationInput | NegotiationCreateOrConnectWithoutConversationInput[]
    upsert?: NegotiationUpsertWithWhereUniqueWithoutConversationInput | NegotiationUpsertWithWhereUniqueWithoutConversationInput[]
    createMany?: NegotiationCreateManyConversationInputEnvelope
    set?: NegotiationWhereUniqueInput | NegotiationWhereUniqueInput[]
    disconnect?: NegotiationWhereUniqueInput | NegotiationWhereUniqueInput[]
    delete?: NegotiationWhereUniqueInput | NegotiationWhereUniqueInput[]
    connect?: NegotiationWhereUniqueInput | NegotiationWhereUniqueInput[]
    update?: NegotiationUpdateWithWhereUniqueWithoutConversationInput | NegotiationUpdateWithWhereUniqueWithoutConversationInput[]
    updateMany?: NegotiationUpdateManyWithWhereWithoutConversationInput | NegotiationUpdateManyWithWhereWithoutConversationInput[]
    deleteMany?: NegotiationScalarWhereInput | NegotiationScalarWhereInput[]
  }

  export type MessageUncheckedUpdateManyWithoutConversationNestedInput = {
    create?: XOR<MessageCreateWithoutConversationInput, MessageUncheckedCreateWithoutConversationInput> | MessageCreateWithoutConversationInput[] | MessageUncheckedCreateWithoutConversationInput[]
    connectOrCreate?: MessageCreateOrConnectWithoutConversationInput | MessageCreateOrConnectWithoutConversationInput[]
    upsert?: MessageUpsertWithWhereUniqueWithoutConversationInput | MessageUpsertWithWhereUniqueWithoutConversationInput[]
    createMany?: MessageCreateManyConversationInputEnvelope
    set?: MessageWhereUniqueInput | MessageWhereUniqueInput[]
    disconnect?: MessageWhereUniqueInput | MessageWhereUniqueInput[]
    delete?: MessageWhereUniqueInput | MessageWhereUniqueInput[]
    connect?: MessageWhereUniqueInput | MessageWhereUniqueInput[]
    update?: MessageUpdateWithWhereUniqueWithoutConversationInput | MessageUpdateWithWhereUniqueWithoutConversationInput[]
    updateMany?: MessageUpdateManyWithWhereWithoutConversationInput | MessageUpdateManyWithWhereWithoutConversationInput[]
    deleteMany?: MessageScalarWhereInput | MessageScalarWhereInput[]
  }

  export type NegotiationUncheckedUpdateManyWithoutConversationNestedInput = {
    create?: XOR<NegotiationCreateWithoutConversationInput, NegotiationUncheckedCreateWithoutConversationInput> | NegotiationCreateWithoutConversationInput[] | NegotiationUncheckedCreateWithoutConversationInput[]
    connectOrCreate?: NegotiationCreateOrConnectWithoutConversationInput | NegotiationCreateOrConnectWithoutConversationInput[]
    upsert?: NegotiationUpsertWithWhereUniqueWithoutConversationInput | NegotiationUpsertWithWhereUniqueWithoutConversationInput[]
    createMany?: NegotiationCreateManyConversationInputEnvelope
    set?: NegotiationWhereUniqueInput | NegotiationWhereUniqueInput[]
    disconnect?: NegotiationWhereUniqueInput | NegotiationWhereUniqueInput[]
    delete?: NegotiationWhereUniqueInput | NegotiationWhereUniqueInput[]
    connect?: NegotiationWhereUniqueInput | NegotiationWhereUniqueInput[]
    update?: NegotiationUpdateWithWhereUniqueWithoutConversationInput | NegotiationUpdateWithWhereUniqueWithoutConversationInput[]
    updateMany?: NegotiationUpdateManyWithWhereWithoutConversationInput | NegotiationUpdateManyWithWhereWithoutConversationInput[]
    deleteMany?: NegotiationScalarWhereInput | NegotiationScalarWhereInput[]
  }

  export type ConversationCreateNestedOneWithoutNegotiationsInput = {
    create?: XOR<ConversationCreateWithoutNegotiationsInput, ConversationUncheckedCreateWithoutNegotiationsInput>
    connectOrCreate?: ConversationCreateOrConnectWithoutNegotiationsInput
    connect?: ConversationWhereUniqueInput
  }

  export type NegotiationCouponCreateNestedOneWithoutNegotiationInput = {
    create?: XOR<NegotiationCouponCreateWithoutNegotiationInput, NegotiationCouponUncheckedCreateWithoutNegotiationInput>
    connectOrCreate?: NegotiationCouponCreateOrConnectWithoutNegotiationInput
    connect?: NegotiationCouponWhereUniqueInput
  }

  export type MessageNegotiationCreateNestedManyWithoutNegotiationInput = {
    create?: XOR<MessageNegotiationCreateWithoutNegotiationInput, MessageNegotiationUncheckedCreateWithoutNegotiationInput> | MessageNegotiationCreateWithoutNegotiationInput[] | MessageNegotiationUncheckedCreateWithoutNegotiationInput[]
    connectOrCreate?: MessageNegotiationCreateOrConnectWithoutNegotiationInput | MessageNegotiationCreateOrConnectWithoutNegotiationInput[]
    createMany?: MessageNegotiationCreateManyNegotiationInputEnvelope
    connect?: MessageNegotiationWhereUniqueInput | MessageNegotiationWhereUniqueInput[]
  }

  export type NegotiationCouponUncheckedCreateNestedOneWithoutNegotiationInput = {
    create?: XOR<NegotiationCouponCreateWithoutNegotiationInput, NegotiationCouponUncheckedCreateWithoutNegotiationInput>
    connectOrCreate?: NegotiationCouponCreateOrConnectWithoutNegotiationInput
    connect?: NegotiationCouponWhereUniqueInput
  }

  export type MessageNegotiationUncheckedCreateNestedManyWithoutNegotiationInput = {
    create?: XOR<MessageNegotiationCreateWithoutNegotiationInput, MessageNegotiationUncheckedCreateWithoutNegotiationInput> | MessageNegotiationCreateWithoutNegotiationInput[] | MessageNegotiationUncheckedCreateWithoutNegotiationInput[]
    connectOrCreate?: MessageNegotiationCreateOrConnectWithoutNegotiationInput | MessageNegotiationCreateOrConnectWithoutNegotiationInput[]
    createMany?: MessageNegotiationCreateManyNegotiationInputEnvelope
    connect?: MessageNegotiationWhereUniqueInput | MessageNegotiationWhereUniqueInput[]
  }

  export type EnumNegotiationStatusFieldUpdateOperationsInput = {
    set?: $Enums.NegotiationStatus
  }

  export type ConversationUpdateOneRequiredWithoutNegotiationsNestedInput = {
    create?: XOR<ConversationCreateWithoutNegotiationsInput, ConversationUncheckedCreateWithoutNegotiationsInput>
    connectOrCreate?: ConversationCreateOrConnectWithoutNegotiationsInput
    upsert?: ConversationUpsertWithoutNegotiationsInput
    connect?: ConversationWhereUniqueInput
    update?: XOR<XOR<ConversationUpdateToOneWithWhereWithoutNegotiationsInput, ConversationUpdateWithoutNegotiationsInput>, ConversationUncheckedUpdateWithoutNegotiationsInput>
  }

  export type NegotiationCouponUpdateOneWithoutNegotiationNestedInput = {
    create?: XOR<NegotiationCouponCreateWithoutNegotiationInput, NegotiationCouponUncheckedCreateWithoutNegotiationInput>
    connectOrCreate?: NegotiationCouponCreateOrConnectWithoutNegotiationInput
    upsert?: NegotiationCouponUpsertWithoutNegotiationInput
    disconnect?: NegotiationCouponWhereInput | boolean
    delete?: NegotiationCouponWhereInput | boolean
    connect?: NegotiationCouponWhereUniqueInput
    update?: XOR<XOR<NegotiationCouponUpdateToOneWithWhereWithoutNegotiationInput, NegotiationCouponUpdateWithoutNegotiationInput>, NegotiationCouponUncheckedUpdateWithoutNegotiationInput>
  }

  export type MessageNegotiationUpdateManyWithoutNegotiationNestedInput = {
    create?: XOR<MessageNegotiationCreateWithoutNegotiationInput, MessageNegotiationUncheckedCreateWithoutNegotiationInput> | MessageNegotiationCreateWithoutNegotiationInput[] | MessageNegotiationUncheckedCreateWithoutNegotiationInput[]
    connectOrCreate?: MessageNegotiationCreateOrConnectWithoutNegotiationInput | MessageNegotiationCreateOrConnectWithoutNegotiationInput[]
    upsert?: MessageNegotiationUpsertWithWhereUniqueWithoutNegotiationInput | MessageNegotiationUpsertWithWhereUniqueWithoutNegotiationInput[]
    createMany?: MessageNegotiationCreateManyNegotiationInputEnvelope
    set?: MessageNegotiationWhereUniqueInput | MessageNegotiationWhereUniqueInput[]
    disconnect?: MessageNegotiationWhereUniqueInput | MessageNegotiationWhereUniqueInput[]
    delete?: MessageNegotiationWhereUniqueInput | MessageNegotiationWhereUniqueInput[]
    connect?: MessageNegotiationWhereUniqueInput | MessageNegotiationWhereUniqueInput[]
    update?: MessageNegotiationUpdateWithWhereUniqueWithoutNegotiationInput | MessageNegotiationUpdateWithWhereUniqueWithoutNegotiationInput[]
    updateMany?: MessageNegotiationUpdateManyWithWhereWithoutNegotiationInput | MessageNegotiationUpdateManyWithWhereWithoutNegotiationInput[]
    deleteMany?: MessageNegotiationScalarWhereInput | MessageNegotiationScalarWhereInput[]
  }

  export type NegotiationCouponUncheckedUpdateOneWithoutNegotiationNestedInput = {
    create?: XOR<NegotiationCouponCreateWithoutNegotiationInput, NegotiationCouponUncheckedCreateWithoutNegotiationInput>
    connectOrCreate?: NegotiationCouponCreateOrConnectWithoutNegotiationInput
    upsert?: NegotiationCouponUpsertWithoutNegotiationInput
    disconnect?: NegotiationCouponWhereInput | boolean
    delete?: NegotiationCouponWhereInput | boolean
    connect?: NegotiationCouponWhereUniqueInput
    update?: XOR<XOR<NegotiationCouponUpdateToOneWithWhereWithoutNegotiationInput, NegotiationCouponUpdateWithoutNegotiationInput>, NegotiationCouponUncheckedUpdateWithoutNegotiationInput>
  }

  export type MessageNegotiationUncheckedUpdateManyWithoutNegotiationNestedInput = {
    create?: XOR<MessageNegotiationCreateWithoutNegotiationInput, MessageNegotiationUncheckedCreateWithoutNegotiationInput> | MessageNegotiationCreateWithoutNegotiationInput[] | MessageNegotiationUncheckedCreateWithoutNegotiationInput[]
    connectOrCreate?: MessageNegotiationCreateOrConnectWithoutNegotiationInput | MessageNegotiationCreateOrConnectWithoutNegotiationInput[]
    upsert?: MessageNegotiationUpsertWithWhereUniqueWithoutNegotiationInput | MessageNegotiationUpsertWithWhereUniqueWithoutNegotiationInput[]
    createMany?: MessageNegotiationCreateManyNegotiationInputEnvelope
    set?: MessageNegotiationWhereUniqueInput | MessageNegotiationWhereUniqueInput[]
    disconnect?: MessageNegotiationWhereUniqueInput | MessageNegotiationWhereUniqueInput[]
    delete?: MessageNegotiationWhereUniqueInput | MessageNegotiationWhereUniqueInput[]
    connect?: MessageNegotiationWhereUniqueInput | MessageNegotiationWhereUniqueInput[]
    update?: MessageNegotiationUpdateWithWhereUniqueWithoutNegotiationInput | MessageNegotiationUpdateWithWhereUniqueWithoutNegotiationInput[]
    updateMany?: MessageNegotiationUpdateManyWithWhereWithoutNegotiationInput | MessageNegotiationUpdateManyWithWhereWithoutNegotiationInput[]
    deleteMany?: MessageNegotiationScalarWhereInput | MessageNegotiationScalarWhereInput[]
  }

  export type ConversationCreateNestedOneWithoutMessagesInput = {
    create?: XOR<ConversationCreateWithoutMessagesInput, ConversationUncheckedCreateWithoutMessagesInput>
    connectOrCreate?: ConversationCreateOrConnectWithoutMessagesInput
    connect?: ConversationWhereUniqueInput
  }

  export type MessageCouponCreateNestedOneWithoutMessageInput = {
    create?: XOR<MessageCouponCreateWithoutMessageInput, MessageCouponUncheckedCreateWithoutMessageInput>
    connectOrCreate?: MessageCouponCreateOrConnectWithoutMessageInput
    connect?: MessageCouponWhereUniqueInput
  }

  export type MessageNegotiationCreateNestedManyWithoutMessageInput = {
    create?: XOR<MessageNegotiationCreateWithoutMessageInput, MessageNegotiationUncheckedCreateWithoutMessageInput> | MessageNegotiationCreateWithoutMessageInput[] | MessageNegotiationUncheckedCreateWithoutMessageInput[]
    connectOrCreate?: MessageNegotiationCreateOrConnectWithoutMessageInput | MessageNegotiationCreateOrConnectWithoutMessageInput[]
    createMany?: MessageNegotiationCreateManyMessageInputEnvelope
    connect?: MessageNegotiationWhereUniqueInput | MessageNegotiationWhereUniqueInput[]
  }

  export type MessageCouponUncheckedCreateNestedOneWithoutMessageInput = {
    create?: XOR<MessageCouponCreateWithoutMessageInput, MessageCouponUncheckedCreateWithoutMessageInput>
    connectOrCreate?: MessageCouponCreateOrConnectWithoutMessageInput
    connect?: MessageCouponWhereUniqueInput
  }

  export type MessageNegotiationUncheckedCreateNestedManyWithoutMessageInput = {
    create?: XOR<MessageNegotiationCreateWithoutMessageInput, MessageNegotiationUncheckedCreateWithoutMessageInput> | MessageNegotiationCreateWithoutMessageInput[] | MessageNegotiationUncheckedCreateWithoutMessageInput[]
    connectOrCreate?: MessageNegotiationCreateOrConnectWithoutMessageInput | MessageNegotiationCreateOrConnectWithoutMessageInput[]
    createMany?: MessageNegotiationCreateManyMessageInputEnvelope
    connect?: MessageNegotiationWhereUniqueInput | MessageNegotiationWhereUniqueInput[]
  }

  export type EnumMessageTypeFieldUpdateOperationsInput = {
    set?: $Enums.MessageType
  }

  export type ConversationUpdateOneRequiredWithoutMessagesNestedInput = {
    create?: XOR<ConversationCreateWithoutMessagesInput, ConversationUncheckedCreateWithoutMessagesInput>
    connectOrCreate?: ConversationCreateOrConnectWithoutMessagesInput
    upsert?: ConversationUpsertWithoutMessagesInput
    connect?: ConversationWhereUniqueInput
    update?: XOR<XOR<ConversationUpdateToOneWithWhereWithoutMessagesInput, ConversationUpdateWithoutMessagesInput>, ConversationUncheckedUpdateWithoutMessagesInput>
  }

  export type MessageCouponUpdateOneWithoutMessageNestedInput = {
    create?: XOR<MessageCouponCreateWithoutMessageInput, MessageCouponUncheckedCreateWithoutMessageInput>
    connectOrCreate?: MessageCouponCreateOrConnectWithoutMessageInput
    upsert?: MessageCouponUpsertWithoutMessageInput
    disconnect?: MessageCouponWhereInput | boolean
    delete?: MessageCouponWhereInput | boolean
    connect?: MessageCouponWhereUniqueInput
    update?: XOR<XOR<MessageCouponUpdateToOneWithWhereWithoutMessageInput, MessageCouponUpdateWithoutMessageInput>, MessageCouponUncheckedUpdateWithoutMessageInput>
  }

  export type MessageNegotiationUpdateManyWithoutMessageNestedInput = {
    create?: XOR<MessageNegotiationCreateWithoutMessageInput, MessageNegotiationUncheckedCreateWithoutMessageInput> | MessageNegotiationCreateWithoutMessageInput[] | MessageNegotiationUncheckedCreateWithoutMessageInput[]
    connectOrCreate?: MessageNegotiationCreateOrConnectWithoutMessageInput | MessageNegotiationCreateOrConnectWithoutMessageInput[]
    upsert?: MessageNegotiationUpsertWithWhereUniqueWithoutMessageInput | MessageNegotiationUpsertWithWhereUniqueWithoutMessageInput[]
    createMany?: MessageNegotiationCreateManyMessageInputEnvelope
    set?: MessageNegotiationWhereUniqueInput | MessageNegotiationWhereUniqueInput[]
    disconnect?: MessageNegotiationWhereUniqueInput | MessageNegotiationWhereUniqueInput[]
    delete?: MessageNegotiationWhereUniqueInput | MessageNegotiationWhereUniqueInput[]
    connect?: MessageNegotiationWhereUniqueInput | MessageNegotiationWhereUniqueInput[]
    update?: MessageNegotiationUpdateWithWhereUniqueWithoutMessageInput | MessageNegotiationUpdateWithWhereUniqueWithoutMessageInput[]
    updateMany?: MessageNegotiationUpdateManyWithWhereWithoutMessageInput | MessageNegotiationUpdateManyWithWhereWithoutMessageInput[]
    deleteMany?: MessageNegotiationScalarWhereInput | MessageNegotiationScalarWhereInput[]
  }

  export type MessageCouponUncheckedUpdateOneWithoutMessageNestedInput = {
    create?: XOR<MessageCouponCreateWithoutMessageInput, MessageCouponUncheckedCreateWithoutMessageInput>
    connectOrCreate?: MessageCouponCreateOrConnectWithoutMessageInput
    upsert?: MessageCouponUpsertWithoutMessageInput
    disconnect?: MessageCouponWhereInput | boolean
    delete?: MessageCouponWhereInput | boolean
    connect?: MessageCouponWhereUniqueInput
    update?: XOR<XOR<MessageCouponUpdateToOneWithWhereWithoutMessageInput, MessageCouponUpdateWithoutMessageInput>, MessageCouponUncheckedUpdateWithoutMessageInput>
  }

  export type MessageNegotiationUncheckedUpdateManyWithoutMessageNestedInput = {
    create?: XOR<MessageNegotiationCreateWithoutMessageInput, MessageNegotiationUncheckedCreateWithoutMessageInput> | MessageNegotiationCreateWithoutMessageInput[] | MessageNegotiationUncheckedCreateWithoutMessageInput[]
    connectOrCreate?: MessageNegotiationCreateOrConnectWithoutMessageInput | MessageNegotiationCreateOrConnectWithoutMessageInput[]
    upsert?: MessageNegotiationUpsertWithWhereUniqueWithoutMessageInput | MessageNegotiationUpsertWithWhereUniqueWithoutMessageInput[]
    createMany?: MessageNegotiationCreateManyMessageInputEnvelope
    set?: MessageNegotiationWhereUniqueInput | MessageNegotiationWhereUniqueInput[]
    disconnect?: MessageNegotiationWhereUniqueInput | MessageNegotiationWhereUniqueInput[]
    delete?: MessageNegotiationWhereUniqueInput | MessageNegotiationWhereUniqueInput[]
    connect?: MessageNegotiationWhereUniqueInput | MessageNegotiationWhereUniqueInput[]
    update?: MessageNegotiationUpdateWithWhereUniqueWithoutMessageInput | MessageNegotiationUpdateWithWhereUniqueWithoutMessageInput[]
    updateMany?: MessageNegotiationUpdateManyWithWhereWithoutMessageInput | MessageNegotiationUpdateManyWithWhereWithoutMessageInput[]
    deleteMany?: MessageNegotiationScalarWhereInput | MessageNegotiationScalarWhereInput[]
  }

  export type MessageCreateNestedOneWithoutMessageNegotiationsInput = {
    create?: XOR<MessageCreateWithoutMessageNegotiationsInput, MessageUncheckedCreateWithoutMessageNegotiationsInput>
    connectOrCreate?: MessageCreateOrConnectWithoutMessageNegotiationsInput
    connect?: MessageWhereUniqueInput
  }

  export type NegotiationCreateNestedOneWithoutMessageNegotiationsInput = {
    create?: XOR<NegotiationCreateWithoutMessageNegotiationsInput, NegotiationUncheckedCreateWithoutMessageNegotiationsInput>
    connectOrCreate?: NegotiationCreateOrConnectWithoutMessageNegotiationsInput
    connect?: NegotiationWhereUniqueInput
  }

  export type MessageUpdateOneRequiredWithoutMessageNegotiationsNestedInput = {
    create?: XOR<MessageCreateWithoutMessageNegotiationsInput, MessageUncheckedCreateWithoutMessageNegotiationsInput>
    connectOrCreate?: MessageCreateOrConnectWithoutMessageNegotiationsInput
    upsert?: MessageUpsertWithoutMessageNegotiationsInput
    connect?: MessageWhereUniqueInput
    update?: XOR<XOR<MessageUpdateToOneWithWhereWithoutMessageNegotiationsInput, MessageUpdateWithoutMessageNegotiationsInput>, MessageUncheckedUpdateWithoutMessageNegotiationsInput>
  }

  export type NegotiationUpdateOneRequiredWithoutMessageNegotiationsNestedInput = {
    create?: XOR<NegotiationCreateWithoutMessageNegotiationsInput, NegotiationUncheckedCreateWithoutMessageNegotiationsInput>
    connectOrCreate?: NegotiationCreateOrConnectWithoutMessageNegotiationsInput
    upsert?: NegotiationUpsertWithoutMessageNegotiationsInput
    connect?: NegotiationWhereUniqueInput
    update?: XOR<XOR<NegotiationUpdateToOneWithWhereWithoutMessageNegotiationsInput, NegotiationUpdateWithoutMessageNegotiationsInput>, NegotiationUncheckedUpdateWithoutMessageNegotiationsInput>
  }

  export type MessageCreateNestedOneWithoutMessageCouponInput = {
    create?: XOR<MessageCreateWithoutMessageCouponInput, MessageUncheckedCreateWithoutMessageCouponInput>
    connectOrCreate?: MessageCreateOrConnectWithoutMessageCouponInput
    connect?: MessageWhereUniqueInput
  }

  export type NegotiationCouponCreateNestedOneWithoutMessageCouponsInput = {
    create?: XOR<NegotiationCouponCreateWithoutMessageCouponsInput, NegotiationCouponUncheckedCreateWithoutMessageCouponsInput>
    connectOrCreate?: NegotiationCouponCreateOrConnectWithoutMessageCouponsInput
    connect?: NegotiationCouponWhereUniqueInput
  }

  export type MessageUpdateOneRequiredWithoutMessageCouponNestedInput = {
    create?: XOR<MessageCreateWithoutMessageCouponInput, MessageUncheckedCreateWithoutMessageCouponInput>
    connectOrCreate?: MessageCreateOrConnectWithoutMessageCouponInput
    upsert?: MessageUpsertWithoutMessageCouponInput
    connect?: MessageWhereUniqueInput
    update?: XOR<XOR<MessageUpdateToOneWithWhereWithoutMessageCouponInput, MessageUpdateWithoutMessageCouponInput>, MessageUncheckedUpdateWithoutMessageCouponInput>
  }

  export type NegotiationCouponUpdateOneRequiredWithoutMessageCouponsNestedInput = {
    create?: XOR<NegotiationCouponCreateWithoutMessageCouponsInput, NegotiationCouponUncheckedCreateWithoutMessageCouponsInput>
    connectOrCreate?: NegotiationCouponCreateOrConnectWithoutMessageCouponsInput
    upsert?: NegotiationCouponUpsertWithoutMessageCouponsInput
    connect?: NegotiationCouponWhereUniqueInput
    update?: XOR<XOR<NegotiationCouponUpdateToOneWithWhereWithoutMessageCouponsInput, NegotiationCouponUpdateWithoutMessageCouponsInput>, NegotiationCouponUncheckedUpdateWithoutMessageCouponsInput>
  }

  export type NegotiationCreateNestedOneWithoutCouponInput = {
    create?: XOR<NegotiationCreateWithoutCouponInput, NegotiationUncheckedCreateWithoutCouponInput>
    connectOrCreate?: NegotiationCreateOrConnectWithoutCouponInput
    connect?: NegotiationWhereUniqueInput
  }

  export type CartItemCreateNestedManyWithoutCouponInput = {
    create?: XOR<CartItemCreateWithoutCouponInput, CartItemUncheckedCreateWithoutCouponInput> | CartItemCreateWithoutCouponInput[] | CartItemUncheckedCreateWithoutCouponInput[]
    connectOrCreate?: CartItemCreateOrConnectWithoutCouponInput | CartItemCreateOrConnectWithoutCouponInput[]
    createMany?: CartItemCreateManyCouponInputEnvelope
    connect?: CartItemWhereUniqueInput | CartItemWhereUniqueInput[]
  }

  export type MessageCouponCreateNestedManyWithoutCouponInput = {
    create?: XOR<MessageCouponCreateWithoutCouponInput, MessageCouponUncheckedCreateWithoutCouponInput> | MessageCouponCreateWithoutCouponInput[] | MessageCouponUncheckedCreateWithoutCouponInput[]
    connectOrCreate?: MessageCouponCreateOrConnectWithoutCouponInput | MessageCouponCreateOrConnectWithoutCouponInput[]
    createMany?: MessageCouponCreateManyCouponInputEnvelope
    connect?: MessageCouponWhereUniqueInput | MessageCouponWhereUniqueInput[]
  }

  export type CartItemUncheckedCreateNestedManyWithoutCouponInput = {
    create?: XOR<CartItemCreateWithoutCouponInput, CartItemUncheckedCreateWithoutCouponInput> | CartItemCreateWithoutCouponInput[] | CartItemUncheckedCreateWithoutCouponInput[]
    connectOrCreate?: CartItemCreateOrConnectWithoutCouponInput | CartItemCreateOrConnectWithoutCouponInput[]
    createMany?: CartItemCreateManyCouponInputEnvelope
    connect?: CartItemWhereUniqueInput | CartItemWhereUniqueInput[]
  }

  export type MessageCouponUncheckedCreateNestedManyWithoutCouponInput = {
    create?: XOR<MessageCouponCreateWithoutCouponInput, MessageCouponUncheckedCreateWithoutCouponInput> | MessageCouponCreateWithoutCouponInput[] | MessageCouponUncheckedCreateWithoutCouponInput[]
    connectOrCreate?: MessageCouponCreateOrConnectWithoutCouponInput | MessageCouponCreateOrConnectWithoutCouponInput[]
    createMany?: MessageCouponCreateManyCouponInputEnvelope
    connect?: MessageCouponWhereUniqueInput | MessageCouponWhereUniqueInput[]
  }

  export type EnumCouponStatusFieldUpdateOperationsInput = {
    set?: $Enums.CouponStatus
  }

  export type NegotiationUpdateOneRequiredWithoutCouponNestedInput = {
    create?: XOR<NegotiationCreateWithoutCouponInput, NegotiationUncheckedCreateWithoutCouponInput>
    connectOrCreate?: NegotiationCreateOrConnectWithoutCouponInput
    upsert?: NegotiationUpsertWithoutCouponInput
    connect?: NegotiationWhereUniqueInput
    update?: XOR<XOR<NegotiationUpdateToOneWithWhereWithoutCouponInput, NegotiationUpdateWithoutCouponInput>, NegotiationUncheckedUpdateWithoutCouponInput>
  }

  export type CartItemUpdateManyWithoutCouponNestedInput = {
    create?: XOR<CartItemCreateWithoutCouponInput, CartItemUncheckedCreateWithoutCouponInput> | CartItemCreateWithoutCouponInput[] | CartItemUncheckedCreateWithoutCouponInput[]
    connectOrCreate?: CartItemCreateOrConnectWithoutCouponInput | CartItemCreateOrConnectWithoutCouponInput[]
    upsert?: CartItemUpsertWithWhereUniqueWithoutCouponInput | CartItemUpsertWithWhereUniqueWithoutCouponInput[]
    createMany?: CartItemCreateManyCouponInputEnvelope
    set?: CartItemWhereUniqueInput | CartItemWhereUniqueInput[]
    disconnect?: CartItemWhereUniqueInput | CartItemWhereUniqueInput[]
    delete?: CartItemWhereUniqueInput | CartItemWhereUniqueInput[]
    connect?: CartItemWhereUniqueInput | CartItemWhereUniqueInput[]
    update?: CartItemUpdateWithWhereUniqueWithoutCouponInput | CartItemUpdateWithWhereUniqueWithoutCouponInput[]
    updateMany?: CartItemUpdateManyWithWhereWithoutCouponInput | CartItemUpdateManyWithWhereWithoutCouponInput[]
    deleteMany?: CartItemScalarWhereInput | CartItemScalarWhereInput[]
  }

  export type MessageCouponUpdateManyWithoutCouponNestedInput = {
    create?: XOR<MessageCouponCreateWithoutCouponInput, MessageCouponUncheckedCreateWithoutCouponInput> | MessageCouponCreateWithoutCouponInput[] | MessageCouponUncheckedCreateWithoutCouponInput[]
    connectOrCreate?: MessageCouponCreateOrConnectWithoutCouponInput | MessageCouponCreateOrConnectWithoutCouponInput[]
    upsert?: MessageCouponUpsertWithWhereUniqueWithoutCouponInput | MessageCouponUpsertWithWhereUniqueWithoutCouponInput[]
    createMany?: MessageCouponCreateManyCouponInputEnvelope
    set?: MessageCouponWhereUniqueInput | MessageCouponWhereUniqueInput[]
    disconnect?: MessageCouponWhereUniqueInput | MessageCouponWhereUniqueInput[]
    delete?: MessageCouponWhereUniqueInput | MessageCouponWhereUniqueInput[]
    connect?: MessageCouponWhereUniqueInput | MessageCouponWhereUniqueInput[]
    update?: MessageCouponUpdateWithWhereUniqueWithoutCouponInput | MessageCouponUpdateWithWhereUniqueWithoutCouponInput[]
    updateMany?: MessageCouponUpdateManyWithWhereWithoutCouponInput | MessageCouponUpdateManyWithWhereWithoutCouponInput[]
    deleteMany?: MessageCouponScalarWhereInput | MessageCouponScalarWhereInput[]
  }

  export type CartItemUncheckedUpdateManyWithoutCouponNestedInput = {
    create?: XOR<CartItemCreateWithoutCouponInput, CartItemUncheckedCreateWithoutCouponInput> | CartItemCreateWithoutCouponInput[] | CartItemUncheckedCreateWithoutCouponInput[]
    connectOrCreate?: CartItemCreateOrConnectWithoutCouponInput | CartItemCreateOrConnectWithoutCouponInput[]
    upsert?: CartItemUpsertWithWhereUniqueWithoutCouponInput | CartItemUpsertWithWhereUniqueWithoutCouponInput[]
    createMany?: CartItemCreateManyCouponInputEnvelope
    set?: CartItemWhereUniqueInput | CartItemWhereUniqueInput[]
    disconnect?: CartItemWhereUniqueInput | CartItemWhereUniqueInput[]
    delete?: CartItemWhereUniqueInput | CartItemWhereUniqueInput[]
    connect?: CartItemWhereUniqueInput | CartItemWhereUniqueInput[]
    update?: CartItemUpdateWithWhereUniqueWithoutCouponInput | CartItemUpdateWithWhereUniqueWithoutCouponInput[]
    updateMany?: CartItemUpdateManyWithWhereWithoutCouponInput | CartItemUpdateManyWithWhereWithoutCouponInput[]
    deleteMany?: CartItemScalarWhereInput | CartItemScalarWhereInput[]
  }

  export type MessageCouponUncheckedUpdateManyWithoutCouponNestedInput = {
    create?: XOR<MessageCouponCreateWithoutCouponInput, MessageCouponUncheckedCreateWithoutCouponInput> | MessageCouponCreateWithoutCouponInput[] | MessageCouponUncheckedCreateWithoutCouponInput[]
    connectOrCreate?: MessageCouponCreateOrConnectWithoutCouponInput | MessageCouponCreateOrConnectWithoutCouponInput[]
    upsert?: MessageCouponUpsertWithWhereUniqueWithoutCouponInput | MessageCouponUpsertWithWhereUniqueWithoutCouponInput[]
    createMany?: MessageCouponCreateManyCouponInputEnvelope
    set?: MessageCouponWhereUniqueInput | MessageCouponWhereUniqueInput[]
    disconnect?: MessageCouponWhereUniqueInput | MessageCouponWhereUniqueInput[]
    delete?: MessageCouponWhereUniqueInput | MessageCouponWhereUniqueInput[]
    connect?: MessageCouponWhereUniqueInput | MessageCouponWhereUniqueInput[]
    update?: MessageCouponUpdateWithWhereUniqueWithoutCouponInput | MessageCouponUpdateWithWhereUniqueWithoutCouponInput[]
    updateMany?: MessageCouponUpdateManyWithWhereWithoutCouponInput | MessageCouponUpdateManyWithWhereWithoutCouponInput[]
    deleteMany?: MessageCouponScalarWhereInput | MessageCouponScalarWhereInput[]
  }

  export type OrderItemCreateNestedManyWithoutOrderInput = {
    create?: XOR<OrderItemCreateWithoutOrderInput, OrderItemUncheckedCreateWithoutOrderInput> | OrderItemCreateWithoutOrderInput[] | OrderItemUncheckedCreateWithoutOrderInput[]
    connectOrCreate?: OrderItemCreateOrConnectWithoutOrderInput | OrderItemCreateOrConnectWithoutOrderInput[]
    createMany?: OrderItemCreateManyOrderInputEnvelope
    connect?: OrderItemWhereUniqueInput | OrderItemWhereUniqueInput[]
  }

  export type EscrowCreateNestedManyWithoutOrderInput = {
    create?: XOR<EscrowCreateWithoutOrderInput, EscrowUncheckedCreateWithoutOrderInput> | EscrowCreateWithoutOrderInput[] | EscrowUncheckedCreateWithoutOrderInput[]
    connectOrCreate?: EscrowCreateOrConnectWithoutOrderInput | EscrowCreateOrConnectWithoutOrderInput[]
    createMany?: EscrowCreateManyOrderInputEnvelope
    connect?: EscrowWhereUniqueInput | EscrowWhereUniqueInput[]
  }

  export type OrderItemUncheckedCreateNestedManyWithoutOrderInput = {
    create?: XOR<OrderItemCreateWithoutOrderInput, OrderItemUncheckedCreateWithoutOrderInput> | OrderItemCreateWithoutOrderInput[] | OrderItemUncheckedCreateWithoutOrderInput[]
    connectOrCreate?: OrderItemCreateOrConnectWithoutOrderInput | OrderItemCreateOrConnectWithoutOrderInput[]
    createMany?: OrderItemCreateManyOrderInputEnvelope
    connect?: OrderItemWhereUniqueInput | OrderItemWhereUniqueInput[]
  }

  export type EscrowUncheckedCreateNestedManyWithoutOrderInput = {
    create?: XOR<EscrowCreateWithoutOrderInput, EscrowUncheckedCreateWithoutOrderInput> | EscrowCreateWithoutOrderInput[] | EscrowUncheckedCreateWithoutOrderInput[]
    connectOrCreate?: EscrowCreateOrConnectWithoutOrderInput | EscrowCreateOrConnectWithoutOrderInput[]
    createMany?: EscrowCreateManyOrderInputEnvelope
    connect?: EscrowWhereUniqueInput | EscrowWhereUniqueInput[]
  }

  export type EnumOrderStatusFieldUpdateOperationsInput = {
    set?: $Enums.OrderStatus
  }

  export type OrderItemUpdateManyWithoutOrderNestedInput = {
    create?: XOR<OrderItemCreateWithoutOrderInput, OrderItemUncheckedCreateWithoutOrderInput> | OrderItemCreateWithoutOrderInput[] | OrderItemUncheckedCreateWithoutOrderInput[]
    connectOrCreate?: OrderItemCreateOrConnectWithoutOrderInput | OrderItemCreateOrConnectWithoutOrderInput[]
    upsert?: OrderItemUpsertWithWhereUniqueWithoutOrderInput | OrderItemUpsertWithWhereUniqueWithoutOrderInput[]
    createMany?: OrderItemCreateManyOrderInputEnvelope
    set?: OrderItemWhereUniqueInput | OrderItemWhereUniqueInput[]
    disconnect?: OrderItemWhereUniqueInput | OrderItemWhereUniqueInput[]
    delete?: OrderItemWhereUniqueInput | OrderItemWhereUniqueInput[]
    connect?: OrderItemWhereUniqueInput | OrderItemWhereUniqueInput[]
    update?: OrderItemUpdateWithWhereUniqueWithoutOrderInput | OrderItemUpdateWithWhereUniqueWithoutOrderInput[]
    updateMany?: OrderItemUpdateManyWithWhereWithoutOrderInput | OrderItemUpdateManyWithWhereWithoutOrderInput[]
    deleteMany?: OrderItemScalarWhereInput | OrderItemScalarWhereInput[]
  }

  export type EscrowUpdateManyWithoutOrderNestedInput = {
    create?: XOR<EscrowCreateWithoutOrderInput, EscrowUncheckedCreateWithoutOrderInput> | EscrowCreateWithoutOrderInput[] | EscrowUncheckedCreateWithoutOrderInput[]
    connectOrCreate?: EscrowCreateOrConnectWithoutOrderInput | EscrowCreateOrConnectWithoutOrderInput[]
    upsert?: EscrowUpsertWithWhereUniqueWithoutOrderInput | EscrowUpsertWithWhereUniqueWithoutOrderInput[]
    createMany?: EscrowCreateManyOrderInputEnvelope
    set?: EscrowWhereUniqueInput | EscrowWhereUniqueInput[]
    disconnect?: EscrowWhereUniqueInput | EscrowWhereUniqueInput[]
    delete?: EscrowWhereUniqueInput | EscrowWhereUniqueInput[]
    connect?: EscrowWhereUniqueInput | EscrowWhereUniqueInput[]
    update?: EscrowUpdateWithWhereUniqueWithoutOrderInput | EscrowUpdateWithWhereUniqueWithoutOrderInput[]
    updateMany?: EscrowUpdateManyWithWhereWithoutOrderInput | EscrowUpdateManyWithWhereWithoutOrderInput[]
    deleteMany?: EscrowScalarWhereInput | EscrowScalarWhereInput[]
  }

  export type OrderItemUncheckedUpdateManyWithoutOrderNestedInput = {
    create?: XOR<OrderItemCreateWithoutOrderInput, OrderItemUncheckedCreateWithoutOrderInput> | OrderItemCreateWithoutOrderInput[] | OrderItemUncheckedCreateWithoutOrderInput[]
    connectOrCreate?: OrderItemCreateOrConnectWithoutOrderInput | OrderItemCreateOrConnectWithoutOrderInput[]
    upsert?: OrderItemUpsertWithWhereUniqueWithoutOrderInput | OrderItemUpsertWithWhereUniqueWithoutOrderInput[]
    createMany?: OrderItemCreateManyOrderInputEnvelope
    set?: OrderItemWhereUniqueInput | OrderItemWhereUniqueInput[]
    disconnect?: OrderItemWhereUniqueInput | OrderItemWhereUniqueInput[]
    delete?: OrderItemWhereUniqueInput | OrderItemWhereUniqueInput[]
    connect?: OrderItemWhereUniqueInput | OrderItemWhereUniqueInput[]
    update?: OrderItemUpdateWithWhereUniqueWithoutOrderInput | OrderItemUpdateWithWhereUniqueWithoutOrderInput[]
    updateMany?: OrderItemUpdateManyWithWhereWithoutOrderInput | OrderItemUpdateManyWithWhereWithoutOrderInput[]
    deleteMany?: OrderItemScalarWhereInput | OrderItemScalarWhereInput[]
  }

  export type EscrowUncheckedUpdateManyWithoutOrderNestedInput = {
    create?: XOR<EscrowCreateWithoutOrderInput, EscrowUncheckedCreateWithoutOrderInput> | EscrowCreateWithoutOrderInput[] | EscrowUncheckedCreateWithoutOrderInput[]
    connectOrCreate?: EscrowCreateOrConnectWithoutOrderInput | EscrowCreateOrConnectWithoutOrderInput[]
    upsert?: EscrowUpsertWithWhereUniqueWithoutOrderInput | EscrowUpsertWithWhereUniqueWithoutOrderInput[]
    createMany?: EscrowCreateManyOrderInputEnvelope
    set?: EscrowWhereUniqueInput | EscrowWhereUniqueInput[]
    disconnect?: EscrowWhereUniqueInput | EscrowWhereUniqueInput[]
    delete?: EscrowWhereUniqueInput | EscrowWhereUniqueInput[]
    connect?: EscrowWhereUniqueInput | EscrowWhereUniqueInput[]
    update?: EscrowUpdateWithWhereUniqueWithoutOrderInput | EscrowUpdateWithWhereUniqueWithoutOrderInput[]
    updateMany?: EscrowUpdateManyWithWhereWithoutOrderInput | EscrowUpdateManyWithWhereWithoutOrderInput[]
    deleteMany?: EscrowScalarWhereInput | EscrowScalarWhereInput[]
  }

  export type OrderCreateNestedOneWithoutItemsInput = {
    create?: XOR<OrderCreateWithoutItemsInput, OrderUncheckedCreateWithoutItemsInput>
    connectOrCreate?: OrderCreateOrConnectWithoutItemsInput
    connect?: OrderWhereUniqueInput
  }

  export type OrderUpdateOneRequiredWithoutItemsNestedInput = {
    create?: XOR<OrderCreateWithoutItemsInput, OrderUncheckedCreateWithoutItemsInput>
    connectOrCreate?: OrderCreateOrConnectWithoutItemsInput
    upsert?: OrderUpsertWithoutItemsInput
    connect?: OrderWhereUniqueInput
    update?: XOR<XOR<OrderUpdateToOneWithWhereWithoutItemsInput, OrderUpdateWithoutItemsInput>, OrderUncheckedUpdateWithoutItemsInput>
  }

  export type OrderCreateNestedOneWithoutEscrowsInput = {
    create?: XOR<OrderCreateWithoutEscrowsInput, OrderUncheckedCreateWithoutEscrowsInput>
    connectOrCreate?: OrderCreateOrConnectWithoutEscrowsInput
    connect?: OrderWhereUniqueInput
  }

  export type EnumEscrowStatusFieldUpdateOperationsInput = {
    set?: $Enums.EscrowStatus
  }

  export type OrderUpdateOneRequiredWithoutEscrowsNestedInput = {
    create?: XOR<OrderCreateWithoutEscrowsInput, OrderUncheckedCreateWithoutEscrowsInput>
    connectOrCreate?: OrderCreateOrConnectWithoutEscrowsInput
    upsert?: OrderUpsertWithoutEscrowsInput
    connect?: OrderWhereUniqueInput
    update?: XOR<XOR<OrderUpdateToOneWithWhereWithoutEscrowsInput, OrderUpdateWithoutEscrowsInput>, OrderUncheckedUpdateWithoutEscrowsInput>
  }

  export type NestedStringFilter<$PrismaModel = never> = {
    equals?: string | StringFieldRefInput<$PrismaModel>
    in?: string[] | ListStringFieldRefInput<$PrismaModel>
    notIn?: string[] | ListStringFieldRefInput<$PrismaModel>
    lt?: string | StringFieldRefInput<$PrismaModel>
    lte?: string | StringFieldRefInput<$PrismaModel>
    gt?: string | StringFieldRefInput<$PrismaModel>
    gte?: string | StringFieldRefInput<$PrismaModel>
    contains?: string | StringFieldRefInput<$PrismaModel>
    startsWith?: string | StringFieldRefInput<$PrismaModel>
    endsWith?: string | StringFieldRefInput<$PrismaModel>
    not?: NestedStringFilter<$PrismaModel> | string
  }

  export type NestedDateTimeFilter<$PrismaModel = never> = {
    equals?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    in?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel>
    notIn?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel>
    lt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    lte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    not?: NestedDateTimeFilter<$PrismaModel> | Date | string
  }

  export type NestedStringWithAggregatesFilter<$PrismaModel = never> = {
    equals?: string | StringFieldRefInput<$PrismaModel>
    in?: string[] | ListStringFieldRefInput<$PrismaModel>
    notIn?: string[] | ListStringFieldRefInput<$PrismaModel>
    lt?: string | StringFieldRefInput<$PrismaModel>
    lte?: string | StringFieldRefInput<$PrismaModel>
    gt?: string | StringFieldRefInput<$PrismaModel>
    gte?: string | StringFieldRefInput<$PrismaModel>
    contains?: string | StringFieldRefInput<$PrismaModel>
    startsWith?: string | StringFieldRefInput<$PrismaModel>
    endsWith?: string | StringFieldRefInput<$PrismaModel>
    not?: NestedStringWithAggregatesFilter<$PrismaModel> | string
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedStringFilter<$PrismaModel>
    _max?: NestedStringFilter<$PrismaModel>
  }

  export type NestedIntFilter<$PrismaModel = never> = {
    equals?: number | IntFieldRefInput<$PrismaModel>
    in?: number[] | ListIntFieldRefInput<$PrismaModel>
    notIn?: number[] | ListIntFieldRefInput<$PrismaModel>
    lt?: number | IntFieldRefInput<$PrismaModel>
    lte?: number | IntFieldRefInput<$PrismaModel>
    gt?: number | IntFieldRefInput<$PrismaModel>
    gte?: number | IntFieldRefInput<$PrismaModel>
    not?: NestedIntFilter<$PrismaModel> | number
  }

  export type NestedDateTimeWithAggregatesFilter<$PrismaModel = never> = {
    equals?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    in?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel>
    notIn?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel>
    lt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    lte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    not?: NestedDateTimeWithAggregatesFilter<$PrismaModel> | Date | string
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedDateTimeFilter<$PrismaModel>
    _max?: NestedDateTimeFilter<$PrismaModel>
  }

  export type NestedStringNullableFilter<$PrismaModel = never> = {
    equals?: string | StringFieldRefInput<$PrismaModel> | null
    in?: string[] | ListStringFieldRefInput<$PrismaModel> | null
    notIn?: string[] | ListStringFieldRefInput<$PrismaModel> | null
    lt?: string | StringFieldRefInput<$PrismaModel>
    lte?: string | StringFieldRefInput<$PrismaModel>
    gt?: string | StringFieldRefInput<$PrismaModel>
    gte?: string | StringFieldRefInput<$PrismaModel>
    contains?: string | StringFieldRefInput<$PrismaModel>
    startsWith?: string | StringFieldRefInput<$PrismaModel>
    endsWith?: string | StringFieldRefInput<$PrismaModel>
    not?: NestedStringNullableFilter<$PrismaModel> | string | null
  }

  export type NestedIntWithAggregatesFilter<$PrismaModel = never> = {
    equals?: number | IntFieldRefInput<$PrismaModel>
    in?: number[] | ListIntFieldRefInput<$PrismaModel>
    notIn?: number[] | ListIntFieldRefInput<$PrismaModel>
    lt?: number | IntFieldRefInput<$PrismaModel>
    lte?: number | IntFieldRefInput<$PrismaModel>
    gt?: number | IntFieldRefInput<$PrismaModel>
    gte?: number | IntFieldRefInput<$PrismaModel>
    not?: NestedIntWithAggregatesFilter<$PrismaModel> | number
    _count?: NestedIntFilter<$PrismaModel>
    _avg?: NestedFloatFilter<$PrismaModel>
    _sum?: NestedIntFilter<$PrismaModel>
    _min?: NestedIntFilter<$PrismaModel>
    _max?: NestedIntFilter<$PrismaModel>
  }

  export type NestedFloatFilter<$PrismaModel = never> = {
    equals?: number | FloatFieldRefInput<$PrismaModel>
    in?: number[] | ListFloatFieldRefInput<$PrismaModel>
    notIn?: number[] | ListFloatFieldRefInput<$PrismaModel>
    lt?: number | FloatFieldRefInput<$PrismaModel>
    lte?: number | FloatFieldRefInput<$PrismaModel>
    gt?: number | FloatFieldRefInput<$PrismaModel>
    gte?: number | FloatFieldRefInput<$PrismaModel>
    not?: NestedFloatFilter<$PrismaModel> | number
  }

  export type NestedStringNullableWithAggregatesFilter<$PrismaModel = never> = {
    equals?: string | StringFieldRefInput<$PrismaModel> | null
    in?: string[] | ListStringFieldRefInput<$PrismaModel> | null
    notIn?: string[] | ListStringFieldRefInput<$PrismaModel> | null
    lt?: string | StringFieldRefInput<$PrismaModel>
    lte?: string | StringFieldRefInput<$PrismaModel>
    gt?: string | StringFieldRefInput<$PrismaModel>
    gte?: string | StringFieldRefInput<$PrismaModel>
    contains?: string | StringFieldRefInput<$PrismaModel>
    startsWith?: string | StringFieldRefInput<$PrismaModel>
    endsWith?: string | StringFieldRefInput<$PrismaModel>
    not?: NestedStringNullableWithAggregatesFilter<$PrismaModel> | string | null
    _count?: NestedIntNullableFilter<$PrismaModel>
    _min?: NestedStringNullableFilter<$PrismaModel>
    _max?: NestedStringNullableFilter<$PrismaModel>
  }

  export type NestedIntNullableFilter<$PrismaModel = never> = {
    equals?: number | IntFieldRefInput<$PrismaModel> | null
    in?: number[] | ListIntFieldRefInput<$PrismaModel> | null
    notIn?: number[] | ListIntFieldRefInput<$PrismaModel> | null
    lt?: number | IntFieldRefInput<$PrismaModel>
    lte?: number | IntFieldRefInput<$PrismaModel>
    gt?: number | IntFieldRefInput<$PrismaModel>
    gte?: number | IntFieldRefInput<$PrismaModel>
    not?: NestedIntNullableFilter<$PrismaModel> | number | null
  }

  export type NestedBoolFilter<$PrismaModel = never> = {
    equals?: boolean | BooleanFieldRefInput<$PrismaModel>
    not?: NestedBoolFilter<$PrismaModel> | boolean
  }

  export type NestedDateTimeNullableFilter<$PrismaModel = never> = {
    equals?: Date | string | DateTimeFieldRefInput<$PrismaModel> | null
    in?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel> | null
    notIn?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel> | null
    lt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    lte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    not?: NestedDateTimeNullableFilter<$PrismaModel> | Date | string | null
  }

  export type NestedBoolWithAggregatesFilter<$PrismaModel = never> = {
    equals?: boolean | BooleanFieldRefInput<$PrismaModel>
    not?: NestedBoolWithAggregatesFilter<$PrismaModel> | boolean
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedBoolFilter<$PrismaModel>
    _max?: NestedBoolFilter<$PrismaModel>
  }

  export type NestedDateTimeNullableWithAggregatesFilter<$PrismaModel = never> = {
    equals?: Date | string | DateTimeFieldRefInput<$PrismaModel> | null
    in?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel> | null
    notIn?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel> | null
    lt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    lte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    not?: NestedDateTimeNullableWithAggregatesFilter<$PrismaModel> | Date | string | null
    _count?: NestedIntNullableFilter<$PrismaModel>
    _min?: NestedDateTimeNullableFilter<$PrismaModel>
    _max?: NestedDateTimeNullableFilter<$PrismaModel>
  }

  export type NestedEnumNegotiationStatusFilter<$PrismaModel = never> = {
    equals?: $Enums.NegotiationStatus | EnumNegotiationStatusFieldRefInput<$PrismaModel>
    in?: $Enums.NegotiationStatus[] | ListEnumNegotiationStatusFieldRefInput<$PrismaModel>
    notIn?: $Enums.NegotiationStatus[] | ListEnumNegotiationStatusFieldRefInput<$PrismaModel>
    not?: NestedEnumNegotiationStatusFilter<$PrismaModel> | $Enums.NegotiationStatus
  }

  export type NestedEnumNegotiationStatusWithAggregatesFilter<$PrismaModel = never> = {
    equals?: $Enums.NegotiationStatus | EnumNegotiationStatusFieldRefInput<$PrismaModel>
    in?: $Enums.NegotiationStatus[] | ListEnumNegotiationStatusFieldRefInput<$PrismaModel>
    notIn?: $Enums.NegotiationStatus[] | ListEnumNegotiationStatusFieldRefInput<$PrismaModel>
    not?: NestedEnumNegotiationStatusWithAggregatesFilter<$PrismaModel> | $Enums.NegotiationStatus
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedEnumNegotiationStatusFilter<$PrismaModel>
    _max?: NestedEnumNegotiationStatusFilter<$PrismaModel>
  }

  export type NestedEnumMessageTypeFilter<$PrismaModel = never> = {
    equals?: $Enums.MessageType | EnumMessageTypeFieldRefInput<$PrismaModel>
    in?: $Enums.MessageType[] | ListEnumMessageTypeFieldRefInput<$PrismaModel>
    notIn?: $Enums.MessageType[] | ListEnumMessageTypeFieldRefInput<$PrismaModel>
    not?: NestedEnumMessageTypeFilter<$PrismaModel> | $Enums.MessageType
  }

  export type NestedEnumMessageTypeWithAggregatesFilter<$PrismaModel = never> = {
    equals?: $Enums.MessageType | EnumMessageTypeFieldRefInput<$PrismaModel>
    in?: $Enums.MessageType[] | ListEnumMessageTypeFieldRefInput<$PrismaModel>
    notIn?: $Enums.MessageType[] | ListEnumMessageTypeFieldRefInput<$PrismaModel>
    not?: NestedEnumMessageTypeWithAggregatesFilter<$PrismaModel> | $Enums.MessageType
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedEnumMessageTypeFilter<$PrismaModel>
    _max?: NestedEnumMessageTypeFilter<$PrismaModel>
  }

  export type NestedEnumCouponStatusFilter<$PrismaModel = never> = {
    equals?: $Enums.CouponStatus | EnumCouponStatusFieldRefInput<$PrismaModel>
    in?: $Enums.CouponStatus[] | ListEnumCouponStatusFieldRefInput<$PrismaModel>
    notIn?: $Enums.CouponStatus[] | ListEnumCouponStatusFieldRefInput<$PrismaModel>
    not?: NestedEnumCouponStatusFilter<$PrismaModel> | $Enums.CouponStatus
  }

  export type NestedEnumCouponStatusWithAggregatesFilter<$PrismaModel = never> = {
    equals?: $Enums.CouponStatus | EnumCouponStatusFieldRefInput<$PrismaModel>
    in?: $Enums.CouponStatus[] | ListEnumCouponStatusFieldRefInput<$PrismaModel>
    notIn?: $Enums.CouponStatus[] | ListEnumCouponStatusFieldRefInput<$PrismaModel>
    not?: NestedEnumCouponStatusWithAggregatesFilter<$PrismaModel> | $Enums.CouponStatus
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedEnumCouponStatusFilter<$PrismaModel>
    _max?: NestedEnumCouponStatusFilter<$PrismaModel>
  }

  export type NestedEnumOrderStatusFilter<$PrismaModel = never> = {
    equals?: $Enums.OrderStatus | EnumOrderStatusFieldRefInput<$PrismaModel>
    in?: $Enums.OrderStatus[] | ListEnumOrderStatusFieldRefInput<$PrismaModel>
    notIn?: $Enums.OrderStatus[] | ListEnumOrderStatusFieldRefInput<$PrismaModel>
    not?: NestedEnumOrderStatusFilter<$PrismaModel> | $Enums.OrderStatus
  }

  export type NestedEnumOrderStatusWithAggregatesFilter<$PrismaModel = never> = {
    equals?: $Enums.OrderStatus | EnumOrderStatusFieldRefInput<$PrismaModel>
    in?: $Enums.OrderStatus[] | ListEnumOrderStatusFieldRefInput<$PrismaModel>
    notIn?: $Enums.OrderStatus[] | ListEnumOrderStatusFieldRefInput<$PrismaModel>
    not?: NestedEnumOrderStatusWithAggregatesFilter<$PrismaModel> | $Enums.OrderStatus
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedEnumOrderStatusFilter<$PrismaModel>
    _max?: NestedEnumOrderStatusFilter<$PrismaModel>
  }

  export type NestedEnumEscrowStatusFilter<$PrismaModel = never> = {
    equals?: $Enums.EscrowStatus | EnumEscrowStatusFieldRefInput<$PrismaModel>
    in?: $Enums.EscrowStatus[] | ListEnumEscrowStatusFieldRefInput<$PrismaModel>
    notIn?: $Enums.EscrowStatus[] | ListEnumEscrowStatusFieldRefInput<$PrismaModel>
    not?: NestedEnumEscrowStatusFilter<$PrismaModel> | $Enums.EscrowStatus
  }

  export type NestedEnumEscrowStatusWithAggregatesFilter<$PrismaModel = never> = {
    equals?: $Enums.EscrowStatus | EnumEscrowStatusFieldRefInput<$PrismaModel>
    in?: $Enums.EscrowStatus[] | ListEnumEscrowStatusFieldRefInput<$PrismaModel>
    notIn?: $Enums.EscrowStatus[] | ListEnumEscrowStatusFieldRefInput<$PrismaModel>
    not?: NestedEnumEscrowStatusWithAggregatesFilter<$PrismaModel> | $Enums.EscrowStatus
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedEnumEscrowStatusFilter<$PrismaModel>
    _max?: NestedEnumEscrowStatusFilter<$PrismaModel>
  }

  export type CartItemCreateWithoutCartInput = {
    id?: string
    announceId: string
    quantity?: number
    unitPrice: number
    createdAt?: Date | string
    updatedAt?: Date | string
    coupon?: NegotiationCouponCreateNestedOneWithoutCartItemsInput
  }

  export type CartItemUncheckedCreateWithoutCartInput = {
    id?: string
    announceId: string
    quantity?: number
    unitPrice: number
    couponId?: string | null
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type CartItemCreateOrConnectWithoutCartInput = {
    where: CartItemWhereUniqueInput
    create: XOR<CartItemCreateWithoutCartInput, CartItemUncheckedCreateWithoutCartInput>
  }

  export type CartItemCreateManyCartInputEnvelope = {
    data: CartItemCreateManyCartInput | CartItemCreateManyCartInput[]
    skipDuplicates?: boolean
  }

  export type CartItemUpsertWithWhereUniqueWithoutCartInput = {
    where: CartItemWhereUniqueInput
    update: XOR<CartItemUpdateWithoutCartInput, CartItemUncheckedUpdateWithoutCartInput>
    create: XOR<CartItemCreateWithoutCartInput, CartItemUncheckedCreateWithoutCartInput>
  }

  export type CartItemUpdateWithWhereUniqueWithoutCartInput = {
    where: CartItemWhereUniqueInput
    data: XOR<CartItemUpdateWithoutCartInput, CartItemUncheckedUpdateWithoutCartInput>
  }

  export type CartItemUpdateManyWithWhereWithoutCartInput = {
    where: CartItemScalarWhereInput
    data: XOR<CartItemUpdateManyMutationInput, CartItemUncheckedUpdateManyWithoutCartInput>
  }

  export type CartItemScalarWhereInput = {
    AND?: CartItemScalarWhereInput | CartItemScalarWhereInput[]
    OR?: CartItemScalarWhereInput[]
    NOT?: CartItemScalarWhereInput | CartItemScalarWhereInput[]
    id?: StringFilter<"CartItem"> | string
    cartId?: StringFilter<"CartItem"> | string
    announceId?: StringFilter<"CartItem"> | string
    quantity?: IntFilter<"CartItem"> | number
    unitPrice?: IntFilter<"CartItem"> | number
    couponId?: StringNullableFilter<"CartItem"> | string | null
    createdAt?: DateTimeFilter<"CartItem"> | Date | string
    updatedAt?: DateTimeFilter<"CartItem"> | Date | string
  }

  export type CartCreateWithoutItemsInput = {
    id?: string
    buyerId: string
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type CartUncheckedCreateWithoutItemsInput = {
    id?: string
    buyerId: string
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type CartCreateOrConnectWithoutItemsInput = {
    where: CartWhereUniqueInput
    create: XOR<CartCreateWithoutItemsInput, CartUncheckedCreateWithoutItemsInput>
  }

  export type NegotiationCouponCreateWithoutCartItemsInput = {
    id?: string
    code: string
    finalPrice: number
    expiresAt: Date | string
    status?: $Enums.CouponStatus
    usedAt?: Date | string | null
    usedInOrderId?: string | null
    updateHistory?: string
    version?: number
    createdAt?: Date | string
    updatedAt?: Date | string
    negotiation: NegotiationCreateNestedOneWithoutCouponInput
    messageCoupons?: MessageCouponCreateNestedManyWithoutCouponInput
  }

  export type NegotiationCouponUncheckedCreateWithoutCartItemsInput = {
    id?: string
    code: string
    negotiationId: string
    finalPrice: number
    expiresAt: Date | string
    status?: $Enums.CouponStatus
    usedAt?: Date | string | null
    usedInOrderId?: string | null
    updateHistory?: string
    version?: number
    createdAt?: Date | string
    updatedAt?: Date | string
    messageCoupons?: MessageCouponUncheckedCreateNestedManyWithoutCouponInput
  }

  export type NegotiationCouponCreateOrConnectWithoutCartItemsInput = {
    where: NegotiationCouponWhereUniqueInput
    create: XOR<NegotiationCouponCreateWithoutCartItemsInput, NegotiationCouponUncheckedCreateWithoutCartItemsInput>
  }

  export type CartUpsertWithoutItemsInput = {
    update: XOR<CartUpdateWithoutItemsInput, CartUncheckedUpdateWithoutItemsInput>
    create: XOR<CartCreateWithoutItemsInput, CartUncheckedCreateWithoutItemsInput>
    where?: CartWhereInput
  }

  export type CartUpdateToOneWithWhereWithoutItemsInput = {
    where?: CartWhereInput
    data: XOR<CartUpdateWithoutItemsInput, CartUncheckedUpdateWithoutItemsInput>
  }

  export type CartUpdateWithoutItemsInput = {
    id?: StringFieldUpdateOperationsInput | string
    buyerId?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type CartUncheckedUpdateWithoutItemsInput = {
    id?: StringFieldUpdateOperationsInput | string
    buyerId?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type NegotiationCouponUpsertWithoutCartItemsInput = {
    update: XOR<NegotiationCouponUpdateWithoutCartItemsInput, NegotiationCouponUncheckedUpdateWithoutCartItemsInput>
    create: XOR<NegotiationCouponCreateWithoutCartItemsInput, NegotiationCouponUncheckedCreateWithoutCartItemsInput>
    where?: NegotiationCouponWhereInput
  }

  export type NegotiationCouponUpdateToOneWithWhereWithoutCartItemsInput = {
    where?: NegotiationCouponWhereInput
    data: XOR<NegotiationCouponUpdateWithoutCartItemsInput, NegotiationCouponUncheckedUpdateWithoutCartItemsInput>
  }

  export type NegotiationCouponUpdateWithoutCartItemsInput = {
    id?: StringFieldUpdateOperationsInput | string
    code?: StringFieldUpdateOperationsInput | string
    finalPrice?: IntFieldUpdateOperationsInput | number
    expiresAt?: DateTimeFieldUpdateOperationsInput | Date | string
    status?: EnumCouponStatusFieldUpdateOperationsInput | $Enums.CouponStatus
    usedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    usedInOrderId?: NullableStringFieldUpdateOperationsInput | string | null
    updateHistory?: StringFieldUpdateOperationsInput | string
    version?: IntFieldUpdateOperationsInput | number
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    negotiation?: NegotiationUpdateOneRequiredWithoutCouponNestedInput
    messageCoupons?: MessageCouponUpdateManyWithoutCouponNestedInput
  }

  export type NegotiationCouponUncheckedUpdateWithoutCartItemsInput = {
    id?: StringFieldUpdateOperationsInput | string
    code?: StringFieldUpdateOperationsInput | string
    negotiationId?: StringFieldUpdateOperationsInput | string
    finalPrice?: IntFieldUpdateOperationsInput | number
    expiresAt?: DateTimeFieldUpdateOperationsInput | Date | string
    status?: EnumCouponStatusFieldUpdateOperationsInput | $Enums.CouponStatus
    usedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    usedInOrderId?: NullableStringFieldUpdateOperationsInput | string | null
    updateHistory?: StringFieldUpdateOperationsInput | string
    version?: IntFieldUpdateOperationsInput | number
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    messageCoupons?: MessageCouponUncheckedUpdateManyWithoutCouponNestedInput
  }

  export type MessageCreateWithoutConversationInput = {
    id?: string
    senderId: string
    content: string
    type?: $Enums.MessageType
    createdAt?: Date | string
    messageCoupon?: MessageCouponCreateNestedOneWithoutMessageInput
    messageNegotiations?: MessageNegotiationCreateNestedManyWithoutMessageInput
  }

  export type MessageUncheckedCreateWithoutConversationInput = {
    id?: string
    senderId: string
    content: string
    type?: $Enums.MessageType
    createdAt?: Date | string
    messageCoupon?: MessageCouponUncheckedCreateNestedOneWithoutMessageInput
    messageNegotiations?: MessageNegotiationUncheckedCreateNestedManyWithoutMessageInput
  }

  export type MessageCreateOrConnectWithoutConversationInput = {
    where: MessageWhereUniqueInput
    create: XOR<MessageCreateWithoutConversationInput, MessageUncheckedCreateWithoutConversationInput>
  }

  export type MessageCreateManyConversationInputEnvelope = {
    data: MessageCreateManyConversationInput | MessageCreateManyConversationInput[]
    skipDuplicates?: boolean
  }

  export type NegotiationCreateWithoutConversationInput = {
    id?: string
    announceId: string
    proposedPrice: number
    status?: $Enums.NegotiationStatus
    createdAt?: Date | string
    updatedAt?: Date | string
    coupon?: NegotiationCouponCreateNestedOneWithoutNegotiationInput
    messageNegotiations?: MessageNegotiationCreateNestedManyWithoutNegotiationInput
  }

  export type NegotiationUncheckedCreateWithoutConversationInput = {
    id?: string
    announceId: string
    proposedPrice: number
    status?: $Enums.NegotiationStatus
    createdAt?: Date | string
    updatedAt?: Date | string
    coupon?: NegotiationCouponUncheckedCreateNestedOneWithoutNegotiationInput
    messageNegotiations?: MessageNegotiationUncheckedCreateNestedManyWithoutNegotiationInput
  }

  export type NegotiationCreateOrConnectWithoutConversationInput = {
    where: NegotiationWhereUniqueInput
    create: XOR<NegotiationCreateWithoutConversationInput, NegotiationUncheckedCreateWithoutConversationInput>
  }

  export type NegotiationCreateManyConversationInputEnvelope = {
    data: NegotiationCreateManyConversationInput | NegotiationCreateManyConversationInput[]
    skipDuplicates?: boolean
  }

  export type MessageUpsertWithWhereUniqueWithoutConversationInput = {
    where: MessageWhereUniqueInput
    update: XOR<MessageUpdateWithoutConversationInput, MessageUncheckedUpdateWithoutConversationInput>
    create: XOR<MessageCreateWithoutConversationInput, MessageUncheckedCreateWithoutConversationInput>
  }

  export type MessageUpdateWithWhereUniqueWithoutConversationInput = {
    where: MessageWhereUniqueInput
    data: XOR<MessageUpdateWithoutConversationInput, MessageUncheckedUpdateWithoutConversationInput>
  }

  export type MessageUpdateManyWithWhereWithoutConversationInput = {
    where: MessageScalarWhereInput
    data: XOR<MessageUpdateManyMutationInput, MessageUncheckedUpdateManyWithoutConversationInput>
  }

  export type MessageScalarWhereInput = {
    AND?: MessageScalarWhereInput | MessageScalarWhereInput[]
    OR?: MessageScalarWhereInput[]
    NOT?: MessageScalarWhereInput | MessageScalarWhereInput[]
    id?: StringFilter<"Message"> | string
    conversationId?: StringFilter<"Message"> | string
    senderId?: StringFilter<"Message"> | string
    content?: StringFilter<"Message"> | string
    type?: EnumMessageTypeFilter<"Message"> | $Enums.MessageType
    createdAt?: DateTimeFilter<"Message"> | Date | string
  }

  export type NegotiationUpsertWithWhereUniqueWithoutConversationInput = {
    where: NegotiationWhereUniqueInput
    update: XOR<NegotiationUpdateWithoutConversationInput, NegotiationUncheckedUpdateWithoutConversationInput>
    create: XOR<NegotiationCreateWithoutConversationInput, NegotiationUncheckedCreateWithoutConversationInput>
  }

  export type NegotiationUpdateWithWhereUniqueWithoutConversationInput = {
    where: NegotiationWhereUniqueInput
    data: XOR<NegotiationUpdateWithoutConversationInput, NegotiationUncheckedUpdateWithoutConversationInput>
  }

  export type NegotiationUpdateManyWithWhereWithoutConversationInput = {
    where: NegotiationScalarWhereInput
    data: XOR<NegotiationUpdateManyMutationInput, NegotiationUncheckedUpdateManyWithoutConversationInput>
  }

  export type NegotiationScalarWhereInput = {
    AND?: NegotiationScalarWhereInput | NegotiationScalarWhereInput[]
    OR?: NegotiationScalarWhereInput[]
    NOT?: NegotiationScalarWhereInput | NegotiationScalarWhereInput[]
    id?: StringFilter<"Negotiation"> | string
    conversationId?: StringFilter<"Negotiation"> | string
    announceId?: StringFilter<"Negotiation"> | string
    proposedPrice?: IntFilter<"Negotiation"> | number
    status?: EnumNegotiationStatusFilter<"Negotiation"> | $Enums.NegotiationStatus
    createdAt?: DateTimeFilter<"Negotiation"> | Date | string
    updatedAt?: DateTimeFilter<"Negotiation"> | Date | string
  }

  export type ConversationCreateWithoutNegotiationsInput = {
    id?: string
    buyerId: string
    sellerId: string
    archivedByBuyer?: boolean
    archivedBySeller?: boolean
    archivedAt?: Date | string | null
    createdAt?: Date | string
    updatedAt?: Date | string
    messages?: MessageCreateNestedManyWithoutConversationInput
  }

  export type ConversationUncheckedCreateWithoutNegotiationsInput = {
    id?: string
    buyerId: string
    sellerId: string
    archivedByBuyer?: boolean
    archivedBySeller?: boolean
    archivedAt?: Date | string | null
    createdAt?: Date | string
    updatedAt?: Date | string
    messages?: MessageUncheckedCreateNestedManyWithoutConversationInput
  }

  export type ConversationCreateOrConnectWithoutNegotiationsInput = {
    where: ConversationWhereUniqueInput
    create: XOR<ConversationCreateWithoutNegotiationsInput, ConversationUncheckedCreateWithoutNegotiationsInput>
  }

  export type NegotiationCouponCreateWithoutNegotiationInput = {
    id?: string
    code: string
    finalPrice: number
    expiresAt: Date | string
    status?: $Enums.CouponStatus
    usedAt?: Date | string | null
    usedInOrderId?: string | null
    updateHistory?: string
    version?: number
    createdAt?: Date | string
    updatedAt?: Date | string
    cartItems?: CartItemCreateNestedManyWithoutCouponInput
    messageCoupons?: MessageCouponCreateNestedManyWithoutCouponInput
  }

  export type NegotiationCouponUncheckedCreateWithoutNegotiationInput = {
    id?: string
    code: string
    finalPrice: number
    expiresAt: Date | string
    status?: $Enums.CouponStatus
    usedAt?: Date | string | null
    usedInOrderId?: string | null
    updateHistory?: string
    version?: number
    createdAt?: Date | string
    updatedAt?: Date | string
    cartItems?: CartItemUncheckedCreateNestedManyWithoutCouponInput
    messageCoupons?: MessageCouponUncheckedCreateNestedManyWithoutCouponInput
  }

  export type NegotiationCouponCreateOrConnectWithoutNegotiationInput = {
    where: NegotiationCouponWhereUniqueInput
    create: XOR<NegotiationCouponCreateWithoutNegotiationInput, NegotiationCouponUncheckedCreateWithoutNegotiationInput>
  }

  export type MessageNegotiationCreateWithoutNegotiationInput = {
    id?: string
    createdAt?: Date | string
    message: MessageCreateNestedOneWithoutMessageNegotiationsInput
  }

  export type MessageNegotiationUncheckedCreateWithoutNegotiationInput = {
    id?: string
    messageId: string
    createdAt?: Date | string
  }

  export type MessageNegotiationCreateOrConnectWithoutNegotiationInput = {
    where: MessageNegotiationWhereUniqueInput
    create: XOR<MessageNegotiationCreateWithoutNegotiationInput, MessageNegotiationUncheckedCreateWithoutNegotiationInput>
  }

  export type MessageNegotiationCreateManyNegotiationInputEnvelope = {
    data: MessageNegotiationCreateManyNegotiationInput | MessageNegotiationCreateManyNegotiationInput[]
    skipDuplicates?: boolean
  }

  export type ConversationUpsertWithoutNegotiationsInput = {
    update: XOR<ConversationUpdateWithoutNegotiationsInput, ConversationUncheckedUpdateWithoutNegotiationsInput>
    create: XOR<ConversationCreateWithoutNegotiationsInput, ConversationUncheckedCreateWithoutNegotiationsInput>
    where?: ConversationWhereInput
  }

  export type ConversationUpdateToOneWithWhereWithoutNegotiationsInput = {
    where?: ConversationWhereInput
    data: XOR<ConversationUpdateWithoutNegotiationsInput, ConversationUncheckedUpdateWithoutNegotiationsInput>
  }

  export type ConversationUpdateWithoutNegotiationsInput = {
    id?: StringFieldUpdateOperationsInput | string
    buyerId?: StringFieldUpdateOperationsInput | string
    sellerId?: StringFieldUpdateOperationsInput | string
    archivedByBuyer?: BoolFieldUpdateOperationsInput | boolean
    archivedBySeller?: BoolFieldUpdateOperationsInput | boolean
    archivedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    messages?: MessageUpdateManyWithoutConversationNestedInput
  }

  export type ConversationUncheckedUpdateWithoutNegotiationsInput = {
    id?: StringFieldUpdateOperationsInput | string
    buyerId?: StringFieldUpdateOperationsInput | string
    sellerId?: StringFieldUpdateOperationsInput | string
    archivedByBuyer?: BoolFieldUpdateOperationsInput | boolean
    archivedBySeller?: BoolFieldUpdateOperationsInput | boolean
    archivedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    messages?: MessageUncheckedUpdateManyWithoutConversationNestedInput
  }

  export type NegotiationCouponUpsertWithoutNegotiationInput = {
    update: XOR<NegotiationCouponUpdateWithoutNegotiationInput, NegotiationCouponUncheckedUpdateWithoutNegotiationInput>
    create: XOR<NegotiationCouponCreateWithoutNegotiationInput, NegotiationCouponUncheckedCreateWithoutNegotiationInput>
    where?: NegotiationCouponWhereInput
  }

  export type NegotiationCouponUpdateToOneWithWhereWithoutNegotiationInput = {
    where?: NegotiationCouponWhereInput
    data: XOR<NegotiationCouponUpdateWithoutNegotiationInput, NegotiationCouponUncheckedUpdateWithoutNegotiationInput>
  }

  export type NegotiationCouponUpdateWithoutNegotiationInput = {
    id?: StringFieldUpdateOperationsInput | string
    code?: StringFieldUpdateOperationsInput | string
    finalPrice?: IntFieldUpdateOperationsInput | number
    expiresAt?: DateTimeFieldUpdateOperationsInput | Date | string
    status?: EnumCouponStatusFieldUpdateOperationsInput | $Enums.CouponStatus
    usedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    usedInOrderId?: NullableStringFieldUpdateOperationsInput | string | null
    updateHistory?: StringFieldUpdateOperationsInput | string
    version?: IntFieldUpdateOperationsInput | number
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    cartItems?: CartItemUpdateManyWithoutCouponNestedInput
    messageCoupons?: MessageCouponUpdateManyWithoutCouponNestedInput
  }

  export type NegotiationCouponUncheckedUpdateWithoutNegotiationInput = {
    id?: StringFieldUpdateOperationsInput | string
    code?: StringFieldUpdateOperationsInput | string
    finalPrice?: IntFieldUpdateOperationsInput | number
    expiresAt?: DateTimeFieldUpdateOperationsInput | Date | string
    status?: EnumCouponStatusFieldUpdateOperationsInput | $Enums.CouponStatus
    usedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    usedInOrderId?: NullableStringFieldUpdateOperationsInput | string | null
    updateHistory?: StringFieldUpdateOperationsInput | string
    version?: IntFieldUpdateOperationsInput | number
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    cartItems?: CartItemUncheckedUpdateManyWithoutCouponNestedInput
    messageCoupons?: MessageCouponUncheckedUpdateManyWithoutCouponNestedInput
  }

  export type MessageNegotiationUpsertWithWhereUniqueWithoutNegotiationInput = {
    where: MessageNegotiationWhereUniqueInput
    update: XOR<MessageNegotiationUpdateWithoutNegotiationInput, MessageNegotiationUncheckedUpdateWithoutNegotiationInput>
    create: XOR<MessageNegotiationCreateWithoutNegotiationInput, MessageNegotiationUncheckedCreateWithoutNegotiationInput>
  }

  export type MessageNegotiationUpdateWithWhereUniqueWithoutNegotiationInput = {
    where: MessageNegotiationWhereUniqueInput
    data: XOR<MessageNegotiationUpdateWithoutNegotiationInput, MessageNegotiationUncheckedUpdateWithoutNegotiationInput>
  }

  export type MessageNegotiationUpdateManyWithWhereWithoutNegotiationInput = {
    where: MessageNegotiationScalarWhereInput
    data: XOR<MessageNegotiationUpdateManyMutationInput, MessageNegotiationUncheckedUpdateManyWithoutNegotiationInput>
  }

  export type MessageNegotiationScalarWhereInput = {
    AND?: MessageNegotiationScalarWhereInput | MessageNegotiationScalarWhereInput[]
    OR?: MessageNegotiationScalarWhereInput[]
    NOT?: MessageNegotiationScalarWhereInput | MessageNegotiationScalarWhereInput[]
    id?: StringFilter<"MessageNegotiation"> | string
    messageId?: StringFilter<"MessageNegotiation"> | string
    negotiationId?: StringFilter<"MessageNegotiation"> | string
    createdAt?: DateTimeFilter<"MessageNegotiation"> | Date | string
  }

  export type ConversationCreateWithoutMessagesInput = {
    id?: string
    buyerId: string
    sellerId: string
    archivedByBuyer?: boolean
    archivedBySeller?: boolean
    archivedAt?: Date | string | null
    createdAt?: Date | string
    updatedAt?: Date | string
    negotiations?: NegotiationCreateNestedManyWithoutConversationInput
  }

  export type ConversationUncheckedCreateWithoutMessagesInput = {
    id?: string
    buyerId: string
    sellerId: string
    archivedByBuyer?: boolean
    archivedBySeller?: boolean
    archivedAt?: Date | string | null
    createdAt?: Date | string
    updatedAt?: Date | string
    negotiations?: NegotiationUncheckedCreateNestedManyWithoutConversationInput
  }

  export type ConversationCreateOrConnectWithoutMessagesInput = {
    where: ConversationWhereUniqueInput
    create: XOR<ConversationCreateWithoutMessagesInput, ConversationUncheckedCreateWithoutMessagesInput>
  }

  export type MessageCouponCreateWithoutMessageInput = {
    id?: string
    couponVersion: number
    createdAt?: Date | string
    coupon: NegotiationCouponCreateNestedOneWithoutMessageCouponsInput
  }

  export type MessageCouponUncheckedCreateWithoutMessageInput = {
    id?: string
    couponId: string
    couponVersion: number
    createdAt?: Date | string
  }

  export type MessageCouponCreateOrConnectWithoutMessageInput = {
    where: MessageCouponWhereUniqueInput
    create: XOR<MessageCouponCreateWithoutMessageInput, MessageCouponUncheckedCreateWithoutMessageInput>
  }

  export type MessageNegotiationCreateWithoutMessageInput = {
    id?: string
    createdAt?: Date | string
    negotiation: NegotiationCreateNestedOneWithoutMessageNegotiationsInput
  }

  export type MessageNegotiationUncheckedCreateWithoutMessageInput = {
    id?: string
    negotiationId: string
    createdAt?: Date | string
  }

  export type MessageNegotiationCreateOrConnectWithoutMessageInput = {
    where: MessageNegotiationWhereUniqueInput
    create: XOR<MessageNegotiationCreateWithoutMessageInput, MessageNegotiationUncheckedCreateWithoutMessageInput>
  }

  export type MessageNegotiationCreateManyMessageInputEnvelope = {
    data: MessageNegotiationCreateManyMessageInput | MessageNegotiationCreateManyMessageInput[]
    skipDuplicates?: boolean
  }

  export type ConversationUpsertWithoutMessagesInput = {
    update: XOR<ConversationUpdateWithoutMessagesInput, ConversationUncheckedUpdateWithoutMessagesInput>
    create: XOR<ConversationCreateWithoutMessagesInput, ConversationUncheckedCreateWithoutMessagesInput>
    where?: ConversationWhereInput
  }

  export type ConversationUpdateToOneWithWhereWithoutMessagesInput = {
    where?: ConversationWhereInput
    data: XOR<ConversationUpdateWithoutMessagesInput, ConversationUncheckedUpdateWithoutMessagesInput>
  }

  export type ConversationUpdateWithoutMessagesInput = {
    id?: StringFieldUpdateOperationsInput | string
    buyerId?: StringFieldUpdateOperationsInput | string
    sellerId?: StringFieldUpdateOperationsInput | string
    archivedByBuyer?: BoolFieldUpdateOperationsInput | boolean
    archivedBySeller?: BoolFieldUpdateOperationsInput | boolean
    archivedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    negotiations?: NegotiationUpdateManyWithoutConversationNestedInput
  }

  export type ConversationUncheckedUpdateWithoutMessagesInput = {
    id?: StringFieldUpdateOperationsInput | string
    buyerId?: StringFieldUpdateOperationsInput | string
    sellerId?: StringFieldUpdateOperationsInput | string
    archivedByBuyer?: BoolFieldUpdateOperationsInput | boolean
    archivedBySeller?: BoolFieldUpdateOperationsInput | boolean
    archivedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    negotiations?: NegotiationUncheckedUpdateManyWithoutConversationNestedInput
  }

  export type MessageCouponUpsertWithoutMessageInput = {
    update: XOR<MessageCouponUpdateWithoutMessageInput, MessageCouponUncheckedUpdateWithoutMessageInput>
    create: XOR<MessageCouponCreateWithoutMessageInput, MessageCouponUncheckedCreateWithoutMessageInput>
    where?: MessageCouponWhereInput
  }

  export type MessageCouponUpdateToOneWithWhereWithoutMessageInput = {
    where?: MessageCouponWhereInput
    data: XOR<MessageCouponUpdateWithoutMessageInput, MessageCouponUncheckedUpdateWithoutMessageInput>
  }

  export type MessageCouponUpdateWithoutMessageInput = {
    id?: StringFieldUpdateOperationsInput | string
    couponVersion?: IntFieldUpdateOperationsInput | number
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    coupon?: NegotiationCouponUpdateOneRequiredWithoutMessageCouponsNestedInput
  }

  export type MessageCouponUncheckedUpdateWithoutMessageInput = {
    id?: StringFieldUpdateOperationsInput | string
    couponId?: StringFieldUpdateOperationsInput | string
    couponVersion?: IntFieldUpdateOperationsInput | number
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type MessageNegotiationUpsertWithWhereUniqueWithoutMessageInput = {
    where: MessageNegotiationWhereUniqueInput
    update: XOR<MessageNegotiationUpdateWithoutMessageInput, MessageNegotiationUncheckedUpdateWithoutMessageInput>
    create: XOR<MessageNegotiationCreateWithoutMessageInput, MessageNegotiationUncheckedCreateWithoutMessageInput>
  }

  export type MessageNegotiationUpdateWithWhereUniqueWithoutMessageInput = {
    where: MessageNegotiationWhereUniqueInput
    data: XOR<MessageNegotiationUpdateWithoutMessageInput, MessageNegotiationUncheckedUpdateWithoutMessageInput>
  }

  export type MessageNegotiationUpdateManyWithWhereWithoutMessageInput = {
    where: MessageNegotiationScalarWhereInput
    data: XOR<MessageNegotiationUpdateManyMutationInput, MessageNegotiationUncheckedUpdateManyWithoutMessageInput>
  }

  export type MessageCreateWithoutMessageNegotiationsInput = {
    id?: string
    senderId: string
    content: string
    type?: $Enums.MessageType
    createdAt?: Date | string
    conversation: ConversationCreateNestedOneWithoutMessagesInput
    messageCoupon?: MessageCouponCreateNestedOneWithoutMessageInput
  }

  export type MessageUncheckedCreateWithoutMessageNegotiationsInput = {
    id?: string
    conversationId: string
    senderId: string
    content: string
    type?: $Enums.MessageType
    createdAt?: Date | string
    messageCoupon?: MessageCouponUncheckedCreateNestedOneWithoutMessageInput
  }

  export type MessageCreateOrConnectWithoutMessageNegotiationsInput = {
    where: MessageWhereUniqueInput
    create: XOR<MessageCreateWithoutMessageNegotiationsInput, MessageUncheckedCreateWithoutMessageNegotiationsInput>
  }

  export type NegotiationCreateWithoutMessageNegotiationsInput = {
    id?: string
    announceId: string
    proposedPrice: number
    status?: $Enums.NegotiationStatus
    createdAt?: Date | string
    updatedAt?: Date | string
    conversation: ConversationCreateNestedOneWithoutNegotiationsInput
    coupon?: NegotiationCouponCreateNestedOneWithoutNegotiationInput
  }

  export type NegotiationUncheckedCreateWithoutMessageNegotiationsInput = {
    id?: string
    conversationId: string
    announceId: string
    proposedPrice: number
    status?: $Enums.NegotiationStatus
    createdAt?: Date | string
    updatedAt?: Date | string
    coupon?: NegotiationCouponUncheckedCreateNestedOneWithoutNegotiationInput
  }

  export type NegotiationCreateOrConnectWithoutMessageNegotiationsInput = {
    where: NegotiationWhereUniqueInput
    create: XOR<NegotiationCreateWithoutMessageNegotiationsInput, NegotiationUncheckedCreateWithoutMessageNegotiationsInput>
  }

  export type MessageUpsertWithoutMessageNegotiationsInput = {
    update: XOR<MessageUpdateWithoutMessageNegotiationsInput, MessageUncheckedUpdateWithoutMessageNegotiationsInput>
    create: XOR<MessageCreateWithoutMessageNegotiationsInput, MessageUncheckedCreateWithoutMessageNegotiationsInput>
    where?: MessageWhereInput
  }

  export type MessageUpdateToOneWithWhereWithoutMessageNegotiationsInput = {
    where?: MessageWhereInput
    data: XOR<MessageUpdateWithoutMessageNegotiationsInput, MessageUncheckedUpdateWithoutMessageNegotiationsInput>
  }

  export type MessageUpdateWithoutMessageNegotiationsInput = {
    id?: StringFieldUpdateOperationsInput | string
    senderId?: StringFieldUpdateOperationsInput | string
    content?: StringFieldUpdateOperationsInput | string
    type?: EnumMessageTypeFieldUpdateOperationsInput | $Enums.MessageType
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    conversation?: ConversationUpdateOneRequiredWithoutMessagesNestedInput
    messageCoupon?: MessageCouponUpdateOneWithoutMessageNestedInput
  }

  export type MessageUncheckedUpdateWithoutMessageNegotiationsInput = {
    id?: StringFieldUpdateOperationsInput | string
    conversationId?: StringFieldUpdateOperationsInput | string
    senderId?: StringFieldUpdateOperationsInput | string
    content?: StringFieldUpdateOperationsInput | string
    type?: EnumMessageTypeFieldUpdateOperationsInput | $Enums.MessageType
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    messageCoupon?: MessageCouponUncheckedUpdateOneWithoutMessageNestedInput
  }

  export type NegotiationUpsertWithoutMessageNegotiationsInput = {
    update: XOR<NegotiationUpdateWithoutMessageNegotiationsInput, NegotiationUncheckedUpdateWithoutMessageNegotiationsInput>
    create: XOR<NegotiationCreateWithoutMessageNegotiationsInput, NegotiationUncheckedCreateWithoutMessageNegotiationsInput>
    where?: NegotiationWhereInput
  }

  export type NegotiationUpdateToOneWithWhereWithoutMessageNegotiationsInput = {
    where?: NegotiationWhereInput
    data: XOR<NegotiationUpdateWithoutMessageNegotiationsInput, NegotiationUncheckedUpdateWithoutMessageNegotiationsInput>
  }

  export type NegotiationUpdateWithoutMessageNegotiationsInput = {
    id?: StringFieldUpdateOperationsInput | string
    announceId?: StringFieldUpdateOperationsInput | string
    proposedPrice?: IntFieldUpdateOperationsInput | number
    status?: EnumNegotiationStatusFieldUpdateOperationsInput | $Enums.NegotiationStatus
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    conversation?: ConversationUpdateOneRequiredWithoutNegotiationsNestedInput
    coupon?: NegotiationCouponUpdateOneWithoutNegotiationNestedInput
  }

  export type NegotiationUncheckedUpdateWithoutMessageNegotiationsInput = {
    id?: StringFieldUpdateOperationsInput | string
    conversationId?: StringFieldUpdateOperationsInput | string
    announceId?: StringFieldUpdateOperationsInput | string
    proposedPrice?: IntFieldUpdateOperationsInput | number
    status?: EnumNegotiationStatusFieldUpdateOperationsInput | $Enums.NegotiationStatus
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    coupon?: NegotiationCouponUncheckedUpdateOneWithoutNegotiationNestedInput
  }

  export type MessageCreateWithoutMessageCouponInput = {
    id?: string
    senderId: string
    content: string
    type?: $Enums.MessageType
    createdAt?: Date | string
    conversation: ConversationCreateNestedOneWithoutMessagesInput
    messageNegotiations?: MessageNegotiationCreateNestedManyWithoutMessageInput
  }

  export type MessageUncheckedCreateWithoutMessageCouponInput = {
    id?: string
    conversationId: string
    senderId: string
    content: string
    type?: $Enums.MessageType
    createdAt?: Date | string
    messageNegotiations?: MessageNegotiationUncheckedCreateNestedManyWithoutMessageInput
  }

  export type MessageCreateOrConnectWithoutMessageCouponInput = {
    where: MessageWhereUniqueInput
    create: XOR<MessageCreateWithoutMessageCouponInput, MessageUncheckedCreateWithoutMessageCouponInput>
  }

  export type NegotiationCouponCreateWithoutMessageCouponsInput = {
    id?: string
    code: string
    finalPrice: number
    expiresAt: Date | string
    status?: $Enums.CouponStatus
    usedAt?: Date | string | null
    usedInOrderId?: string | null
    updateHistory?: string
    version?: number
    createdAt?: Date | string
    updatedAt?: Date | string
    negotiation: NegotiationCreateNestedOneWithoutCouponInput
    cartItems?: CartItemCreateNestedManyWithoutCouponInput
  }

  export type NegotiationCouponUncheckedCreateWithoutMessageCouponsInput = {
    id?: string
    code: string
    negotiationId: string
    finalPrice: number
    expiresAt: Date | string
    status?: $Enums.CouponStatus
    usedAt?: Date | string | null
    usedInOrderId?: string | null
    updateHistory?: string
    version?: number
    createdAt?: Date | string
    updatedAt?: Date | string
    cartItems?: CartItemUncheckedCreateNestedManyWithoutCouponInput
  }

  export type NegotiationCouponCreateOrConnectWithoutMessageCouponsInput = {
    where: NegotiationCouponWhereUniqueInput
    create: XOR<NegotiationCouponCreateWithoutMessageCouponsInput, NegotiationCouponUncheckedCreateWithoutMessageCouponsInput>
  }

  export type MessageUpsertWithoutMessageCouponInput = {
    update: XOR<MessageUpdateWithoutMessageCouponInput, MessageUncheckedUpdateWithoutMessageCouponInput>
    create: XOR<MessageCreateWithoutMessageCouponInput, MessageUncheckedCreateWithoutMessageCouponInput>
    where?: MessageWhereInput
  }

  export type MessageUpdateToOneWithWhereWithoutMessageCouponInput = {
    where?: MessageWhereInput
    data: XOR<MessageUpdateWithoutMessageCouponInput, MessageUncheckedUpdateWithoutMessageCouponInput>
  }

  export type MessageUpdateWithoutMessageCouponInput = {
    id?: StringFieldUpdateOperationsInput | string
    senderId?: StringFieldUpdateOperationsInput | string
    content?: StringFieldUpdateOperationsInput | string
    type?: EnumMessageTypeFieldUpdateOperationsInput | $Enums.MessageType
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    conversation?: ConversationUpdateOneRequiredWithoutMessagesNestedInput
    messageNegotiations?: MessageNegotiationUpdateManyWithoutMessageNestedInput
  }

  export type MessageUncheckedUpdateWithoutMessageCouponInput = {
    id?: StringFieldUpdateOperationsInput | string
    conversationId?: StringFieldUpdateOperationsInput | string
    senderId?: StringFieldUpdateOperationsInput | string
    content?: StringFieldUpdateOperationsInput | string
    type?: EnumMessageTypeFieldUpdateOperationsInput | $Enums.MessageType
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    messageNegotiations?: MessageNegotiationUncheckedUpdateManyWithoutMessageNestedInput
  }

  export type NegotiationCouponUpsertWithoutMessageCouponsInput = {
    update: XOR<NegotiationCouponUpdateWithoutMessageCouponsInput, NegotiationCouponUncheckedUpdateWithoutMessageCouponsInput>
    create: XOR<NegotiationCouponCreateWithoutMessageCouponsInput, NegotiationCouponUncheckedCreateWithoutMessageCouponsInput>
    where?: NegotiationCouponWhereInput
  }

  export type NegotiationCouponUpdateToOneWithWhereWithoutMessageCouponsInput = {
    where?: NegotiationCouponWhereInput
    data: XOR<NegotiationCouponUpdateWithoutMessageCouponsInput, NegotiationCouponUncheckedUpdateWithoutMessageCouponsInput>
  }

  export type NegotiationCouponUpdateWithoutMessageCouponsInput = {
    id?: StringFieldUpdateOperationsInput | string
    code?: StringFieldUpdateOperationsInput | string
    finalPrice?: IntFieldUpdateOperationsInput | number
    expiresAt?: DateTimeFieldUpdateOperationsInput | Date | string
    status?: EnumCouponStatusFieldUpdateOperationsInput | $Enums.CouponStatus
    usedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    usedInOrderId?: NullableStringFieldUpdateOperationsInput | string | null
    updateHistory?: StringFieldUpdateOperationsInput | string
    version?: IntFieldUpdateOperationsInput | number
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    negotiation?: NegotiationUpdateOneRequiredWithoutCouponNestedInput
    cartItems?: CartItemUpdateManyWithoutCouponNestedInput
  }

  export type NegotiationCouponUncheckedUpdateWithoutMessageCouponsInput = {
    id?: StringFieldUpdateOperationsInput | string
    code?: StringFieldUpdateOperationsInput | string
    negotiationId?: StringFieldUpdateOperationsInput | string
    finalPrice?: IntFieldUpdateOperationsInput | number
    expiresAt?: DateTimeFieldUpdateOperationsInput | Date | string
    status?: EnumCouponStatusFieldUpdateOperationsInput | $Enums.CouponStatus
    usedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    usedInOrderId?: NullableStringFieldUpdateOperationsInput | string | null
    updateHistory?: StringFieldUpdateOperationsInput | string
    version?: IntFieldUpdateOperationsInput | number
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    cartItems?: CartItemUncheckedUpdateManyWithoutCouponNestedInput
  }

  export type NegotiationCreateWithoutCouponInput = {
    id?: string
    announceId: string
    proposedPrice: number
    status?: $Enums.NegotiationStatus
    createdAt?: Date | string
    updatedAt?: Date | string
    conversation: ConversationCreateNestedOneWithoutNegotiationsInput
    messageNegotiations?: MessageNegotiationCreateNestedManyWithoutNegotiationInput
  }

  export type NegotiationUncheckedCreateWithoutCouponInput = {
    id?: string
    conversationId: string
    announceId: string
    proposedPrice: number
    status?: $Enums.NegotiationStatus
    createdAt?: Date | string
    updatedAt?: Date | string
    messageNegotiations?: MessageNegotiationUncheckedCreateNestedManyWithoutNegotiationInput
  }

  export type NegotiationCreateOrConnectWithoutCouponInput = {
    where: NegotiationWhereUniqueInput
    create: XOR<NegotiationCreateWithoutCouponInput, NegotiationUncheckedCreateWithoutCouponInput>
  }

  export type CartItemCreateWithoutCouponInput = {
    id?: string
    announceId: string
    quantity?: number
    unitPrice: number
    createdAt?: Date | string
    updatedAt?: Date | string
    cart: CartCreateNestedOneWithoutItemsInput
  }

  export type CartItemUncheckedCreateWithoutCouponInput = {
    id?: string
    cartId: string
    announceId: string
    quantity?: number
    unitPrice: number
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type CartItemCreateOrConnectWithoutCouponInput = {
    where: CartItemWhereUniqueInput
    create: XOR<CartItemCreateWithoutCouponInput, CartItemUncheckedCreateWithoutCouponInput>
  }

  export type CartItemCreateManyCouponInputEnvelope = {
    data: CartItemCreateManyCouponInput | CartItemCreateManyCouponInput[]
    skipDuplicates?: boolean
  }

  export type MessageCouponCreateWithoutCouponInput = {
    id?: string
    couponVersion: number
    createdAt?: Date | string
    message: MessageCreateNestedOneWithoutMessageCouponInput
  }

  export type MessageCouponUncheckedCreateWithoutCouponInput = {
    id?: string
    messageId: string
    couponVersion: number
    createdAt?: Date | string
  }

  export type MessageCouponCreateOrConnectWithoutCouponInput = {
    where: MessageCouponWhereUniqueInput
    create: XOR<MessageCouponCreateWithoutCouponInput, MessageCouponUncheckedCreateWithoutCouponInput>
  }

  export type MessageCouponCreateManyCouponInputEnvelope = {
    data: MessageCouponCreateManyCouponInput | MessageCouponCreateManyCouponInput[]
    skipDuplicates?: boolean
  }

  export type NegotiationUpsertWithoutCouponInput = {
    update: XOR<NegotiationUpdateWithoutCouponInput, NegotiationUncheckedUpdateWithoutCouponInput>
    create: XOR<NegotiationCreateWithoutCouponInput, NegotiationUncheckedCreateWithoutCouponInput>
    where?: NegotiationWhereInput
  }

  export type NegotiationUpdateToOneWithWhereWithoutCouponInput = {
    where?: NegotiationWhereInput
    data: XOR<NegotiationUpdateWithoutCouponInput, NegotiationUncheckedUpdateWithoutCouponInput>
  }

  export type NegotiationUpdateWithoutCouponInput = {
    id?: StringFieldUpdateOperationsInput | string
    announceId?: StringFieldUpdateOperationsInput | string
    proposedPrice?: IntFieldUpdateOperationsInput | number
    status?: EnumNegotiationStatusFieldUpdateOperationsInput | $Enums.NegotiationStatus
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    conversation?: ConversationUpdateOneRequiredWithoutNegotiationsNestedInput
    messageNegotiations?: MessageNegotiationUpdateManyWithoutNegotiationNestedInput
  }

  export type NegotiationUncheckedUpdateWithoutCouponInput = {
    id?: StringFieldUpdateOperationsInput | string
    conversationId?: StringFieldUpdateOperationsInput | string
    announceId?: StringFieldUpdateOperationsInput | string
    proposedPrice?: IntFieldUpdateOperationsInput | number
    status?: EnumNegotiationStatusFieldUpdateOperationsInput | $Enums.NegotiationStatus
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    messageNegotiations?: MessageNegotiationUncheckedUpdateManyWithoutNegotiationNestedInput
  }

  export type CartItemUpsertWithWhereUniqueWithoutCouponInput = {
    where: CartItemWhereUniqueInput
    update: XOR<CartItemUpdateWithoutCouponInput, CartItemUncheckedUpdateWithoutCouponInput>
    create: XOR<CartItemCreateWithoutCouponInput, CartItemUncheckedCreateWithoutCouponInput>
  }

  export type CartItemUpdateWithWhereUniqueWithoutCouponInput = {
    where: CartItemWhereUniqueInput
    data: XOR<CartItemUpdateWithoutCouponInput, CartItemUncheckedUpdateWithoutCouponInput>
  }

  export type CartItemUpdateManyWithWhereWithoutCouponInput = {
    where: CartItemScalarWhereInput
    data: XOR<CartItemUpdateManyMutationInput, CartItemUncheckedUpdateManyWithoutCouponInput>
  }

  export type MessageCouponUpsertWithWhereUniqueWithoutCouponInput = {
    where: MessageCouponWhereUniqueInput
    update: XOR<MessageCouponUpdateWithoutCouponInput, MessageCouponUncheckedUpdateWithoutCouponInput>
    create: XOR<MessageCouponCreateWithoutCouponInput, MessageCouponUncheckedCreateWithoutCouponInput>
  }

  export type MessageCouponUpdateWithWhereUniqueWithoutCouponInput = {
    where: MessageCouponWhereUniqueInput
    data: XOR<MessageCouponUpdateWithoutCouponInput, MessageCouponUncheckedUpdateWithoutCouponInput>
  }

  export type MessageCouponUpdateManyWithWhereWithoutCouponInput = {
    where: MessageCouponScalarWhereInput
    data: XOR<MessageCouponUpdateManyMutationInput, MessageCouponUncheckedUpdateManyWithoutCouponInput>
  }

  export type MessageCouponScalarWhereInput = {
    AND?: MessageCouponScalarWhereInput | MessageCouponScalarWhereInput[]
    OR?: MessageCouponScalarWhereInput[]
    NOT?: MessageCouponScalarWhereInput | MessageCouponScalarWhereInput[]
    id?: StringFilter<"MessageCoupon"> | string
    messageId?: StringFilter<"MessageCoupon"> | string
    couponId?: StringFilter<"MessageCoupon"> | string
    couponVersion?: IntFilter<"MessageCoupon"> | number
    createdAt?: DateTimeFilter<"MessageCoupon"> | Date | string
  }

  export type OrderItemCreateWithoutOrderInput = {
    id?: string
    announceId: string
    sellerId: string
    name: string
    quantity: number
    unitPrice: number
    originalUnitPrice: number
    couponId?: string | null
    discountAmount?: number
    metadata?: string
    createdAt?: Date | string
  }

  export type OrderItemUncheckedCreateWithoutOrderInput = {
    id?: string
    announceId: string
    sellerId: string
    name: string
    quantity: number
    unitPrice: number
    originalUnitPrice: number
    couponId?: string | null
    discountAmount?: number
    metadata?: string
    createdAt?: Date | string
  }

  export type OrderItemCreateOrConnectWithoutOrderInput = {
    where: OrderItemWhereUniqueInput
    create: XOR<OrderItemCreateWithoutOrderInput, OrderItemUncheckedCreateWithoutOrderInput>
  }

  export type OrderItemCreateManyOrderInputEnvelope = {
    data: OrderItemCreateManyOrderInput | OrderItemCreateManyOrderInput[]
    skipDuplicates?: boolean
  }

  export type EscrowCreateWithoutOrderInput = {
    id?: string
    buyerId: string
    sellerId: string
    amount: number
    status?: $Enums.EscrowStatus
    shippingId?: string | null
    fundsLockedAt?: Date | string | null
    fundsReleasedAt?: Date | string | null
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type EscrowUncheckedCreateWithoutOrderInput = {
    id?: string
    buyerId: string
    sellerId: string
    amount: number
    status?: $Enums.EscrowStatus
    shippingId?: string | null
    fundsLockedAt?: Date | string | null
    fundsReleasedAt?: Date | string | null
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type EscrowCreateOrConnectWithoutOrderInput = {
    where: EscrowWhereUniqueInput
    create: XOR<EscrowCreateWithoutOrderInput, EscrowUncheckedCreateWithoutOrderInput>
  }

  export type EscrowCreateManyOrderInputEnvelope = {
    data: EscrowCreateManyOrderInput | EscrowCreateManyOrderInput[]
    skipDuplicates?: boolean
  }

  export type OrderItemUpsertWithWhereUniqueWithoutOrderInput = {
    where: OrderItemWhereUniqueInput
    update: XOR<OrderItemUpdateWithoutOrderInput, OrderItemUncheckedUpdateWithoutOrderInput>
    create: XOR<OrderItemCreateWithoutOrderInput, OrderItemUncheckedCreateWithoutOrderInput>
  }

  export type OrderItemUpdateWithWhereUniqueWithoutOrderInput = {
    where: OrderItemWhereUniqueInput
    data: XOR<OrderItemUpdateWithoutOrderInput, OrderItemUncheckedUpdateWithoutOrderInput>
  }

  export type OrderItemUpdateManyWithWhereWithoutOrderInput = {
    where: OrderItemScalarWhereInput
    data: XOR<OrderItemUpdateManyMutationInput, OrderItemUncheckedUpdateManyWithoutOrderInput>
  }

  export type OrderItemScalarWhereInput = {
    AND?: OrderItemScalarWhereInput | OrderItemScalarWhereInput[]
    OR?: OrderItemScalarWhereInput[]
    NOT?: OrderItemScalarWhereInput | OrderItemScalarWhereInput[]
    id?: StringFilter<"OrderItem"> | string
    orderId?: StringFilter<"OrderItem"> | string
    announceId?: StringFilter<"OrderItem"> | string
    sellerId?: StringFilter<"OrderItem"> | string
    name?: StringFilter<"OrderItem"> | string
    quantity?: IntFilter<"OrderItem"> | number
    unitPrice?: IntFilter<"OrderItem"> | number
    originalUnitPrice?: IntFilter<"OrderItem"> | number
    couponId?: StringNullableFilter<"OrderItem"> | string | null
    discountAmount?: IntFilter<"OrderItem"> | number
    metadata?: StringFilter<"OrderItem"> | string
    createdAt?: DateTimeFilter<"OrderItem"> | Date | string
  }

  export type EscrowUpsertWithWhereUniqueWithoutOrderInput = {
    where: EscrowWhereUniqueInput
    update: XOR<EscrowUpdateWithoutOrderInput, EscrowUncheckedUpdateWithoutOrderInput>
    create: XOR<EscrowCreateWithoutOrderInput, EscrowUncheckedCreateWithoutOrderInput>
  }

  export type EscrowUpdateWithWhereUniqueWithoutOrderInput = {
    where: EscrowWhereUniqueInput
    data: XOR<EscrowUpdateWithoutOrderInput, EscrowUncheckedUpdateWithoutOrderInput>
  }

  export type EscrowUpdateManyWithWhereWithoutOrderInput = {
    where: EscrowScalarWhereInput
    data: XOR<EscrowUpdateManyMutationInput, EscrowUncheckedUpdateManyWithoutOrderInput>
  }

  export type EscrowScalarWhereInput = {
    AND?: EscrowScalarWhereInput | EscrowScalarWhereInput[]
    OR?: EscrowScalarWhereInput[]
    NOT?: EscrowScalarWhereInput | EscrowScalarWhereInput[]
    id?: StringFilter<"Escrow"> | string
    orderId?: StringFilter<"Escrow"> | string
    buyerId?: StringFilter<"Escrow"> | string
    sellerId?: StringFilter<"Escrow"> | string
    amount?: IntFilter<"Escrow"> | number
    status?: EnumEscrowStatusFilter<"Escrow"> | $Enums.EscrowStatus
    shippingId?: StringNullableFilter<"Escrow"> | string | null
    fundsLockedAt?: DateTimeNullableFilter<"Escrow"> | Date | string | null
    fundsReleasedAt?: DateTimeNullableFilter<"Escrow"> | Date | string | null
    createdAt?: DateTimeFilter<"Escrow"> | Date | string
    updatedAt?: DateTimeFilter<"Escrow"> | Date | string
  }

  export type OrderCreateWithoutItemsInput = {
    id?: string
    buyerId: string
    totalAmount: number
    status?: $Enums.OrderStatus
    buyerPhone: string
    buyerEmail: string
    relayPointId: string
    createdAt?: Date | string
    updatedAt?: Date | string
    escrows?: EscrowCreateNestedManyWithoutOrderInput
  }

  export type OrderUncheckedCreateWithoutItemsInput = {
    id?: string
    buyerId: string
    totalAmount: number
    status?: $Enums.OrderStatus
    buyerPhone: string
    buyerEmail: string
    relayPointId: string
    createdAt?: Date | string
    updatedAt?: Date | string
    escrows?: EscrowUncheckedCreateNestedManyWithoutOrderInput
  }

  export type OrderCreateOrConnectWithoutItemsInput = {
    where: OrderWhereUniqueInput
    create: XOR<OrderCreateWithoutItemsInput, OrderUncheckedCreateWithoutItemsInput>
  }

  export type OrderUpsertWithoutItemsInput = {
    update: XOR<OrderUpdateWithoutItemsInput, OrderUncheckedUpdateWithoutItemsInput>
    create: XOR<OrderCreateWithoutItemsInput, OrderUncheckedCreateWithoutItemsInput>
    where?: OrderWhereInput
  }

  export type OrderUpdateToOneWithWhereWithoutItemsInput = {
    where?: OrderWhereInput
    data: XOR<OrderUpdateWithoutItemsInput, OrderUncheckedUpdateWithoutItemsInput>
  }

  export type OrderUpdateWithoutItemsInput = {
    id?: StringFieldUpdateOperationsInput | string
    buyerId?: StringFieldUpdateOperationsInput | string
    totalAmount?: IntFieldUpdateOperationsInput | number
    status?: EnumOrderStatusFieldUpdateOperationsInput | $Enums.OrderStatus
    buyerPhone?: StringFieldUpdateOperationsInput | string
    buyerEmail?: StringFieldUpdateOperationsInput | string
    relayPointId?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    escrows?: EscrowUpdateManyWithoutOrderNestedInput
  }

  export type OrderUncheckedUpdateWithoutItemsInput = {
    id?: StringFieldUpdateOperationsInput | string
    buyerId?: StringFieldUpdateOperationsInput | string
    totalAmount?: IntFieldUpdateOperationsInput | number
    status?: EnumOrderStatusFieldUpdateOperationsInput | $Enums.OrderStatus
    buyerPhone?: StringFieldUpdateOperationsInput | string
    buyerEmail?: StringFieldUpdateOperationsInput | string
    relayPointId?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    escrows?: EscrowUncheckedUpdateManyWithoutOrderNestedInput
  }

  export type OrderCreateWithoutEscrowsInput = {
    id?: string
    buyerId: string
    totalAmount: number
    status?: $Enums.OrderStatus
    buyerPhone: string
    buyerEmail: string
    relayPointId: string
    createdAt?: Date | string
    updatedAt?: Date | string
    items?: OrderItemCreateNestedManyWithoutOrderInput
  }

  export type OrderUncheckedCreateWithoutEscrowsInput = {
    id?: string
    buyerId: string
    totalAmount: number
    status?: $Enums.OrderStatus
    buyerPhone: string
    buyerEmail: string
    relayPointId: string
    createdAt?: Date | string
    updatedAt?: Date | string
    items?: OrderItemUncheckedCreateNestedManyWithoutOrderInput
  }

  export type OrderCreateOrConnectWithoutEscrowsInput = {
    where: OrderWhereUniqueInput
    create: XOR<OrderCreateWithoutEscrowsInput, OrderUncheckedCreateWithoutEscrowsInput>
  }

  export type OrderUpsertWithoutEscrowsInput = {
    update: XOR<OrderUpdateWithoutEscrowsInput, OrderUncheckedUpdateWithoutEscrowsInput>
    create: XOR<OrderCreateWithoutEscrowsInput, OrderUncheckedCreateWithoutEscrowsInput>
    where?: OrderWhereInput
  }

  export type OrderUpdateToOneWithWhereWithoutEscrowsInput = {
    where?: OrderWhereInput
    data: XOR<OrderUpdateWithoutEscrowsInput, OrderUncheckedUpdateWithoutEscrowsInput>
  }

  export type OrderUpdateWithoutEscrowsInput = {
    id?: StringFieldUpdateOperationsInput | string
    buyerId?: StringFieldUpdateOperationsInput | string
    totalAmount?: IntFieldUpdateOperationsInput | number
    status?: EnumOrderStatusFieldUpdateOperationsInput | $Enums.OrderStatus
    buyerPhone?: StringFieldUpdateOperationsInput | string
    buyerEmail?: StringFieldUpdateOperationsInput | string
    relayPointId?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    items?: OrderItemUpdateManyWithoutOrderNestedInput
  }

  export type OrderUncheckedUpdateWithoutEscrowsInput = {
    id?: StringFieldUpdateOperationsInput | string
    buyerId?: StringFieldUpdateOperationsInput | string
    totalAmount?: IntFieldUpdateOperationsInput | number
    status?: EnumOrderStatusFieldUpdateOperationsInput | $Enums.OrderStatus
    buyerPhone?: StringFieldUpdateOperationsInput | string
    buyerEmail?: StringFieldUpdateOperationsInput | string
    relayPointId?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    items?: OrderItemUncheckedUpdateManyWithoutOrderNestedInput
  }

  export type CartItemCreateManyCartInput = {
    id?: string
    announceId: string
    quantity?: number
    unitPrice: number
    couponId?: string | null
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type CartItemUpdateWithoutCartInput = {
    id?: StringFieldUpdateOperationsInput | string
    announceId?: StringFieldUpdateOperationsInput | string
    quantity?: IntFieldUpdateOperationsInput | number
    unitPrice?: IntFieldUpdateOperationsInput | number
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    coupon?: NegotiationCouponUpdateOneWithoutCartItemsNestedInput
  }

  export type CartItemUncheckedUpdateWithoutCartInput = {
    id?: StringFieldUpdateOperationsInput | string
    announceId?: StringFieldUpdateOperationsInput | string
    quantity?: IntFieldUpdateOperationsInput | number
    unitPrice?: IntFieldUpdateOperationsInput | number
    couponId?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type CartItemUncheckedUpdateManyWithoutCartInput = {
    id?: StringFieldUpdateOperationsInput | string
    announceId?: StringFieldUpdateOperationsInput | string
    quantity?: IntFieldUpdateOperationsInput | number
    unitPrice?: IntFieldUpdateOperationsInput | number
    couponId?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type MessageCreateManyConversationInput = {
    id?: string
    senderId: string
    content: string
    type?: $Enums.MessageType
    createdAt?: Date | string
  }

  export type NegotiationCreateManyConversationInput = {
    id?: string
    announceId: string
    proposedPrice: number
    status?: $Enums.NegotiationStatus
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type MessageUpdateWithoutConversationInput = {
    id?: StringFieldUpdateOperationsInput | string
    senderId?: StringFieldUpdateOperationsInput | string
    content?: StringFieldUpdateOperationsInput | string
    type?: EnumMessageTypeFieldUpdateOperationsInput | $Enums.MessageType
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    messageCoupon?: MessageCouponUpdateOneWithoutMessageNestedInput
    messageNegotiations?: MessageNegotiationUpdateManyWithoutMessageNestedInput
  }

  export type MessageUncheckedUpdateWithoutConversationInput = {
    id?: StringFieldUpdateOperationsInput | string
    senderId?: StringFieldUpdateOperationsInput | string
    content?: StringFieldUpdateOperationsInput | string
    type?: EnumMessageTypeFieldUpdateOperationsInput | $Enums.MessageType
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    messageCoupon?: MessageCouponUncheckedUpdateOneWithoutMessageNestedInput
    messageNegotiations?: MessageNegotiationUncheckedUpdateManyWithoutMessageNestedInput
  }

  export type MessageUncheckedUpdateManyWithoutConversationInput = {
    id?: StringFieldUpdateOperationsInput | string
    senderId?: StringFieldUpdateOperationsInput | string
    content?: StringFieldUpdateOperationsInput | string
    type?: EnumMessageTypeFieldUpdateOperationsInput | $Enums.MessageType
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type NegotiationUpdateWithoutConversationInput = {
    id?: StringFieldUpdateOperationsInput | string
    announceId?: StringFieldUpdateOperationsInput | string
    proposedPrice?: IntFieldUpdateOperationsInput | number
    status?: EnumNegotiationStatusFieldUpdateOperationsInput | $Enums.NegotiationStatus
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    coupon?: NegotiationCouponUpdateOneWithoutNegotiationNestedInput
    messageNegotiations?: MessageNegotiationUpdateManyWithoutNegotiationNestedInput
  }

  export type NegotiationUncheckedUpdateWithoutConversationInput = {
    id?: StringFieldUpdateOperationsInput | string
    announceId?: StringFieldUpdateOperationsInput | string
    proposedPrice?: IntFieldUpdateOperationsInput | number
    status?: EnumNegotiationStatusFieldUpdateOperationsInput | $Enums.NegotiationStatus
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    coupon?: NegotiationCouponUncheckedUpdateOneWithoutNegotiationNestedInput
    messageNegotiations?: MessageNegotiationUncheckedUpdateManyWithoutNegotiationNestedInput
  }

  export type NegotiationUncheckedUpdateManyWithoutConversationInput = {
    id?: StringFieldUpdateOperationsInput | string
    announceId?: StringFieldUpdateOperationsInput | string
    proposedPrice?: IntFieldUpdateOperationsInput | number
    status?: EnumNegotiationStatusFieldUpdateOperationsInput | $Enums.NegotiationStatus
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type MessageNegotiationCreateManyNegotiationInput = {
    id?: string
    messageId: string
    createdAt?: Date | string
  }

  export type MessageNegotiationUpdateWithoutNegotiationInput = {
    id?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    message?: MessageUpdateOneRequiredWithoutMessageNegotiationsNestedInput
  }

  export type MessageNegotiationUncheckedUpdateWithoutNegotiationInput = {
    id?: StringFieldUpdateOperationsInput | string
    messageId?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type MessageNegotiationUncheckedUpdateManyWithoutNegotiationInput = {
    id?: StringFieldUpdateOperationsInput | string
    messageId?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type MessageNegotiationCreateManyMessageInput = {
    id?: string
    negotiationId: string
    createdAt?: Date | string
  }

  export type MessageNegotiationUpdateWithoutMessageInput = {
    id?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    negotiation?: NegotiationUpdateOneRequiredWithoutMessageNegotiationsNestedInput
  }

  export type MessageNegotiationUncheckedUpdateWithoutMessageInput = {
    id?: StringFieldUpdateOperationsInput | string
    negotiationId?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type MessageNegotiationUncheckedUpdateManyWithoutMessageInput = {
    id?: StringFieldUpdateOperationsInput | string
    negotiationId?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type CartItemCreateManyCouponInput = {
    id?: string
    cartId: string
    announceId: string
    quantity?: number
    unitPrice: number
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type MessageCouponCreateManyCouponInput = {
    id?: string
    messageId: string
    couponVersion: number
    createdAt?: Date | string
  }

  export type CartItemUpdateWithoutCouponInput = {
    id?: StringFieldUpdateOperationsInput | string
    announceId?: StringFieldUpdateOperationsInput | string
    quantity?: IntFieldUpdateOperationsInput | number
    unitPrice?: IntFieldUpdateOperationsInput | number
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    cart?: CartUpdateOneRequiredWithoutItemsNestedInput
  }

  export type CartItemUncheckedUpdateWithoutCouponInput = {
    id?: StringFieldUpdateOperationsInput | string
    cartId?: StringFieldUpdateOperationsInput | string
    announceId?: StringFieldUpdateOperationsInput | string
    quantity?: IntFieldUpdateOperationsInput | number
    unitPrice?: IntFieldUpdateOperationsInput | number
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type CartItemUncheckedUpdateManyWithoutCouponInput = {
    id?: StringFieldUpdateOperationsInput | string
    cartId?: StringFieldUpdateOperationsInput | string
    announceId?: StringFieldUpdateOperationsInput | string
    quantity?: IntFieldUpdateOperationsInput | number
    unitPrice?: IntFieldUpdateOperationsInput | number
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type MessageCouponUpdateWithoutCouponInput = {
    id?: StringFieldUpdateOperationsInput | string
    couponVersion?: IntFieldUpdateOperationsInput | number
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    message?: MessageUpdateOneRequiredWithoutMessageCouponNestedInput
  }

  export type MessageCouponUncheckedUpdateWithoutCouponInput = {
    id?: StringFieldUpdateOperationsInput | string
    messageId?: StringFieldUpdateOperationsInput | string
    couponVersion?: IntFieldUpdateOperationsInput | number
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type MessageCouponUncheckedUpdateManyWithoutCouponInput = {
    id?: StringFieldUpdateOperationsInput | string
    messageId?: StringFieldUpdateOperationsInput | string
    couponVersion?: IntFieldUpdateOperationsInput | number
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type OrderItemCreateManyOrderInput = {
    id?: string
    announceId: string
    sellerId: string
    name: string
    quantity: number
    unitPrice: number
    originalUnitPrice: number
    couponId?: string | null
    discountAmount?: number
    metadata?: string
    createdAt?: Date | string
  }

  export type EscrowCreateManyOrderInput = {
    id?: string
    buyerId: string
    sellerId: string
    amount: number
    status?: $Enums.EscrowStatus
    shippingId?: string | null
    fundsLockedAt?: Date | string | null
    fundsReleasedAt?: Date | string | null
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type OrderItemUpdateWithoutOrderInput = {
    id?: StringFieldUpdateOperationsInput | string
    announceId?: StringFieldUpdateOperationsInput | string
    sellerId?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    quantity?: IntFieldUpdateOperationsInput | number
    unitPrice?: IntFieldUpdateOperationsInput | number
    originalUnitPrice?: IntFieldUpdateOperationsInput | number
    couponId?: NullableStringFieldUpdateOperationsInput | string | null
    discountAmount?: IntFieldUpdateOperationsInput | number
    metadata?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type OrderItemUncheckedUpdateWithoutOrderInput = {
    id?: StringFieldUpdateOperationsInput | string
    announceId?: StringFieldUpdateOperationsInput | string
    sellerId?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    quantity?: IntFieldUpdateOperationsInput | number
    unitPrice?: IntFieldUpdateOperationsInput | number
    originalUnitPrice?: IntFieldUpdateOperationsInput | number
    couponId?: NullableStringFieldUpdateOperationsInput | string | null
    discountAmount?: IntFieldUpdateOperationsInput | number
    metadata?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type OrderItemUncheckedUpdateManyWithoutOrderInput = {
    id?: StringFieldUpdateOperationsInput | string
    announceId?: StringFieldUpdateOperationsInput | string
    sellerId?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    quantity?: IntFieldUpdateOperationsInput | number
    unitPrice?: IntFieldUpdateOperationsInput | number
    originalUnitPrice?: IntFieldUpdateOperationsInput | number
    couponId?: NullableStringFieldUpdateOperationsInput | string | null
    discountAmount?: IntFieldUpdateOperationsInput | number
    metadata?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type EscrowUpdateWithoutOrderInput = {
    id?: StringFieldUpdateOperationsInput | string
    buyerId?: StringFieldUpdateOperationsInput | string
    sellerId?: StringFieldUpdateOperationsInput | string
    amount?: IntFieldUpdateOperationsInput | number
    status?: EnumEscrowStatusFieldUpdateOperationsInput | $Enums.EscrowStatus
    shippingId?: NullableStringFieldUpdateOperationsInput | string | null
    fundsLockedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    fundsReleasedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type EscrowUncheckedUpdateWithoutOrderInput = {
    id?: StringFieldUpdateOperationsInput | string
    buyerId?: StringFieldUpdateOperationsInput | string
    sellerId?: StringFieldUpdateOperationsInput | string
    amount?: IntFieldUpdateOperationsInput | number
    status?: EnumEscrowStatusFieldUpdateOperationsInput | $Enums.EscrowStatus
    shippingId?: NullableStringFieldUpdateOperationsInput | string | null
    fundsLockedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    fundsReleasedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type EscrowUncheckedUpdateManyWithoutOrderInput = {
    id?: StringFieldUpdateOperationsInput | string
    buyerId?: StringFieldUpdateOperationsInput | string
    sellerId?: StringFieldUpdateOperationsInput | string
    amount?: IntFieldUpdateOperationsInput | number
    status?: EnumEscrowStatusFieldUpdateOperationsInput | $Enums.EscrowStatus
    shippingId?: NullableStringFieldUpdateOperationsInput | string | null
    fundsLockedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    fundsReleasedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }



  /**
   * Batch Payload for updateMany & deleteMany & createMany
   */

  export type BatchPayload = {
    count: number
  }

  /**
   * DMMF
   */
  export const dmmf: runtime.BaseDMMF
}