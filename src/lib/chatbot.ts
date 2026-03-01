interface ChatResponse {
  response: string;
  intent: string;
}

const detectIntent = (message: string): string => {
  const lower = message.toLowerCase();
  if (lower.includes("what is") || lower.includes("define") || lower.includes("meaning")) return "definition";
  if (lower.includes("explain") || lower.includes("how does") || lower.includes("why")) return "explanation";
  if (lower.includes("example") || lower.includes("show me")) return "example";
  if (lower.includes("practice") || lower.includes("quiz") || lower.includes("test")) return "practice";
  return "general";
};

const topicKeywords: Record<string, string[]> = {
  "Molecular Biology": ["molecular", "dna", "rna", "gene", "crispr", "protein synthesis", "transcription", "translation", "replication", "codon", "amino acid", "ribosome", "polymerase", "epigenetic", "chromatin", "spliceosome", "intron", "exon", "mrna"],
  "Organic Chemistry": ["organic", "reaction mechanism", "sn1", "sn2", "e1", "e2", "stereochemistry", "chirality", "enantiomer", "carbonyl", "aldol", "nucleophilic", "electrophilic", "ketone", "aldehyde", "grignard", "alkene", "substitution", "elimination"],
  "Quantum Physics": ["quantum", "wave function", "schrödinger", "schrodinger", "uncertainty", "heisenberg", "superposition", "entanglement", "planck", "photon", "wave-particle", "eigenvalue", "hilbert", "observable", "hamiltonian", "spin", "orbital"],
  "Neuroscience": ["neuroscience", "neuron", "synapse", "brain", "cortex", "ltp", "ltd", "plasticity", "action potential", "dopamine", "serotonin", "hippocampus", "amygdala", "nmda", "ampa", "memory", "cognition", "neural"],
  "Advanced Mathematics": ["real analysis", "metric space", "topology", "convergence", "compact", "lebesgue", "integral", "cauchy", "eigenvalue", "eigenvector", "linear algebra", "abstract algebra", "group theory", "manifold", "hilbert space", "theorem", "proof", "banach"],
  "Computational Theory": ["turing machine", "computability", "complexity", "halting problem", "np-complete", "decidable", "undecidable", "automata", "p vs np", "algorithm", "big-o", "polynomial", "church-turing", "rice's theorem", "sat problem", "pspace"],
  "Biochemistry": ["biochemistry", "enzyme", "kinetics", "michaelis", "menten", "glycolysis", "krebs", "tca cycle", "oxidative phosphorylation", "atp synthase", "metabolism", "lipid", "beta-oxidation", "ketogenesis", "protein folding", "chaperone", "cofactor", "coenzyme", "denaturation", "ramachandran"],
  "Electromagnetism": ["electromagnetism", "maxwell", "electric field", "magnetic field", "electromagnetic", "coulomb", "gauss", "faraday", "ampere", "inductance", "capacitor", "poynting", "em wave", "dielectric", "solenoid", "lenz"],
  "Data Structures": ["data structure", "binary tree", "avl", "red-black", "b-tree", "hash table", "heap", "trie", "union-find", "graph algorithm", "dijkstra", "bellman-ford", "bfs", "dfs", "segment tree", "linked list", "amortized"],
  "Machine Learning": ["machine learning", "neural network", "backpropagation", "gradient descent", "overfitting", "regularization", "cnn", "rnn", "lstm", "transformer", "attention", "gan", "reinforcement learning", "bias-variance", "cross-validation", "dropout", "batch normalization", "adam optimizer", "loss function"],
};

const detectTopic = (message: string): string => {
  const lower = message.toLowerCase();
  for (const [topic, keywords] of Object.entries(topicKeywords)) {
    if (keywords.some((k) => lower.includes(k))) return topic;
  }
  return "General";
};

const knowledgeBase: Record<string, Record<string, string>> = {
  "Molecular Biology": {
    definition: "Molecular biology studies biological activity at the molecular level, focusing on DNA, RNA, and protein interactions. The central dogma describes information flow: DNA → RNA → Protein, with exceptions like reverse transcription (retroviruses) and prion-based protein propagation.",
    explanation: "DNA replication is semiconservative—each strand serves as a template. In eukaryotes, replication origins fire bidirectionally. The leading strand is synthesized continuously by DNA Pol III, while the lagging strand requires Okazaki fragments joined by DNA ligase. Pre-mRNA processing includes 5' capping, splicing (spliceosome removes introns), and 3' polyadenylation before export to ribosomes for translation.",
    example: "Consider CRISPR-Cas9 gene editing: a guide RNA (sgRNA) directs the Cas9 nuclease to a complementary DNA target adjacent to a PAM sequence (NGG). Cas9 creates a double-strand break. The cell repairs via error-prone NHEJ (knockouts) or precise HDR (gene correction with a donor template). Casgevy, the first FDA-approved CRISPR therapy, treats sickle cell disease by editing BCL11A.",
  },
  "Organic Chemistry": {
    definition: "Organic chemistry studies carbon-containing compounds, their structures, properties, reactions, and synthesis. Key reaction types include substitution (SN1/SN2), elimination (E1/E2), addition, and rearrangement reactions, governed by electronic and steric effects.",
    explanation: "SN2 reactions are concerted and bimolecular: the nucleophile attacks the electrophilic carbon from the backside, causing Walden inversion of stereochemistry. Rate = k[substrate][nucleophile]. Favored by strong nucleophiles, primary substrates, and polar aprotic solvents (DMF, DMSO). In contrast, SN1 proceeds through a planar carbocation intermediate, producing racemic products, favored by tertiary substrates and polar protic solvents.",
    example: "Consider converting (R)-2-bromobutane to an alcohol: Using NaOH in DMSO (SN2 conditions), you get (S)-2-butanol with clean inversion. Using water (SN1 conditions), the tertiary carbocation forms, yielding a racemic mixture. The choice of nucleophile, solvent, and substrate structure determines which pathway dominates.",
  },
  "Quantum Physics": {
    definition: "Quantum mechanics is the mathematical framework describing physical systems at atomic scales. A system's state is a vector |ψ⟩ in Hilbert space, observables are Hermitian operators, measurement outcomes follow the Born rule (probabilities from |⟨aₙ|ψ⟩|²), and time evolution is governed by the Schrödinger equation: iℏ ∂|ψ⟩/∂t = Ĥ|ψ⟩.",
    explanation: "The Heisenberg uncertainty principle (ΔxΔp ≥ ℏ/2) is not an instrumental limitation but a fundamental property of quantum systems arising from the non-commutativity of position and momentum operators [x̂, p̂] = iℏ. For the infinite square well, quantized energies Eₙ = n²π²ℏ²/(2mL²) emerge from boundary conditions, illustrating how confinement leads to discrete energy levels.",
    example: "Quantum entanglement: Consider two photons in the Bell state |Φ⁺⟩ = (1/√2)(|HH⟩ + |VV⟩). Measuring one photon's polarization instantly determines the other's, regardless of distance. Bell's theorem (1964) proved this cannot be explained by local hidden variables. This is the basis of quantum key distribution (BB84 protocol) and quantum teleportation.",
  },
  "Neuroscience": {
    definition: "Neuroscience studies the nervous system's structure and function. Synaptic plasticity—the activity-dependent strengthening (LTP) or weakening (LTD) of synaptic connections—is the cellular mechanism underlying learning and memory, first described at hippocampal CA3-CA1 synapses.",
    explanation: "Long-term potentiation (LTP) requires coincident pre- and postsynaptic activity (Hebbian learning). Glutamate activates AMPA receptors (depolarization) and NMDA receptors (Ca²⁺ influx after Mg²⁺ block relief). Ca²⁺ activates CaMKII, which phosphorylates AMPA receptors and promotes their membrane insertion, strengthening the synapse. Late-phase LTP requires CREB-mediated gene transcription and new protein synthesis for structural changes.",
    example: "During sleep, the hippocampus 'replays' experiences via sharp-wave ripples during slow-wave sleep. These compressed reactivations drive synaptic consolidation, gradually transferring memories to neocortical networks. This explains why sleep deprivation impairs memory formation—it disrupts the replay process essential for converting short-term hippocampal traces into stable cortical representations.",
  },
  "Advanced Mathematics": {
    definition: "Real analysis provides rigorous foundations for calculus using ε-δ definitions, metric spaces, and measure theory. A metric space (X, d) has a distance function satisfying positivity, symmetry, and the triangle inequality. Key concepts include completeness (every Cauchy sequence converges), compactness (Heine-Borel: closed and bounded in ℝⁿ), and different modes of convergence.",
    explanation: "Uniform convergence (sup|fₙ(x)−f(x)| → 0) is stronger than pointwise convergence and preserves continuity: if each fₙ is continuous and fₙ → f uniformly, then f is continuous. The Dominated Convergence Theorem (DCT) allows interchanging limits and Lebesgue integrals when |fₙ| ≤ g for some integrable g. This is more powerful than the Monotone Convergence Theorem, which requires non-decreasing sequences.",
    example: "Consider fₙ(x) = xⁿ on [0,1]. Pointwise, fₙ → f where f(x) = 0 for x ∈ [0,1) and f(1) = 1. Each fₙ is continuous but f is not—so convergence is NOT uniform. Indeed, sup|fₙ(x)−f(x)| = sup on [0,1) of xⁿ → 1 ≠ 0. This classic example shows why uniform convergence matters for preserving properties.",
  },
  "Computational Theory": {
    definition: "The theory of computation studies what problems can be solved algorithmically (computability) and how efficiently (complexity). A Turing machine M = (Q, Σ, Γ, δ, q₀, qₐ, qᵣ) formalizes computation. A language is decidable if some TM halts on all inputs; it is Turing-recognizable if some TM accepts exactly its strings.",
    explanation: "The Halting Problem is undecidable: no algorithm can determine whether an arbitrary program halts on a given input (proved by diagonalization). Rice's Theorem generalizes this—every nontrivial semantic property of programs is undecidable. In complexity theory, P ⊆ NP ⊆ PSPACE ⊆ EXPTIME, with P = NP being the central open question. Cook-Levin proved SAT is NP-complete, meaning every NP problem reduces to it in polynomial time.",
    example: "To show a problem is NP-complete: (1) show it's in NP (a solution can be verified in polynomial time), (2) reduce a known NP-complete problem to it in polynomial time. For example, 3-SAT reduces to CLIQUE: given a 3-CNF formula, construct a graph where nodes represent literals and edges connect compatible literals from different clauses. The formula is satisfiable iff the graph has a k-clique (k = number of clauses).",
  },
  "Biochemistry": {
    definition: "Biochemistry studies the chemical processes within and relating to living organisms. It focuses on enzyme kinetics (Michaelis-Menten model: v = Vmax[S]/(Km+[S])), metabolic pathways (glycolysis, TCA cycle, oxidative phosphorylation), and the structure-function relationships of biological macromolecules.",
    explanation: "In oxidative phosphorylation, the electron transport chain (Complexes I-IV) creates a proton gradient across the inner mitochondrial membrane. NADH donates electrons at Complex I, while FADH₂ enters at Complex II. Electrons flow through ubiquinone → Complex III → cytochrome c → Complex IV → O₂. The resulting proton-motive force drives ATP synthase (Complex V) via rotary catalysis, producing ~2.5 ATP per NADH and ~1.5 ATP per FADH₂.",
    example: "Consider competitive inhibition: a competitive inhibitor (e.g., methotrexate vs dihydrofolate reductase) competes with substrate for the active site. On a Lineweaver-Burk plot, competitive inhibition increases the apparent Km (x-intercept shifts right) while Vmax remains unchanged (same y-intercept). This is why competitive inhibition can be overcome by increasing substrate concentration.",
  },
  "Electromagnetism": {
    definition: "Electromagnetism describes the interaction between electric charges and currents through electric and magnetic fields, unified by Maxwell's four equations: ∇·E = ρ/ε₀, ∇·B = 0, ∇×E = -∂B/∂t, and ∇×B = μ₀J + μ₀ε₀∂E/∂t. These predict electromagnetic wave propagation at speed c = 1/√(μ₀ε₀).",
    explanation: "Faraday's law of electromagnetic induction states that a changing magnetic flux through a loop induces an EMF: ε = -dΦ_B/dt. Lenz's law determines the direction—the induced current opposes the flux change. Maxwell's key insight was adding the displacement current term (ε₀∂E/∂t) to Ampère's law, which completed the symmetry between electric and magnetic fields and predicted electromagnetic waves.",
    example: "Consider a solenoid with n turns per unit length carrying current I. Inside: B = μ₀nI (uniform). If I changes at rate dI/dt, a concentric loop of radius r experiences induced EMF = -μ₀nπr²(dI/dt). This principle underlies transformers: two coils sharing magnetic flux transfer energy via V₂/V₁ = N₂/N₁, enabling efficient AC power transmission.",
  },
  "Data Structures": {
    definition: "Data structures are specialized formats for organizing, storing, and accessing data efficiently. Key structures include arrays (O(1) access), linked lists (O(1) insert), hash tables (O(1) average lookup), balanced BSTs (O(log n) ordered operations), heaps (O(log n) priority queue), and graphs (adjacency list/matrix representations).",
    explanation: "AVL trees maintain balance by ensuring the height difference between left and right subtrees is at most 1. After insertion/deletion, rotations (single or double) restore balance in O(log n). Red-Black trees use a looser balance condition (black-height equality) requiring fewer rotations. B-trees generalize BSTs for disk-based storage: each node holds multiple keys, minimizing disk I/O. With branching factor m, search is O(log_m n).",
    example: "Dijkstra's algorithm finds shortest paths from a source in a weighted graph with non-negative edges. Using a min-heap: extract the nearest unvisited vertex u, then relax each edge (u,v): if dist[u] + w(u,v) < dist[v], update dist[v]. With a binary heap: O((V+E)log V). With a Fibonacci heap: O(V log V + E) due to O(1) amortized decrease-key. For negative edges, use Bellman-Ford: O(VE).",
  },
  "Machine Learning": {
    definition: "Machine learning is the study of algorithms that improve through experience. Supervised learning maps inputs to outputs (classification, regression). Key concepts: loss functions (cross-entropy, MSE), optimization (SGD, Adam), regularization (L1/L2, dropout), and model architectures (feedforward networks, CNNs, RNNs, Transformers).",
    explanation: "Backpropagation computes gradients of the loss with respect to each weight using the chain rule on a computational graph. For layer l: δˡ = (Wˡ⁺¹)ᵀδˡ⁺¹ ⊙ σ'(zˡ), and ∂L/∂Wˡ = δˡ(aˡ⁻¹)ᵀ. The vanishing gradient problem (sigmoid: σ'(x) ≤ 0.25) is mitigated by ReLU (f'(x) = 1 for x > 0), residual connections (ResNet), and layer normalization.",
    example: "In the Transformer, self-attention computes Attention(Q,K,V) = softmax(QKᵀ/√dₖ)V. For a sequence of length n with embedding dimension d, Q=XWq, K=XWk, V=XWv. Multi-head attention runs h parallel heads and concatenates: MultiHead = Concat(head₁,...,headₕ)Wₒ. This enables the model to attend to different representation subspaces simultaneously, capturing diverse linguistic relationships.",
  },
};

export const generateChatResponse = (message: string, dominantStyle: string | null): ChatResponse => {
  const intent = detectIntent(message);
  const topic = detectTopic(message);
  const style = dominantStyle || "Reading";

  const knowledge = knowledgeBase[topic];
  let baseContent = "";

  if (knowledge) {
    if (intent === "definition" && knowledge.definition) baseContent = knowledge.definition;
    else if (intent === "example" && knowledge.example) baseContent = knowledge.example;
    else baseContent = knowledge.explanation || knowledge.definition || "";
  }

  if (!baseContent) {
    baseContent = "Great question! I specialize in higher-education topics including **Molecular Biology**, **Organic Chemistry**, **Quantum Physics**, **Neuroscience**, **Advanced Mathematics**, and **Computational Theory**. Try asking me to define, explain, or give examples from any of these fields!";
  }

  let response = baseContent;

  switch (style) {
    case "Visual":
      response += "\n\n🎨 **Visual Learner Tip:** Check out the diagrams, animations, and video lectures in your content library for spatial and visual representations of these concepts. Try sketching reaction mechanisms or drawing concept maps!";
      break;
    case "Auditory":
      response += "\n\n🎧 **Auditory Learner Tip:** Listen to the lecture recordings in your content library. Try explaining this concept aloud—teaching is one of the most effective learning strategies (the protégé effect).";
      break;
    case "Reading":
      response += "\n\n📖 **Reading/Writing Tip:** Dive into the detailed articles in your content library. Taking structured notes and rewriting key concepts in your own words will strengthen retention.";
      break;
    case "Kinesthetic":
      response += "\n\n🖐️ **Hands-On Tip:** Head to Practice Mode for topic-specific quizzes! Working through problems actively engages deeper cognitive processing than passive review.";
      break;
  }

  if (intent === "practice") {
    response = `Excellent initiative! Active recall through practice is one of the most evidence-based study strategies. Head to **Practice Mode** on your dashboard to take a topic-specific quiz.\n\nAvailable topics: Molecular Biology, Organic Chemistry, Quantum Physics, Neuroscience, Advanced Mathematics, and Computational Theory.\n\n💪 As a **${style}** learner, combining quizzes with your preferred modality will maximize retention.`;
  }

  return { response, intent };
};
