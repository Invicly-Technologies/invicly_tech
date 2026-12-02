import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "ml-deep-learning/ml-pytorch-training-loop": {
    plain: [
      "PyTorch is a Python library for building and training neural networks. Its core object is the tensor, which is an array like a NumPy array but able to remember the maths done to it. That memory is what lets PyTorch work out gradients automatically.",
      "A neural network is a function with many adjustable numbers called weights. Training means showing it examples, measuring how wrong its answers are with a loss function, and changing the weights a little so the next answer is less wrong. You repeat that thousands of times.",
      "Unlike scikit-learn, where fit() hides the work, PyTorch asks you to write the loop yourself. That feels like extra effort at first. In return you can see and change every step, print any shape, and stop to inspect a gradient when something looks odd.",
      "You do not need a graphics card for this topic. A small network on a few thousand rows of tabular data, or on 28 by 28 pixel images, trains in seconds to a few minutes on an ordinary laptop CPU.",
    ],
    deepDive: [
      {
        heading: "Setting up a CPU-only environment",
        body: "Create a fresh virtual environment and install PyTorch using the selector on the PyTorch Get Started page; choose your operating system, pip and CPU. On Linux the CPU-only wheels come from a separate package index and are much smaller than the default CUDA build. Pin the exact version in requirements.txt once it works, because behaviour and defaults change between releases.\n\nCheck the install with a two-line script: import torch, print torch.__version__ and torch.cuda.is_available(). On a laptop without an NVIDIA GPU the second value is False, which is fine. Write your code with a device variable so the same script runs on a GPU later without edits. To clean up, deactivate and delete the virtual environment folder; nothing is installed system-wide.",
        bullets: ["python -m venv .venv, then activate it", "Install torch from the CPU index the selector shows", "device = \"cuda\" if torch.cuda.is_available() else \"cpu\"", "Move both model and batches with .to(device)"],
      },
      {
        heading: "Tensors, shapes and dtypes",
        body: "A batch of tabular data is a 2D tensor of shape (batch, features). A batch of greyscale images is 4D: (batch, channels, height, width), so 64 Fashion-MNIST images are (64, 1, 28, 28). A dense layer wants 2D input, so you flatten images to (64, 784) with nn.Flatten() or x.view(x.size(0), -1).\n\nDtypes matter too. Weights and inputs are usually float32. Classification targets for CrossEntropyLoss must be integer class indices (torch.long), not one-hot floats. Mixing float64 NumPy arrays with float32 weights raises a dtype error, so convert with torch.tensor(arr, dtype=torch.float32). When a line fails, printing x.shape and x.dtype just before it solves most problems.",
        bullets: ["reshape and view change shape without changing data", "unsqueeze(0) adds a batch dimension of size 1", "Matrix multiply needs inner sizes to match: (64, 784) @ (784, 10)", "item() turns a one-element tensor into a Python number"],
      },
      {
        heading: "Dataset and DataLoader",
        body: "A Dataset is any class with __len__ and __getitem__ that returns one sample, such as (features, label). TensorDataset wraps tensors you already have, and torchvision.datasets.FashionMNIST downloads a ready image set of 60,000 training and 10,000 test images. The DataLoader takes a Dataset and yields batches, shuffling the training set each epoch so the model does not learn the order.\n\nKeep shuffle=True for training and shuffle=False for validation. Start with num_workers=0 on a laptop; extra worker processes help with slow disk or heavy augmentation but add start-up time and platform quirks. A batch size of 32 to 128 is a good default for small CPU work.",
        visual: {
          type: "sequence",
          title: "How a batch is assembled",
          actors: ["Training loop", "DataLoader", "Dataset"],
          messages: [
            { from: 0, to: 1, label: "next batch, please" },
            { from: 1, to: 2, label: "__getitem__(i) for 64 shuffled indices" },
            { from: 2, to: 1, label: "64 (x, y) samples" },
            { from: 1, to: 0, label: "stacked tensors X (64, ...) and y (64,)" },
          ],
        },
      },
      {
        heading: "Autograd and the optimiser step",
        body: "Every parameter of an nn.Module has requires_grad=True. As the forward pass runs, autograd records a graph of the operations. Calling loss.backward() walks that graph from the loss back to each parameter and stores the gradient in param.grad. The optimiser then reads those gradients and updates the weights: plain SGD subtracts learning rate times gradient, while Adam and AdamW also keep running averages per parameter.\n\nGradients accumulate by design, which is useful for simulating big batches, so you must clear them with optimizer.zero_grad() each step. The order inside the loop is fixed: zero_grad, forward, loss, backward, step. Swapping backward and step means you update with stale gradients.",
      },
      {
        heading: "Evaluating honestly inside the loop",
        body: "After each epoch, measure the model on a validation set it never trains on. Call model.eval() first so layers such as dropout and batch normalisation switch to inference behaviour, and wrap the loop in torch.no_grad() so no graph is built. Sum the loss and the number of correct predictions over all batches, then divide by the number of samples, not the number of batches, because the last batch is often smaller. Call model.train() again before the next training epoch. Compare the result with a simple baseline from earlier modules, such as logistic regression, so you know whether the network is earning its extra complexity.",
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "Where common training errors come from",
        root: "Loop fails or loss does not fall",
        children: [
          { label: "Shape errors", children: ["Forgot to flatten images", "Wrong in_features on first layer", "Targets one-hot instead of indices"] },
          { label: "Dtype errors", children: ["float64 input with float32 weights", "Float targets for CrossEntropyLoss"] },
          { label: "Loss flat", children: ["Learning rate too low", "zero_grad or step missing", "Labels shuffled separately from inputs"] },
          { label: "Loss explodes", children: ["Learning rate too high", "Unscaled input features"] },
        ],
      },
    ],
    examples: [
      {
        title: "Fashion-MNIST with a small dense network on a CPU",
        explanation: "Prerequisites: a virtual environment with torch and torchvision. Step 1: download the dataset with ToTensor so pixels become floats between 0 and 1. Step 2: build DataLoaders with batch size 64. Step 3: define a model of Flatten, Linear(784, 128), ReLU, Linear(128, 10). Step 4: train for 3 epochs with SGD at lr 0.1. Expected evidence: training loss drops from about 2.3 (random guessing over 10 classes) towards 0.4, and test accuracy lands in the mid 80s percent. Each epoch takes well under a minute on a modern laptop. Cleanup: delete the data folder, about 80 MB once extracted.",
        code: {
          lang: "python",
          code: "from torch import nn\nfrom torch.utils.data import DataLoader\nfrom torchvision import datasets\nfrom torchvision.transforms import ToTensor\n\ntrain = datasets.FashionMNIST(\"data\", train=True, download=True, transform=ToTensor())\ntest = datasets.FashionMNIST(\"data\", train=False, download=True, transform=ToTensor())\ntrain_dl = DataLoader(train, batch_size=64, shuffle=True)\ntest_dl = DataLoader(test, batch_size=256)\nmodel = nn.Sequential(nn.Flatten(), nn.Linear(784, 128), nn.ReLU(), nn.Linear(128, 10))",
        },
      },
      {
        title: "Writing the evaluation function correctly",
        explanation: "A team reported 97 percent accuracy, but they averaged per-batch accuracy and left dropout on. Step 1: switch to model.eval() and torch.no_grad(). Step 2: accumulate total loss weighted by batch size and the count of correct predictions. Step 3: divide by len(dataloader.dataset). Step 4: return to model.train() afterwards. With the fix the honest figure was a little lower and, more importantly, stable from run to run.",
        code: {
          lang: "python",
          code: "def evaluate(model, dl, loss_fn):\n    model.eval()\n    total, correct, n = 0.0, 0, 0\n    with torch.no_grad():\n        for X, y in dl:\n            logits = model(X)\n            total += loss_fn(logits, y).item() * len(y)\n            correct += (logits.argmax(1) == y).sum().item()\n            n += len(y)\n    model.train()\n    return total / n, correct / n",
        },
      },
    ],
    cheatSheet: [
      "Step order: zero_grad, forward, loss, backward, step",
      "Images are (batch, channels, height, width); dense layers need (batch, features)",
      "CrossEntropyLoss takes raw logits and long class indices",
      "model.eval() plus torch.no_grad() for validation; model.train() before training",
      "Starting loss for k balanced classes is about ln(k): 0.69 for 2, 2.30 for 10",
      "Print x.shape and x.dtype right before the line that fails",
      "Keep a device variable so the same code runs on CPU or GPU",
    ],
    quiz: [
      {
        q: "Your loss stays exactly the same every epoch. Which is the most likely cause?",
        options: ["Batch size is too large", "optimizer.step() is never called", "You used ReLU", "The test set is too small"],
        answer: 1,
        why: "Without step() the weights never change, so the loss cannot move.",
      },
      {
        q: "What shape should a batch of 32 RGB images of 64 by 64 pixels have for a conv layer?",
        options: ["(32, 64, 64, 3)", "(64, 64, 3, 32)", "(32, 3, 64, 64)", "(3, 32, 64, 64)"],
        answer: 2,
        why: "PyTorch uses channels-first order: batch, channels, height, width.",
      },
      {
        q: "Why must you call optimizer.zero_grad() each step?",
        options: ["backward() adds to existing gradients instead of replacing them", "It resets the learning rate", "It reshuffles the data", "It frees the model weights"],
        answer: 0,
        why: "Gradients accumulate in .grad by design, so old values must be cleared.",
      },
      {
        q: "A 10-class classifier starts training with a loss near 2.3. What does that suggest?",
        options: ["A bug in the loss", "The model has already overfitted", "The labels are one-hot", "The model starts out guessing at random, as expected"],
        answer: 3,
        why: "ln(10) is about 2.30, the cross-entropy of a uniform guess over 10 classes.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Create a tensor of shape (8, 1, 28, 28), flatten it for a dense layer, and print both shapes.",
        hint: "Use torch.randn and nn.Flatten or view with -1.",
        solution: "import torch\nfrom torch import nn\nx = torch.randn(8, 1, 28, 28)\nflat = nn.Flatten()(x)\nprint(x.shape, flat.shape)  # (8, 1, 28, 28) (8, 784)",
      },
      {
        level: "medium",
        task: "Wrap synthetic tensors X (1000, 4) and y (1000,) in a TensorDataset, split 800/200 with random_split and a seeded generator, and build training and validation DataLoaders.",
        hint: "random_split accepts a generator argument created with torch.Generator().manual_seed(0).",
        solution: "from torch.utils.data import TensorDataset, DataLoader, random_split\nX = torch.randn(1000, 4)\ny = (X.sum(1) > 0).long()\nds = TensorDataset(X, y)\ng = torch.Generator().manual_seed(0)\ntrain_ds, val_ds = random_split(ds, [800, 200], generator=g)\ntrain_dl = DataLoader(train_ds, batch_size=64, shuffle=True)\nval_dl = DataLoader(val_ds, batch_size=200)",
      },
      {
        level: "hard",
        task: "Write train_one_epoch(model, dl, opt, loss_fn) that returns the sample-weighted mean training loss, and use it with your evaluate function to print both losses for 10 epochs.",
        hint: "Multiply each batch loss by len(y) before summing, and divide by the dataset length at the end.",
        solution: "def train_one_epoch(model, dl, opt, loss_fn):\n    model.train()\n    total = 0.0\n    for X, y in dl:\n        opt.zero_grad()\n        loss = loss_fn(model(X), y)\n        loss.backward(); opt.step()\n        total += loss.item() * len(y)\n    return total / len(dl.dataset)\nfor epoch in range(10):\n    tr = train_one_epoch(model, train_dl, opt, loss_fn)\n    print(epoch, round(tr, 3), evaluate(model, val_dl, loss_fn))",
      },
    ],
    faq: [
      { q: "Do I need a GPU to learn PyTorch?", a: "No. Small models on tabular data or small images train fine on a CPU. A GPU matters for large images, long sequences or big models, and free hosted notebooks can provide one when you need it." },
      { q: "Should I use SGD or Adam?", a: "Adam or AdamW usually converges faster with less tuning, so they are good defaults. Well-tuned SGD with momentum is still common for image models and sometimes generalises slightly better." },
      { q: "What is the difference between PyTorch and scikit-learn?", a: "scikit-learn offers ready-made classical models with a fit and predict interface. PyTorch is a lower-level toolkit for building and training neural networks, where you write the training loop yourself." },
    ],
  },

  "ml-deep-learning/ml-deep-generalisation": {
    plain: [
      "A big neural network can remember every training example, including its mistakes and noise. When that happens it scores brilliantly on training data and badly on anything new. This is called overfitting, and fighting it is most of the craft of deep learning.",
      "Your main tool is a validation set: data held back from training and checked after every epoch. Plotting training and validation loss together shows you whether the model is still learning useful patterns or has started memorising.",
      "Several simple techniques help. Weight decay keeps weights small. Dropout randomly switches parts of the network off during training. A well-chosen learning rate stops training from crawling or bouncing around. Early stopping ends training at the point where validation results were best.",
      "Finally, you want to be able to get the same model again. Saving checkpoints lets you reload the best version, and fixing random seeds lets you repeat a run and trust that a change in score came from your change, not from luck.",
    ],
    deepDive: [
      {
        heading: "Reading learning curves",
        body: "Plot one line for training loss and one for validation loss, with epochs along the bottom. In a healthy run both fall, quickly at first and then slowly. The gap between them is the generalisation gap. A gap that stays small means the model is learning patterns that transfer. A gap that widens while validation loss climbs means overfitting has begun.\n\nIf both curves stay high, the model is underfitting: it is too small, the learning rate is too low, or the features carry little signal. Noisy, jagged validation curves often mean a small validation set, so look at the trend over several epochs rather than reacting to one bad point. Also track the metric you care about, such as accuracy or F1, because loss and accuracy do not always move together.",
        bullets: ["Both high: add capacity, train longer or raise the learning rate", "Gap widening: regularise, augment or stop earlier", "Jagged validation: use a bigger validation set or smooth the view"],
      },
      {
        heading: "Weight decay and dropout",
        body: "Weight decay shrinks every weight a little at each step, which discourages the network from relying on a few huge weights. With torch.optim.AdamW you set it directly, for example weight_decay=0.01, its default. AdamW applies decay separately from the gradient update, which works better with Adam than adding an L2 term to the loss.\n\nDropout, added with nn.Dropout(p=0.2) to 0.5 between layers, zeroes a random fraction of activations during training and scales the rest up to keep the average the same. At evaluation time it does nothing, which is why model.eval() matters. Batch normalisation and data augmentation also regularise. Start with one technique, change one setting at a time, and keep the run that gives the best validation score.",
      },
      {
        heading: "Choosing and scheduling the learning rate",
        body: "The learning rate controls the size of each update. Too high and the loss jumps around or becomes NaN; too low and training crawls. Good starting points are about 1e-3 for Adam or AdamW and 0.01 to 0.1 for SGD with momentum. A quick sweep over values spaced by a factor of 10, run for a few epochs each, shows the region worth exploring.\n\nSchedulers change the rate during training. ReduceLROnPlateau lowers it when validation loss stops improving; you call scheduler.step(val_loss) after each epoch. StepLR and cosine annealing follow a fixed plan instead. A lower rate late in training often squeezes out a little more validation performance.",
        visual: {
          type: "compare",
          title: "Symptoms of the learning rate",
          columns: [
            { title: "Too low", points: ["Loss falls very slowly", "Looks like underfitting", "Wastes compute"] },
            { title: "About right", points: ["Fast early drop", "Smooth, steady progress", "Validation follows training"] },
            { title: "Too high", points: ["Loss jumps or rises", "May become NaN", "Never settles"] },
          ],
        },
      },
      {
        heading: "Checkpoints that you can trust",
        body: "Save a dictionary holding model.state_dict(), optimizer.state_dict(), the scheduler state, the epoch and the best validation score. Save it whenever validation improves, plus a latest copy if runs are long and might be interrupted. To resume, rebuild the same model and optimiser classes, then call load_state_dict on each.\n\nSecurity matters here. torch.load uses Python's pickle format, which can run code when loading. Since PyTorch 2.6 the weights_only argument defaults to True, which restricts loading to tensors and simple types; keep it that way and only load files you produced or trust. For sharing weights, the safetensors format stores tensors without any executable content.",
      },
      {
        heading: "Seeds and the limits of reproducibility",
        body: "Call torch.manual_seed(seed) at the start, and also seed Python's random module and NumPy if you use them. Pass a seeded torch.Generator to DataLoader and random_split so shuffling repeats too. With these in place, a CPU run on the same machine and versions should give the same numbers each time.\n\nPyTorch's reproducibility notes are clear that results are not guaranteed across releases, platforms or between CPU and GPU. Some GPU operations are non-deterministic by default; torch.use_deterministic_algorithms(True) forces deterministic versions or raises an error where none exists. Because exact repeats are fragile, a better habit is to run three or more seeds and report the mean and spread. A gain smaller than the seed-to-seed spread is not a real gain.",
        bullets: ["Seed torch, numpy and random", "Pass a seeded generator to DataLoader", "Record library versions with every run", "Report mean and spread over several seeds"],
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "Ways to reduce overfitting",
        root: "Validation loss rising",
        children: [
          { label: "More signal", children: ["Collect more data", "Augment training data"] },
          { label: "Smaller effective model", children: ["Fewer or narrower layers", "Weight decay", "Dropout"] },
          { label: "Train less", children: ["Early stopping", "Lower learning rate late on"] },
          { label: "Check the data", children: ["Leakage between splits", "Noisy or wrong labels"] },
        ],
      },
    ],
    examples: [
      {
        title: "Adding early stopping to an overfitting run",
        explanation: "A dense network on a small tabular set reaches its lowest validation loss at epoch 12, then validation loss rises while training loss keeps falling. Step 1: set patience to 5 epochs. Step 2: save a checkpoint each time validation improves. Step 3: training stops at epoch 17 and you reload the epoch 12 weights. Expected evidence: the reloaded model's validation score matches the epoch 12 log line exactly, and the run used about a sixth of the planned 100 epochs. Rollback: delete best.pt and rerun if you change the architecture, because old checkpoints will not load into a different model.",
        code: {
          lang: "python",
          code: "opt = torch.optim.AdamW(model.parameters(), lr=1e-3, weight_decay=0.01)\nsched = torch.optim.lr_scheduler.ReduceLROnPlateau(opt, mode=\"min\", factor=0.5, patience=2)\nfor epoch in range(100):\n    train_one_epoch(model, train_dl, opt, loss_fn)\n    val_loss, val_acc = evaluate(model, val_dl, loss_fn)\n    sched.step(val_loss)\n    print(epoch, round(val_loss, 4), opt.param_groups[0][\"lr\"])",
        },
      },
      {
        title: "Showing that a change is real, not luck",
        explanation: "You add dropout and validation accuracy goes from 86.1 to 86.6 percent. Is that real? Step 1: write a function that sets every seed and trains from scratch. Step 2: run the baseline and the dropout version with seeds 0 to 4. Step 3: compare means and standard deviations. If the baseline is 86.0 plus or minus 0.4 and dropout is 86.5 plus or minus 0.5, the gain is within noise, so you should not claim it. Record the seeds and versions in your notes either way.",
        code: {
          lang: "python",
          code: "import random, numpy as np, torch\n\ndef set_seed(seed):\n    random.seed(seed)\n    np.random.seed(seed)\n    torch.manual_seed(seed)\n\nscores = []\nfor seed in range(5):\n    set_seed(seed)\n    scores.append(run_experiment(dropout=0.3))  # your function\nprint(np.mean(scores), np.std(scores))",
        },
      },
    ],
    cheatSheet: [
      "Judge runs by validation metrics; keep the best epoch, not the last",
      "AdamW starting point: lr 1e-3, weight_decay 0.01",
      "nn.Dropout only acts in train mode; model.eval() switches it off",
      "Save model, optimiser, scheduler, epoch and best score in one checkpoint dict",
      "torch.load(path, weights_only=True) and only for files you trust",
      "Seed torch, numpy and random; pass a seeded generator to DataLoader",
      "Report mean and spread over at least 3 seeds before claiming a gain",
    ],
    quiz: [
      {
        q: "Training loss is 0.05 and still falling; validation loss bottomed at 0.40 and is now 0.55. What should you do first?",
        options: ["Raise the learning rate", "Train for twice as long", "Reload the best checkpoint and add regularisation or stop earlier", "Remove the validation set"],
        answer: 2,
        why: "The widening gap shows overfitting, so you keep the best epoch and constrain the model.",
      },
      {
        q: "Why does PyTorch recommend weights_only=True when calling torch.load?",
        options: ["It loads faster on GPUs", "It limits unpickling to tensors and simple types, so a malicious file cannot run code", "It compresses the checkpoint", "It skips the optimiser state"],
        answer: 1,
        why: "Full pickle loading can execute arbitrary code; weights_only restricts what can be loaded.",
      },
      {
        q: "The loss turns into NaN after a few hundred steps. What is the most likely cause?",
        options: ["The learning rate is too high", "The batch size is too small to compute", "Dropout is switched off", "The seed was not set"],
        answer: 0,
        why: "Too large an update makes weights blow up, which quickly produces NaN values.",
      },
      {
        q: "Two runs with different seeds score 85.2 and 86.0 percent. What does this tell you?",
        options: ["The code has a bug", "Seeds should never change results", "The higher seed is the better model", "Seed-to-seed spread is close to 1 point, so smaller gains need several runs to trust"],
        answer: 3,
        why: "Random initialisation and shuffling alone move the score, which sets a noise floor for comparisons.",
      },
      {
        q: "What does ReduceLROnPlateau need you to pass to scheduler.step()?",
        options: ["The epoch number", "The monitored metric, such as validation loss", "The optimiser", "Nothing"],
        answer: 1,
        why: "It watches the metric you pass and lowers the learning rate when it stops improving.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Add dropout with p=0.3 after the hidden ReLU of a two-layer network and confirm that two forward passes of the same input differ in train mode but match in eval mode.",
        hint: "Call model.train() and model.eval() and compare outputs with torch.equal.",
        solution: "model = nn.Sequential(nn.Linear(4, 32), nn.ReLU(), nn.Dropout(0.3), nn.Linear(32, 2))\nx = torch.randn(5, 4)\nmodel.train()\nprint(torch.equal(model(x), model(x)))  # usually False\nmodel.eval()\nprint(torch.equal(model(x), model(x)))  # True",
      },
      {
        level: "medium",
        task: "Save a checkpoint with model, optimiser and epoch, then rebuild a fresh model and optimiser and restore them. Check that predictions match.",
        hint: "Build the new objects with exactly the same classes and sizes before calling load_state_dict.",
        solution: "torch.save({\"model\": model.state_dict(), \"opt\": opt.state_dict(), \"epoch\": 7}, \"ckpt.pt\")\nmodel2 = make_model()  # same architecture\nopt2 = torch.optim.AdamW(model2.parameters(), lr=1e-3)\nckpt = torch.load(\"ckpt.pt\", weights_only=True)\nmodel2.load_state_dict(ckpt[\"model\"])\nopt2.load_state_dict(ckpt[\"opt\"])\nmodel.eval(); model2.eval()\nprint(torch.allclose(model(x), model2(x)))  # True",
      },
      {
        level: "hard",
        task: "Run a learning-rate sweep over 1e-4, 1e-3, 1e-2 and 1e-1 with AdamW, 5 epochs each and 3 seeds per rate. Print the mean and standard deviation of the final validation loss per rate and choose one.",
        hint: "Reuse set_seed, rebuild the model inside the loop, and store results in a dict of lists.",
        solution: "results = {}\nfor lr in [1e-4, 1e-3, 1e-2, 1e-1]:\n    for seed in range(3):\n        set_seed(seed)\n        model = make_model()\n        opt = torch.optim.AdamW(model.parameters(), lr=lr)\n        for _ in range(5):\n            train_one_epoch(model, train_dl, opt, loss_fn)\n        results.setdefault(lr, []).append(evaluate(model, val_dl, loss_fn)[0])\nfor lr, v in results.items():\n    print(lr, np.mean(v), np.std(v))",
      },
    ],
    faq: [
      { q: "How many epochs should I train for?", a: "There is no fixed number. Set a generous maximum and let early stopping decide based on validation loss; the right count depends on data size, model and learning rate." },
      { q: "Is dropout still used in modern networks?", a: "Yes, though less in convolutional image models, which lean on batch normalisation and augmentation. It remains common in transformers and dense networks." },
      { q: "Why do I get different results on my laptop and on a GPU machine?", a: "Different hardware, libraries and some non-deterministic GPU operations change the arithmetic slightly. PyTorch does not promise identical results across platforms, so compare averages over several seeds." },
    ],
  },

  "ml-deep-learning/ml-cnn-transfer-learning": {
    plain: [
      "Images are big grids of numbers. A small colour photo of 224 by 224 pixels holds about 150,000 values. A dense network connects every value to every unit, which needs huge numbers of weights and ignores the fact that nearby pixels belong together.",
      "A convolutional network, or CNN, uses small filters that slide across the image looking for local patterns such as edges, corners and textures. Deeper layers combine those into bigger shapes such as eyes or wheels. The same filter is reused everywhere, so the model is smaller and learns faster.",
      "Training a CNN from scratch needs lots of images and compute. Transfer learning skips most of that. You take a model already trained on a large dataset such as ImageNet, keep its feature-detecting layers, and train only a new final layer for your own classes.",
      "The catch is evaluation. If your test photos come from the same camera, room or day as the training photos, a high score can be misleading. Testing on images from a genuinely different source tells you whether the model will work in the real world.",
    ],
    deepDive: [
      {
        heading: "Dense versus convolutional layers",
        body: "A dense layer from a 28 by 28 greyscale image to 128 units needs 784 times 128 weights, about 100,000, and it would need to relearn the same edge detector at every position. A conv layer with 32 filters of size 3 by 3 on that image needs only 32 times 9 weights plus 32 biases, 320 parameters, because each filter is shared across all positions.\n\nThat sharing gives translation equivariance: a pattern is detected wherever it appears. Pooling layers then shrink the feature maps, so later layers see larger areas of the image. On Fashion-MNIST a small CNN usually beats a dense network of similar size by a few accuracy points while using fewer parameters, and the gap grows on larger, more varied images.",
        visual: {
          type: "compare",
          title: "Dense and convolutional layers on images",
          columns: [
            { title: "Dense (nn.Linear)", points: ["Flattens the image to a long vector", "One weight per pixel per unit", "Ignores which pixels are neighbours", "Parameter count grows with image size"] },
            { title: "Convolutional (nn.Conv2d)", points: ["Keeps the 2D grid", "Small filter shared across positions", "Detects local patterns anywhere", "Parameter count independent of image size"] },
          ],
        },
      },
      {
        heading: "Augmentation that preserves the label",
        body: "Augmentation creates new training examples by applying random changes that should not change the answer. A cat flipped left to right is still a cat, so RandomHorizontalFlip is safe for most photos. RandomResizedCrop, small rotations and colour jitter add more variety. Use torchvision.transforms.v2 and compose the steps.\n\nChoose changes that match the real world. Flipping digits or text can change their meaning, and vertical flips rarely make sense for street scenes. Apply augmentation only to the training split. Validation and test use a fixed resize, centre crop and normalisation, so their scores are comparable between runs. Augmentation makes each epoch slower on a CPU, so keep images small while you experiment.",
        bullets: ["Train: random crop, flip, light colour jitter, then normalise", "Validation and test: resize, centre crop, normalise", "Check a grid of augmented images by eye before training"],
      },
      {
        heading: "Feature extraction versus fine-tuning",
        body: "There are two common strategies. Feature extraction freezes the whole pretrained backbone and trains only a new head. It is fast, works on a CPU and suits small datasets of a few hundred images per class. Fine-tuning then unfreezes some or all backbone layers and trains them with a learning rate around ten times smaller than the head's, so the pretrained features adapt without being destroyed.\n\nA good recipe is to train the head first until validation stops improving, then unfreeze the last block and continue briefly. Always use the preprocessing that comes with the weights: in torchvision, weights.transforms() returns the correct resize, crop and normalisation. Check model and weight licences before you ship; torchvision documents where each set of weights comes from.",
      },
      {
        heading: "Evaluating on genuinely distinct data",
        body: "Image datasets often contain near-duplicates: bursts of photos, the same object from slightly different angles, or frames from one video. A random split puts siblings in both train and test, so the model can score highly by recognising the scene rather than the class. Split by group instead, such as by photographer, device, session or patient, using the grouped splitting ideas from the evaluation module.\n\nIt also helps to keep a small external test set collected differently, for example on another day or with another phone. Report accuracy per class and look at the confusion matrix and the worst misclassified images. If accuracy drops sharply on the external set, the model learned shortcuts such as background colour.",
      },
      {
        heading: "CPU first, GPU optional",
        body: "Everything in this topic runs on a CPU if you keep it small: a few hundred images per class, 128 or 160 pixel inputs, a ResNet-18 or MobileNet backbone and a frozen backbone. Expect minutes per epoch rather than seconds. To go faster, precompute backbone features once and train the head on the saved tensors.\n\nA GPU helps when you fine-tune the whole backbone or use large images. Options include a local NVIDIA card, Apple silicon via the mps device, free hosted notebooks with time limits, or paid cloud GPU instances. Paid hardware costs money by the hour, so stop instances when you finish. Your code should only change in the device line.",
      },
    ],
    moreVisuals: [
      {
        type: "layers",
        title: "What a CNN learns at each depth",
        layers: [
          { label: "Classifier head", detail: "Maps features to your classes" },
          { label: "Deep layers", detail: "Object parts and whole shapes" },
          { label: "Middle layers", detail: "Textures and simple motifs" },
          { label: "Early layers", detail: "Edges, colour blobs and gradients" },
          { label: "Input image", detail: "Channels by height by width" },
        ],
      },
    ],
    examples: [
      {
        title: "Classifying three kinds of leaves with a frozen ResNet-18",
        explanation: "Prerequisites: torch, torchvision and a folder per class under data/train and data/val, with about 150 of your own or openly licensed images per class. Step 1: load ResNet-18 with default weights and freeze it. Step 2: replace model.fc with a three-class linear layer. Step 3: build ImageFolder datasets, with augmentation for train only. Step 4: train the head with AdamW at lr 1e-3 for about 5 epochs. Expected evidence: validation accuracy climbs well above the 33 percent chance level within the first epoch or two. Cleanup: delete the cached weights in the torch hub cache folder if you need the space.",
        code: {
          lang: "python",
          code: "from torchvision import datasets, transforms as T\n\nnorm = T.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225])\ntrain_tf = T.Compose([T.RandomResizedCrop(160), T.RandomHorizontalFlip(),\n                      T.ToTensor(), norm])\nval_tf = T.Compose([T.Resize(180), T.CenterCrop(160), T.ToTensor(), norm])\ntrain_ds = datasets.ImageFolder(\"data/train\", transform=train_tf)\nval_ds = datasets.ImageFolder(\"data/val\", transform=val_tf)\nprint(train_ds.classes)\nopt = torch.optim.AdamW(model.fc.parameters(), lr=1e-3)",
        },
      },
      {
        title: "Catching a leak from near-duplicate photos",
        explanation: "A defect classifier for factory parts scored 99 percent on a random split. Step 1: the team checked file names and saw each part was photographed five times in a row. Step 2: they re-split by part ID so all five photos of a part landed on the same side. Step 3: accuracy dropped to 91 percent. Step 4: they added 200 photos from a second production line as an external test, where accuracy was 87 percent. The 87 percent figure went into the model card, with a note that new lines need their own check.",
      },
    ],
    cheatSheet: [
      "Conv2d(in_channels, out_channels, kernel_size); 3 by 3 kernels are the usual default",
      "Augment training data only; validation and test use fixed resize and crop",
      "Use weights.transforms() so inputs match what the pretrained model expects",
      "Freeze the backbone with requires_grad = False and train only the new head first",
      "Fine-tune deeper layers with a learning rate about 10 times smaller",
      "Split by group (device, session, person) to avoid near-duplicate leakage",
      "On CPU: small inputs, small backbone, or precompute features once",
    ],
    quiz: [
      {
        q: "How many weights (excluding biases) does Conv2d(1, 16, kernel_size=3) have?",
        options: ["16", "784", "144", "9"],
        answer: 2,
        why: "16 filters times 1 input channel times 3 times 3 equals 144.",
      },
      {
        q: "Which augmentation is risky for a handwritten digit classifier?",
        options: ["Small random rotations", "Slight changes in brightness", "Small random crops", "Horizontal flips"],
        answer: 3,
        why: "Flipping can turn some digits into different or invalid shapes, which changes the label.",
      },
      {
        q: "You have 200 images per class and only a CPU. Which approach fits best?",
        options: ["Freeze a pretrained backbone and train a new head", "Train a large CNN from scratch", "Fine-tune all layers with a high learning rate", "Use a dense network on raw pixels"],
        answer: 0,
        why: "Feature extraction needs little data and compute while reusing strong pretrained features.",
      },
      {
        q: "Test accuracy is 98 percent on a random split but 80 percent on photos from a new site. What is the most likely explanation?",
        options: ["The test set is too large", "The model learned site-specific shortcuts and the random split leaked near-duplicates", "The learning rate was too low", "The new site's photos are mislabelled"],
        answer: 1,
        why: "A random split hides shortcuts; distinct data reveals how well the model really generalises.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Count the parameters of nn.Linear(784, 128) and nn.Conv2d(1, 32, 3) in code and compare them.",
        hint: "Sum p.numel() over module.parameters().",
        solution: "from torch import nn\ncount = lambda m: sum(p.numel() for p in m.parameters())\nprint(count(nn.Linear(784, 128)))   # 100480\nprint(count(nn.Conv2d(1, 32, 3)))   # 320",
      },
      {
        level: "medium",
        task: "Build a small CNN for 28 by 28 greyscale images: two conv and max-pool stages, then a linear layer to 10 classes. Pass a dummy batch through to confirm the output shape.",
        hint: "With padding=1 each conv keeps the size, and each 2 by 2 pool halves it: 28 to 14 to 7.",
        solution: "cnn = nn.Sequential(\n    nn.Conv2d(1, 16, 3, padding=1), nn.ReLU(), nn.MaxPool2d(2),\n    nn.Conv2d(16, 32, 3, padding=1), nn.ReLU(), nn.MaxPool2d(2),\n    nn.Flatten(), nn.Linear(32 * 7 * 7, 10),\n)\nprint(cnn(torch.randn(8, 1, 28, 28)).shape)  # (8, 10)",
      },
      {
        level: "hard",
        task: "Speed up CPU transfer learning by computing frozen ResNet-18 features once for all training and validation images, saving them, and training a logistic-regression-style head on the saved features.",
        hint: "Replace model.fc with nn.Identity() to get 512-dimensional features, and run under torch.no_grad() in eval mode.",
        solution: "model.fc = nn.Identity()\nmodel.eval()\ndef features(dl):\n    xs, ys = [], []\n    with torch.no_grad():\n        for X, y in dl:\n            xs.append(model(X)); ys.append(y)\n    return torch.cat(xs), torch.cat(ys)\nXtr, ytr = features(train_dl)   # use val_tf, no augmentation\nhead = nn.Linear(512, len(train_ds.classes))\n# train head on TensorDataset(Xtr, ytr) as in earlier topics",
      },
    ],
    faq: [
      { q: "What is ImageNet?", a: "A large labelled image dataset whose 1,000-class subset is the standard for pretraining vision models. Models trained on it learn general visual features that transfer well to other tasks." },
      { q: "How many images do I need for transfer learning?", a: "Often a few hundred per class is enough for a frozen backbone to give a useful result, though more varied data always helps. Training from scratch typically needs far more." },
      { q: "Are CNNs outdated now that vision transformers exist?", a: "No. CNNs remain efficient, strong and easy to run on CPUs and phones. Vision transformers shine with very large datasets, and many practical systems still use CNN backbones." },
    ],
  },

  "ml-deep-learning/ml-transformer-foundations": {
    plain: [
      "A transformer is the neural network design behind modern language models, translation tools and many image models. It reads a whole sequence at once and lets every piece look at every other piece to decide what matters. That ability is called attention.",
      "Computers cannot read words, so text is first split into tokens. A token is often a whole common word or a piece of a rarer one. Each token gets an ID number, and each ID is mapped to a list of numbers called an embedding, which the model learns during training.",
      "Inside the model, attention lets the word it in a sentence borrow meaning from the noun it refers to. A transformer stacks many blocks, each with attention and a small feed-forward network, so the representation of every token gets richer layer by layer.",
      "You rarely train one from scratch. You either use a pretrained model as it is, fine-tune it on your own labelled examples, or just run it for predictions. Each choice has very different costs in data, memory and time.",
    ],
    deepDive: [
      {
        heading: "Tokenisation in practice",
        body: "Modern models use subword tokenisers such as byte-pair encoding (BPE) or WordPiece. Frequent words become single tokens, while rare words split into pieces, so the vocabulary stays a manageable size, often 30,000 to over 100,000 tokens, and no word is ever truly unknown.\n\nTokenisation affects cost and limits. Context windows and prices are counted in tokens, not words. For English prose a rough rule is about three quarters of a word per token, but code, numbers and many other languages use more tokens per word. Each model ships with its own tokeniser and special tokens, such as markers for the start of text or padding. Always load the tokeniser that matches the model, for example with AutoTokenizer.from_pretrained using the same model name.",
        bullets: ["Count tokens with the model's own tokeniser, not by words", "Special tokens mark start, end, padding or separators", "Padding plus an attention mask lets sequences of different lengths share a batch"],
      },
      {
        heading: "Embeddings and position",
        body: "An embedding layer, nn.Embedding(vocab_size, d_model) in PyTorch, is a lookup table: row i holds the vector for token ID i. These vectors start random and are learned, so tokens used in similar ways end up with similar vectors. Typical widths range from a few hundred to several thousand numbers.\n\nAttention treats its inputs as a set, so on its own it cannot tell dog bites man from man bites dog. Transformers add position information. The original design added fixed sine and cosine patterns; many models learn a position embedding, and many recent language models use rotary position embeddings, which rotate query and key vectors by an angle that depends on position. The details differ, but the goal is the same: make word order visible.",
      },
      {
        heading: "Scaled dot-product attention step by step",
        body: "Each token's vector is multiplied by three learned matrices to give a query, a key and a value. The query says what this token is looking for, the key says what each token offers, and the value is the information passed along. Scores are the dot products of one token's query with every key, divided by the square root of the key size d_k so they do not grow too large. Softmax turns each row of scores into weights that sum to 1, and the output for that token is the weighted sum of the values.\n\nMulti-head attention runs several of these in parallel on smaller slices, so different heads can track different relationships, such as grammar or coreference. For next-token prediction, a causal mask sets scores for future positions to minus infinity before softmax.",
        visual: {
          type: "flow",
          title: "Computing attention for one token",
          steps: [
            { label: "Project", detail: "Make query, key and value vectors" },
            { label: "Score", detail: "Dot product of the query with every key" },
            { label: "Scale and mask", detail: "Divide by sqrt(d_k); hide future tokens if causal" },
            { label: "Softmax", detail: "Scores become weights that sum to 1" },
            { label: "Mix values", detail: "Weighted sum of value vectors" },
          ],
        },
      },
      {
        heading: "Blocks, stacks and model families",
        body: "A transformer block combines multi-head attention with a feed-forward network that processes each token separately, with residual connections around both and layer normalisation. The original 2017 paper normalised after each sub-layer; most modern models normalise before it, which trains more stably in deep stacks.\n\nThree families matter. Encoder-only models such as BERT see the whole sequence in both directions and suit classification and embeddings. Decoder-only models such as the GPT family use a causal mask and generate text one token at a time. Encoder-decoder models such as T5 read an input with an encoder and write an output with a decoder, which suits translation and summarisation. PyTorch provides nn.TransformerEncoderLayer and nn.Transformer as building blocks.",
      },
      {
        heading: "Pretrained use, fine-tuning or inference only",
        body: "Inference only means running the model as it is, through prompts or by taking its embeddings as features for a simple classifier. It needs memory for the weights, roughly two bytes per parameter in 16-bit precision, plus working memory that grows with sequence length. A model of about 100 million parameters runs comfortably on a laptop CPU.\n\nFull fine-tuning updates every weight. With Adam you also store gradients and two optimiser values per parameter, so memory can be several times the inference figure, and you need labelled data and an evaluation set. Parameter-efficient methods such as LoRA, covered in the next module, train a small number of extra weights instead. Start with the cheapest option and move up only when your evaluation shows it falls short.",
        bullets: ["Inference: weights plus activations", "Full fine-tune: weights, gradients, optimiser state, activations", "Embeddings plus logistic regression is a strong cheap baseline"],
      },
    ],
    moreVisuals: [
      {
        type: "compare",
        title: "Transformer families",
        columns: [
          { title: "Encoder-only", points: ["Sees tokens in both directions", "Example: BERT", "Good for classification and embeddings"] },
          { title: "Decoder-only", points: ["Causal mask, left to right", "Example: GPT-2 and later GPT models", "Good for text generation"] },
          { title: "Encoder-decoder", points: ["Encoder reads, decoder writes", "Example: T5", "Good for translation and summarising"] },
        ],
      },
    ],
    examples: [
      {
        title: "Seeing how text becomes tokens",
        explanation: "Prerequisites: pip install transformers. Step 1: load the GPT-2 tokeniser, a small free download. Step 2: encode a short sentence and a rare word. Step 3: look at the IDs and the token strings. Expected evidence: common words map to one token each, while a rare word splits into several pieces, and a leading space often belongs to the token. This explains why token counts differ from word counts and why the same model must always use its own tokeniser.",
        code: {
          lang: "python",
          code: "from transformers import AutoTokenizer\n\ntok = AutoTokenizer.from_pretrained(\"gpt2\")\nfor text in [\"The cat sat on the mat.\", \"Photosynthesis\"]:\n    ids = tok(text)[\"input_ids\"]\n    print(len(ids), ids)\n    print(tok.convert_ids_to_tokens(ids))",
        },
      },
      {
        title: "A causal attention mask in PyTorch",
        explanation: "Step 1: create random queries, keys and values for 5 tokens. Step 2: call torch.nn.functional.scaled_dot_product_attention with is_causal=True. Step 3: compute the weights by hand with an upper-triangular mask to confirm the pattern. Expected evidence: the first row puts all its weight on token 0, and every row has zeros to the right of the diagonal, so no token attends to the future.",
        code: {
          lang: "python",
          code: "import torch, torch.nn.functional as F\n\ntorch.manual_seed(0)\nq = k = v = torch.randn(1, 5, 8)\nout = F.scaled_dot_product_attention(q, k, v, is_causal=True)\nscores = q @ k.transpose(-2, -1) / 8 ** 0.5\nmask = torch.triu(torch.ones(5, 5, dtype=torch.bool), diagonal=1)\nweights = scores.masked_fill(mask, float(\"-inf\")).softmax(-1)\nprint(weights[0].round(decimals=2))\nprint(torch.allclose(out, weights @ v, atol=1e-6))",
        },
      },
    ],
    cheatSheet: [
      "Attention(Q, K, V) = softmax(Q K^T / sqrt(d_k)) V",
      "Count length in tokens with the model's own tokeniser; English averages about 0.75 words per token",
      "nn.Embedding(vocab_size, d_model) is a learned lookup table",
      "Causal mask: each token sees only itself and earlier tokens",
      "Encoder-only for classification, decoder-only for generation, encoder-decoder for translation",
      "16-bit weights take about 2 bytes per parameter; fine-tuning needs several times more memory",
      "Try embeddings plus a simple classifier before fine-tuning",
    ],
    quiz: [
      {
        q: "Why do transformers add positional information to embeddings?",
        options: ["To reduce the vocabulary size", "Attention alone ignores token order", "To make softmax faster", "To prevent overfitting"],
        answer: 1,
        why: "Without position signals, attention treats the sequence as an unordered set.",
      },
      {
        q: "In attention, what do the softmax weights in one row add up to?",
        options: ["The number of tokens", "d_k", "1", "It varies with the input"],
        answer: 2,
        why: "Softmax normalises each row into a probability distribution over the tokens.",
      },
      {
        q: "Which model family is the natural fit for generating text one token at a time?",
        options: ["Decoder-only", "Encoder-only", "Convolutional", "k-nearest neighbours"],
        answer: 0,
        why: "Decoder-only models are trained with a causal mask to predict the next token.",
      },
      {
        q: "Why does full fine-tuning need much more memory than inference?",
        options: ["The tokeniser grows", "The vocabulary must be copied", "Attention becomes quadratic only during training", "It must also store gradients and optimiser state for every parameter"],
        answer: 3,
        why: "Adam keeps two extra values per parameter plus the gradient, on top of weights and activations.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Create an embedding table for a vocabulary of 1,000 tokens with 16 dimensions and look up the vectors for token IDs [5, 42, 7].",
        hint: "nn.Embedding takes a long tensor of IDs and returns one row per ID.",
        solution: "from torch import nn\nemb = nn.Embedding(1000, 16)\nids = torch.tensor([5, 42, 7])\nprint(emb(ids).shape)  # (3, 16)",
      },
      {
        level: "medium",
        task: "Implement attention(q, k, v, causal=False) by hand and check it against F.scaled_dot_product_attention for both causal settings.",
        hint: "Use torch.triu with diagonal=1 to build the mask, and masked_fill with -inf.",
        solution: "def attention(q, k, v, causal=False):\n    d = q.size(-1)\n    s = q @ k.transpose(-2, -1) / d ** 0.5\n    if causal:\n        n = s.size(-1)\n        m = torch.triu(torch.ones(n, n, dtype=torch.bool), 1)\n        s = s.masked_fill(m, float(\"-inf\"))\n    return s.softmax(-1) @ v\nq = k = v = torch.randn(2, 6, 8)\nfor c in (False, True):\n    print(torch.allclose(attention(q, k, v, c), F.scaled_dot_product_attention(q, k, v, is_causal=c), atol=1e-6))",
      },
      {
        level: "hard",
        task: "Build a tiny text classifier: nn.Embedding, one nn.TransformerEncoderLayer with batch_first=True, mean pooling over tokens, and a linear head to 2 classes. Run a dummy batch of 4 sequences of length 12.",
        hint: "d_model must be divisible by nhead. Mean-pool with x.mean(dim=1).",
        solution: "class TinyClassifier(nn.Module):\n    def __init__(self, vocab=1000, d=32):\n        super().__init__()\n        self.emb = nn.Embedding(vocab, d)\n        self.enc = nn.TransformerEncoderLayer(d, nhead=4, dim_feedforward=64, batch_first=True)\n        self.head = nn.Linear(d, 2)\n    def forward(self, ids):\n        x = self.enc(self.emb(ids))\n        return self.head(x.mean(dim=1))\nprint(TinyClassifier()(torch.randint(0, 1000, (4, 12))).shape)  # (4, 2)",
      },
    ],
    faq: [
      { q: "What does GPT stand for?", a: "Generative pre-trained transformer: a decoder-only transformer trained on large amounts of text to predict the next token." },
      { q: "Is a token the same as a word?", a: "Not usually. A token can be a whole word, part of a word, a space plus a word, or a punctuation mark. Token counts are usually higher than word counts." },
      { q: "Do I need to understand the maths to use transformers?", a: "You can use pretrained models without it, but knowing tokens, embeddings and attention helps you estimate cost, choose models and debug odd behaviour." },
    ],
  },
};

export default extra;
