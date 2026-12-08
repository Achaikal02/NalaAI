import type { QuizItem } from '../../components/mdx/Blocks'

export const QUIZ: Record<string, QuizItem[]> = {
  neuron: [
    { q: 'A 30-layer network with no activation functions is equivalent to…', o: ['A very smart network', 'One linear layer', 'A decision tree', 'Polynomial regression'], a: 1, w: 'W₃₀ ⋯ W₂W₁ is still one matrix. In the decision boundary lab, a hidden layer of width 0 can only draw a straight line.' },
    { q: 'The maximum value of the sigmoid derivative is…', o: ['1', '0.5', '0.25', '0'], a: 2, w: 'σ′(z) = σ(z)(1 − σ(z)), with a maximum of 0.5 × 0.5 = 0.25 at z = 0. Multiplied repeatedly across many layers, the gradient shrinks.' },
    { q: 'How many parameters does a layer with 100 inputs and 50 neurons have?', o: ['150', '5,000', '5,050', '5,100'], a: 2, w: 'Weights 100 × 50 = 5,000, plus 50 biases.' },
  ],
  backprop: [
    { q: 'A layer\'s weight gradient is computed from…', o: ['The gradient from above × that layer\'s input', 'Weights × output', 'Loss × learning rate', 'Input × output'], a: 0, w: 'dL/dW = (gradient from above) × (input)ᵀ. In the 2–2–1 lab: dL/dW₂ = dL/dŷ × h.' },
    { q: 'A ReLU neuron with z = −0.5 passes on a gradient of…', o: ['The same as the gradient from above', 'Half of it', 'Zero', 'Its negative'], a: 2, w: 'The ReLU derivative for negative z is 0, so every gradient through that neuron is cut off.' },
    { q: 'Probabilities [0.2, 0.5, 0.3], correct class 2. Gradient with respect to the logits?', o: ['[0.2, −0.5, 0.3]', '[−0.8, 0.5, −0.7]', '[0.2, 0.5, 0.3]', '[0, −1, 0]'], a: 0, w: 'p − y = [0.2 − 0, 0.5 − 1, 0.3 − 0] = [0.2, −0.5, 0.3].' },
  ],
  autograd: [
    { q: 'Why does autograd use grad += instead of grad =?', o: ['To be faster', 'One value can be used along several paths, and the gradients from all paths are added', 'To keep gradients positive', 'A Python rule'], a: 1, w: 'In the graph lab, a is used in a*b, a**2, and + a, so it receives three gradient contributions.' },
    { q: 'The correct backward order comes from…', o: ['Alphabetical node order', 'A topological sort, reversed', 'Random order', 'The node with the largest value first'], a: 1, w: 'A node may only pass on its gradient after every node that uses it is done.' },
    { q: 'What happens if backward() is called twice without clearing grad?', o: ['An error', 'The gradients double', 'The gradients become zero', 'No effect'], a: 1, w: 'Gradients are added. That is why optimizer.zero_grad() is required at every step.' },
  ],
  optim: [
    { q: 'f = ½(x² + 100y²). The maximum stable SGD learning rate?', o: ['0.2', '0.02', '0.002', '2'], a: 1, w: 'In the y direction the factor is 1 − 100η, and |1 − 100η| < 1 is required, so η < 0.02. Try going past 0.02 in the lab.' },
    { q: 'What makes Adam different from Momentum?', o: ['Adam does not use gradients', 'Adam divides each parameter\'s step by the root of its average squared gradient', 'Adam is only for CNNs', 'Adam has no learning rate'], a: 1, w: 'Each parameter gets its own effective learning rate, plus bias correction at the start.' },
    { q: 'The standard recipe for training LLMs is…', o: ['Constant SGD', 'AdamW + warmup + cosine decay', 'Adam with no learning rate', 'Momentum with lr 1'], a: 1, w: 'Warmup holds back early steps while Adam\'s statistics are unstable; cosine decay smooths the end of training.' },
  ],
  init: [
    { q: 'The right initialization for a ReLU network is…', o: ['Normal(0, 0.01)', 'Xavier', 'He (Kaiming)', 'All zeros'], a: 2, w: 'He uses std √(2/n_in), compensating for ReLU discarding half the values.' },
    { q: 'Why does the Transformer use LayerNorm?', o: ['More parameters', 'It does not depend on batch size and behaves the same in training and inference', 'It is slower', 'Only for images'], a: 1, w: 'In the normalization lab, BatchNorm with batch size 1 turns every value into 0.' },
    { q: 'A residual connection h + F(h) helps because…', o: ['It reduces parameters', 'The derivative of the + h part is always 1, so gradients get a highway', 'It replaces the activation', 'It only speeds up inference'], a: 1, w: 'Gradients can flow straight to the early layers without shrinking.' },
  ],
  cnn: [
    { q: 'How many parameters does nn.Conv2d(3, 8, kernel_size=3) have?', o: ['72', '216', '224', '80'], a: 2, w: '3 × 3 × 3 × 8 = 216 weights, plus 8 biases = 224.' },
    { q: 'Why do CNNs need far fewer parameters than MLPs for images?', o: ['Because the image is downsized', 'The same filter is used at every position and only looks at a local area', 'Because they have no biases', 'Because they use sigmoid'], a: 1, w: 'Parameter sharing and local connectivity.' },
  ],
  loop: [
    { q: 'A reasonable initial loss for 10-class classification is about…', o: ['0', '1', '2.3', '10'], a: 2, w: 'ln(10) ≈ 2.303. In the training loop lab with 3 classes: ln 3 ≈ 1.10.' },
    { q: 'The order of the four core PyTorch training steps:', o: ['backward, zero_grad, forward, step', 'zero_grad, forward + loss, backward, step', 'forward, step, backward, zero_grad', 'step, forward, zero_grad, backward'], a: 1, w: 'Clear old gradients, compute the loss, fill .grad, then update the weights.' },
    { q: 'Validation accuracy changes on the same data. What was forgotten?', o: ['zero_grad()', 'model.eval()', 'loss.backward()', 'torch.save()'], a: 1, w: 'Dropout is still on. Turn on the “Forgot model.eval()” bug in the lab to see the symptom.' },
  ],
  akhir: [
    { q: 'The most typical symptom of vanishing gradients is…', o: ['The loss becomes NaN', 'The early layers barely change', '100% accuracy on training data', 'Training is too fast'], a: 1, w: 'The gradient shrinks exponentially going backward, so the early layers barely learn.' },
    { q: 'Which statement about nn.CrossEntropyLoss is WRONG?', o: ['It takes raw logits', 'It already computes softmax internally', 'It should be preceded by a softmax in the model', 'Its gradient with respect to the logits is p − y'], a: 2, w: 'A double softmax keeps the loss from going down properly. See the bug in the training loop lab.' },
    { q: 'Training loss is falling, validation loss rising since epoch 5. First step?', o: ['Raise the learning rate', 'Early stopping and regularization', 'Delete the validation data', 'Add layers'], a: 1, w: 'That is overfitting. Keep the best weights, add dropout or weight decay, or add data.' },
  ],
}
