export class DomainError extends Error {
    constructor(message: string) {
        super(message);
        this.name = 'DomainError';

        // Ensures proper prototype chain for instanceof checks
        Object.setPrototypeOf(this, DomainError.prototype);
    }
}

export class BusinessRuleViolationError extends DomainError {
    constructor(message: string) {
        super(message);
        this.name = 'BusinessRuleViolationError';

        Object.setPrototypeOf(this, BusinessRuleViolationError.prototype);
    }
}

export class InvalidQuantityError extends DomainError {
    constructor(quantity: number) {
        super(`Invalid quantity: ${quantity}. Quantity must be between -98 and 99.`);
        this.name = 'InvalidQuantityError';

        Object.setPrototypeOf(this, InvalidQuantityError.prototype);
    }
}

export class InvalidPriceError extends DomainError {
    constructor(price: number) {
        super(`Invalid price: ${price}. Price must be positive and not exceed maximum allowed.`);
        this.name = 'InvalidPriceError';

        Object.setPrototypeOf(this, InvalidPriceError.prototype);
    }
}

export class CartLimitExceededError extends DomainError {
    constructor() {
        super('Cannot add more items. Cart limit exceeded (maximum 10 different items).');
        this.name = 'CartLimitExceededError';

        Object.setPrototypeOf(this, CartLimitExceededError.prototype);
    }
}

export class ItemNotFoundError extends DomainError {
    constructor(announceId: string) {
        super(`Item with announce ID ${announceId} not found in cart.`);
        this.name = 'ItemNotFoundError';

        Object.setPrototypeOf(this, ItemNotFoundError.prototype);
    }
}

export class SelfPurchaseError extends DomainError {
    constructor() {
        super('Cannot add own announce to cart. Buyers cannot purchase their own items.');
        this.name = 'SelfPurchaseError';

        Object.setPrototypeOf(this, SelfPurchaseError.prototype);
    }
}

export class CommandValidationError extends DomainError {
    constructor(message: string) {
        super(message);
        this.name = 'CommandValidationError';

        Object.setPrototypeOf(this, CommandValidationError.prototype);
    }
}

export class QueryValidationError extends DomainError {
    constructor(message: string) {
        super(message);
        this.name = 'QueryValidationError';

        Object.setPrototypeOf(this, QueryValidationError.prototype);
    }
}