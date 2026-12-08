import type { QuizItem } from '../../components/mdx/Blocks'

export const QUIZ: Record<string, QuizItem[]> = {
  token: [
    { q: 'Which pair does BPE merge at each step?', o: ['The longest pair', 'The adjacent pair that appears most often', 'A random pair', 'The pair that forms a dictionary word'], a: 1, w: 'That is BPE\'s only rule. “makan” (eat) became a token because it appears often, not because of any grammar rule.' },
    { q: 'Why do LLMs often miscount the letters in a word?', o: ['The model cannot count', 'The model sees tokens, not individual letters', 'Because the temperature is too high', 'Because the vocabulary is too small'], a: 1, w: '“strawberry” might be split into “str” and “awberry”, so the number of r\'s is not directly visible.' },
  ],
  embed: [
    { q: 'nn.Embedding(vocab, d) is essentially…', o: ['An activation function', 'A lookup table, equivalent to one-hot times a matrix', 'A convolutional layer', 'A tokenizer'], a: 1, w: 'The token with ID 3 takes row 3 of the vocab × d matrix.' },
    { q: 'Vocabulary 32,000 and d = 4,096. How many parameters in the embedding table?', o: ['36,096', '131,072,000', '4,096', '32,000'], a: 1, w: '32,000 × 4,096 = 131,072,000.' },
  ],
  attn: [
    { q: 'In the library analogy, the value is…', o: ['Your question', 'The label on the book\'s spine', 'The book\'s contents', 'The shelf number'], a: 2, w: 'Query = question, key = label, value = the contents taken according to how well they match.' },
    { q: 'Why are the scores divided by √d_k?', o: ['To be faster', 'So softmax does not saturate, since the dot product grows with dimension', 'To keep scores positive', 'So the causal mask works'], a: 1, w: 'The std of the dot product ≈ √d. Without the division, one token takes almost all the weight and the gradient is almost zero.' },
    { q: 'The causal mask fills scores for future tokens with…', o: ['0', '1', '−∞', 'the average score'], a: 2, w: 'e^(−∞) = 0, so after softmax their weights are exactly zero.' },
  ],
  mha: [
    { q: 'd = 1,024 with 16 heads. Dimension per head?', o: ['16', '32', '64', '1,024'], a: 2, w: '1,024 / 16 = 64.' },
    { q: 'Without positional encoding, attention…', o: ['Cannot be computed', 'Cannot tell the order of tokens apart', 'Becomes causal', 'Is more accurate'], a: 1, w: 'Shuffling the input only shuffles the output the same way: “dog bites man” and “man bites dog” are indistinguishable.' },
  ],
  block: [
    { q: 'Parameters per Transformer block are roughly…', o: ['4d²', '12d²', 'd³', '100d'], a: 1, w: 'QKV 3d², projection d², FFN 8d²: 12d² in total (+ 13d for biases and LayerNorm).' },
    { q: 'The order within one GPT-style block (pre-LN):', o: ['FFN, then attention, no residual', 'x + Attn(LN(x)), then x + FFN(LN(x))', 'LN(x + Attn(x)) only', 'Attn(FFN(x))'], a: 1, w: 'Attention to exchange information between tokens, FFN to process each token; each with LayerNorm and a residual.' },
  ],
  pretrain: [
    { q: 'Validation loss 2.0. Its perplexity?', o: ['2.0', 'about 7.4', '0.5', '20'], a: 1, w: 'e² ≈ 7.4: on average the model hesitates among about 7 choices.' },
    { q: 'For sentiment classification with limited labeled data, the best starting point?', o: ['Decoder-only from scratch', 'Encoder-only like BERT', 'An RNN', 'An encoder-decoder model without pretraining'], a: 1, w: 'A bidirectional representation suits understanding the whole text; just add one classification layer and fine-tune.' },
    { q: 'The KV cache stores…', o: ['The model weights', 'The keys and values of earlier tokens', 'The output probabilities', 'Gradients'], a: 1, w: 'During generation, old keys and values do not change, so they need not be recomputed. The price is memory.' },
  ],
  decode: [
    { q: 'Top-k = 2 on tea 0.47 and coffee 0.29 (the rest trimmed). Final probability of tea?', o: ['0.47', 'about 0.62', '0.5', '1'], a: 1, w: '0.47 / (0.47 + 0.285) ≈ 0.62.' },
    { q: 'Settings for extracting invoice numbers to JSON:', o: ['Temperature 1.5', 'Temperature 0', 'Top-p 0.99 and temperature 1', 'Top-k 50'], a: 1, w: 'One correct answer and the format must be consistent, so greedy.' },
  ],
  akhir: [
    { q: 'The symptom of forgetting the causal mask when training a generative model?', o: ['The loss does not fall', 'The loss falls very fast, but the model fails at generation', 'The model becomes an encoder', 'Parameters increase'], a: 1, w: 'The model “cheats” by seeing the next token during training, but at generation time that token does not exist yet.' },
    { q: 'Why did the Transformer replace the RNN?', o: ['Fewer parameters', 'It can be parallelized and connects distant tokens directly', 'It needs no data', 'It needs no GPU'], a: 1, w: 'RNNs process tokens in sequence and their long-range memory fades.' },
    { q: 'An LLM\'s output sounds very fluent. That means…', o: ['It must be correct', 'Its probability is high, but it is not necessarily factually correct', 'The model has fact-checked it', 'Its temperature is 0'], a: 1, w: 'Fluency comes from probability. Remember the mini-GPT writing “Budi makan sore.” (Budi eats afternoon.)' },
  ],
}
