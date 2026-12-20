/** The languages the app writes and runs code in. JavaScript and TypeScript run in the browser; the rest run on the local toolchain through the API. */
export type CodeLanguage = 'javascript' | 'typescript' | 'csharp' | 'python' | 'go';

export const codeLanguages: { id: CodeLanguage; label: string }[] = [
  { id: 'javascript', label: 'JavaScript' },
  { id: 'typescript', label: 'TypeScript' },
  { id: 'csharp', label: 'C#' },
  { id: 'python', label: 'Python' },
  { id: 'go', label: 'Go' },
];

export const isCodeLanguage = (value: unknown): value is CodeLanguage => codeLanguages.some((language) => language.id === value);

/** Languages that need the local toolchain (python, go, dotnet). */
export type ServerLanguage = Exclude<CodeLanguage, 'javascript' | 'typescript'>;
export const isServerLanguage = (language: CodeLanguage): language is ServerLanguage => language === 'csharp' || language === 'python' || language === 'go';

export interface FunctionSpec {
  functionName: string;
  params: { name: string; type: string }[];
  returns: string;
  /** The function returns a promise. */
  async?: boolean;
  /** Sample cases: they tell whole numbers from decimals, which typed languages must know. */
  cases?: { args: unknown[]; expected: unknown }[];
}

/** A TypeScript type reduced to what the other languages need. */
export type TypeShape =
  | { kind: 'int' | 'float' | 'string' | 'bool' | 'object' | 'any' }
  | { kind: 'array' | 'map' | 'nullable'; of: TypeShape };

const numbersIn = (value: unknown, found: number[] = []): number[] => {
  if (typeof value === 'number') found.push(value);
  else if (Array.isArray(value)) value.forEach((item) => numbersIn(item, found));
  else if (value && typeof value === 'object') Object.values(value).forEach((item) => numbersIn(item, found));
  return found;
};

/** Parses `number[]`, `string | null`, `Record<string, number>`, `{ a: number }[]`… `whole` says whether numbers are integers. */
export function parseType(source: string, whole: boolean): TypeShape {
  const text = source.trim();
  const union = splitTop(text, '|').map((part) => part.trim());
  if (union.length > 1) {
    const rest = union.filter((part) => part !== 'null' && part !== 'undefined');
    if (rest.length === 1 && rest.length !== union.length) return { kind: 'nullable', of: parseType(rest[0], whole) };
    return { kind: 'any' };
  }
  if (text.endsWith('[]')) return { kind: 'array', of: parseType(text.slice(0, -2), whole) };
  const record = /^Record<\s*string\s*,\s*(.+)>$/.exec(text);
  if (record) return { kind: 'map', of: parseType(record[1], whole) };
  if (text === 'number') return { kind: whole ? 'int' : 'float' };
  if (text === 'string') return { kind: 'string' };
  if (text === 'boolean') return { kind: 'bool' };
  if (text.startsWith('{') || text === 'object') return { kind: 'object' };
  return { kind: 'any' };
}

function splitTop(text: string, separator: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let current = '';
  for (const character of text) {
    if ('{[(<'.includes(character)) depth += 1;
    if ('}])>'.includes(character)) depth -= 1;
    if (character === separator && depth === 0) { parts.push(current); current = ''; } else current += character;
  }
  parts.push(current);
  return parts;
}

export interface TypedSignature {
  params: { name: string; shape: TypeShape }[];
  returns: TypeShape;
}

/** Types of a function with number kinds taken from the sample cases (all whole numbers → int). */
export function signatureOf(spec: FunctionSpec): TypedSignature {
  const cases = spec.cases ?? [];
  const whole = (samples: unknown[]) => numbersIn(samples).every((number) => Number.isInteger(number));
  return {
    params: spec.params.map((param, index) => ({ name: param.name, shape: parseType(param.type, whole(cases.map((item) => item.args[index]))) })),
    returns: parseType(spec.returns, whole(cases.map((item) => item.expected))),
  };
}

const snake = (name: string) => name.replace(/([a-z0-9])([A-Z])/g, '$1_$2').toLowerCase();
const pascal = (name: string) => name.charAt(0).toUpperCase() + name.slice(1);

export function pythonType(shape: TypeShape): string {
  switch (shape.kind) {
    case 'int': return 'int';
    case 'float': return 'float';
    case 'string': return 'str';
    case 'bool': return 'bool';
    case 'array': return `List[${pythonType(shape.of)}]`;
    case 'map': return `Dict[str, ${pythonType(shape.of)}]`;
    case 'nullable': return `Optional[${pythonType(shape.of)}]`;
    case 'object': return 'Dict[str, Any]';
    default: return 'Any';
  }
}

export function goType(shape: TypeShape): string {
  switch (shape.kind) {
    case 'int': return 'int';
    case 'float': return 'float64';
    case 'string': return 'string';
    case 'bool': return 'bool';
    case 'array': return `[]${goType(shape.of)}`;
    case 'map': return `map[string]${goType(shape.of)}`;
    case 'nullable': return shape.of.kind === 'array' || shape.of.kind === 'map' || shape.of.kind === 'object' || shape.of.kind === 'any' ? goType(shape.of) : `*${goType(shape.of)}`;
    case 'object': return 'map[string]any';
    default: return 'any';
  }
}

export function csharpType(shape: TypeShape): string {
  switch (shape.kind) {
    case 'int': return 'int';
    case 'float': return 'double';
    case 'string': return 'string';
    case 'bool': return 'bool';
    case 'array': return `${csharpType(shape.of)}[]`;
    case 'map': return `Dictionary<string, ${csharpType(shape.of)}>`;
    case 'nullable': return `${csharpType(shape.of)}?`;
    default: return 'object';
  }
}

const goZero = (shape: TypeShape): string => {
  if (shape.kind === 'int' || shape.kind === 'float') return '0';
  if (shape.kind === 'string') return '""';
  if (shape.kind === 'bool') return 'false';
  return 'nil';
};

export function starterFor(spec: FunctionSpec, language: CodeLanguage): string {
  if (language === 'javascript' || language === 'typescript') {
    const ts = language === 'typescript';
    const params = spec.params.map((param) => (ts ? `${param.name}: ${param.type}` : param.name)).join(', ');
    const returns = ts ? `: ${spec.async ? `Promise<${spec.returns}>` : spec.returns}` : '';
    return `${spec.async ? 'async ' : ''}function ${spec.functionName}(${params})${returns} {\n  \n}\n`;
  }
  const signature = signatureOf(spec);
  if (language === 'python') {
    const params = signature.params.map((param) => `${snake(param.name)}: ${pythonType(param.shape)}`).join(', ');
    return `from typing import Any, Dict, List, Optional\n\n\n${spec.async ? 'async ' : ''}def ${snake(spec.functionName)}(${params}) -> ${pythonType(signature.returns)}:\n    pass\n`;
  }
  if (language === 'go') {
    const params = signature.params.map((param) => `${param.name} ${goType(param.shape)}`).join(', ');
    return `package main\n\nfunc ${spec.functionName}(${params}) ${goType(signature.returns)} {\n\t\n\treturn ${goZero(signature.returns)}\n}\n`;
  }
  const params = signature.params.map((param) => `${csharpType(param.shape)} ${param.name}`).join(', ');
  const returns = csharpType(signature.returns);
  const method = spec.async ? `public async Task<${returns}> ${pascal(spec.functionName)}(${params})` : `public ${returns} ${pascal(spec.functionName)}(${params})`;
  return `using System;\nusing System.Collections.Generic;\nusing System.Linq;\nusing System.Threading.Tasks;\n\npublic class Solution\n{\n    ${method}\n    {\n        throw new NotImplementedException();\n    }\n}\n`;
}
