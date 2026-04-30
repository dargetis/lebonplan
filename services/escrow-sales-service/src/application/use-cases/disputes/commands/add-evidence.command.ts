export interface DisputeEvidenceUploadFile {
    originalname: string;
    mimetype: string;
    buffer: Buffer;
}

export class AddDisputeEvidenceCommand {
    constructor(
        public readonly disputeId: string,
        public readonly actorId: string,
        public readonly actorRole: 'buyer' | 'seller' | 'admin',
        public readonly file: DisputeEvidenceUploadFile,
        public readonly label?: string
    ) { }
}
