import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "ml-deep-learning/ml-pytorch-training-loop": {
    summary:
      "A PyTorch training loop is a few lines you write yourself: take a batch, run the model forward, measure the loss, let autograd compute gradients, and let the optimiser nudge the weights. Writing it by hand on a CPU shows exactly where data, shapes and gradients flow, which makes every later bug easier to find.",
    analogy: "Training is like tuning a guitar by ear: play a note (forward), hear how far off it is (loss), work out which way to turn each peg (gradients), then turn them a little (optimiser step).",
    visuals: [
      {
        type: "cycle",
        title: "One training step, repeated for every batch",
        steps: [
          { label: "Get a batch", detail: "DataLoader yields inputs X and targets y" },
          { label: "Forward pass", detail: "logits = model(X)" },
          { label: "Loss", detail: "loss = loss_fn(logits, y)" },
          { label: "Backward", detail: "zero old gradients, then loss.backward()" },
          { label: "Optimiser step", detail: "optimizer.step() updates the weights" },
        ],
      },
      {
        type: "layers",
        title: "The building blocks you combine",
        layers: [
          { label: "Training loop", detail: "Your Python for-loop over epochs and batches" },
          { label: "Optimiser", detail: "torch.optim.SGD or AdamW updates parameters" },
          { label: "Model", detail: "An nn.Module with layers and a forward method" },
          { label: "DataLoader", detail: "Shuffles and batches samples from a Dataset" },
          { label: "Tensors and autograd", detail: "Arrays that remember how they were computed" },
        ],
      },
    ],
    keyPoints: [
      "A tensor is an n-dimensional array; most bugs are shape bugs, so print shapes early.",
      "Dataset returns one sample; DataLoader groups samples into shuffled batches.",
      "Call optimizer.zero_grad() every step, because PyTorch adds new gradients to old ones.",
      "Switch to model.eval() and torch.no_grad() when you measure validation loss.",
      "A small fully connected network trains in seconds on a laptop CPU; no GPU is needed.",
    ],
    terms: [
      { term: "Tensor", meaning: "PyTorch's array type, with a shape, a dtype and a device." },
      { term: "Autograd", meaning: "PyTorch's engine that records operations and computes gradients." },
      { term: "nn.Module", meaning: "Base class for models; holds layers and defines forward()." },
      { term: "Logits", meaning: "Raw, unnormalised model scores before softmax." },
      { term: "Epoch", meaning: "One full pass over the training data." },
      { term: "Batch", meaning: "A small group of samples processed together in one step." },
    ],
    example: {
      lang: "python",
      code: "import torch\nfrom torch import nn\n\ntorch.manual_seed(0)\nX = torch.randn(256, 4)\ny = (X[:, 0] + X[:, 1] > 0).long()\nmodel = nn.Sequential(nn.Linear(4, 16), nn.ReLU(), nn.Linear(16, 2))\nopt = torch.optim.SGD(model.parameters(), lr=0.1)\nloss_fn = nn.CrossEntropyLoss()\nfor epoch in range(50):\n    opt.zero_grad()\n    loss = loss_fn(model(X), y)\n    loss.backward()\n    opt.step()\nprint(f\"final loss {loss.item():.3f}\")",
      caption: "A full-batch loop on synthetic data; the loss should fall well below its starting value of about 0.69.",
    },
    pitfalls: [
      "Forgetting optimizer.zero_grad(), so gradients pile up across steps and training goes unstable.",
      "Applying softmax before nn.CrossEntropyLoss, which already expects raw logits.",
      "Evaluating with dropout still active because model.eval() was never called.",
    ],
    check: [
      { q: "What does loss.backward() do?", a: "It walks back through the recorded operations and stores the gradient of the loss in each parameter's .grad attribute." },
      { q: "Why wrap validation in torch.no_grad()?", a: "It stops autograd recording operations, which saves memory and time because no gradients are needed there." },
      { q: "What does CrossEntropyLoss expect as targets for classification?", a: "Class indices as a long tensor of shape (batch,), with raw logits of shape (batch, classes) as input." },
    ],
  },

  "ml-deep-learning/ml-deep-generalisation": {
    summary:
      "A neural network can memorise its training data, so the real goal is a model that does well on data it has not seen. Validation curves tell you when that starts to fail, and tools such as weight decay, dropout, a sensible learning rate and early stopping keep it in check. Checkpoints and seeds make the best run something you can reload and repeat.",
    visuals: [
      {
        type: "compare",
        title: "Reading train and validation loss curves",
        columns: [
          { title: "Underfitting", points: ["Both losses high and flat", "Model too small or lr too low", "Train longer or add capacity"] },
          { title: "Good fit", points: ["Both losses fall together", "Small, steady gap", "Keep the best validation epoch"] },
          { title: "Overfitting", points: ["Train loss keeps falling", "Validation loss turns upwards", "Add regularisation or stop early"] },
        ],
      },
      {
        type: "flow",
        title: "Early stopping with checkpoints",
        steps: [
          { label: "Train one epoch" },
          { label: "Measure validation loss", detail: "model.eval() and torch.no_grad()" },
          { label: "Improved?", detail: "If yes, save a checkpoint and reset the counter" },
          { label: "No improvement", detail: "Add one to the patience counter" },
          { label: "Stop and reload", detail: "When patience runs out, load the best checkpoint" },
        ],
      },
    ],
    keyPoints: [
      "Always judge a run on validation loss and metrics, never on training loss alone.",
      "Weight decay and dropout reduce overfitting; more and more varied data helps most.",
      "The learning rate is usually the most important single setting to tune.",
      "Save the state_dict of the model and optimiser, not the whole pickled model object.",
      "Seeds make runs repeatable on one machine and version, but not bit-identical everywhere.",
    ],
    terms: [
      { term: "Overfitting", meaning: "Learning noise in the training set so validation results get worse." },
      { term: "Weight decay", meaning: "A penalty that pulls weights towards zero; the L2 idea applied in the optimiser." },
      { term: "Dropout", meaning: "Randomly zeroing activations during training so units cannot rely on each other." },
      { term: "Early stopping", meaning: "Ending training when validation stops improving for a set number of epochs." },
      { term: "Checkpoint", meaning: "Saved model and optimiser state you can reload to resume or deploy." },
      { term: "state_dict", meaning: "A dictionary mapping each layer name to its parameter tensors." },
    ],
    example: {
      lang: "python",
      code: "best, patience, wait = float(\"inf\"), 5, 0\nfor epoch in range(100):\n    train_one_epoch(model, train_dl, opt)\n    val = evaluate(model, val_dl)\n    if val < best:\n        best, wait = val, 0\n        torch.save({\"model\": model.state_dict(),\n                    \"opt\": opt.state_dict(),\n                    \"epoch\": epoch}, \"best.pt\")\n    else:\n        wait += 1\n        if wait >= patience:\n            break\nckpt = torch.load(\"best.pt\", weights_only=True)\nmodel.load_state_dict(ckpt[\"model\"])",
      caption: "train_one_epoch and evaluate are your own functions from the training-loop topic.",
    },
    pitfalls: [
      "Picking the final epoch instead of the best validation epoch.",
      "Tuning against the test set until it stops being an honest estimate.",
      "Loading checkpoints from unknown sources; torch.load can run code unless weights_only=True.",
    ],
    check: [
      { q: "Train loss falls while validation loss rises. What is happening?", a: "The model is overfitting; stop early, add regularisation or get more varied data." },
      { q: "Why save the optimiser state as well as the model?", a: "Optimisers such as Adam keep running averages; without them a resumed run behaves differently." },
    ],
  },

  "ml-deep-learning/ml-cnn-transfer-learning": {
    summary:
      "Convolutional networks slide small learned filters across an image, so they reuse weights and keep spatial structure that a dense network throws away. Transfer learning starts from a network already trained on millions of images and retrains only its last layers, which gives strong results with little data and CPU-sized compute. The result only counts if you test on images that are genuinely different from the training ones.",
    analogy: "Transfer learning is like hiring an experienced photographer for a new magazine: they already know light and shape, so you only teach them your house style.",
    visuals: [
      {
        type: "flow",
        title: "Fine-tuning a pretrained backbone",
        steps: [
          { label: "Load pretrained model", detail: "For example resnet18 with ImageNet weights" },
          { label: "Freeze the backbone", detail: "Set requires_grad = False on its parameters" },
          { label: "Replace the head", detail: "New nn.Linear sized to your classes" },
          { label: "Train the head", detail: "With augmented training images" },
          { label: "Optionally unfreeze", detail: "Fine-tune deeper layers with a small learning rate" },
        ],
      },
    ],
    keyPoints: [
      "A conv layer shares one small filter across the whole image, so it needs far fewer weights than a dense layer.",
      "Augmentation such as flips and crops applies to training data only, never to validation or test.",
      "Use the same resizing and normalisation the pretrained weights expect.",
      "Freezing the backbone makes training fast enough for a CPU.",
      "Test on images from a different source, session or person to check real generalisation.",
    ],
    terms: [
      { term: "Convolution", meaning: "Sliding a small filter over an input and computing a weighted sum at each position." },
      { term: "Feature map", meaning: "The output grid of one filter, showing where a pattern appears." },
      { term: "Pooling", meaning: "Downsampling a feature map, for example by taking the maximum in each 2 by 2 block." },
      { term: "Backbone", meaning: "The pretrained feature-extracting part of a network." },
      { term: "Head", meaning: "The final layers that map features to your task's outputs." },
      { term: "Augmentation", meaning: "Random, label-preserving changes to training images to add variety." },
    ],
    example: {
      lang: "python",
      code: "from torch import nn\nfrom torchvision.models import resnet18, ResNet18_Weights\n\nweights = ResNet18_Weights.DEFAULT\nmodel = resnet18(weights=weights)\nfor p in model.parameters():\n    p.requires_grad = False\nmodel.fc = nn.Linear(model.fc.in_features, 3)  # 3 classes\npreprocess = weights.transforms()  # resize, crop, normalise\n# pass only model.fc.parameters() to the optimiser",
      caption: "The weights download once (about 45 MB) and are cached locally.",
    },
    pitfalls: [
      "Letting near-duplicate photos land in both train and test, which inflates accuracy.",
      "Forgetting the pretrained normalisation, so the backbone sees inputs it was not trained on.",
      "Unfreezing everything with a large learning rate and wiping out the pretrained features.",
    ],
    check: [
      { q: "Why does a conv layer need fewer parameters than a dense layer on a 224 by 224 image?", a: "It learns a small filter, such as 3 by 3 per channel, and reuses it at every position instead of one weight per pixel per unit." },
      { q: "Should validation images be randomly flipped and cropped?", a: "No. Use a fixed resize and centre crop so the score is stable and comparable." },
    ],
  },

  "ml-deep-learning/ml-transformer-foundations": {
    summary:
      "Transformers turn text into token IDs, map each ID to an embedding vector, and then let every token look at every other token through attention. Stacking attention and small feed-forward layers into blocks gives the models behind modern language tools. Knowing these parts helps you decide whether to use a pretrained model as is, fine-tune it, or only run inference.",
    visuals: [
      {
        type: "flow",
        title: "From text to predictions",
        steps: [
          { label: "Tokenise", detail: "Text becomes subword token IDs" },
          { label: "Embed", detail: "Each ID becomes a vector, plus position information" },
          { label: "Transformer blocks", detail: "Attention and feed-forward layers, repeated N times" },
          { label: "Output head", detail: "Scores for the next token or a class label" },
        ],
      },
      {
        type: "layers",
        title: "Inside one transformer block",
        layers: [
          { label: "Add and normalise", detail: "Residual connection plus layer normalisation" },
          { label: "Feed-forward network", detail: "Two linear layers applied to each token" },
          { label: "Add and normalise", detail: "Residual keeps the original signal flowing" },
          { label: "Multi-head self-attention", detail: "Each token mixes information from others" },
        ],
      },
    ],
    keyPoints: [
      "Tokenisers split text into subwords, so a rare word can become several tokens.",
      "Attention weights come from softmax(Q times K transposed, divided by the square root of d_k), then multiply V.",
      "Positional information is added because attention on its own ignores word order.",
      "Decoder-only models use a causal mask so each token sees only earlier tokens.",
      "Inference needs memory for the weights; fine-tuning also needs gradients and optimiser state.",
    ],
    terms: [
      { term: "Token", meaning: "A unit of text, often a word piece, mapped to an integer ID." },
      { term: "Embedding", meaning: "A learned vector that represents a token." },
      { term: "Query, key, value", meaning: "Three projections of each token used to compute attention." },
      { term: "Self-attention", meaning: "Each token weighs all tokens in the same sequence to build its new vector." },
      { term: "Causal mask", meaning: "Blocks attention to future positions during next-token prediction." },
      { term: "Fine-tuning", meaning: "Continuing training of a pretrained model on your own labelled data." },
    ],
    example: {
      lang: "python",
      code: "import torch\nimport torch.nn.functional as F\n\ntorch.manual_seed(0)\nseq, d = 4, 8\nQ, K, V = torch.randn(seq, d), torch.randn(seq, d), torch.randn(seq, d)\nscores = Q @ K.T / d ** 0.5          # (4, 4)\nweights = F.softmax(scores, dim=-1)  # each row sums to 1\nout = weights @ V                    # (4, 8)\nprint(weights.sum(dim=-1))",
      caption: "Scaled dot-product attention by hand; F.scaled_dot_product_attention does the same, faster.",
    },
    pitfalls: [
      "Using a different tokeniser from the one the model was trained with.",
      "Assuming a word equals a token when estimating length and cost.",
      "Planning a full fine-tune without checking memory for gradients and optimiser state.",
    ],
    check: [
      { q: "Why divide attention scores by the square root of d_k?", a: "Dot products grow with vector size; scaling keeps softmax from becoming too peaked, which keeps gradients healthy." },
      { q: "What does a causal mask prevent?", a: "It stops a token attending to later tokens, so the model cannot peek at the answer during next-token training." },
      { q: "When is inference-only use of a pretrained model enough?", a: "When prompting or simple embedding features already meet your evaluation bar, so training cost and data needs are not justified." },
    ],
  },
};

export default explainers;
