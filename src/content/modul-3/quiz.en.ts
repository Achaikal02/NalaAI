import type { QuizItem } from '../../components/mdx/Blocks'

export const QUIZ: Record<string, QuizItem[]> = {
  bv: [
    { q: 'Training MSE 0.02 and validation MSE 0.95. Diagnosis?', o: ['Underfit', 'Overfit', 'Just right', 'Broken validation data'], a: 1, w: 'A large gap between training and validation is a sign of high variance: the model memorizes the training data.' },
    { q: 'The most powerful cure for overfitting is usually…', o: ['A more complex model', 'More training data', 'A larger learning rate', 'Deleting the validation data'], a: 1, w: 'With more data, the model does not have enough freedom to memorize every point. Try the training-size slider in the lab.' },
    { q: 'Training error falls below the noise floor. What does that mean?', o: ['The model is excellent', 'The model has started memorizing random noise', 'There is a bug in MSE', 'Too little data to compute'], a: 1, w: 'Noise cannot be predicted. If it is "successfully" predicted on training data, that is memorization that does not carry over to new data.' },
  ],
  reg: [
    { q: 'Which regularization can set weights to exactly zero?', o: ['Ridge (L2)', 'Lasso (L1)', 'Both', 'Neither'], a: 1, w: 'The |w| penalty makes coordinate descent cut small weights exactly to zero, so Lasso also selects features.' },
    { q: 'Why must features be standardized before Ridge or Lasso?', o: ['Only to make training faster', 'The penalty depends on weight size, which depends on feature scale', 'To make weights positive', 'It is not needed'], a: 1, w: 'Features with large units need small weights, so the penalty is unfair without standardization.' },
    { q: 'Ridge α is raised very high. What happens?', o: ['Overfitting', 'All weights approach zero and the model underfits', 'The model does not change', 'Weights become infinite'], a: 1, w: 'A penalty that is too harsh makes the model little more than a mean predictor.' },
  ],
  valid: [
    { q: 'Three years of daily sales data. Which cross-validation scheme?', o: ['Random K-Fold', 'Stratified K-Fold', 'TimeSeriesSplit', 'Leave-one-out'], a: 2, w: 'Training data must always come before validation data, otherwise the model "sees the future".' },
    { q: 'Which of these is data leakage?', o: ['Using a pipeline for scaling', 'Feature selection on all the data before cross-validation', 'Using a stratified split', 'Keeping the test data until the end'], a: 1, w: 'The validation data helps choose the features. In the lab, even pure random data looks well above 50%.' },
    { q: 'Why should test data be touched only once?', o: ['To save time', 'If it is used to choose models repeatedly, it becomes validation data and its score is too optimistic', 'Because it is small', 'A scikit-learn rule'], a: 1, w: 'Every decision based on the test score leaks a little test information into the model.' },
  ],
  metrik: [
    { q: 'Out of 200 fraud cases, the model catches 150 with 50 false alarms. What is the precision?', o: ['75%', '80%', '25%', '60%'], a: 0, w: 'Precision = TP / (TP + FP) = 150 / 200 = 75%. Recall is also 150/200 = 75%.' },
    { q: 'FN costs Rp1 million, FP costs Rp100,000. The theoretical threshold t* is roughly?', o: ['0.5', '0.09', '0.9', '0.01'], a: 1, w: 't* = 100,000 / (100,000 + 1,000,000) ≈ 0.09.' },
    { q: 'For fraud at a 1% rate, which summary metric is most honest?', o: ['Accuracy', 'ROC-AUC alone', 'PR-AUC', 'MSE'], a: 2, w: 'PR-AUC looks only at the positive class. A random model has a PR-AUC around the positive rate, 0.01.' },
  ],
  tree: [
    { q: 'A group has 5 churners and 5 stayers. Its Gini?', o: ['0', '0.25', '0.5', '1'], a: 2, w: '1 − (0.5² + 0.5²) = 0.5, the maximum for two classes.' },
    { q: 'Which hyperparameter stops a tree from making leaves with 1–2 samples?', o: ['max_depth alone', 'min_samples_leaf', 'learning_rate', 'n_estimators'], a: 1, w: 'min_samples_leaf forbids leaves that are too small, so noise is not memorized. Try it in the 2D tree lab.' },
  ],
  boost: [
    { q: 'What does each new tree learn in gradient boosting (MSE loss)?', o: ['The original target', 'The residual of the current combined prediction', 'The most important feature', 'The previous tree\'s prediction'], a: 1, w: 'The residual y − ŷ is the negative gradient of MSE. The new tree steps in that direction, times the learning rate.' },
    { q: 'G = −120, H = 5, λ = 1. What is the leaf weight w*?', o: ['24', '−20', '20', '−24'], a: 2, w: 'w* = −G/(H + λ) = 120/6 = 20.' },
    { q: 'Random Forest mainly reduces…', o: ['Bias', 'Variance', 'Noise', 'The number of features'], a: 1, w: 'Averaging many different deep trees makes their random errors cancel out.' },
  ],
  akhir: [
    { q: 'Fraud model: 99% accuracy, 1% fraud in the data. Your first question?', o: ['Which model was used?', 'What are its recall, precision, and PR-AUC?', 'How long did training take?', 'GPU or not?'], a: 1, w: 'A model that always answers "normal" also gets 99% accuracy.' },
    { q: 'SMOTE is applied to all the data before cross-validation. The result?', o: ['A more honest score', 'Leakage: synthetic samples in validation are twins of training samples', 'Faster training', 'No effect'], a: 1, w: 'Resampling may only be done on training data, inside each fold.' },
  ],
}
