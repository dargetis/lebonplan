import { Injectable, Logger } from '@nestjs/common';
import { Client } from '@elastic/elasticsearch';

interface AnnouncementDocument {
  id?: string;
  title: string;
  description: string;
  price: number;
  condition: string;
  location: string;
  brand: string;
  createdAt: string;
  category?: {
    id: string;
    name: string;
    parentId?: string | null;
    createdAt: string;
    updatedAt: string;
  } | null;
}

@Injectable()
export class ElasticsearchService {
  private readonly client: Client;
  private readonly logger = new Logger(ElasticsearchService.name);

  constructor() {
    this.client = new Client({
      node: process.env.ELASTICSEARCH_URL || 'http://localhost:9200',
    });
  }

  async indexAnnouncement(announcement: AnnouncementDocument) {
    try {
      await this.client.index({
        index: 'announcements',
        id: announcement.id,
        document: {
          title: announcement.title,
          description: announcement.description,
          price: announcement.price,
          location: announcement.location,
          condition: announcement.condition,
          brand: announcement.brand,
          createdAt: announcement.createdAt,
          category: announcement.category
            ? {
                id: announcement.category.id,
                name: announcement.category.name,
                parentId: announcement.category.parentId,
                createdAt: announcement.category.createdAt,
                updatedAt: announcement.category.updatedAt,
              }
            : null,
        },
      });
      this.logger.log(`Annonce indexée avec succès: ${announcement.id}`);
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      this.logger.error(
        `Erreur lors de l'indexation de l'annonce ${announcement.id}: ${errorMessage}`,
      );
    }
  }

  async removeAnnouncement(id: string) {
    try {
      await this.client.delete({
        index: 'announcements',
        id,
      });
      this.logger.log(`Annonce supprimée avec succès: ${id}`);
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      this.logger.error(
        `Erreur lors de la suppression de l'annonce ${id}: ${errorMessage}`,
      );
      throw error;
    }
  }

  async updateAnnouncement(id: string, payload: Partial<AnnouncementDocument>) {
    try {
      await this.client.update({
        index: 'announcements',
        id,
        doc: payload,
      });
      this.logger.log(`Annonce mise à jour avec succès: ${id}`);
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      this.logger.error(
        `Erreur lors de la mise à jour de l'annonce ${id}: ${errorMessage}`,
      );
      throw error;
    }
  }

  async searchAnnouncements(query: string, page = 1, limit = 10) {
    try {
      const { hits } = await this.client.search<AnnouncementDocument>({
        index: 'announcements',
        from: (page - 1) * limit,
        size: limit,
        query: {
          multi_match: {
            query,
            fields: [
              'title^4',
              'description^2',
              'brand',
              'location',
              'category.name',
            ],
            fuzziness: 'AUTO',
          },
        },
      });

      const results = hits.hits
        .filter((hit) => hit._source)
        .map((hit) => ({
          id: hit._id,
          ...(hit._source as AnnouncementDocument),
        }));

      const total =
        typeof hits.total === 'number' ? hits.total : hits.total?.value || 0;

      return {
        results,
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      };
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      this.logger.error(
        `Erreur lors de la recherche Elasticsearch : ${errorMessage}`,
      );
      throw error;
    }
  }
}
