import type { QuizItem } from '../../components/mdx/Blocks'

export const QUIZ: Record<string, QuizItem[]> = {
  vektor: [
    { q: 'Vector a = [3, 4]. What is its length (L2 norm)?', o: ['7', '5', '25', '12'], a: 1, w: '√(3² + 4²) = √25 = 5. The number 7 is the L1 norm (|3| + |4|).' },
    { q: 'Two documents have a cosine similarity of 0.02. What does that mean?', o: ['Very similar', 'Almost unrelated', 'Opposite in meaning', 'The first document is longer'], a: 1, w: 'A value near 0 means the two vectors are almost perpendicular: the topics are almost unrelated.' },
    { q: 'Vector b is multiplied by 3. What happens to cos(a, b)?', o: ['It triples', 'It stays the same', 'It decreases', 'It becomes 3'], a: 1, w: 'Multiplying by a positive scalar does not change direction. The dot product triples, ‖b‖ also triples, so the ratio stays the same. You can prove it with the “b × 2” button in the lab.' },
    { q: 'Which model does not need feature scaling?', o: ['KNN', 'SVM', 'XGBoost', 'Neural network'], a: 2, w: 'Decision trees only compare values against thresholds, so feature scale has no effect.' },
  ],
  matriks: [
    { q: '(64 × 128) · (128 × 10) produces a matrix of what size?', o: ['64 × 10', '128 × 128', '64 × 128', 'Cannot be multiplied'], a: 0, w: 'The inner 128s match, and the result takes the outer numbers: 64 × 10.' },
    { q: 'How many parameters does nn.Linear(300, 100) have?', o: ['30,000', '30,100', '400', '30,300'], a: 1, w: '300 × 100 = 30,000 weights, plus 100 biases.' },
    { q: 'You get “mat1 and mat2 shapes cannot be multiplied (8x5 and 8x5)”. The most sensible fix?', o: ['Transpose the second matrix to 5 × 8', 'Add a row', 'Change the dtype to float64', 'Lower the learning rate'], a: 0, w: '(8 × 5)(5 × 8) = 8 × 8 is valid. Shape errors are almost always about a transpose or reshape.' },
    { q: 'What does the matrix [[0, −1], [1, 0]] do to the plane?', o: ['Rotates it 90° counterclockwise', 'Reflects it across the y-axis', 'Stretches the x-axis', 'Flattens it into a line'], a: 0, w: 'The first column (0, 1) is where î lands: (1, 0) rotates to (0, 1). Try the “Rotate 90°” preset in the lab.' },
  ],
  turunan: [
    { q: 'f(x) = x³. What is f′(2)?', o: ['8', '12', '6', '4'], a: 1, w: 'f′(x) = 3x², so f′(2) = 12.' },
    { q: 'The gradient of the loss with respect to w is +5. For the loss to go down, w should…', o: ['Increase', 'Decrease', 'Stay the same', 'Be multiplied by 5'], a: 1, w: 'A positive gradient means increasing w increases the loss. So move the other way: decrease w.' },
    { q: 'z = 3u and u = 2w. What is dz/dw?', o: ['5', '6', '1.5', '3'], a: 1, w: 'Chain rule: dz/dw = dz/du × du/dw = 3 × 2 = 6. Chained effects multiply, they do not add.' },
    { q: 'What is the numerical gradient used for in practice?', o: ['Replacing backprop during training', 'Checking a gradient you wrote yourself', 'Speeding up training', 'Choosing the learning rate'], a: 1, w: 'The numerical gradient is slow (two forward passes per weight), so it is only used to verify that an analytical gradient is correct.' },
  ],
  gd: [
    { q: 'The loss keeps rising and becomes NaN in early epochs. First suspect?', o: ['Learning rate too small', 'Learning rate too large', 'Too much data', 'Batch size 32'], a: 1, w: 'Steps that are too long overshoot the valley and bounce further out until the numbers explode.' },
    { q: 'L(w) = (2w − 10)², η = 0.05, and w is now 4. What is the next w?', o: ['4.4', '4.8', '3.6', '5'], a: 0, w: 'Gradient = 8 × 4 − 40 = −8. New w = 4 − 0.05 × (−8) = 4.4.' },
    { q: 'Why do gradient descent steps shrink near the minimum even though η is fixed?', o: ['Because the gradient shrinks', 'Because η is reduced automatically', 'Because the loss becomes negative', 'Because the batch gets smaller'], a: 0, w: 'Step = η × gradient. Near the bottom of the valley the slope is gentle, so the gradient and the step are small.' },
    { q: 'Writing batch_size=32 means you are using…', o: ['Mini-batch gradient descent', 'Pure SGD (1 sample)', 'Full batch gradient descent', '32 epochs'], a: 0, w: 'Each update uses 32 samples: a compromise between gradient accuracy and speed.' },
  ],
  prob: [
    { q: 'Data [2, 4, 6]. What is the variance (dividing by n)?', o: ['4', '≈ 2.67', '2', '≈ 1.63'], a: 1, w: 'Mean = 4. Squared differences: 4, 0, 4. Their average is 8/3 ≈ 2.67. The 1.63 is the standard deviation.' },
    { q: 'A rare disease affects 0.1% of people; a test catches 99% of cases with a 1% false-positive rate. You test positive. Roughly how likely are you to have the disease?', o: ['99%', '50%', '9%', '1%'], a: 2, w: 'Out of 100,000 people: 99 sick people detected, 999 healthy false positives. 99 / 1,098 ≈ 9%. Try setting the Bayes lab to 0.1%, 99%, 1%.' },
    { q: 'The loss for next-token prediction in an LLM is…', o: ['MSE', 'Cross-entropy', 'MAE', 'Hinge loss'], a: 1, w: 'Choosing the next token is categorical classification, and MLE for a categorical distribution is cross-entropy.' },
    { q: 'A model gives p = 0.5 to the correct answer. What is the cross-entropy?', o: ['0.5', '0.69', '0.11', '1'], a: 1, w: '−ln(0.5) ≈ 0.69.' },
  ],
  akhir: [
    { q: 'Predictions for 1,000 houses with 2 features are computed most efficiently with…', o: ['X @ w + b', 'A for loop over each house', 'X.T', 'np.linalg.norm(X)'], a: 0, w: 'One matrix multiplication (1,000 × 2)(2,) gives 1,000 predictions at once, and NumPy or a GPU computes them in parallel.' },
    { q: 'The training MSE stops around 895, and the data noise has σ = 30. What does that mean?', o: ['The model failed to learn', 'There is a bug in the gradient', 'The model is close to the noise floor (irreducible error)', 'The learning rate is too small'], a: 2, w: 'σ² = 900. The model cannot predict random noise, so an MSE around 900 is the best possible.' },
    { q: 'Without standardization, why does η = 0.1 make linear regression training explode?', o: ['Area values in the hundreds make the gradient huge', 'Standardization adds more data', 'The bias disappears', 'The MSE becomes negative'], a: 0, w: 'The gradient scales with the feature values. With areas around 30–150, the step η × gradient is far too large and the weights bounce further out. Try it in the mini-project lab.' },
  ],
}
