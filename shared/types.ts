export type Vehicle = {
  id: string;
  vin: string;
  make: string;
  model: string;
  year: number;
  engine: string;
};
export type Part = {
  id: string;
  name: string;
  brand: string;
  price: number;
  stock: number;
  fitment: string;
};

export function sendJson(response: import('node:http').ServerResponse, status: number, payload: unknown): void {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify(payload));
}
export async function readJson<T>(request: import('node:http').IncomingMessage): Promise<T> {
  let raw = '';
  for await (const chunk of request) raw += chunk;
  if (raw.length > 32_000) throw new Error('Request body is too large');
  return JSON.parse(raw) as T;
}
export function validVin(value: string): boolean {
  return /^[A-HJ-NPR-Z0-9]{17}$/.test(value.trim().toUpperCase());
}
