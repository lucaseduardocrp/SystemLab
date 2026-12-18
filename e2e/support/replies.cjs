/** Deterministic answers of the stand-in AI used by the API and end-to-end tests. */

/** Builds a value that satisfies a JSON schema, so any structured request can be answered. */
function fromSchema(schema, name = '') {
  if (!schema) return null;
  if (schema.enum) return schema.enum[0];
  switch (Array.isArray(schema.type) ? schema.type[0] : schema.type) {
    case 'object': return Object.fromEntries(Object.entries(schema.properties ?? {}).map(([key, value]) => [key, fromSchema(value, key)]));
    case 'array': return [fromSchema(schema.items, name)];
    case 'integer':
    case 'number': return Math.min(schema.maximum ?? 8, Math.max(schema.minimum ?? 0, 8));
    case 'boolean': return true;
    default: return `Mock ${name || 'answer'}.`;
  }
}

function chatReply(system, last) {
  if (system.includes('[[stage:')) {
    if (/show.*board|olhe.*quadro|look at my (board|diagram)/i.test(last)) return 'I can see your board. What happens when the database fails? [[stage:4]]';
    if (/Start the interview/i.test(last)) return 'Hi, I am your interviewer. Let us design this together. What are the requirements? [[stage:1]]';
    return 'Good point. How would you estimate the traffic for that? [[stage:2]]';
  }
  if (/hint|dica/i.test(last)) return 'Mock hint: think about which data structure gives constant lookups.';
  return 'Mock assistant reply.\n\n```ts\n// suggestion\nexport const answer = 42;\n```';
}

module.exports = { fromSchema, chatReply };
