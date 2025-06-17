export class GetMyOrdersQuery {
    constructor(
        public readonly buyerId: string,
        public readonly limit: number = 20,
        public readonly offset: number = 0
    ) { }
}