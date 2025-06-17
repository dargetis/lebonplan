export class Result<T> {
    private constructor(
        private readonly _isSuccess: boolean,
        private readonly _value?: T,
        private readonly _error?: string
    ) { }

    static success<U>(value: U): Result<U> {
        return new Result<U>(true, value);
    }

    static failure<U>(error: string): Result<U> {
        return new Result<U>(false, undefined, error);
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

    get error(): string {
        if (this._isSuccess) {
            throw new Error('Cannot get error from successful result');
        }
        return this._error!;
    }
}