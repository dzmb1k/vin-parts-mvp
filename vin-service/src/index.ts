import http from 'node:http';
import { sendJson, validVin, type Vehicle } from '../../shared/types.js';

// Adapter pattern: replace DemoVinDecoder with a licensed OEM/VIN provider adapter.
interface VinDecoder { decode(vin: string): Promise<Vehicle | null> }
class DemoVinDecoder implements VinDecoder {
  private readonly records = new Map<string, Vehicle>([["WVWZZZ1JZXW000001", {
    id: 'vehicle-golf-iv-16-2000', vin: 'WVWZZZ1JZXW000001', make: 'Volkswagen',
    model: 'Golf IV', year: 2000, engine: '1.6 бензин'
  }]]);
  async decode(vin: string): Promise<Vehicle | null> { return this.records.get(vin) ?? null; }
}
const decoder: VinDecoder = new DemoVinDecoder();
const server = http.createServer(async (req, res) => {
  if (req.url === '/health') return sendJson(res, 200, { status: 'ok', service: 'vin' });
  const match = req.method === 'GET' ? req.url?.match(/^\/decode\/([^/]+)$/) : null;
  if (!match) return sendJson(res, 404, { error: 'Not found' });
  const vin = decodeURIComponent(match[1]).trim().toUpperCase();
  if (!validVin(vin)) return sendJson(res, 400, { error: 'VIN должен содержать 17 символов и не включать I, O или Q.' });
  const vehicle = await decoder.decode(vin);
  if (!vehicle) return sendJson(res, 404, { error: 'Автомобиль по этому VIN отсутствует в демонстрационном наборе данных.' });
  return sendJson(res, 200, { vehicle, source: 'DEMO' });
});
server.listen(Number(process.env.PORT ?? 3001), '0.0.0.0', () => console.log('VIN service listening'));

