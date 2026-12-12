// Each word or punctuation mark gets an ID on its first appearance.
export function words(text) {
  return text.toLowerCase().match(/[\p{L}\p{N}]+|[^\s\p{L}\p{N}]/gu) || [];
}
export function run(text) {
  const tokens = words(text);
  const vocabulary = [...new Set(tokens)];
  const lookup = new Map(vocabulary.map((word, id) => [word, id]));
  return { tokens, vocabulary, ids: tokens.map(word => lookup.get(word)) };
}
