import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  ALLOWED_VISITOR_SOURCES,
  Visitor,
  VisitorDocument,
  VisitorSource,
} from './common/schemas/visitor.schema';

export interface HealthResponse {
  status: string;
  message: string;
  source: VisitorSource | null;
  visitCount: number | null;
}

@Injectable()
export class AppService {
  private readonly logger = new Logger(AppService.name);

  constructor(
    @InjectModel(Visitor.name)
    private readonly visitorModel: Model<VisitorDocument>,
  ) {}

  private normalizeAllowedSource(source?: string): VisitorSource | null {
    if (!source || typeof source !== 'string') return null;
    const normalized = source.trim().replace(/\/+$/, '').toLowerCase();
    return (ALLOWED_VISITOR_SOURCES as readonly string[]).includes(normalized)
      ? (normalized as VisitorSource)
      : null;
  }

  async getHealth(source?: string): Promise<HealthResponse> {
    const validSource = this.normalizeAllowedSource(source);
    let visitCount: number | null = null;

    if (validSource) {
      try {
        const updated = await this.visitorModel
          .findOneAndUpdate(
            { source: validSource },
            { $inc: { visitCount: 1 } },
            {
              upsert: true,
              returnDocument: 'after',
            },
          )
          .lean()
          .exec();

        visitCount = updated?.visitCount ?? null;
      } catch (error) {
        this.logger.warn(
          `Failed to increment visitCount for source "${validSource}": ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
      }
    }

    return {
      status: 'ok',
      message: 'Health 100% running!',
      source: validSource,
      visitCount,
    };
  }
}
