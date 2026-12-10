import { Collection, Db, Filter, FindOptions, ObjectId, UpdateFilter, WithId } from 'mongodb';
import { RequestDocument } from '../models/request.js';
import { PaginationQuery, RequestListItem, Attachment, RequestStatus, StatusTransition } from '@escoramento/contracts';

export class RequestRepository {
  private collection: Collection<RequestDocument>;

  constructor(db: Db) {
    this.collection = db.collection<RequestDocument>('requests');
  }

  async createIndexes(): Promise<void> {
    await this.collection.createIndex({ requestId: 1 }, { unique: true });
    await this.collection.createIndex({ consultationTokenHash: 1 }, { unique: true });
    await this.collection.createIndex({ protocol: 1 }, { unique: true });
    await this.collection.createIndex({ status: 1, createdAt: -1 });
  }

  async insert(doc: RequestDocument): Promise<RequestDocument> {
    const result = await this.collection.insertOne(doc);
    return { ...doc, _id: result.insertedId };
  }

  async findByRequestId(requestId: string): Promise<WithId<RequestDocument> | null> {
    return this.collection.findOne({ requestId });
  }

  async findByProtocol(protocol: string): Promise<WithId<RequestDocument> | null> {
    return this.collection.findOne({ protocol });
  }

  async findByRequestIdAndTokenHash(requestId: string, tokenHash: string): Promise<WithId<RequestDocument> | null> {
    return this.collection.findOne({ requestId, consultationTokenHash: tokenHash });
  }

  async findById(id: string): Promise<WithId<RequestDocument> | null> {
    return this.collection.findOne({ _id: new ObjectId(id) });
  }

  async backfillProtocols(): Promise<number> {
    const docs = await this.collection.find({ protocol: { $exists: false } }).toArray();
    let filled = 0;
    for (const doc of docs) {
      const protocol = generateProtocol();
      // Ensure uniqueness
      const existing = await this.collection.findOne({ protocol });
      if (existing) continue;
      await this.collection.updateOne(
        { _id: doc._id },
        { $set: { protocol } },
      );
      filled++;
    }
    return filled;
  }

  async findPaginated(
    query: PaginationQuery
  ): Promise<{ items: RequestListItem[]; total: number }> {
    const filter: Filter<RequestDocument> = {};
    if (query.status) {
      filter.status = query.status;
    }

    const skip = (query.page - 1) * query.limit;
    const sort: FindOptions<RequestDocument>['sort'] = { createdAt: -1 };

    const [items, total] = await Promise.all([
      this.collection
        .find(filter, {
          projection: {
            _id: 0,
            requestId: 1,
            protocol: 1,
            status: 1,
            'customer.name': 1,
            'customer.email': 1,
            createdAt: 1,
            updatedAt: 1,
            attachments: 1,
          },
        })
        .sort(sort)
        .skip(skip)
        .limit(query.limit)
        .toArray(),
      this.collection.countDocuments(filter),
    ]);

    const listItems: RequestListItem[] = items.map(doc => ({
      requestId: doc.requestId,
      protocol: doc.protocol,
      status: doc.status,
      customerName: doc.customer.name,
      customerEmail: doc.customer.email,
      createdAt: doc.createdAt.toISOString(),
      updatedAt: doc.updatedAt.toISOString(),
      attachmentCount: doc.attachments.length,
    }));

    return { items: listItems, total };
  }

  async updateFields(
    requestId: string,
    updates: Partial<Pick<RequestDocument, 'customer' | 'description'>>
  ): Promise<WithId<RequestDocument> | null> {
    const updateFilter: UpdateFilter<RequestDocument> = {
      $set: {
        ...updates,
        updatedAt: new Date(),
      },
    };
    return this.collection.findOneAndUpdate(
      { requestId },
      updateFilter,
      { returnDocument: 'after' }
    );
  }

  async updateStatus(
    requestId: string,
    newStatus: RequestStatus,
    transition: StatusTransition
  ): Promise<WithId<RequestDocument> | null> {
    const updateFilter: UpdateFilter<RequestDocument> = {
      $set: { status: newStatus, updatedAt: new Date() },
      $push: { statusHistory: { ...transition, at: new Date().toISOString() } },
    };
    return this.collection.findOneAndUpdate(
      { requestId, status: transition.from },
      updateFilter,
      { returnDocument: 'after' }
    );
  }

  async addAttachment(requestId: string, attachment: Attachment): Promise<WithId<RequestDocument> | null> {
    return this.collection.findOneAndUpdate(
      { requestId },
      {
        $push: { attachments: attachment },
        $set: { updatedAt: new Date() },
      },
      { returnDocument: 'after' }
    );
  }

  async removeAttachment(requestId: string, fileId: string): Promise<WithId<RequestDocument> | null> {
    return this.collection.findOneAndUpdate(
      { requestId },
      {
        $pull: { attachments: { fileId } },
        $set: { updatedAt: new Date() },
      },
      { returnDocument: 'after' }
    );
  }

  async countAttachments(requestId: string): Promise<number> {
    const doc = await this.collection.findOne(
      { requestId },
      { projection: { attachments: 1 } }
    );
    return doc?.attachments.length ?? 0;
  }

  async getStats(): Promise<Record<RequestStatus, number> & { total: number }> {
    const statuses: RequestStatus[] = ['PENDING', 'UNDER_REVIEW', 'APPROVED', 'CANCELLED'];
    const counts = await Promise.all(
      statuses.map(status => this.collection.countDocuments({ status }))
    );
    const total = await this.collection.countDocuments({});
    return {
      total,
      PENDING: counts[0]!,
      UNDER_REVIEW: counts[1]!,
      APPROVED: counts[2]!,
      CANCELLED: counts[3]!,
    };
  }
}

function generateProtocol(): string {
  const year = new Date().getFullYear();
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let suffix = '';
  for (let i = 0; i < 6; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `ESC-${year}-${suffix}`;
}

export { generateProtocol };
