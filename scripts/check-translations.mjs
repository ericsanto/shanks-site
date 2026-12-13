import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {dirname, extname, resolve} from "node:path";
import {fileURLToPath} from "node:url";
import ts from "typescript";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const cache = new Map();
// Compile the project's trusted TypeScript data modules in memory for Node.
function loadModule(filename) {
  if (!extname(filename)) filename += ".ts";
  if (filename.endsWith(".json")) return JSON.parse(readFileSync(filename, "utf8"));
  if (cache.has(filename)) return cache.get(filename);
  const exports = {};
  cache.set(filename, exports);
  const {outputText} = ts.transpileModule(readFileSync(filename, "utf8"), {
    compilerOptions: {module: ts.ModuleKind.CommonJS, esModuleInterop: true, target: ts.ScriptTarget.ES2022},
  });
  new Function("require", "exports", outputText)(id => {
    assert.ok(id.startsWith("."), `Unexpected runtime dependency: ${id}`);
    return loadModule(resolve(dirname(filename), id));
  }, exports);
  return exports;
}

const {docPages} = loadModule(resolve(root, "lib/documentation.ts"));
const {getDocPages, pageMetadata, uiMessages} = loadModule(resolve(root, "lib/i18n-server.ts"));
const {docHref, localizeHref, translator} = loadModule(resolve(root, "lib/i18n.ts"));
const protectedKeys = new Set(["code", "filename", "language", "download", "href", "slug", "id", "kind", "time", "tone"]);
const placeholders = text => [...text.matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort();
const inlineCode = text => [...text.matchAll(/`([^`]+)`/g)].map(m => m[1]).sort();

for (const locale of ["en", "es"]) {
  const docs = JSON.parse(readFileSync(resolve(root, `lib/locales/docs.${locale}.json`), "utf8"));
  const messages = {...uiMessages[locale], ...docs};
  for (const [source, translated] of Object.entries(messages)) {
    assert.equal(typeof translated, "string");
    assert.ok(translated.trim(), `Empty ${locale} translation: ${source}`);
    assert.deepEqual(placeholders(translated), placeholders(source), `Changed placeholder: ${source}`);
    assert.deepEqual(inlineCode(translated), inlineCode(source), `Changed inline code: ${source}`);
  }
  const translatedPages = getDocPages(locale);
  assert.equal(translatedPages.length, docPages.length);
  function compare(source, translated, key = "") {
    if (protectedKeys.has(key)) {
      assert.deepEqual(translated, source, `Changed technical field: ${key}`);
    } else if (typeof source === "string") {
      assert.ok(Object.hasOwn(messages, source), `Missing ${locale} translation: ${source}`);
      assert.equal(translated, messages[source]);
    } else if (Array.isArray(source)) {
      assert.equal(translated.length, source.length);
      source.forEach((item, i) => compare(item, translated[i]));
    } else if (source && typeof source === "object") {
      assert.deepEqual(Object.keys(translated), Object.keys(source));
      Object.entries(source).forEach(([field, value]) => compare(value, translated[field], field));
    }
  }
  docPages.forEach((page, i) => compare(page, translatedPages[i]));
  assert.notEqual(translatedPages[0].title, docPages[0].title);
  assert.match(pageMetadata(locale).openGraph.locale, new RegExp("^" + locale + "_"));
}

for (const group of ["ui", "docs"]) {
  const en = JSON.parse(readFileSync(resolve(root, `lib/locales/${group}.en.json`), "utf8"));
  const es = JSON.parse(readFileSync(resolve(root, `lib/locales/${group}.es.json`), "utf8"));
  assert.deepEqual(Object.keys(en).sort(), Object.keys(es).sort(), `Different ${group} catalog keys`);
}

for (const filename of ["home", "docs-shell", "doc-widgets", "grafana-gallery", "language-switcher", "rack-awareness-demo"]) {
  const file = resolve(root, `components/shanks/${filename}.tsx`);
  const source = ts.createSourceFile(file, readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  function check(node) {
    if (ts.isCallExpression(node) && node.expression.getText(source) === "t" && node.arguments[0] && ts.isStringLiteral(node.arguments[0])) {
      const key = node.arguments[0].text;
      for (const locale of ["en", "es"]) assert.ok(Object.hasOwn(uiMessages[locale], key), `Missing ${locale} UI text: ${key}`);
    }
    ts.forEachChild(node, check);
  }
  check(source);
}

assert.equal(localizeHref("/docs/configuracao?from=nav#campos", "es"), "/es/docs/configuracao?from=nav#campos");
assert.equal(localizeHref("/en/docs/configuracao/#campos", "pt"), "/docs/configuracao/#campos");
assert.equal(localizeHref("/es/docs/configuracao/#campos", "en"), "/en/docs/configuracao/#campos");
assert.equal(localizeHref("/en/", "es"), "/es/");
assert.equal(docHref("", "es"), "/es/docs");
for (const url of ["/examples/config.yml", "/images/grafana/terasort-5gb-rede.jpg", "https://pytorch.org", "//example.com", "#campos"]) {
  assert.equal(localizeHref(url, "es"), url);
}
assert.equal(translator(uiMessages.en)("{count} guias encontrados", {count: 2}), "2 guides found");
assert.equal(translator(uiMessages.es)("{count} guia encontrado", {count: 1}), "1 guía encontrada");
assert.equal(translator({})("Copiar {filename}", {filename: "config.yml"}), "Copiar config.yml");

console.log(`Translations checked: ${docPages.length} guides in PT/EN/ES, matching catalogs, placeholders, inline code, commands and URLs.`);
