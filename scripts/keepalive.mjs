// Mantiene activa la BD de Supabase (plan free se pausa tras ~7 días sin actividad).
// Uso: node scripts/keepalive.mjs   (lee POSTGRES_URL de .env.local; no imprime secretos)
import { readFileSync, appendFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import postgres from "postgres";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const env = readFileSync(path.join(root, ".env.local"), "utf8");
const m = env.match(/^POSTGRES_URL="?([^"\r\n]+)"?/m);
if (!m) throw new Error("POSTGRES_URL no encontrada en .env.local");

const sql = postgres(m[1], { prepare: false, max: 1, connect_timeout: 20 });
const stamp = new Date().toISOString();
try {
  const [{ runs }] = await sql`select count(*)::int as runs from runs`;
  const [{ tasks }] = await sql`select count(*)::int as tasks from tasks`;
  const line = `${stamp} OK runs=${runs} tasks=${tasks}`;
  console.log(line);
  appendFileSync(path.join(root, "scripts", "keepalive.log"), line + "\n");
} catch (e) {
  const line = `${stamp} ERROR ${e.message}`;
  console.error(line);
  appendFileSync(path.join(root, "scripts", "keepalive.log"), line + "\n");
  process.exitCode = 1;
} finally {
  await sql.end();
}
