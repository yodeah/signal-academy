// Chapter order is topological: prerequisites precede their dependents.
export const prerequisites = [[],[],[0,1],[0],[1,3],[4],[2],[2]];
const smoothing = ['An Empirical Study of Smoothing Techniques for Language Modeling','Chen & Goodman · 1996','https://aclanthology.org/P96-1041/'];
const attention = ['Attention Is All You Need','Vaswani et al. · 2017','https://arxiv.org/abs/1706.03762'];
export const readings = [
 ['Neural Machine Translation of Rare Words with Subword Units','Sennrich, Haddow & Birch · 2016','https://aclanthology.org/P16-1162/','Read the abstract, then examine how splitting rare words into reusable pieces extends the word-level lookup in this lab.'],
 ['A Neural Probabilistic Language Model','Bengio et al. · 2003','https://jmlr.org/papers/v3/bengio03a.html','Find the network diagram. Trace one input into the hidden layer, then into the output scores. Each set of connections is a matrix like the routing grid.'],
 [...smoothing,'Start with the introduction. Look for what happens to a count-based estimate when a word pair never occurs in training. Try finding a zero cell in the lab.'],
 ['Efficient Estimation of Word Representations in Vector Space','Mikolov et al. · 2013','https://arxiv.org/abs/1301.3781','Read the abstract and find the CBOW and skip-gram diagrams. Ask what training signal could make a word vector useful beyond encoding its ID.'],
 [...attention,'Look at scaled dot-product attention in section 3.2.1. Match the scores, softmax shares, and weighted combination to the three steps in the workbench.'],
 [...attention,'Follow one decoder block in Figure 1. Locate masked attention, the feed-forward layer, and the paths around them. Our teaching block uses fixed internal weights and trains its output head.'],
 ['The Curious Case of Neural Text Degeneration','Holtzman et al. · ICLR 2020','https://arxiv.org/abs/1904.09751','Read the abstract. The paper compares decoding strategies, including nucleus sampling. Use our temperature control to explore another way to reshape the same predictions.'],
 [...smoothing,'Look at how the authors compare smoothing methods on test data. Their cross-entropy metric evaluates the probability assigned to the observed word. Our lab tracks whether that word ranks first.']
];
// Each item has a prompt, choices, the correct choice index, and feedback.
// The questions use everyday words, because the reader has not studied anything yet.
export const placement = [
 ['A program gives every different word its own number. How many numbers does “bell bell” need?',['One','Two','Four'],0,'It is the same word twice, so it gets one number, used twice.'],
 ['You buy 3 items at 2 each and 1 item at 4. What is the total?',['6','10','12'],1,'3 × 2 + 1 × 4 = 10. A matrix multiplication is several of these sums at once.'],
 ['After the word “lamp”, you saw “dims” 3 times and “glows” once. What is the chance of “dims” next?',['1 in 3','1 in 2','3 in 4'],2,'Three of the four times, so 3/4.'],
 ['Why would a program describe a word with a list of numbers instead of a single ID?',['So it can calculate with them and compare words','To save disk space','To keep the word secret'],0,'An ID is only a label. A list of numbers can be multiplied, added and compared.'],
 ['A model is predicting the word after the third word of a sentence. Which words may it use?',['Only the third','The first three','The whole sentence'],1,'Everything up to now. The later words are what it is trying to predict.'],
 ['A model guessed wrong during practice. What does training do?',['Adds an if-statement for that case','Adjusts its numbers slightly towards the right answer','Deletes the example'],1,'Training is many tiny adjustments to the model’s numbers.'],
 ['A wheel has a big slice and a small slice. You redraw it to make the big slice even bigger. What happens?',['The big one is picked even more often','Both are picked equally','The small one wins more'],0,'This is what a low “temperature” does to a model’s choices.'],
 ['You want to know if a student understood a topic. Which questions do you ask?',['The ones they practised','New ones they have not seen','Only the easiest ones'],1,'Models are tested the same way, on text they did not learn from.']
];
export const checks = [
 [['Encode “lamp bell lamp” with IDs assigned on first use.',['0, 1, 2','0, 1, 0','1, 0, 1'],1,'Lamp reuses ID 0 on its second occurrence.'],['What must travel with saved token IDs?',['The vocabulary mapping','A fresh random seed','Only the sentence length'],0,'The mapping gives each integer its original token.']],
 [['The input is [0, 1]. The weight rows are [2, 1] and [1, 3]. Which output appears?',['[2, 1]','[3, 4]','[1, 3]'],2,'Only the second source contributes.'],['A matrix has 3 input rows and 5 receiver columns. How many output values?',['3','5','15'],1,'Each output is a sum down one receiver column.']],
 [['How many neighboring pairs occur in a five-token excerpt?',['4','5','10'],0,'Each token except the last starts one pair.'],['Which cells change when “bell rings” is appended after “lamp”?',['Only bell → rings','lamp → bell and bell → rings','All cells in the bell row'],1,'Count the boundary pair as well as the new internal pair.']],
 [['Replace a word with another known ID at the same index. Which pair stays fixed?',['Word pair','Neither','Position pair'],2,'The position function still receives the same index.'],['What would make a learned embedding capture useful context?',['Sorting IDs','Updating its coordinates using a training objective','Increasing the ID by one'],1,'Updates can shape coordinates to improve predictions on examples.']],
 [['Visible values are 2 and 6 with shares 0.25 and 0.75. What is their mixture?',['4','5','8'],1,'0.25 × 2 + 0.75 × 6 = 5.'],['How many visible pairs are scored across four causal positions?',['4','16','10'],2,'The rows have 1 + 2 + 3 + 4 eligible entries.']],
 [['Why add the input vector back after attention?',['Provide a direct path for its information','Count tokens','Select a random word'],0,'The residual connection preserves a direct contribution from the input.'],['With three candidates and zero output weights, what is each initial probability?',['0','1/3','1'],1,'Equal scores give equal softmax shares that sum to one.']],
 [['A distribution is [0.2, 0.8]. A draw of 0.6 picks which entry?',['First','Second','Neither'],1,'The first interval ends at 0.2. The second extends to one.'],['With temperature 1, what happens to the original normalized shares?',['They reverse','They double','They stay the same'],2,'The exponent is one and their sum already equals one.']],
 [['The model gets 6/10 correct and the baseline 7/10. Which had higher accuracy?',['Model','Baseline','Equal'],1,'The baseline achieved 70% versus 60% on this set.'],['Why keep related copies of a story in the same data split?',['Avoid testing on near-duplicates of training examples','Make all stories equally long','Remove punctuation'],0,'Near-duplicates can reward memorization and inflate the estimate of generalization.']]
];
export const guides = [
 ['Hugging Face · Tokenizers','https://huggingface.co/learn/llm-course/chapter2/4','Compare word, character, and subword tokenization.'],
 ['Dive into Deep Learning · Linear Algebra','https://d2l.ai/chapter_preliminaries/linear-algebra.html','Work through dot products and matrix multiplication.'],
 ['Jurafsky & Martin · N-gram Language Models (PDF)','https://web.stanford.edu/~jurafsky/slp3/3.pdf','Follow how neighboring-word counts become conditional probabilities.'],
 ['Google ML Crash Course · Embeddings','https://developers.google.com/machine-learning/crash-course/embeddings','Explore what distances between learned vectors can represent.'],
 ['Dive into Deep Learning · Attention Scoring and Masking','https://d2l.ai/chapter_attention/attention-scoring.html','Trace how masking changes which positions receive weight.'],
 ['Dive into Deep Learning · The Transformer Block','https://d2l.ai/chapter_transformers/transformer-block.html','Trace the shapes through attention, residual paths, and feed-forward layers.'],
 ['Hugging Face · Generation strategies','https://huggingface.co/docs/transformers/generation_strategies','Compare greedy next-token selection with sampling.'],
 ['Google ML Crash Course · Dividing the original dataset','https://developers.google.com/machine-learning/crash-course/overfitting/dividing-datasets','Decide which examples belong in training, validation, and testing.']
];
