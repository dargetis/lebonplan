/**
 * Generic application result.
 * Most existing flows still use string errors through the default generic.
 * The payment propagation flow overrides E with a richer transport object.
 */
export class Result<T, E = string> {
    private constructor(
        private readonly _isSuccess: boolean,
        private readonly _value?: T,
        private readonly _error?: E
    ) { }

    static success<U, F = string>(value: U): Result<U, F> {
        return new Result<U, F>(true, value);
    }

    static failure<U, F = string>(error: F): Result<U, F> {
        return new Result<U, F>(false, undefined, error);
    }

    get isSuccess(): boolean {
        return this._isSuccess;
    }

    get isFailure(): boolean {
        return !this._isSuccess;
    }

    get value(): T {
        if (!this._isSuccess) {
            throw new Error('Cannot get value from failed result');
        }
        return this._value!;
    }

    get error(): E {
        if (this._isSuccess) {
            throw new Error('Cannot get error from successful result');
        }
        return this._error!;
    }
}
