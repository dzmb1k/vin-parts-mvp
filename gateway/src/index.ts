import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { buildSchema, graphql } from 'graphql';
import { MongoRepository } from './repository.js';
import { readJson, sendJson, type Part, type Vehicle } from '../../shared/types.js';

const port = Number(process.env.PORT ?? 3000);
const vinUrl = process.env.VIN_SERVICE_URL ?? 'http://localhost:3001';
const catalogUrl = process.env.CATALOG_SERVICE_URL ?? 'http://localhost:3002';
const schema = buildSchema(await readFile(join(process.cwd(), 'schema.graphql'), 'utf8'));
const repository = new MongoRepository();
await repository.connect();

async function serviceJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, { ...init, signal: AbortSignal.timeout(4000) });
  const body = await response.json() as T & { error?: string };
  if (!response.ok) throw new Error(body.error ?? `Service returned ${response.status}`);
  return body;
}
async function decodeVin(vin: string): Promise<{ vehicle: Vehicle; source: string }> {
  return serviceJson(`${vinUrl}/decode/${encodeURIComponent(vin)}`);
}
async function partsFor(vehicleId: string): Promise<Part[]> {
  const result = await serviceJson<{ parts: Part[] }>(`${catalogUrl}/parts?vehicleId=${encodeURIComponent(vehicleId)}`);
  return result.parts;
}
const root = {
  searchByVin: async ({ vin }: { vin: string }) => {
    const normalized = vin.trim().toUpperCase();
    const decoded = await decodeVin(normalized);
    const parts = await partsFor(decoded.vehicle.id);
    await repository.saveSearch(normalized, decoded.vehicle, parts.length);
    return {
      vin: normalized, vehicle: decoded.vehicle, parts,
      dataNotice: decoded.source === 'DEMO'
        ? 'Учебные данные: совместимость и остатки демонстрационные. Перед покупкой сверяйте по каталогу производителя.'
        : 'Совместимость получена от поставщика данных; перед заказом проверьте модификацию автомобиля.'
    };
  },
  createOrder: async ({ vin, customerName, phone, partIds }: { vin: string; customerName: string; phone: string; partIds: string[] }) => {
    if (!customerName.trim()) throw new Error('Укажите имя покупателя.');
    if (!/^\+?[0-9 ()-]{10,18}$/.test(phone.trim())) throw new Error('Проверьте формат телефона.');
    if (!partIds.length) throw new Error('Выберите хотя бы одну деталь.');
    const decoded = await decodeVin(vin.trim().toUpperCase());
    const selected = await serviceJson<{ parts: Part[] }>(`${catalogUrl}/parts/resolve`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ids: partIds })
    });
    const total = selected.parts.reduce((sum, part) => sum + part.price, 0);
    const id = await repository.createOrder({
      status: 'NEW', customerName: customerName.trim(), phone: phone.trim(), vin: decoded.vehicle.vin,
      vehicle: decoded.vehicle, parts: selected.parts, total, createdAt: new Date()
    });
    return { id, status: 'NEW', customerName: customerName.trim(), phone: phone.trim(), vehicle: decoded.vehicle, parts: selected.parts, total };
  }
};

const server = http.createServer(async (req, res) => {
  if (req.method === 'GET' && req.url === '/health') return sendJson(res, 200, { status: 'ok', service: 'gateway', database: repository.mode });
  if (req.method === 'GET' && (req.url === '/' || req.url === '/index.html')) {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    return res.end(await readFile(join(process.cwd(), 'public/index.html')));
  }
  if (req.method === 'POST' && req.url === '/graphql') {
    try {
      const body = await readJson<{ query: string; variables?: Record<string, unknown> }>(req);
      const result = await graphql({ schema, source: body.query, rootValue: root, variableValues: body.variables });
      return sendJson(res, result.errors?.length ? 400 : 200, result);
    } catch (error) { return sendJson(res, 400, { errors: [{ message: error instanceof Error ? error.message : 'Invalid request' }] }); }
  }
  return sendJson(res, 404, { error: 'Not found' });
});
server.listen(port, '0.0.0.0', () => console.log(`GraphQL API Gateway listening on ${port}`));


