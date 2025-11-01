export class GetMySalesQuery {
    constructor(
        public readonly sellerId: string,
        public readonly statuses?: string[],
        public readonly limit: number = 20,
        public readonly offset: number = 0
    ) { }
}