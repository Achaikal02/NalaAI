import type { QuizItem } from '../../components/mdx/Blocks'

export const QUIZ: Record<string, QuizItem[]> = {
  siklus: [
    { q: 'Why are ML failures in production often called “silent”?', o: ['Because servers crash without logs', 'Because the model keeps producing reasonable-looking numbers even as its quality drops', 'Because there are no users', 'Because errors are logged in a separate file'], a: 1, w: 'There is no exception. The decline only shows up if the input, output, and performance are measured actively.' },
    { q: 'Features are computed differently in training and in the API. This is called…', o: ['Concept drift', 'Training-serving skew', 'Overfitting', 'Label delay'], a: 1, w: 'Prevent it with one feature code path for both, the feature list in the metadata, and tests that compare results.' },
  ],
  tracking: [
    { q: 'Two models have different metrics but the same data hash. The difference comes from…', o: ['The data', 'The code or parameters', 'A wrong hash', 'It cannot be known'], a: 1, w: 'The same hash proves the data is exactly the same, so the difference comes from code, parameters, or the environment.' },
    { q: 'In the mini-project experiment, why is the depth-8 model the worst?', o: ['Its learning rate is too small', 'It overfits the training data', 'Its data is different', 'A bug in MLflow'], a: 1, w: 'A model that is too deep memorizes the training data. The shallowest model (depth 3) is actually the best.' },
  ],
  registry: [
    { q: 'Why should the threshold be stored in the model metadata, not in the API code?', o: ['To keep the file small', 'Because the optimal threshold depends on a particular model’s score distribution', 'Because FastAPI requires it', 'To make it faster'], a: 1, w: 'If the model is replaced but the old threshold stays in the code, the review or pass decisions can go haywire.' },
    { q: 'Which format is dangerous to load from an untrusted source?', o: ['XGBoost JSON', 'ONNX', 'pickle', 'safetensors'], a: 2, w: 'A pickle file can run any Python code when it is loaded.' },
  ],
  serving: [
    { q: 'A request contains "hour": 27. What happens in the mini-project API?', o: ['The model produces a score', 'Pydantic rejects it with status 422 before the model is called', 'A 500 server error', 'The hour is rounded to 23'], a: 1, w: 'Validation at the front door keeps impossible inputs from becoming reasonable-looking predictions.' },
    { q: 'Why is a batch of 100 transactions about 70 times more efficient per transaction?', o: ['The model is different', 'The fixed cost per request is shared across 100 transactions', 'Batches skip validation', 'Batches use a GPU'], a: 1, w: 'HTTP parsing, validation, the DataFrame, and the model call have a fixed cost that gets shared.' },
    { q: 'Where should the model be loaded?', o: ['On every request', 'Once when the app starts', 'In the user’s browser', 'Every hour'], a: 1, w: 'Loading on every request sends latency soaring and wastes CPU.' },
  ],
  docker: [
    { q: 'Which release strategy makes no user decision depend on the new model?', o: ['Canary', 'Blue-green', 'Shadow', 'Replace directly'], a: 2, w: 'The new model gets a copy of the traffic, but its decisions are not used.' },
    { q: 'Why does the mini-project’s Docker image use USER appuser?', o: ['To make it faster', 'So the app does not run as root and an attack does less damage', 'Because Python requires it', 'To make the image smaller'], a: 1, w: 'Running without root privileges limits what an attacker can do if the app is compromised.' },
  ],
  monitoring: [
    { q: 'A feature’s PSI is 0.35. That means…', o: ['Stable', 'Needs watching', 'Significant drift', 'The model is definitely broken'], a: 2, w: 'Above 0.2 means significant drift. First find out whether the change is real or a data bug.' },
    { q: 'The PR-AUC is 0.171 in both week 1 and week 8. The right conclusion?', o: ['The model is fine', 'They cannot be compared directly because the fraud share changed', 'The model improved', 'PSI must be 0'], a: 1, w: 'PR-AUC depends on the positive class share, which rose from about 1.5% to 3.2%.' },
    { q: 'Which drift signal can be computed without waiting for labels?', o: ['Recall', 'PR-AUC', 'The share of transactions sent to review', 'Precision'], a: 2, w: 'The review share comes straight from the model’s output; fraud labels can take weeks.' },
  ],
  cicd: [
    { q: 'What stops the CI pipeline when the quality gate fails?', o: ['A log message', 'A non-zero exit code', 'An email to the team', 'Deleting the model'], a: 1, w: 'sys.exit(1) fails the step, so the build and deploy steps never run.' },
    { q: 'The order of feature columns in the API gets swapped. Which test is most likely to catch it?', o: ['The health test', 'The behavior test: a suspicious transaction must be riskier', 'The missing-field test', 'The load test'], a: 1, w: 'Aggregate metrics can still look reasonable, but the direction of predictions for clear-cut examples will be wrong.' },
  ],
  akhir: [
    { q: 'A retrained model lowers cost, but the review share rises to 35%. Who should decide on its release?', o: ['The engineer alone', 'The business team, with the numbers presented clearly by the engineer', 'The model itself', 'No decision is needed'], a: 1, w: 'The review team’s capacity is a business constraint that has to go into the threshold and release decision.' },
    { q: 'A strong quality gate compares the new model with…', o: ['Fixed limits only', 'Fixed limits and the production model on the same test data', 'A random model', 'A competitor’s model'], a: 1, w: 'A model can clear fixed limits and still be worse than the one in use.' },
  ],
}
