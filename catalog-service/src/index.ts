import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { readJson, sendJson, type Part } from '../../shared/types.js';

type CatalogPart = Part & { fitmentVehicleId: string };
class CatalogRepository {
  private parts: CatalogPart[] = [];
  async load(): Promise<void> {
    this.parts = JSON.parse(await readFile(join(process.cwd(), 'catalog-service/data/catalog.json'), 'utf8')) as CatalogPart[];
  }
  findForVehicle(vehicleId: string): Part[] {
    return this.parts.filter((part) => part.fitmentVehicleId === vehicleId && part.stock > 0);
  }
  findByIds(ids: string[]): Part[] { return this.parts.filter((part) => ids.includes(part.id)); }
}
const catalog = new CatalogRepository();
await catalog.load();
const server = http.createServer(async (req, res) => {
  if (req.url === '/health') return sendJson(res, 200, { status: 'ok', service: 'catalog' });
  if (req.method === 'GET' && req.url?.startsWith('/parts?')) {
    const vehicleId = new URL(req.url, 'http://catalog').searchParams.get('vehicleId') ?? '';
    return sendJson(res, 200, { parts: catalog.findForVehicle(vehicleId) });
  }
  if (req.method === 'POST' && req.url === '/parts/resolve') {
    try {
      const body = await readJson<{ ids: string[] }>(req);
      const parts = catalog.findByIds(body.ids);
      if (parts.length !== new Set(body.ids).size || parts.some((p) => p.stock < 1)) return sendJson(res, 400, { error: 'Одна или несколько деталей недоступны.' });
      return sendJson(res, 200, { parts });
    } catch (error) { return sendJson(res, 400, { error: error instanceof Error ? error.message : 'Invalid request' }); }
  }
  return sendJson(res, 404, { error: 'Not found' });
});
server.listen(Number(process.env.PORT ?? 3002), '0.0.0.0', () => console.log('Catalog service listening'));

