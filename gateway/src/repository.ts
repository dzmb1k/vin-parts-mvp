import { randomUUID } from 'node:crypto';
import { MongoClient, type Collection } from 'mongodb';
import type { Part, Vehicle } from '../../shared/types.js';

type OrderDocument = {
  status: 'NEW'; customerName: string; phone: string; vin: string;
  vehicle: Vehicle; parts: Part[]; total: number; createdAt: Date;
};
export class MongoRepository {
  private searches?: Collection;
  private orders?: Collection;
  private client?: MongoClient;
  private memorySearches: unknown[] = [];
  private memoryOrders: OrderDocument[] = [];
  mode: 'mongodb' | 'memory' = 'mongodb';

  async connect(): Promise<void> {
    this.client = new MongoClient(process.env.MONGODB_URI ?? 'mongodb://localhost:27017', { serverSelectionTimeoutMS: 2500 });
    try {
      await this.client.connect();
      const db = this.client.db(process.env.MONGODB_DB ?? 'vin_parts');
      this.searches = db.collection('search_history');
      this.orders = db.collection('orders');
      await Promise.all([this.searches.createIndex({ vin: 1, searchedAt: -1 }), this.orders.createIndex({ createdAt: -1 })]);
    } catch (error) {
      await this.client.close().catch(() => undefined);
      if (process.env.ALLOW_MEMORY_STORAGE !== 'true') throw error;
      this.mode = 'memory';
      console.warn('MongoDB unavailable; using ephemeral memory storage for local demo.');
    }
  }
  async saveSearch(vin: string, vehicle: Vehicle, count: number): Promise<void> {
    const record = { vin, vehicleId: vehicle.id, resultCount: count, searchedAt: new Date() };
    if (this.mode === 'memory') this.memorySearches.push(record);
    else await this.searches!.insertOne(record);
  }
  async createOrder(document: OrderDocument): Promise<string> {
    if (this.mode === 'memory') { this.memoryOrders.push(document); return randomUUID(); }
    const result = await this.orders!.insertOne(document);
    return result.insertedId.toString();
  }
}
