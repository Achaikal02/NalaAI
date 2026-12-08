import type { QuizItem } from '../../components/mdx/Blocks'

export const QUIZ: Record<string, QuizItem[]> = {
  kerangka: [
    { q: 'The right first step when designing an AI system is…', o: ['Choosing the biggest model', 'Stating the problem, success metrics, and constraints', 'Setting up a vector database', 'Writing the API'], a: 1, w: 'Starting from the problem prevents the most expensive mistake: building a sophisticated system for the wrong problem.' },
    { q: 'Which of these is an operational metric?', o: ['Fraud losses prevented', 'PR-AUC', 'p95 latency and cost per request', 'Customer retention'], a: 2, w: 'Operational metrics keep the system healthy day to day; business metrics decide whether the project succeeded.' },
  ],
  estimasi: [
    { q: '600,000 requests a day with a peak factor of 5. Peak QPS is roughly…', o: ['7', '35', '600', '3,000'], a: 1, w: '600,000 / 86,400 ≈ 6.9 on average, times 5 ≈ 35.' },
    { q: 'In the RAG assistant case, the largest cost component per request is…', o: ['Output tokens', 'Input tokens (instructions + chunks)', 'Vector index memory', 'API gateway cost'], a: 1, w: '$0.006 of the $0.00975 comes from the 2,000 input tokens.' },
  ],
  tradeoff: [
    { q: 'Median latency is 1.7 seconds and the target is 3 seconds. Why can the target still be missed?', o: ['Medians are always wrong', 'The tail: 7.1% of requests still take longer than 3 seconds', 'Because p50 is larger than p95', 'Because of the cache'], a: 1, w: 'Users feel every request, so targets are written as percentiles such as p95.' },
    { q: 'The main risk of routing to a small model is…', o: ['Higher cost', 'Hard questions get sent to the small model by mistake', 'Latency always rises', 'The cache stops working'], a: 1, w: 'That is why quality is measured per route on the golden set, not just on average.' },
  ],
  rag: [
    { q: 'Where should access permissions for order data be enforced?', o: ['In the system prompt', 'In the tool code, with the user ID from the login session', 'In the tool description', 'In the cache'], a: 1, w: 'The LLM cannot ask for another user’s data if the tool never accepts an ID from text.' },
    { q: 'Why monitor “users asking again within 24 hours”?', o: ['To compute cost', 'Because “resolved without an agent” might mean the user gave up, not that they were satisfied', 'To retrain the embeddings', 'Because the law requires it'], a: 1, w: 'This metric separates problems that were solved from users who stopped trying.' },
  ],
  fraud: [
    { q: 'Why are history features computed on an asynchronous path and stored in a feature store?', o: ['To be more accurate', 'Because computing them in the payment path would use up the latency budget', 'Because the model can’t read raw data', 'So no monitoring is needed'], a: 1, w: 'The online store can be read in milliseconds, while recomputing history means reading thousands of rows.' },
    { q: 'What happens when the fraud model times out?', o: ['Every payment is rejected', 'The system falls back to simple rules and records it', 'Payments wait until the model recovers', 'The transaction is deleted'], a: 1, w: 'Slightly less accurate decisions are better than every payment failing.' },
    { q: 'Why do rejected transactions complicate retraining?', o: ['The data is too big', 'Rejected transactions never get a label, so the training data is biased', 'Because their PSI is high', 'Because it violates privacy'], a: 1, w: 'Many teams let a small share of low-to-medium-risk transactions through at random to get unbiased labels.' },
  ],
  responsible: [
    { q: 'Precision is equal across segments, but new accounts have almost twice the FPR of old ones. Why?', o: ['A bug in the model', 'The base fraud rate differs between segments', 'The threshold is too high', 'Too little data'], a: 1, w: 'With different base rates, precision, FPR, and recall can’t all be equalized unless the model is perfect.' },
    { q: 'Which personal data do the regexes in pii.py miss?', o: ['Email', 'NIK', 'People’s names', 'Phone numbers'], a: 2, w: 'Names and addresses need an NER model or a personal data detection service.' },
  ],
  interview: [
    { q: 'The first thing to do in a system design session is…', o: ['Name a model and a vector database', 'Clarify the goal, scale, and constraints', 'Write code', 'Draw a complete diagram'], a: 1, w: 'The most common mistake is naming a model straight away without asking about the goal and scale.' },
    { q: 'What makes a STAR story most convincing?', o: ['A long list of technologies', 'Numbers, your own decisions and their reasons, and what you’d change', 'A very long story', 'Avoiding any mention of failures'], a: 1, w: 'Reflection such as “if I did it again, I would…” shows technical maturity.' },
  ],
  akhir: [
    { q: 'The aspect with the largest weight in the capstone rubric is…', o: ['Model sophistication', 'Honest evaluation', 'UI design', 'Number of features'], a: 1, w: 'Honest evaluation weighs 25%: a baseline, an evaluation set built before tuning, no leakage, and bad results reported too.' },
    { q: 'A credit model has equal precision across age groups, but the rejection rate of qualified applicants differs a lot. What do you report?', o: ['The model is fair', 'Full per-group metrics, the trade-offs, and mitigation options to decide with business, legal, and risk', 'Just remove the age feature', 'Nothing needs reporting'], a: 1, w: 'The engineer’s job is to measure, explain the trade-offs with numbers, and provide options.' },
  ],
}
