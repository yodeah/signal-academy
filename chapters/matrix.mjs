// Multiply a row of inputs by a table of weights.
export function multiply(input, weights) {
  return weights[0].map((_, column) =>
    input.reduce((sum, value, row) => sum + value * weights[row][column], 0));
}
export function run(power) {
  const weights = [[2, 1], [1, 3]];
  return { weights, output: multiply([power, 1], weights) };
}
