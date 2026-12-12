// Each key matches the chapter's entry module in the source viewer.
export const deepDives = {
  decoding: ["Follow the probability mass","Suppose the two possible successors have counts two and one. At temperature one their probabilities are two thirds and one third. At temperature one half, square those shares and normalize. The new shares become four fifths and one fifth.","Lay those shares end to end on a number line from zero to one. A uniform random point lands in each interval in proportion to its length. This lab fixes the point at 0.5 so you can reproduce the choice.","Real generation appends each sampled token to the context and repeats. A fluent sequence can still contain a factual error. Inspecting its token probabilities tells you how strongly the model favors a continuation."],
  evaluation: ["Design a test you can trust","A training example influences the counts. A held-out example checks whether the same pattern travels to new text. Repeatedly choosing settings based on a test score also leaks information. Use a validation set for those decisions and reserve a final test set.","A baseline puts accuracy in context. This lab breaks ties using the first observed candidate. For an unseen context it falls back to the most frequent training word. Both rules can affect results on a small excerpt.","For a deployed assistant, build an evaluation set around actual user tasks. Measure task success alongside latency and cost. Keep a few examples of each failure type so a future change can be checked against them."],
  tokenizer: [
    "How a vocabulary turns a sentence into IDs",
    "Enter “Bell, bell!” in the workbench. Read it aloud, then look at what the tokenizer keeps. Lowercasing turns both spellings into bell. Splitting gives four tokens in order. The first bell gets ID 0, the comma gets 1, the second bell reuses 0, and the exclamation mark gets 2.",
    "You can read [0, 1, 0, 2] back using the vocabulary [bell, comma, exclamation mark]. You can recover the token sequence this way. Recovering the original capitalization and spacing would require storing extra information.",
    "Now put “Mira ” at the start and run again. Bell shifts to ID 1 because this lab builds a fresh vocabulary in order of appearance. In tokenizer.mjs, follow vocabulary and lookup to see why a saved model needs to keep the vocabulary it trained with."
  ],
  matrix: [
    "Follow one input through two receivers",
    "Each row tells you what one source contributes. One unit from A delivers 2 units to receiver 1 and 1 to receiver 2. One unit from B delivers 1 and 3. Multiplication scales these contributions by the available power. Addition combines contributions arriving at the same receiver.",
    "Set A to zero. B still supplies one unit, so the output is [1, 3]. Slide A to one and the output becomes [3, 4]. Slide it to two and you get [5, 5]. Each step adds the same pair, [2, 1]. You have just measured the first row of the weight matrix by observing its outputs.",
    "In matrix.mjs, multiply computes a separate sum for each output column. With m inputs and n receivers, it visits m × n weights. The transformer later uses exactly this function with one receiver for every candidate next word."
  ],
  bigram: [
    "Read a prediction directly from the counts",
    "Enter “bell rings bell fades bell rings”. Its six tokens give five neighboring pairs. In the bell row, add one under rings, one under fades, then another under rings. The row total is three, so the chance assigned to rings is 2/3 and the chance assigned to fades is 1/3.",
    "Select each occurrence of bell. All three show the same prediction because they share one row. Even the bell after fades inherits the evidence from the other bells. The counts summarize the excerpt and discard the order in which those observations were made.",
    "In bigram.mjs, trace the increment through ids[i-1] and ids[i]. One pass over N tokens counts N−1 pairs. Allocating the square table costs O(V²) space for a vocabulary of size V, even when most cells stay empty."
  ],
  embedding: [
    "Separate word identity from position",
    "Enter “bell rings bell”. Both bells get ID 0, so both look up the same first coordinate pair. In embedding.mjs, vector takes the sine and cosine of ID + 1 in radians. For bell that pair rounds to [0.84, 0.54]. You can follow the lab by treating sine and cosine as two repeatable number generators.",
    "The final pair uses position + 1. The bells at positions 0 and 2 therefore end in [0.84, 0.54] and [0.14, −0.99]. Cover the position columns and those rows look identical. Uncover them and a later calculation can tell the occurrences apart.",
    "These four coordinates are hand-designed. In a learned embedding table, training can adjust coordinates so words used in similar contexts become useful for similar predictions. Here, any resemblance between word coordinates comes from the fixed formula and the assigned IDs."
  ],
  attention: [
    "Calculate one attention connection",
    "Enter “bell bell” and select position 1. Both words share their identity coordinates. Their position coordinates differ. To get a similarity score, multiply corresponding coordinates, add the four products and divide by 2, the square root of the vector width.",
    "The second bell scores about 0.77 against the first and 1.00 against itself. Softmax gives a larger share to the larger score. The two shares are about 44% and 56%. A mix of one coordinate from each row is therefore 0.44 × the earlier value plus 0.56 × the current value.",
    "Select position 0. Its row has just one eligible token, so its share is 100%. The dash in the next column marks a future token. In attention.mjs, slice(0, i+1) enforces this rule before the scores are calculated. With three positions the model makes 1 + 2 + 3 comparisons."
  ],
  transformer: [
    "Trace a single learning step",
    "Try “bell rings” with zero training passes. The block has already blended earlier positions with attention. Adding the original vector back gives the word a direct route through the block. Normalization centers and rescales its coordinates. The feed-forward layers can then strengthen or suppress combinations of coordinates.",
    "The output matrix starts at zero, so both candidate words score zero. Softmax turns that tie into 50% each. At position 0 the story supplies rings as the target. Its prediction error is 1 − 0.5 = 0.5. For bell the error is 0 − 0.5 = −0.5.",
    "Set training passes to one and inspect position 0. For every coordinate x, the code adds 0.04 × x × 0.5 to the rings weight. When the same input is scored again, that change contributes 0.02 × x². Even a negative coordinate contributes a positive score change for rings. The bell score moves the other way. Follow the error and head lines in transformer.mjs to see this update."
  ]
};
