/**
 * Builds the injection grammars in syntaxes/ and the matching contributes.grammars entries in package.json.
 *
 * Themes can only color scopes that a language grammar produces. These injections add the scopes Codeo
 * needs where grammars don't provide them:
 *  - code tags (TODO, FIXME, ...) inside comments,
 *  - separate true/false scopes in Kotlin,
 *  - decorator names in TypeScript and JavaScript, and annotation names in Kotlin.
 */
import * as fs from 'fs';
import * as path from 'path';

type Pattern = Record<string, unknown>;
type Grammar = { file: string; scopeName: string; injectTo: string[]; injectionSelector: string; patterns: Pattern[]; comment: string };

const ROOT = path.join(__dirname, '..');

/** Languages whose comments the code-tag injection applies to. */
const COMMENT_TAG_LANGUAGES = [
  'source.asp.vb.net', 'source.batchfile', 'source.c', 'source.clojure', 'source.coffee', 'source.config.ssh',
  'source.cpp', 'source.cs', 'source.css', 'source.css.less', 'source.css.scss', 'source.cuda-cpp', 'source.dart',
  'source.dockerfile', 'source.dotenv', 'source.editorconfig', 'source.elixir', 'source.erlang', 'source.fsharp',
  'source.go', 'source.gradle-build', 'source.gradle-kotlin-dsl', 'source.groovy', 'source.haskell', 'source.hcl',
  'source.hlsl', 'source.ignore', 'source.ini', 'source.java', 'source.java-properties', 'source.js', 'source.js.jsx',
  'source.json.comments', 'source.julia', 'source.kotlin', 'source.lua', 'source.makefile', 'source.nix',
  'source.objc', 'source.objcpp', 'source.perl', 'source.perl.6', 'source.php', 'source.powershell', 'source.python',
  'source.r', 'source.ruby', 'source.rust', 'source.scala', 'source.shaderlab', 'source.shell', 'source.sql',
  'source.svelte', 'source.swift', 'source.terraform', 'source.toml', 'source.ts', 'source.tsx', 'source.vue',
  'source.yaml', 'source.zig', 'text.html.basic', 'text.html.cshtml', 'text.html.derivative', 'text.html.handlebars',
  'text.html.markdown', 'text.html.php', 'text.html.vue', 'text.pug', 'text.tex.latex', 'text.xml', 'text.xml.xsl',
];

/**
 * Some grammars match a whole line comment with one regex, and injections cannot reach inside a single match.
 * For those, a begin/end rule with the grammar's own scope names takes over the line comment, so the
 * code-tag injection can apply inside it. Each `begin` mirrors the grammar's own rule, including any leading
 * whitespace it consumes, so it starts at the same position and wins the tie.
 */
const LINE_COMMENT_OVERRIDES: { lang: string; host: string; rules: { begin: string; name: string; captures: Record<string, string> }[] }[] = [
  { lang: 'kotlin', host: 'source.kotlin', rules: [
    { begin: '\\s*(//)', name: 'comment.line.double-slash.kotlin', captures: { 1: 'punctuation.definition.comment.kotlin' } },
  ] },
  { lang: 'csharp', host: 'source.cs', rules: [
    { begin: '(^\\s+)?(//)', name: 'comment.line.double-slash.cs', captures: { 1: 'punctuation.whitespace.comment.leading.cs', 2: 'punctuation.definition.comment.cs' } },
  ] },
  { lang: 'dart', host: 'source.dart', rules: [
    // `///` doc comments are already a begin/end rule in the Dart grammar.
    { begin: '//(?!/)', name: 'comment.line.double-slash.dart', captures: {} },
  ] },
  { lang: 'rust', host: 'source.rust', rules: [
    { begin: '(///)', name: 'comment.line.documentation.rust', captures: { 1: 'punctuation.definition.comment.rust' } },
    { begin: '(//)', name: 'comment.line.double-slash.rust', captures: { 1: 'punctuation.definition.comment.rust' } },
  ] },
  { lang: 'fsharp', host: 'source.fsharp', rules: [
    // `///` starts a doc comment, which the F# grammar already handles as a begin/end rule.
    { begin: '(?<![!%&+\\-.<=>?@^|/])//(?!/)', name: 'comment.line.double-slash.fsharp', captures: {} },
  ] },
  { lang: 'groovy', host: 'source.groovy', rules: [
    { begin: '(//)', name: 'comment.line.double-slash.groovy', captures: { 1: 'punctuation.definition.comment.groovy' } },
  ] },
  { lang: 'less', host: 'source.css.less', rules: [
    // Not the `//` of a URL, such as url(http://...) or url(//cdn...).
    { begin: '(?<![:(])(//)', name: 'comment.line.double-slash.less', captures: { 1: 'punctuation.definition.comment.less' } },
  ] },
  { lang: 'jsonc', host: 'source.json.comments', rules: [
    { begin: '(//)', name: 'comment.line.double-slash.js', captures: { 1: 'punctuation.definition.comment.json.comments' } },
  ] },
  { lang: 'shell', host: 'source.shell', rules: [
    // A `#` starts a comment only at the line start or after whitespace; `#!` shebangs stay with the grammar.
    { begin: '(?:^|[ \\t]++)(#)(?!!)', name: 'comment.line.number-sign.shell', captures: { 1: 'punctuation.definition.comment.shell' } },
  ] },
  { lang: 'dockerfile', host: 'source.dockerfile', rules: [
    { begin: '^(\\s*)(#)', name: 'comment.line.number-sign.dockerfile', captures: { 1: 'punctuation.whitespace.comment.leading.dockerfile', 2: 'punctuation.definition.comment.dockerfile' } },
  ] },
  { lang: 'dotenv', host: 'source.dotenv', rules: [
    { begin: '#', name: 'comment.line.dotenv', captures: {} },
  ] },
  { lang: 'ignore', host: 'source.ignore', rules: [
    { begin: '^#', name: 'comment.line.number-sign.ignore', captures: {} },
  ] },
  { lang: 'java-properties', host: 'source.java-properties', rules: [
    { begin: '^(\\s*)([#!])', name: 'comment.line.java-properties', captures: { 1: 'punctuation.whitespace.comment.leading.java-properties', 2: 'punctuation.definition.comment.java-properties' } },
  ] },
  { lang: 'ssh-config', host: 'source.config.ssh', rules: [
    { begin: '^\\s*#', name: 'comment.line.hash.azcli', captures: {} },
  ] },
];

const captures = (names: Record<string, string>) =>
  Object.fromEntries(Object.entries(names).map(([group, name]) => [group, { name }]));

const grammars: Grammar[] = [
  {
    file: 'comment-tags.injection.json',
    scopeName: 'codeo.comment-tags.injection',
    comment: 'Scopes code tags such as TODO and FIXME inside comments. Only the tag word is scoped; the rest of the comment keeps its color.',
    injectTo: COMMENT_TAG_LANGUAGES,
    injectionSelector: 'L:comment',
    patterns: [
      { match: '\\b(?:FIXME|BUG|XXX)\\b', name: 'keyword.codetag.fix.codeo' },
      { match: '\\b(?:TODO|HACK)\\b', name: 'keyword.codetag.todo.codeo' },
      { match: '\\bNOTE\\b', name: 'keyword.codetag.note.codeo' },
    ],
  },
  ...LINE_COMMENT_OVERRIDES.map(({ lang, host, rules }) => ({
    file: `line-comments-${lang}.injection.json`,
    scopeName: `codeo.line-comments-${lang}.injection`,
    comment: `The ${host} grammar matches a line comment as one regex, so other injections cannot reach inside it. This begin/end rule keeps the grammar's own scope names and lets the code-tag injection apply.`,
    injectTo: [host],
    injectionSelector: `L:${host} -comment -string${host === 'source.css.less' ? ' -meta.function-call' : ''}`,
    patterns: rules.map(rule => ({
      begin: rule.begin,
      ...(Object.keys(rule.captures).length ? { beginCaptures: captures(rule.captures) } : {}),
      end: '$',
      name: rule.name,
    })),
  })),
  {
    file: 'kotlin-booleans.injection.json',
    scopeName: 'codeo.kotlin-booleans.injection',
    comment: 'The Kotlin grammar tags true, false and null alike as constant.language.kotlin. This gives true and false their own boolean scopes so the theme can color them.',
    injectTo: ['source.kotlin'],
    injectionSelector: 'L:source.kotlin -comment -string, L:source.kotlin entity.string.template.element.kotlin',
    patterns: [
      { match: '\\btrue\\b', name: 'constant.language.boolean.true.kotlin' },
      { match: '\\bfalse\\b', name: 'constant.language.boolean.false.kotlin' },
    ],
  },
  {
    file: 'decorators.injection.json',
    scopeName: 'codeo.decorators.injection',
    comment: 'The TypeScript and JavaScript grammars tag the name in @name as a plain variable, exactly like a variable passed to a decorator, so a theme rule cannot tell them apart. This scopes only the name after the @. Names with type arguments stay with the grammar.',
    injectTo: ['source.ts', 'source.tsx', 'source.js', 'source.js.jsx', 'source.vue', 'text.html.vue', 'source.svelte'],
    injectionSelector: 'L:meta.decorator -comment -string',
    patterns: [
      { match: '(?<=@)[_$[:alpha:]][_$[:alnum:]]*+(?:\\.[_$[:alpha:]][_$[:alnum:]]*+)*+(?!\\s*<)', name: 'entity.name.function.decorator.codeo' },
    ],
  },
  {
    file: 'kotlin-annotations.injection.json',
    scopeName: 'codeo.kotlin-annotations.injection',
    comment: 'The Kotlin grammar ends an annotation right after the @, leaving its name unscoped. This scopes the @, an optional target such as get: or file:, and the name. Labels such as return@forEach are not annotations and are left alone.',
    injectTo: ['source.kotlin'],
    injectionSelector: 'L:source.kotlin -comment -string',
    patterns: [
      {
        match: '(?<![[:alnum:]_`@])(@)((?:(?:file|property|field|get|set|receiver|param|setparam|delegate|all):)?[_[:alpha:]][_[:alnum:]]*+(?:\\.[_[:alpha:]][_[:alnum:]]*+)*+)',
        name: 'meta.annotation.kotlin',
        captures: captures({ 1: 'punctuation.definition.annotation.kotlin.codeo', 2: 'entity.name.function.annotation.kotlin' }),
      },
    ],
  },
];

const syntaxesDir = path.join(ROOT, 'syntaxes');
fs.rmSync(syntaxesDir, { recursive: true, force: true });
fs.mkdirSync(syntaxesDir, { recursive: true });
for (const g of grammars) {
  const json = { $comment: g.comment, scopeName: g.scopeName, injectionSelector: g.injectionSelector, patterns: g.patterns };
  fs.writeFileSync(path.join(syntaxesDir, g.file), JSON.stringify(json, null, 2) + '\n');
  console.log(`Built: syntaxes/${g.file}`);
}

// Keep package.json's grammar contributions in step with the files above.
const pkgPath = path.join(ROOT, 'package.json');
const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
pkg.contributes.grammars = grammars.map(g => ({ scopeName: g.scopeName, path: `./syntaxes/${g.file}`, injectTo: g.injectTo }));
fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n');
console.log(`Updated: package.json (${grammars.length} grammars)`);
