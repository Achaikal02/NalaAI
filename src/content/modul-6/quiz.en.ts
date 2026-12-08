import type { QuizItem } from '../../components/mdx/Blocks'

export const QUIZ: Record<string, QuizItem[]> = {
  prompt: [
    { q: 'The main job of delimiter tags like <document> in a prompt is…', o: ['Making the prompt shorter', 'Separating instructions from the data being processed', 'Speeding up the model', 'Replacing the system prompt'], a: 1, w: 'The model can more easily tell the developer\'s commands from the material it is working on. It is also the first line of defense against prompt injection.' },
    { q: 'When is asking the model to write out its reasoning before answering not worth it?', o: ['Multi-step calculations', 'Complex analysis', 'Simple classification', 'Multi-step planning'], a: 2, w: 'For simple tasks, the extra step only adds cost and latency.' },
  ],
  structured: [
    { q: 'An LLM returns "total_rupiah": "1.25 million". The Pydantic validator will…', o: ['Convert it to 1250000', 'Reject it with a type error message', 'Store it as text', 'Ignore that field'], a: 1, w: 'That string cannot be parsed into an integer, so it is rejected. The error message is then sent back to the model.' },
    { q: 'Validation still fails after 3 retries. The right move?', o: ['Retry forever', 'Store the half-finished data', 'Log it and hand it to a person', 'Raise the temperature'], a: 2, w: 'An honest fallback beats burning money or silently storing wrong data.' },
  ],
  tools: [
    { q: 'In function calling, who runs the function?', o: ['The LLM', 'Our application code', 'The API provider', 'The user'], a: 1, w: 'The model only writes a request. Our code validates it, runs it, and sends the result back.' },
    { q: 'Where should the order access check happen?', o: ['In the system prompt', 'Inside the tool code', 'In the tool description', 'Left to the model'], a: 1, w: 'Instructions in a prompt can be circumvented. A check in code does not depend on the model.' },
  ],
  retrieval: [
    { q: 'To find an exact promo code like "HEMAT2026", the most reliable method is…', o: ['Dense retrieval', 'Sparse retrieval such as BM25', 'Random guessing', 'A reranker alone'], a: 1, w: 'Exact string matching is the main strength of sparse retrieval.' },
    { q: 'The correct document is at ranks 1, 2, and 4 for three questions. The MRR?', o: ['0.583', '0.333', '0.75', '1'], a: 0, w: '(1 + 0.5 + 0.25) / 3 ≈ 0.583.' },
    { q: 'On the English TokoKita FAQ, hybrid BM25 + n-gram had the best MRR. On the Indonesian version it…', o: ['Was also best', 'Had a lower recall@1 than n-grams alone', 'Was identical', 'Could not be measured'], a: 1, w: '52% versus 64%. A technique that is usually good still has to be proven by evaluation on your own data.' },
  ],
  rag: [
    { q: 'Why do chunks get an overlap?', o: ['To reduce the number of chunks', 'So a sentence at a chunk boundary stays whole in one of the chunks', 'To be faster', 'To make embeddings shorter'], a: 1, w: 'Without overlap, a phrase like “the My Orders menu” can be split in two.' },
    { q: 'RRF combines several retrievers based on…', o: ['Their raw scores', 'The rank of each document in each retriever', 'Document length', 'Word counts'], a: 1, w: 'BM25 scores and cosines are on different scales, so RRF only uses ranks: 1/(k + rank).' },
  ],
  eval: [
    { q: 'The correct document is not in the top k. What kind of error is it?', o: ['A generation error', 'A retrieval error', 'A tokenization error', 'Not an error'], a: 1, w: 'An LLM cannot answer correctly from a document it never saw. Fix the retriever, chunking, or the query.' },
    { q: 'An answer adds a voucher promise that is not in the documents. Which metric fails?', o: ['Recall@3', 'Faithfulness', 'Latency', 'MRR'], a: 1, w: 'Every claim in an answer must be supported by the documents. An added claim is a hallucination.' },
  ],
  prod: [
    { q: 'A 3,000-token system instruction is identical on every call. The most effective way to cut its cost?', o: ['Raise top-k', 'Prompt caching', 'Raise the temperature', 'Use a bigger model'], a: 1, w: 'The identical part of the prompt is processed once and reused at a much lower price.' },
    { q: 'Indirect prompt injection comes from…', o: ['The user typing it directly', 'Data the model reads, such as documents or emails', 'A bug in the model', 'High temperature'], a: 1, w: 'That is why even legitimate users can be victims, and the defenses must live in code and tools.' },
  ],
  akhir: [
    { q: 'A RAG chatbot is often wrong. The most useful first step?', o: ['Switch to the largest model', 'Measure recall@k on a golden set to separate retrieval from generation', 'Add as many documents as possible', 'Raise the temperature'], a: 1, w: 'If the correct document is not retrieved, no model, however smart, will help.' },
    { q: 'The most reliable way to stop a model leaking confidential documents?', o: ['A “do not leak” instruction in the prompt', 'An access filter in the retriever so the document is never retrieved', 'Temperature 0', 'Few-shot examples'], a: 1, w: 'A document that never enters the context cannot be leaked, whatever the user writes.' },
  ],
}
