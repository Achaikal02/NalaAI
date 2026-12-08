import type { ComponentType } from 'react'
import type { Lang } from '../lib/i18n'

export type Layer = 'Fondasi' | 'Model' | 'Aplikasi' | 'Produksi'

export type ModuleMeta = {
  no: number
  slug: string
  title: string
  short: string
  weeks: string
  layer: Layer
  lede: string
  topics: string[]
  outcome: string
  labs?: number
  /** Modul yang sudah tersedia memiliki loader konten MDX. */
  load?: () => Promise<{ default: ComponentType }>
  /** Versi bahasa Inggris (kalau sudah diterjemahkan). */
  loadEn?: () => Promise<{ default: ComponentType }>
}

type Txt = { title: string; short: string; lede: string; topics: string[]; outcome: string }
const EN: Record<string, Txt> = {
  matematika: { title: 'Mathematics for AI', short: 'Math', lede: 'Vectors, matrices, derivatives, and probability, explained through intuition, hand calculations, simulations you can play with, and Python code that runs right in your browser.', topics: ['Vectors & cosine similarity', 'Matrix multiplication', 'Derivatives & chain rule', 'Gradient descent', 'Bayes & MLE', 'Cross-entropy'], outcome: 'Linear regression from scratch' },
  'python-cs': { title: 'Python & CS for AI Engineers', short: 'Python & CS', lede: 'Vectorization, data structures, clean code, testing, async, and Git: the habits that separate notebook code from code a team can rely on.', topics: ['NumPy vectorization', 'Complexity & data structures', 'Project structure', 'pytest', 'async for LLM APIs', 'Git'], outcome: 'A tested Python package' },
  'ml-klasik': { title: 'Classical Machine Learning in Depth', short: 'Classical ML', lede: 'Bias and variance, regularization, honest validation, metrics that match business costs, and how XGBoost works from the inside.', topics: ['Bias-variance', 'Regularization', 'Validation & leakage', 'Metrics & thresholds', 'Gradient boosting', 'SHAP'], outcome: 'Gradient boosting from scratch' },
  'deep-learning': { title: 'Deep Learning Fundamentals', short: 'Deep learning', lede: 'Neurons, backpropagation, your own autograd, optimizers, initialization, normalization, CNNs, and the PyTorch training loop.', topics: ['Backpropagation', 'Mini autograd', 'Momentum & Adam', 'Initialization & normalization', 'CNN', 'PyTorch training loop'], outcome: 'An autograd that matches PyTorch' },
  transformer: { title: 'NLP & Transformers', short: 'Transformers', lede: 'Tokenization, embeddings, attention, the Transformer block, pretraining, and decoding, finishing with your own mini-GPT.', topics: ['Tokenization', 'Embeddings', 'Self-attention', 'Transformer block', 'Pretraining', 'Decoding'], outcome: 'An Indonesian-language mini-GPT' },
  'llm-rag': { title: 'LLM Engineering & RAG', short: 'LLM & RAG', lede: 'Systematic prompting, structured output, function calling, retrieval, RAG pipelines, evaluation, cost, and security for LLM applications.', topics: ['Prompt engineering', 'Structured output', 'BM25 & embeddings', 'RAG pipeline', 'recall@k & MRR', 'Prompt injection'], outcome: 'A measurable RAG pipeline' },
  agents: { title: 'AI Agents', short: 'Agents', lede: 'The ReAct loop, tool design, planning, memory, multi-agent setups, guardrails, and robustness testing with fault injection.', topics: ['ReAct loop', 'Tool design', 'Parallel planning', 'Memory', 'Guardrails', 'Agent evaluation'], outcome: 'A working agent framework' },
  'fine-tuning': { title: 'Fine-tuning & Model Adaptation', short: 'Fine-tuning', lede: 'Prompting, RAG, or fine-tuning; catastrophic forgetting; LoRA from scratch; instruction tuning; quantization; and memory requirements.', topics: ['When to fine-tune', 'Transfer learning', 'LoRA from scratch', 'Instruction tuning', 'Quantization', 'GPU memory'], outcome: 'LoRA on the mini-GPT' },
  mlops: { title: 'MLOps & Deployment', short: 'MLOps', lede: 'Experiment tracking, model registry, a tested FastAPI service, Docker, gradual rollouts, drift monitoring, and a CI pipeline with quality gates.', topics: ['MLflow', 'Model registry', 'FastAPI', 'Docker & canary', 'Drift & PSI', 'CI/CD for ML'], outcome: 'An end-to-end fraud service' },
  'system-design': { title: 'Capstone & AI System Design', short: 'System design', lede: 'Putting it all together into a complete AI system: cost estimates, architecture trade-offs, case studies, responsible AI, interview prep, and a capstone project.', topics: ['7-step framework', 'Back-of-envelope estimates', 'Tail latency', 'RAG & fraud case studies', 'Fairness & privacy', 'Interviews'], outcome: 'A portfolio capstone project' },
}
const LAYER_EN: Record<Layer, [string, string]> = {
  Fondasi: ['Foundations', 'The math and coding habits used in every later module.'],
  Model: ['Models', 'How models learn: from decision trees to Transformers.'],
  Aplikasi: ['Applications', 'Building products with LLMs: RAG, agents, and fine-tuning.'],
  Produksi: ['Production', 'Getting models to users and designing complete systems.'],
}
export const layerName = (l: Layer, lang: Lang) => (lang === 'en' ? LAYER_EN[l][0] : l)
export const layerDesc = (l: Layer, lang: Lang) => (lang === 'en' ? LAYER_EN[l][1] : LAYERS.find(x => x.name === l)!.desc)

/** Metadata modul dalam bahasa aktif. `load` null = belum tersedia di bahasa itu. */
export function localize(m: ModuleMeta, lang: Lang) {
  const e = EN[m.slug]
  const base = lang === 'en' && e ? e : { title: m.title, short: m.short, lede: m.lede, topics: m.topics, outcome: m.outcome }
  return {
    ...m, ...base,
    weeks: lang === 'en' ? m.weeks.replace('Minggu', 'Week') : m.weeks,
    layerLabel: layerName(m.layer, lang),
    load: lang === 'en' ? m.loadEn : m.load,
    /** Konten ada di bahasa lain tapi belum diterjemahkan. */
    untranslated: lang === 'en' && !m.loadEn && !!m.load,
  }
}
export type LocalModule = ReturnType<typeof localize>

export const LAYERS: { name: Layer; desc: string }[] = [
  { name: 'Fondasi', desc: 'Bahasa matematika dan kebiasaan kode yang dipakai di semua modul berikutnya.' },
  { name: 'Model', desc: 'Cara model belajar: dari pohon keputusan sampai Transformer.' },
  { name: 'Aplikasi', desc: 'Membangun produk dengan LLM: RAG, agent, dan fine-tuning.' },
  { name: 'Produksi', desc: 'Membawa model ke pengguna dan merancang sistem utuh.' },
]

export const MODULES: ModuleMeta[] = [
  {
    no: 1, slug: 'matematika', title: 'Matematika untuk AI', short: 'Matematika', weeks: 'Minggu 1–2', layer: 'Fondasi',
    lede: 'Vektor, matriks, turunan, dan probabilitas, dijelaskan lewat intuisi, hitungan manual, simulasi yang bisa kamu putar sendiri, dan kode Python yang berjalan langsung di browser.',
    topics: ['Vektor & cosine similarity', 'Perkalian matriks', 'Turunan & chain rule', 'Gradient descent', 'Bayes & MLE', 'Cross-entropy'],
    outcome: 'Linear regression dari nol', labs: 17,
    load: () => import('../content/modul-1/index.mdx'),
    loadEn: () => import('../content/modul-1/index.en.mdx'),
  },
  {
    no: 2, slug: 'python-cs', title: 'Python & CS untuk AI Engineer', short: 'Python & CS', weeks: 'Minggu 1–2', layer: 'Fondasi',
    lede: 'Vektorisasi, struktur data, kode yang rapi, testing, async, dan Git: kebiasaan yang membedakan kode notebook dengan kode yang siap dipakai tim.',
    topics: ['Vektorisasi NumPy', 'Kompleksitas & struktur data', 'Struktur proyek', 'pytest', 'async untuk API LLM', 'Git'],
    outcome: 'Package Python dengan test', labs: 9,
    load: () => import('../content/modul-2/index.mdx'),
    loadEn: () => import('../content/modul-2/index.en.mdx'),
  },
  {
    no: 3, slug: 'ml-klasik', title: 'Machine Learning Klasik Mendalam', short: 'ML klasik', weeks: 'Minggu 3', layer: 'Model',
    lede: 'Bias dan variance, regularisasi, validasi yang jujur, metrik yang sesuai biaya bisnis, dan cara kerja XGBoost dari dalam.',
    topics: ['Bias-variance', 'Regularisasi', 'Validasi & leakage', 'Metrik & threshold', 'Gradient boosting', 'SHAP'],
    outcome: 'Gradient boosting buatan sendiri',
    labs: 10,
    load: () => import('../content/modul-3/index.mdx'),
    loadEn: () => import('../content/modul-3/index.en.mdx'),
  },
  {
    no: 4, slug: 'deep-learning', title: 'Deep Learning Fundamental', short: 'Deep learning', weeks: 'Minggu 4–5', layer: 'Model',
    lede: 'Neuron, backpropagation, autograd buatan sendiri, optimizer, inisialisasi, normalisasi, CNN, dan training loop PyTorch.',
    topics: ['Backpropagation', 'Autograd mini', 'Momentum & Adam', 'Inisialisasi & normalisasi', 'CNN', 'Training loop PyTorch'],
    outcome: 'Autograd yang cocok dengan PyTorch',
    labs: 11,
    load: () => import('../content/modul-4/index.mdx'),
    loadEn: () => import('../content/modul-4/index.en.mdx'),
  },
  {
    no: 5, slug: 'transformer', title: 'NLP & Transformer', short: 'Transformer', weeks: 'Minggu 6', layer: 'Model',
    lede: 'Tokenisasi, embedding, attention, blok Transformer, pretraining, dan decoding, ditutup dengan membangun mini-GPT sendiri.',
    topics: ['Tokenisasi', 'Embedding', 'Self-attention', 'Blok Transformer', 'Pretraining', 'Decoding'],
    outcome: 'Mini-GPT berbahasa Indonesia',
    labs: 9,
    load: () => import('../content/modul-5/index.mdx'),
    loadEn: () => import('../content/modul-5/index.en.mdx'),
  },
  {
    no: 6, slug: 'llm-rag', title: 'LLM Engineering & RAG', short: 'LLM & RAG', weeks: 'Minggu 7–8', layer: 'Aplikasi',
    lede: 'Prompt yang sistematis, structured output, function calling, retrieval, pipeline RAG, evaluasi, biaya, dan keamanan aplikasi LLM.',
    topics: ['Prompt engineering', 'Structured output', 'BM25 & embedding', 'Pipeline RAG', 'recall@k & MRR', 'Prompt injection'],
    outcome: 'Pipeline RAG yang terukur',
    labs: 9,
    load: () => import('../content/modul-6/index.mdx'),
    loadEn: () => import('../content/modul-6/index.en.mdx'),
  },
  {
    no: 7, slug: 'agents', title: 'AI Agents', short: 'Agents', weeks: 'Minggu 9', layer: 'Aplikasi',
    lede: 'Loop ReAct, desain tool, perencanaan, memori, multi-agent, guardrail, dan evaluasi ketahanan dengan fault injection.',
    topics: ['Loop ReAct', 'Desain tool', 'Perencanaan paralel', 'Memori', 'Guardrail', 'Evaluasi agent'],
    outcome: 'Kerangka agent yang berjalan',
    labs: 8,
    load: () => import('../content/modul-7/index.mdx'),
    loadEn: () => import('../content/modul-7/index.en.mdx'),
  },
  {
    no: 8, slug: 'fine-tuning', title: 'Fine-tuning & Adaptasi Model', short: 'Fine-tuning', weeks: 'Minggu 10', layer: 'Aplikasi',
    lede: 'Prompting, RAG, atau fine-tuning; catastrophic forgetting; LoRA dari nol; instruction tuning; quantization; dan kebutuhan memori.',
    topics: ['Kapan fine-tuning', 'Transfer learning', 'LoRA dari nol', 'Instruction tuning', 'Quantization', 'Memori GPU'],
    outcome: 'LoRA pada mini-GPT',
    labs: 8,
    load: () => import('../content/modul-8/index.mdx'),
    loadEn: () => import('../content/modul-8/index.en.mdx'),
  },
  {
    no: 9, slug: 'mlops', title: 'MLOps & Deployment', short: 'MLOps', weeks: 'Minggu 11', layer: 'Produksi',
    lede: 'Experiment tracking, model registry, API FastAPI yang dites, Docker, rilis bertahap, monitoring drift, dan pipeline CI dengan gerbang kualitas.',
    topics: ['MLflow', 'Model registry', 'FastAPI', 'Docker & canary', 'Drift & PSI', 'CI/CD untuk ML'],
    outcome: 'Layanan fraud end-to-end',
    labs: 8,
    load: () => import('../content/modul-9/index.mdx'),
    loadEn: () => import('../content/modul-9/index.en.mdx'),
  },
  {
    no: 10, slug: 'system-design', title: 'Capstone & AI System Design', short: 'System design', weeks: 'Minggu 12', layer: 'Produksi',
    lede: 'Menyusun semuanya menjadi sistem AI utuh: estimasi biaya, trade-off arsitektur, studi kasus, responsible AI, persiapan interview, dan proyek capstone.',
    topics: ['Kerangka 7 langkah', 'Estimasi kasar', 'Tail latency', 'Studi kasus RAG & fraud', 'Fairness & privasi', 'Interview'],
    outcome: 'Proyek capstone portofolio',
    labs: 8,
    load: () => import('../content/modul-10/index.mdx'),
    loadEn: () => import('../content/modul-10/index.en.mdx'),
  },
]

export const findModule = (slug?: string) => MODULES.find(m => m.slug === slug)
