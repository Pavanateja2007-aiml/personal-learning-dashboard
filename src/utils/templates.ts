export interface CategoryTemplate {
  name: string;
  subcategories: string[];
}

export interface RoadmapStageTemplate {
  stageNumber: number;
  title: string;
  description: string;
  topics: string[];
}

export const RECOMMENDED_CATEGORIES: CategoryTemplate[] = [
  {
    name: 'Programming',
    subcategories: ['Python', 'R', 'SQL', 'Data Structures and Algorithms'],
  },
  {
    name: 'Mathematics',
    subcategories: ['Linear Algebra', 'Calculus', 'Probability', 'Statistics', 'Optimization'],
  },
  {
    name: 'Data Science',
    subcategories: [
      'NumPy',
      'Pandas',
      'Matplotlib',
      'Seaborn',
      'Exploratory Data Analysis',
      'Data Preprocessing',
    ],
  },
  {
    name: 'Machine Learning',
    subcategories: [
      'Supervised Learning',
      'Unsupervised Learning',
      'Feature Engineering',
      'Model Evaluation',
      'Ensemble Learning',
    ],
  },
  {
    name: 'Deep Learning',
    subcategories: ['Artificial Neural Networks', 'CNN', 'RNN', 'LSTM', 'GRU', 'Transformers'],
  },
  {
    name: 'Advanced AI',
    subcategories: [
      'NLP',
      'Computer Vision',
      'Generative AI',
      'Large Language Models',
      'RAG',
      'Agentic AI',
      'MCP',
    ],
  },
  {
    name: 'AI Engineering',
    subcategories: ['FastAPI', 'Flask', 'Model Deployment', 'Docker', 'Kubernetes', 'MLOps', 'Cloud AI'],
  },
];

export const RECOMMENDED_ROADMAP_STAGES: RoadmapStageTemplate[] = [
  {
    stageNumber: 1,
    title: 'Mathematical and Programming Foundations',
    description: 'Linear algebra, multivariable calculus, probability, statistics, optimization, Python, SQL, and DSA.',
    topics: [
      'Linear Algebra for ML (Vectors, Matrices, Eigenvalues, SVD)',
      'Multivariable Calculus & Gradients',
      'Probability Distributions & Bayes Theorem',
      'Statistical Inference & Hypothesis Testing',
      'Convex & Gradient Optimization',
      'Python Engineering & Data Structures',
    ],
  },
  {
    stageNumber: 2,
    title: 'Python for Data Science',
    description: 'Vectorized scientific computing and structured dataframe engineering.',
    topics: ['NumPy Vectorization & Broadcasting', 'Pandas Data Manipulation', 'SQL for Analytics & Feature Stores'],
  },
  {
    stageNumber: 3,
    title: 'Data Analysis and Exploratory Data Analysis',
    description: 'Visual diagnostics, missingness analysis, outlier handling, and preprocessing pipelines.',
    topics: [
      'Matplotlib & Seaborn Visualization',
      'Exploratory Data Analysis Workflows',
      'Data Cleaning, Encoding & Scaling',
    ],
  },
  {
    stageNumber: 4,
    title: 'Machine Learning Fundamentals',
    description: 'Core supervised & unsupervised learning algorithms and rigorous validation.',
    topics: [
      'Linear & Logistic Regression',
      'Decision Trees, k-NN & Support Vector Machines',
      'K-Means, Hierarchical Clustering & PCA',
      'Cross-Validation, ROC-AUC & Bias-Variance Tradeoff',
    ],
  },
  {
    stageNumber: 5,
    title: 'Advanced Machine Learning',
    description: 'High-performance tabular modeling, feature pipelines, and hyperparameter tuning.',
    topics: [
      'Feature Engineering & Selection',
      'Random Forests, XGBoost, LightGBM & CatBoost',
      'Bayesian Hyperparameter Optimization',
      'Imbalanced Learning & Calibration',
    ],
  },
  {
    stageNumber: 6,
    title: 'Deep Learning',
    description: 'Backpropagation, PyTorch fundamentals, and modern neural network architectures.',
    topics: [
      'Artificial Neural Networks & Backpropagation',
      'Convolutional Neural Networks (CNNs)',
      'Sequence Modeling (RNN, LSTM, GRU)',
      'Attention Mechanism & Transformer Architecture',
    ],
  },
  {
    stageNumber: 7,
    title: 'Natural Language Processing and Computer Vision',
    description: 'Specialized domain architectures for text, vision, and multimodal perception.',
    topics: [
      'Tokenization, Embeddings & Encoder Models (BERT)',
      'Object Detection, Segmentation & ViT',
      'Multimodal Vision-Language Models',
    ],
  },
  {
    stageNumber: 8,
    title: 'Generative AI and Large Language Models',
    description: 'Pre-training, fine-tuning, alignment, diffusion, and retrieval-augmented systems.',
    topics: [
      'LLM Architecture & Scaling Laws',
      'PEFT, LoRA & QLoRA Fine-Tuning',
      'RLHF, DPO & Model Alignment',
      'Retrieval-Augmented Generation (RAG) & Vector Search',
    ],
  },
  {
    stageNumber: 9,
    title: 'Agentic AI and AI Engineering',
    description: 'Tool-use agents, Model Context Protocol (MCP), evaluations, and production APIs.',
    topics: [
      'Tool Calling, Planning & Multi-Agent Workflows',
      'Model Context Protocol (MCP) Architecture',
      'LLM Evaluation, Guardrails & Observability',
      'FastAPI / Production Inference Services',
    ],
  },
  {
    stageNumber: 10,
    title: 'MLOps, Deployment, and Cloud',
    description: 'Reproducible pipelines, containerization, orchestration, and GPU serving at scale.',
    topics: [
      'Docker & Reproducible ML Environments',
      'Kubernetes & Model Serving (vLLM / Triton)',
      'CI/CD for ML, Model Registry & Drift Monitoring',
      'Cloud AI Infrastructure & Cost Optimization',
    ],
  },
  {
    stageNumber: 11,
    title: 'Research and Advanced Specialization',
    description: 'Reading frontier papers, reproducing benchmarks, and publishing original experiments.',
    topics: [
      'Systematic Paper Reading & Reproduction',
      'Distributed Training (DDP, FSDP, DeepSpeed)',
      'Mechanistic Interpretability & Efficient Inference',
    ],
  },
  {
    stageNumber: 12,
    title: 'Professional AI/ML Engineering',
    description: 'End-to-end system design, architecture reviews, and production portfolio leadership.',
    topics: [
      'End-to-End ML System Design',
      'Production Latency, Throughput & Reliability Engineering',
      'Technical Writing, Open Source & Career Portfolio',
    ],
  },
];
