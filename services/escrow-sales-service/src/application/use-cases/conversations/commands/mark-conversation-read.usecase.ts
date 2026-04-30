import { Inject, Injectable } from '@nestjs/common';
import { LoggerService } from '@lebonplan/shared-logging';

import { CONVERSATION_REPOSITORY } from '../../../common/injection-tokens';
import { Result } from '../../../common/result';
import { ConversationRepository } from '../../../ports/conversation.repository';
import { MarkConversationReadCommand } from './mark-conversation-read.command';

export interface MarkConversationReadResponse {
    conversationId: string;
    readAt: Date;
    unreadCount: number;
    message: string;
}

@Injectable()
export class MarkConversationReadUseCase {
    constructor(
        @Inject(CONVERSATION_REPOSITORY) private readonly conversationRepository: ConversationRepository,
        private readonly logger: LoggerService
    ) {}

    async execute(command: MarkConversationReadCommand): Promise<Result<MarkConversationReadResponse>> {
        const startTime = Date.now();

        this.logger.logUseCaseStart('MarkConversationReadUseCase', {
            conversationId: command.conversationId,
            userId: command.userId
        });

        try {
            const conversation = await this.conversationRepository.findById(command.conversationId);

            if (!conversation) {
                return Result.failure('Conversation not found');
            }

            if (!conversation.isParticipant(command.userId)) {
                return Result.failure('Not authorized to mark this conversation as read');
            }

            await this.conversationRepository.markAsRead(
                command.conversationId,
                command.userId,
                command.readAt
            );

            const duration = Date.now() - startTime;
            this.logger.logUseCaseEnd('MarkConversationReadUseCase', true, duration, {
                conversationId: command.conversationId,
                userId: command.userId
            });

            return Result.success({
                conversationId: command.conversationId,
                readAt: command.readAt,
                unreadCount: 0,
                message: 'Conversation marked as read'
            });
        } catch (error) {
            const duration = Date.now() - startTime;
            this.logger.logUseCaseEnd('MarkConversationReadUseCase', false, duration);
            this.logger.error('Unexpected error in MarkConversationReadUseCase', error as Error, {
                conversationId: command.conversationId,
                userId: command.userId
            });

            return Result.failure('An unexpected error occurred while marking conversation as read');
        }
    }
}
