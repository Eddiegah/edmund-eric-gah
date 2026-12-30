/** Everything the site says. Change words, links and colours here. */

export interface Project {
  name: string;
  line: string;
  repo?: string;
  live?: string;
}

export interface Feature extends Project {
  id: string;
  model: "protein" | "chip" | "heart" | "laptop" | "robot" | "pitch" | "ghana" | "earth";
  /** what is on screen and how big the real thing is */
  size: string;
  body: string;
  also: string[];
  bg: string;
  ink: string;
  hint?: string;
}

const gh = (r: string) => `https://github.com/Eddiegah/${r}`;

export const LINKS = {
  github: "https://github.com/Eddiegah",
  linkedin: "https://www.linkedin.com/in/edmund-eric-gah/",
  email: "gahedmund146@gmail.com",
  credentials: "https://eddiegah.github.io/credentials/",
  nexora: "https://ai-nexora.org",
};


export const TAGLINE = "AI and machine learning engineer from Ghana. I build things from scratch, from the inside of a protein to the whole planet.";
export const ABOUT = [
  "I founded Nexora, where I build health tools for communities with few doctors.",
  "I like to build the hard part myself, test it against something real, and publish the number I actually get.",
];

/** The flagships, from the smallest thing to the largest. */
export const FEATURES: Feature[] = [
  {
    id: "proteinlens", model: "protein", name: "ProteinLens", size: "A cancer protein, 5.9 nanometres",
    line: "Explore cancer proteins and score mutations with a protein language model.",
    body: "This is KRAS, drawn from its measured coordinates. The orange bead is the one changed amino acid, out of 180, behind many cancers. ProteinLens scores mutations like it.",
    hint: "Drag it to spin it.",
    repo: gh("ProteinLens"), also: ["FusionDX", "Qloom"], bg: "#1a3fe0", ink: "#ffffff",
  },
  {
    id: "hart", model: "chip", name: "Hart", size: "A processor, 1 centimetre",
    line: "A RISC-V processor core in Verilog.",
    body: "I built a processor that runs real machine code. It passes all 42 of the official RISC-V test programs I ran it against.",
    repo: gh("Hart"), live: "https://hart-drab.vercel.app", also: ["Computer in a Tab", "See Inside a GPU", "NexaCPU", "NexaOS"], bg: "#052e22", ink: "#eafff4",
  },
  {
    id: "murmur", model: "heart", name: "Murmur", size: "A human heart, 12 centimetres",
    line: "Listens to a heartbeat and flags an abnormal one.",
    body: "It learned from 3,240 real recordings and catches 85.5% of the abnormal hearts it had never heard before. Everything runs in your browser.",
    hint: "Tap the heart to hear it.",
    repo: gh("Murmur"), live: "https://murmur-three-liart.vercel.app", also: ["Systole", "Harbinger", "Fundus"], bg: "#ff8f7d", ink: "#2c0508",
  },
  {
    id: "loom", model: "laptop", name: "Loom", size: "A laptop, 35 centimetres",
    line: "A GPT trained from scratch on my own autograd engine.",
    body: "A language model with no machine learning library underneath. I wrote the maths, the training and the model. The screen is showing this website's own code.",
    repo: gh("Loom"), live: "https://loom-eta.vercel.app", also: ["Ember", "Merkle", "Loupe", "Fathom"], bg: "#cdbdff", ink: "#1b0f45",
  },
  {
    id: "servo", model: "robot", name: "Servo", size: "A robot arm, 1.8 metres of reach",
    line: "Robot arm kinematics and dynamics, from scratch.",
    body: "A real industrial robot, simulated: all eight ways it can reach a point and the force in every joint, checked against measurements of the real arm.",
    hint: "Move your pointer. It follows you.",
    repo: gh("Servo"), live: "https://servo-livid.vercel.app", also: ["AutoNav", "Vigil", "GazeType"], bg: "#19b5ac", ink: "#03211f",
  },
  {
    id: "touchline", model: "pitch", name: "Touchline", size: "A football pitch, 105 metres",
    line: "Football video in, tactical map out.",
    body: "It turns match video into a live map of who controls the space. These players are its real output on a simulated match, where it places them within 0.51 metres from video alone.",
    repo: gh("Touchline"), also: [], bg: "#bdf0c6", ink: "#05290f",
  },
  {
    id: "galamseysentinel", model: "ghana", name: "Galamsey Sentinel", size: "Ghana, about 670 kilometres long",
    line: "Finds likely illegal gold mining in free satellite images.",
    body: "Illegal mining is poisoning Ghana's rivers. This looks for it from space and ranks the sites that need attention first. The white pin is Akwatia, the mining town where I grew up.",
    repo: gh("GalamseySentinel"), also: ["Kwan", "Nexora Sentinel", "ClinicalRAG", "Firebrand"], bg: "#15110d", ink: "#fff4de",
  },
  {
    id: "pulseglobe", model: "earth", name: "PulseGlobe", size: "Earth, 12,742 kilometres",
    line: "The planet's earthquakes as they happen.",
    body: "The red rings are the last 24 hours of earthquakes, live from the US Geological Survey.",
    repo: gh("PulseGlobe"), live: "https://eddiegah.github.io/PulseGlobe/", also: ["Flux", "FlightPulse", "SatellitePulse", "OrbitLive"], bg: "#a9dcff", ink: "#04203f",
  },
];

/** The rest of the work. */
export const MORE: Project[] = [
  { name: "Computer in a Tab", line: "A RISC-V computer from scratch in C++. It boots Linux and plays Doom in your browser.", repo: gh("computer-in-a-tab"), live: "https://computer-in-a-tab.vercel.app" },
  { name: "See Inside a GPU", line: "Write real CUDA and watch 2,048 threads run, wait and split apart. A GPU simulator in C++20.", repo: gh("see-inside-a-gpu"), live: "https://see-inside-a-gpu.vercel.app" },
  { name: "Kwan", line: "A 3D map of all Ghana from scratch, with its own search and any route in about a millisecond.", repo: gh("kwan"), live: "https://kwan-ghana.vercel.app" },
  { name: "Nsoromma", line: "A GPS receiver from scratch: raw radio static in, the right roof in Spain out.", repo: gh("nsoromma"), live: "https://nsoromma-gps.vercel.app" },
  { name: "Nanosecond", line: "A real stock market day, 268 million messages, rebuilt in C++. The live site plays an invented market.", repo: gh("nanosecond"), live: "https://nanosecond-market.vercel.app" },
  { name: "Kwae", line: "Gradient boosting from the XGBoost paper in C++20, as accurate as XGBoost and LightGBM.", repo: gh("kwae") },
  { name: "Qloom", line: "A quantum circuit simulator with real state vectors, in the browser.", repo: gh("Qloom"), live: "https://qloom.vercel.app" },
  { name: "FusionDX", line: "Cancer AI that reads tissue images and clinical data together.", repo: gh("FusionDX") },
  { name: "DiscreteALU", line: "An 8-bit ALU from the transistor up, shown in 3D.", repo: gh("DiscreteALU"), live: "https://visualizer-plum.vercel.app" },
  { name: "Fundus", line: "Grades diabetic retinopathy with hand-written computer vision.", repo: gh("Fundus"), live: "https://fundus-dun.vercel.app" },
  { name: "NexaCPU", line: "A 16-bit processor of my own design, 158 hardware tests.", repo: gh("NexaCPU") },
  { name: "NexaOS", line: "An operating system kernel in Rust.", repo: gh("NexaOS") },
  { name: "Systole", line: "Heart rate from a webcam. Nothing leaves your device.", repo: gh("Systole"), live: "https://systole-psi.vercel.app" },
  { name: "Harbinger", line: "Early warning for patients who are getting worse.", repo: gh("Harbinger"), live: "https://harbinger-gamma.vercel.app" },
  { name: "Ember", line: "A programming language with its own compiler and virtual machine.", repo: gh("Ember"), live: "https://ember-taupe-three.vercel.app" },
  { name: "Merkle", line: "Git, rebuilt. Real Git opens the repositories it writes.", repo: gh("Merkle"), live: "https://merkle-steel.vercel.app" },
  { name: "Loupe", line: "See and grade what AI agents actually do.", repo: gh("Loupe"), live: "https://loupe-orcin.vercel.app" },
  { name: "AutoNav", line: "Self-driving stack: see, map, plan, steer.", repo: gh("AutoNav") },
  { name: "Vigil", line: "Notices when a driver is falling asleep.", repo: gh("Vigil"), live: "https://vigil-delta-two.vercel.app" },
  { name: "Firebrand", line: "Wildfire spread, checked against a real measured burn.", repo: gh("Firebrand"), live: "https://firebrand-alpha.vercel.app" },
  { name: "Nexora Sentinel", line: "Malaria outbreak risk for Africa.", repo: gh("nexora-sentinel"), live: "https://nexora-sentinel.vercel.app" },
  { name: "ClinicalRAG", line: "Medical answers with sources, or an honest refusal.", repo: gh("ClinicalRAG"), live: "https://clinicalrag.vercel.app" },
  { name: "Flux", line: "Space weather hitting Earth's magnetic field.", repo: gh("flux"), live: "https://flux-rouge-ten.vercel.app" },
  { name: "FlightPulse", line: "Every flight in the air.", repo: gh("flightpulse"), live: "https://flightpulse-ten.vercel.app" },
  { name: "SatellitePulse", line: "Every satellite, in its real orbit.", repo: gh("satellitepulse"), live: "https://satellitepulse.vercel.app" },
  { name: "OrbitLive", line: "Fly through the solar system as it is now.", repo: gh("OrbitLive"), live: "https://eddiegah.github.io/OrbitLive/" },
  { name: "Farflung", line: "An endless universe grown from one equation.", repo: gh("Farflung"), live: "https://farflung.vercel.app" },
  { name: "Fathom", line: "A full-text search engine, ranking and all.", repo: gh("Fathom"), live: "https://fathom-livid.vercel.app" },
  { name: "Braid", line: "Two people edit one document offline and never conflict.", repo: gh("Braid"), live: "https://braid-rose.vercel.app" },
  { name: "SproutDB", line: "A database engine with an on-disk B+ tree.", repo: gh("SproutDB") },
  { name: "Piecework", line: "The BitTorrent protocol, implemented.", repo: gh("Piecework") },
  { name: "Vect", line: "A compiled language where vectors and calculus are built in.", repo: gh("Vect") },
  { name: "Radiant", line: "A light simulator that passes physics tests.", repo: gh("radiant"), live: "https://radiant-jade.vercel.app" },
  { name: "Glassbox", line: "Look inside a small transformer while it thinks.", repo: gh("Glassbox") },
  { name: "ViT From Scratch", line: "A vision transformer without the prebuilt parts.", repo: gh("ViT-From-Scratch") },
  { name: "PRSentinel", line: "Reviews pull requests and comments on the exact line.", repo: gh("PRSentinel") },
  { name: "CoWrite", line: "Shared documents, code, calls and chat in one place.", repo: gh("cowrite"), live: "https://cowrite-tawny.vercel.app" },
  { name: "SymFM", line: "Discovers the equations behind messy data.", repo: gh("SymFM") },
  { name: "GazeType", line: "Type with your eyes, using a normal webcam.", repo: gh("GazeType") },
  { name: "Sign Language Translator", line: "Reads the ASL alphabet from a webcam.", repo: gh("sign-language-translator") },
  { name: "AsciiMe", line: "Turns a photo into coloured text art.", repo: gh("AsciiMe"), live: "https://ascii-me-psi.vercel.app" },
  { name: "PhysicsLab", line: "Fluid and cloth you can push around.", repo: gh("PhysicsLab"), live: "https://physicslab-lovat.vercel.app" },
];

export const RESEARCH: { title: string; where: string; url?: string }[] = [
  { title: "Selective Negative Subsampling and Inverse Probability Weighting for Resource-Aware Health Risk Prediction", where: "Sole author. Accepted, IEEE-EMBS BHI 2026" },
  { title: "Economic Complexity of Ghana's Exports", where: "Independent research using the Harvard Growth Lab research framework, 2026" },
  { title: "CausalInvariantFlow: Calibrated Physics-constrained Flow Matching for Rare-event Forecasting in Chaotic Dynamical Systems", where: "Preprint, SSRN, October 2026", url: "https://papers.ssrn.com/sol3/papers.cfm?abstract_id=7575559" },
  { title: "A Reproducible In-Silico Sensitivity Analysis of Glucose-Insulin Dynamics Using the Bergman Minimal Model", where: "Preprint, SSRN, October 2026", url: "https://papers.ssrn.com/sol3/papers.cfm?abstract_id=7567002" },
  { title: "SymFM: Physics-Informed, Dimensionality-Aware Symbolic Regression for Governing Equation Discovery", where: "Preprint, SSRN, August 2026", url: "https://papers.ssrn.com/sol3/papers.cfm?abstract_id=7345982" },
  { title: "E(3)-Equivariant Graph Autoencoder for Cryptic Binding Pocket Prediction on Undruggable Cancer Proteins", where: "Co-author. Accepted for presentation, ICAICDSCB 2026, Toronto" },
  { title: "Can Pure Transformers Outperform CNNs? A Critical Investigation of Vision Transformers", where: "Top 10 finalist, Project Q2 Research Investigation Challenge 2026", url: "https://www.linkedin.com/feed/update/urn:li:activity:7495540987877048320/" },
  { title: "Algorithmic Fairness in Clinical Machine Learning for Non-Communicable Disease Prediction in Sub-Saharan Africa", where: "Preprint, Zenodo, May 2026", url: "https://doi.org/10.5281/zenodo.20417981" },
  { title: "Early Detection of Cardiovascular Disease Using Machine Learning: A Sex-Stratified Fairness-Aware Study", where: "Preprint, Zenodo, May 2026", url: "https://doi.org/10.5281/zenodo.20373324" },
  { title: "Early Detection of Type 2 Diabetes Using Machine Learning: A Fairness-Aware Study for Underserved Populations", where: "Preprint, Zenodo, May 2026. Submitted to PLOS Digital Health", url: "https://doi.org/10.5281/zenodo.20348652" },
];

export const AWARDS: { title: string; where: string }[] = [
  { title: "Gold Award, Grade 12", where: "Vanda International Junior Science Olympiad 2026. 421 students, 218 schools, 25 countries" },
  { title: "Global Excellence Award in Quantum Computing", where: "Integrated Mathematics Tournament, June 2026" },
  { title: "Top 10 finalist", where: "Project Q2 Research Investigation Challenge, August 2026" },
  { title: "Special Honor", where: "International Youth Math Challenge, October 2026" },
  { title: "Top 12% of 1,501 teams", where: "Physics Brawl Online 2025, Charles University, with Team Pulse Group" },
];
