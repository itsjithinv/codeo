/**
 * Text that Codeo's secret masking hides and draws as a mask instead. Boxes are measured from the text as
 * shown, so a masked value counts at the mask's length, not the hidden value's. Its Show and Hide links sit
 * in room VS Code makes between lines, which the boxes stretch over.
 */
import * as vscode from 'vscode';
import { NO_REPLACEMENTS, ReplacedSpan, Replacements } from './layout/columns';

/** What block highlighting needs from secret masking. */
export interface MaskSource {
  /** The spans of the document masked right now. */
  maskedSpans(document: vscode.TextDocument): readonly { line: number; start: number; end: number }[];
  /** The lines with a Show, Hide or file-wide link above them. */
  lensLines(document: vscode.TextDocument): readonly number[];
  /** The text drawn in place of each masked span. */
  readonly maskText: string;
  /** Fires when what is masked may have changed: an edit, a value shown or hidden, new settings. */
  readonly onDidChangeMasks: vscode.Event<void>;
}

/** The masked spans of a document, per line, as spans shown at the mask's length. */
export function maskReplacements(source: MaskSource | undefined, document: vscode.TextDocument): Replacements {
  const spans = source?.maskedSpans(document) ?? [];
  if (spans.length === 0) {
    return NO_REPLACEMENTS;
  }
  const length = source!.maskText.length;
  const byLine = new Map<number, ReplacedSpan[]>();
  for (const span of spans) {
    const line = byLine.get(span.line) ?? [];
    line.push({ start: span.start, end: span.end, length });
    byLine.set(span.line, line);
  }
  for (const line of byLine.values()) {
    line.sort((a, b) => a.start - b.start);
  }
  return byLine;
}

/**
 * The lines with masking links above them, or none while CodeLens is turned off in the editor (the links
 * then come as hovers and take no room).
 */
export function maskLensLines(source: MaskSource | undefined, document: vscode.TextDocument): ReadonlySet<number> {
  if (!source || !vscode.workspace.getConfiguration('editor', document).get<boolean>('codeLens', true)) {
    return NO_LINES;
  }
  const lines = source.lensLines(document);
  return lines.length === 0 ? NO_LINES : new Set(lines);
}

const NO_LINES: ReadonlySet<number> = new Set();

/** A short key of the replacements, so a layout is remade only when they change. */
export function replacementsKey(replacements: Replacements): string {
  let key = '';
  for (const [line, spans] of replacements) {
    key += `${line}:${spans.map(s => `${s.start}-${s.end}=${s.length}`).join(',')};`;
  }
  return key;
}
