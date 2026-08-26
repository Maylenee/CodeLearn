// Klien Turso murni pakai fetch (HTTP API /v2/pipeline) - pengganti @libsql/client
// supaya kompatibel dengan runtime EdgeOne (Web API standar).

const toHrana = (v) => {
  if (v === null || v === undefined) return { type: 'null' };
  if (typeof v === 'number') {
    return Number.isInteger(v)
      ? { type: 'integer', value: String(v) }
      : { type: 'float', value: v };
  }
  if (typeof v === 'bigint') return { type: 'integer', value: String(v) };
  if (typeof v === 'boolean') return { type: 'integer', value: v ? '1' : '0' };
  if (typeof v === 'string') return { type: 'text', value: v };
  if (v instanceof Uint8Array) {
    let bin = '';
    for (let i = 0; i < v.length; i++) bin += String.fromCharCode(v[i]);
    return { type: 'blob', value: btoa(bin), base64: true };
  }
  throw new TypeError(`Tipe argumen tidak didukung: ${typeof v}`);
};

const fromHrana = (cell) => {
  if (!cell || cell.type === 'null' || cell.value === undefined) return null;
  if (cell.type === 'integer') return Number(cell.value);
  return cell.value;
};

export const normalizeUrl = (url) =>
  String(url).replace(/^libsql:\/\//i, 'https://').replace(/\/+$/, '');

export function createClient({ url, authToken }) {
  const base = normalizeUrl(url);
  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${authToken}`,
  };

  async function pipeline(statements) {
    let res;
    try {
      res = await fetch(`${base}/v2/pipeline`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          requests: statements.map((s) => ({
            type: 'execute',
            stmt: { sql: s.sql, args: (s.args || []).map(toHrana) },
          })),
        }),
      });
    } catch (e) {
      throw new Error(`Turso request gagal: ${e.message}`);
    }
    if (!res.ok) {
      const body = await res.text().catch(() => '');
      throw new Error(`Turso HTTP ${res.status}: ${body.slice(0, 300)}`);
    }
    const data = await res.json();
    return data.results.map((r) => {
      if (r.type === 'error') {
        throw new Error(r.error?.message || 'Turso statement error');
      }
      const result = r.response?.result || {};
      const columns = (result.cols || []).map((c) => c.name);
      const rows = (result.rows || []).map((cells) => {
        const row = {};
        columns.forEach((name, i) => {
          row[name] = fromHrana(cells[i]);
        });
        return row;
      });
      return {
        columns,
        rows,
        rowsAffected: result.affected_row_count || 0,
      };
    });
  }

  return {
    async execute(sql, args = []) {
      const [result] = await pipeline([{ sql, args }]);
      return result;
    },
    async batch(statements) {
      return pipeline(statements);
    },
    async close() {},
  };
}
