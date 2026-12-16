#!/usr/bin/env node
/**
 * Revisa las fronteras de la arquitectura por módulos de src/ (ver "Arquitectura" en el README):
 *
 *  1. shared/ nunca importa de modules/ ni de app/.
 *  2. Un módulo importa otro módulo solo por su index.ts ("@/modules/favorites"), nunca
 *     por rutas internas ("@/modules/favorites/hooks/useFavorites" o "../../favorites/...").
 *     Además, ningún módulo importa de app/ (app/ compone a los módulos, no al revés) y no
 *     hay ciclos entre módulos.
 *
 * Sin dependencias: lee los import/export/import() de cada archivo y resuelve "@/" y rutas
 * relativas. Sale con código 1 y lista los infractores si encuentra alguno.
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC = path.join(ROOT, "src");
const CODE = /\.(ts|tsx|mts|js|jsx|mjs)$/;

const walk = dir =>
  readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return walk(full);
    return CODE.test(entry.name) ? [full] : [];
  });

// Solo sentencias reales: las líneas de comentarios (" * ...") no empiezan por import/export.
const PATTERNS = [
  /^\s*(?:import|export)\b[^;]*?\bfrom\s*(["'])([^"']+)\1/gm,
  /^\s*import\s*(["'])([^"']+)\1/gm,
  /\bimport\s*\(\s*(["'])([^"']+)\1\s*\)/g,
];

const specifiers = code => {
  const found = new Set();
  for (const re of PATTERNS) for (const m of code.matchAll(re)) found.add(m[2]);
  return [...found];
};

/** Ruta del destino relativa a src/ ("modules/home/model"), o null si es un paquete. */
const target = (file, spec) => {
  if (spec.startsWith("@/")) return spec.slice(2);
  if (spec.startsWith(".")) return path.relative(SRC, path.resolve(path.dirname(file), spec)).split(path.sep).join("/");
  return null;
};

/** "modules/home/x/y" → { area: "modules", module: "home", rest: "x/y" }. */
const locate = rel => {
  const [area, module = "", ...rest] = rel.split("/");
  return { area, module, rest: rest.join("/") };
};

const violations = [];
const edges = new Map(); // módulo → módulos que importa

for (const file of walk(SRC)) {
  const fromRel = path.relative(SRC, file).split(path.sep).join("/");
  const from = locate(fromRel);
  for (const spec of specifiers(readFileSync(file, "utf8"))) {
    const rel = target(file, spec);
    if (rel === null) continue;
    const to = locate(rel);
    const where = `src/${fromRel} → "${spec}"`;

    if (from.area === "shared" && (to.area === "modules" || to.area === "app")) {
      violations.push(`[regla 1] shared/ no puede importar de ${to.area}/: ${where}`);
    }
    if (from.area === "modules" && to.area === "app") {
      violations.push(`[regla 2] un módulo no importa de app/: ${where}`);
    }
    if (from.area === "modules" && to.area === "modules" && to.module !== from.module) {
      const viaIndex = to.rest === "" || to.rest === "index" || to.rest === "index.ts";
      if (!viaIndex || !spec.startsWith("@/")) {
        violations.push(`[regla 2] importa el módulo "${to.module}" sin pasar por "@/modules/${to.module}": ${where}`);
      }
      if (!edges.has(from.module)) edges.set(from.module, new Set());
      edges.get(from.module).add(to.module);
    }
  }
}

// Ciclos entre módulos (a → b → … → a).
const seen = new Set();
const stack = [];
const visit = mod => {
  if (stack.includes(mod)) {
    const cycle = [...stack.slice(stack.indexOf(mod)), mod].join(" → ");
    violations.push(`[regla 2] ciclo entre módulos: ${cycle}`);
    return;
  }
  if (seen.has(mod)) return;
  stack.push(mod);
  for (const next of edges.get(mod) ?? []) visit(next);
  stack.pop();
  seen.add(mod);
};
for (const mod of edges.keys()) visit(mod);

if (violations.length > 0) {
  console.error(`check-boundaries: ${violations.length} infracción(es) de la arquitectura:\n`);
  for (const v of violations) console.error(`  ${v}`);
  process.exit(1);
}

const graph = [...edges].map(([m, deps]) => `${m} → ${[...deps].sort().join(", ")}`).sort();
console.log("check-boundaries: sin infracciones.");
for (const line of graph) console.log(`  ${line}`);
