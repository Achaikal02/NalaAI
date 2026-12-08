import type { QuizItem } from '../../components/mdx/Blocks'

export const QUIZ: Record<string, QuizItem[]> = {
  pilih: [
    { q: 'A product price list that changes every week is best given to the model through…', o: ['Fine-tuning every week', 'RAG', 'A higher temperature', 'Quantization'], a: 1, w: 'Frequently changing knowledge only needs the documents updated. RAG also gives a checkable source.' },
    { q: 'Fine-tuning makes the most sense for…', o: ['The latest facts', 'A behavior or style that must be consistent across thousands of calls', 'A very large set of private documents', 'Answers that need citations'], a: 1, w: 'Fine-tuning changes behavior permanently. Knowledge that changes or needs a source suits RAG better.' },
  ],
  transfer: [
    { q: 'After full fine-tuning, the loss on old sentences rises from 0.269 to 1.738. This is called…', o: ['Overfitting', 'Catastrophic forgetting', 'Vanishing gradients', 'Data leakage'], a: 1, w: 'The weights shift toward the new task, so the old ability breaks.' },
    { q: 'In this experiment, the most effective way to prevent forgetting without losing full fine-tuning’s accuracy?', o: ['A much smaller learning rate', 'Mixing 25% old data into every batch', 'Training from scratch', 'A larger LoRA rank'], a: 1, w: 'Replay: accuracy stays at 100%, and the old loss is 0.300, almost the same as before fine-tuning.' },
    { q: 'Why does the model trained from scratch on 300 sentences have an old loss of 5.556?', o: ['Its learning rate is too small', '300 sentences are far too few to learn a language from zero', 'The model is too big', 'A bug in the evaluation'], a: 1, w: 'Without pretraining, the model only memorizes the stall patterns and cannot form language beyond them.' },
  ],
  lora: [
    { q: 'Why is the B matrix in LoRA initialized to zero?', o: ['To train faster', 'So BA = 0 and the model starts identical to the pretrained one', 'To save memory', 'To keep the rank small'], a: 1, w: 'Training starts from the already-good pretrained model, not from one disrupted by a random change.' },
    { q: 'A 4,096 × 4,096 layer with LoRA r = 8. How many parameters are trained?', o: ['32,768', '65,536', '16,777,216', '8'], a: 1, w: 'A: 8 × 4,096 and B: 4,096 × 8, a total of 65,536, about 0.39% of the original layer.' },
    { q: 'What does the SVD of ΔW from full fine-tuning show?', o: ['The change is spread evenly across all directions', 'Most of the change is concentrated in a few directions', 'ΔW is always zero', 'ΔW looks like a random matrix'], a: 1, w: '4 of 96 directions capture 22–40% of the change, far above a random matrix (9–15%). That is the basis of LoRA.' },
  ],
  instruksi: [
    { q: 'In loss masking, the labels for instruction tokens are set to…', o: ['0', '−100, which cross_entropy ignores', '1', 'The same as the answer tokens'], a: 1, w: 'With ignore_index=-100, only the answer tokens contribute to the loss.' },
    { q: 'How do SFT and DPO data differ?', o: ['SFT needs a reward model', 'SFT uses one correct answer; DPO uses pairs of preferred and less preferred answers', 'DPO needs no data', 'There is no difference'], a: 1, w: 'DPO learns to tell the better answer apart without a separate reward model.' },
  ],
  quant: [
    { q: 'For the mini-GPT, which precision breaks the model completely?', o: ['8-bit', '4-bit', '2-bit', 'None'], a: 2, w: 'The 2-bit loss is 4.095, worse than random guessing. 4-bit only rises from 0.269 to 0.276.' },
    { q: 'Why is the quantization scale computed per row?', o: ['To make it faster', 'So one extreme value does not round the small weights in other rows to 0', 'To make the file bigger', 'Because PyTorch requires it'], a: 1, w: 'Value ranges can differ a lot between rows. A per-row scale keeps every row precise.' },
  ],
  memori: [
    { q: 'Rough memory per parameter for full fine-tuning with Adam and mixed precision?', o: ['2 bytes', '4 bytes', 'About 16 bytes', '64 bytes'], a: 2, w: 'Weights 2 + gradients 2 + 32-bit copy 4 + Adam state 8 = about 16 bytes, not counting activations.' },
    { q: 'Why can QLoRA fit fine-tuning of a large model on one GPU?', o: ['It uses no optimizer', 'The base weights are stored in 4-bit and frozen; gradients and Adam exist only for a small adapter', 'It trains every parameter in 2-bit', 'It needs no data'], a: 1, w: 'The base weights shrink about 4 times compared with 16-bit, and the training state exists only for the adapter parameters.' },
  ],
  eval: [
    { q: 'A complete evaluation of fine-tuning always covers…', o: ['Only the new task', 'The new task and a regression test of general abilities', 'Only the training loss', 'Only training speed'], a: 1, w: 'Like price accuracy and old loss in this experiment: both have to be looked at together.' },
    { q: 'The most honest baseline for judging whether fine-tuning is worth it?', o: ['A random model', 'The base model with a good prompt, and a RAG system', 'The same model before quantization', 'No baseline is needed'], a: 1, w: 'If fine-tuning does not clearly beat both, its cost and complexity are not worth it.' },
  ],
  akhir: [
    { q: 'In the mini-project, why doesn’t LoRA speed up training much?', o: ['There is a bug', 'The forward and backward passes still go through the whole model; the savings are in memory and storage', 'The rank is too large', 'The learning rate is too high'], a: 1, w: 'LoRA reduces the trained parameters, gradients, and optimizer state, but the computation still runs through the whole network.' },
    { q: 'The most sensible order of options when adapting a model?', o: ['Fine-tuning first, then prompting', 'Prompting, then RAG or fine-tuning if shown to be necessary', 'All three at once from the start', 'Quantization first'], a: 1, w: 'Start with the cheapest and quickest to change, and move up only when it is shown to be necessary.' },
  ],
}
