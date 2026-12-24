import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'vue/compiler-sfc';

// Run from the consuming application. Inspect Vue elements, not comments, strings or slot names.
const exceptions = JSON.parse(readFileSync('scripts/existing-native-selects.json', 'utf8'));
const findings = [];
const counts = {};
let templates = 0;
let languageFields = 0;

/** Identify existing debt by file and binding. A different field requires its own review. */
function inspect(node, file) {

  if (node.tag) {
    counts[node.tag] = (counts[node.tag] ?? 0) + 1;
    const binding = node.props.find(prop => prop.name === 'model' ||
      (prop.name === 'bind' && ['value', 'model-value', 'modelValue'].includes(prop.arg?.content)))?.exp?.content;
    if (node.tag === 'select') {
      const key = binding ?? '(unbound)';
      const index = exceptions[file]?.indexOf(key) ?? -1;
      if (index >= 0) exceptions[file].splice(index, 1);
      else findings.push({ file, line: node.loc.start.line, binding: key });
    }
    if (/\/GlobalParameters(Community)?Page\.vue$/.test(file) && node.tag === 'OfxSelectField'
        && /^(form|parameters)\.defaultLocale\b/.test(binding ?? '')) {
      languageFields++;
      // The shared selector reserves empty values for its "not selected" badge.
      const options = node.props.find(prop => prop.arg?.content === 'options')?.exp?.content ?? '';
      if (!['runtime', 'pt-BR', 'en'].every(value => options.includes("'" + value + "'"))) {
        throw new Error(file + ': Supply distinct locale choices, including the environment default.');
      }
    }
  }
  for (const child of node.children ?? []) inspect(child, file);

}

/** Only business screens are covered. Shared control implementations may use native elements. */
function scan(directory) {

  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const file = directory + '/' + entry.name;
    if (entry.isDirectory()) scan(file);
    else if (entry.name.endsWith('.vue')) {
      const { descriptor, errors } = parse(readFileSync(join(process.cwd(), file), 'utf8'), { filename: file });
      if (errors.length) throw new Error(file + ': ' + errors.join('\n'));
      if (descriptor.template?.ast) {
        templates++;
        inspect(descriptor.template.ast, file);
      }
    }
  }

}

scan('src/modules');
if (process.argv.includes('--report')) {
  console.log(JSON.stringify({ templates, counts, findings, languageFields }));
} else {
  for (const { file, line, binding } of findings) {
    console.error(file + ':' + line + ' Native select for ' + binding + '. Use OfxSelectField.');
  }
  const stale = Object.keys(exceptions).filter(file => exceptions[file].length);
  if (stale.length) console.error('Remove obsolete select exceptions:', stale);
  if (languageFields !== 1) console.error('Global Parameters must use one OfxSelectField for defaultLocale.');
  if (stale.length || findings.length || languageFields !== 1) process.exitCode = 1;
  else console.log('Checked ' + templates + ' Vue module templates.');
}
