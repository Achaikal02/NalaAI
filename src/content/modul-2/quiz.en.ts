import type { QuizItem } from '../../components/mdx/Blocks'

export const QUIZ: Record<string, QuizItem[]> = {
  numpy: [
    { q: 'Why is (arr * arr).sum() so much faster than a Python for loop?', o: ['NumPy uses the GPU', 'The numbers are stored side by side and processed by a compiled C loop', 'Python limits loops to 1,000 elements', 'NumPy skips some elements'], a: 1, w: 'A NumPy array has one type and is packed tightly in memory, so C code processes it without per-element type checks, sometimes several numbers at once (SIMD). NumPy does not use the GPU.' },
    { q: 'What is the resulting shape of (5, 1) + (3,)?', o: ['(5, 3)', '(5, 1)', '(3,)', 'Error'], a: 0, w: 'Align from the right: 1 with 3 → 3; 5 with (missing = 1) → 5. The result is (5, 3).' },
    { q: 'y_pred has shape (100, 1) and y has shape (100,). What happens to ((y_pred - y) ** 2).mean()?', o: ['A shape mismatch error', 'The correct result', 'It silently averages a 100 × 100 matrix, so the MSE is wrong', 'NumPy flattens y_pred automatically'], a: 2, w: 'Broadcasting builds a (100, 100) matrix with no error. Use .ravel() and shape asserts.' },
  ],
  struktur: [
    { q: 'You need to check 50,000 IDs against a blocklist of 1 million IDs. Which data structure for the blocklist?', o: ['list', 'set', 'tuple', 'a sorted list searched from the front'], a: 1, w: 'A set uses hashing: each check is O(1) on average. With a list, each check is O(n).' },
    { q: 'Which structure fits storing the last 10 messages of a chat history (dropping the oldest)?', o: ['dict', 'heapq', 'collections.deque(maxlen=10)', 'set'], a: 2, w: 'A deque adds and removes at both ends in O(1), and maxlen drops the oldest element automatically.' },
    { q: 'The context length grows from 2,000 to 8,000 tokens. Roughly how many times more attention compute?', o: ['4×', '8×', '16×', '2×'], a: 2, w: 'Attention is O(n²): a context 4× longer → 4² = 16× the compute.' },
  ],
  kode: [
    { q: 'By scikit-learn convention, what does fit() return?', o: ['Predictions', 'None', 'self (the model object itself)', 'The final loss'], a: 2, w: 'Returning self allows model.fit(X, y).predict(X_new) in one line.' },
    { q: 'What is @dataclass(frozen=True) good for in a training config?', o: ['It makes training faster', 'The config cannot be changed after creation, so experiments stay consistent', 'It saves the config to a database', 'It checks types at runtime'], a: 1, w: 'frozen stops hyperparameters changing halfway through, and the config is easy to log.' },
    { q: 'Where should an LLM API key be stored?', o: ['In config.py', 'In the README', 'In an environment variable or a .env file listed in .gitignore', 'In a notebook'], a: 2, w: 'A key in the code gets committed with it. Bots can find it on public GitHub within minutes.' },
  ],
  testing: [
    { q: 'Why do tests matter more in ML code than in a lot of ordinary code?', o: ['ML code is longer', 'ML bugs are often silent: the model still produces numbers, they are just wrong', 'pytest only works for ML', 'ML models cannot be debugged'], a: 1, w: 'A wrong model rarely crashes. It keeps running and gives incorrect numbers, so you need tests that check its behavior.' },
    { q: 'Which pytest tool compares 0.1 + 0.2 with 0.3?', o: ['assert ==', 'pytest.approx', 'pytest.raises', 'pytest.fixture'], a: 1, w: 'On a computer 0.1 + 0.2 = 0.30000000000000004. pytest.approx compares with a tolerance.' },
    { q: 'The bedroom-weight test fails: 36.6 when the true rule is 40. The right first step?', o: ['Loosen the tolerance to 20%', 'Delete the test', 'Find the cause, for example by comparing with least squares and checking the data size', 'Change the seed until it passes'], a: 2, w: 'In this module the cause was too little data (200 houses), and least squares gave the same number. The fix was 2,000 houses of test data, not a looser tolerance.' },
  ],
  async: [
    { q: '20 API calls of 1 second each run with asyncio.gather and no limit. Roughly how long in total?', o: ['20 seconds', 'About 1 second', '10 seconds', '0.05 seconds'], a: 1, w: 'They all wait together, so the total ≈ the slowest request, about 1 second.' },
    { q: 'Why does time.sleep(1) inside async def ruin the benefit of async?', o: ['time.sleep is inaccurate', 'time.sleep blocks the whole event loop, so no other task can run', 'time.sleep only works with threads', 'There is no problem'], a: 1, w: 'Use await asyncio.sleep(), which hands control back to the event loop while waiting.' },
    { q: 'Heavy feature engineering on 10 million rows with the CPU at 100%. The right choice?', o: ['asyncio', 'NumPy vectorization, or multiprocessing if it cannot be vectorized', 'Adding await', 'threading'], a: 1, w: 'The work is CPU-bound. Async only helps when something is being waited on; threads are limited by the GIL.' },
  ],
  git: [
    { q: 'Which commit message is most useful?', o: ['update', 'fix bug', 'fix: flatten y_pred so MSE does not broadcast to (n, n)', 'final_v2'], a: 2, w: 'The type: summary format (Conventional Commits) explains straight away what changed and why.' },
    { q: 'A .env file with an API key was pushed to GitHub. First step?', o: ['Delete the file and commit again', 'Revoke the key in the API provider’s dashboard and create a new one', 'Make the repository private', 'Add .env to .gitignore'], a: 1, w: 'The key is still in the Git history and may already have been copied by bots. Assume it leaked: revoke it first, then clean up the repo.' },
  ],
  akhir: [
    { q: 'What is the best order of steps when your preprocessing code is slow?', o: ['Go straight to multiprocessing', 'Measure first, then vectorize loops and choose the right data structures', 'Switch to asyncio', 'Add more RAM'], a: 1, w: 'Measure with timeit or a profiler. Most cases are solved with vectorization and the right data structures.' },
    { q: 'What makes a portfolio repository stand out immediately to recruiters?', o: ['Lots of notebooks', 'Automated tests, a clear README, and CI', 'Long file names', 'A large number of commits'], a: 1, w: 'Tests and CI show that you write code a team can trust and use.' },
  ],
}
