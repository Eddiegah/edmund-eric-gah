/** Everything the site says. Sizes are log10 metres and are the real size of the thing shown. */

export interface Project {
  name: string;
  line: string;
  repo?: string;
  live?: string;
}

export interface Stop {
  id: string;
  exp: number;
  /** what is on screen, and how big it really is */
  thing: string;
  size: string;
  title: string;
  body: string;
  hint?: string;
  projects: Project[];
  bg: string;
  ink: string;
  accent: string;
}

const gh = (r: string) => `https://github.com/Eddiegah/${r}`;

export const LINKS = {
  github: "https://github.com/Eddiegah",
  linkedin: "https://www.linkedin.com/in/edmund-eric-gah/",
  email: "gahedmund146@gmail.com",
  credentials: "https://eddiegah.github.io/credentials/",
  nexora: "https://ai-nexora.org",
};

export const STOPS: Stop[] = [
  {
    id: "atom", exp: -10, thing: "A hydrogen atom", size: "0.1 nanometres",
    title: "I build things from scratch, at every scale.",
    body: "This is an electron, drawn from its real wave function. Scroll to zoom out. Every stop is something I have built, shown at its true size.",
    hint: "Tap the atom to measure it.",
    projects: [{ name: "Qloom", line: "A quantum circuit simulator with real state vectors, in the browser.", repo: gh("Qloom"), live: "https://qloom.vercel.app" }],
    bg: "#1a0b3f", ink: "#f3ecff", accent: "#ff8ad1",
  },
  {
    id: "protein", exp: -8.23, thing: "KRAS G12D, a cancer protein", size: "5.9 nanometres",
    title: "One wrong amino acid out of 180.",
    body: "These are the protein's measured coordinates. The bright spot is residue 12, the mutation behind many cancers. I co-authored a paper on finding hidden drug pockets in proteins like this one.",
    projects: [
      { name: "ProteinLens", line: "Explore cancer proteins and score mutations with a protein language model.", repo: gh("ProteinLens") },
      { name: "FusionDX", line: "Cancer AI that reads tissue images and clinical data together.", repo: gh("FusionDX") },
    ],
    bg: "#06345c", ink: "#e9f6ff", accent: "#ffcf4a",
  },
  {
    id: "transistor", exp: -6, thing: "A transistor gate", size: "1 micrometre",
    title: "A switch. I started here and kept going up.",
    body: "My 8-bit calculator circuit begins at single transistors, simulated in SPICE with this exact gate length, and works up through gates and adders to a full ALU.",
    hint: "Tap to switch it off and on.",
    projects: [{ name: "DiscreteALU", line: "An 8-bit ALU from the transistor up, shown in 3D.", repo: gh("DiscreteALU"), live: "https://visualizer-plum.vercel.app" }],
    bg: "#4a1d06", ink: "#fff0e2", accent: "#ffa14f",
  },
  {
    id: "retina", exp: -4.3, thing: "A leak in a retina, marked in white", size: "about 50 micrometres",
    title: "The first sign of diabetic eye disease is this small.",
    body: "Fundus finds spots like the marked ones in retina photos and grades how serious they are. It scores 0.394 on the standard agreement measure, which is fair and not clinical, and its README says so.",
    projects: [{ name: "Fundus", line: "Grades diabetic retinopathy with hand-written computer vision.", repo: gh("Fundus"), live: "https://fundus-dun.vercel.app" }],
    bg: "#a8330a", ink: "#fff3e6", accent: "#ffe08a",
  },
  {
    id: "chip", exp: -2, thing: "A processor", size: "1 centimetre",
    title: "Then I built the processor.",
    body: "Hart runs real RISC-V machine code and passes all 42 of the official test programs I ran it against. NexaCPU is my own 16-bit design, and NexaOS is a kernel that boots on bare metal.",
    projects: [
      { name: "Hart", line: "A RISC-V processor core in Verilog, 42 of 42 official tests.", repo: gh("Hart"), live: "https://hart-drab.vercel.app" },
      { name: "NexaCPU", line: "A 16-bit processor of my own design, 158 hardware tests.", repo: gh("NexaCPU") },
      { name: "NexaOS", line: "An operating system kernel in Rust.", repo: gh("NexaOS") },
    ],
    bg: "#053b2c", ink: "#eafff4", accent: "#f2c14e",
  },
  {
    id: "heart", exp: -0.92, thing: "A human heart", size: "12 centimetres",
    title: "Your browser can listen to this.",
    body: "Murmur hears a heart recording and flags an abnormal one, catching 85.5% of them on 810 held-out recordings. Systole reads your pulse from a webcam, by the colour of your skin.",
    projects: [
      { name: "Murmur", line: "Heart sound classifier trained on 3,240 real recordings.", repo: gh("Murmur"), live: "https://murmur-three-liart.vercel.app" },
      { name: "Systole", line: "Heart rate from a webcam. Nothing leaves your device.", repo: gh("Systole"), live: "https://systole-psi.vercel.app" },
      { name: "Harbinger", line: "Early warning for patients who are getting worse.", repo: gh("Harbinger"), live: "https://harbinger-gamma.vercel.app" },
    ],
    bg: "#8c0b2a", ink: "#ffeef0", accent: "#ffb3a8",
  },
  {
    id: "laptop", exp: -0.45, thing: "My laptop", size: "35 centimetres",
    title: "Software has no size, so it lives here.",
    body: "A programming language, a version of Git that real Git can read, a language model with no ML library. The screen is showing the source code of this page.",
    projects: [
      { name: "Ember", line: "A programming language with its own compiler and virtual machine.", repo: gh("Ember"), live: "https://ember-taupe-three.vercel.app" },
      { name: "Merkle", line: "Git, rebuilt. Real Git opens the repositories it writes.", repo: gh("Merkle"), live: "https://merkle-steel.vercel.app" },
      { name: "Loom", line: "A GPT trained from scratch on my own autograd engine.", repo: gh("Loom"), live: "https://loom-eta.vercel.app" },
      { name: "Loupe", line: "See and grade what AI agents actually do.", repo: gh("Loupe"), live: "https://loupe-orcin.vercel.app" },
    ],
    bg: "#1d37e0", ink: "#f1f4ff", accent: "#ffe14d",
  },
  {
    id: "edmund", exp: 0, thing: "One person", size: "a metre or two",
    title: "Hello. This is the size I am.",
    body: "I'm Edmund, an AI and machine learning engineer from Ghana and the founder of Nexora, which builds health tools for communities with few doctors. I like to build the hard part myself, test it against something real, and publish the number I actually get.",
    projects: [
      { name: "Research", line: "8 papers and preprints, from fair clinical AI to chaotic systems.", live: "#index-research" },
      { name: "Awards", line: "Gold at VIJSO 2026, among 421 students from 25 countries.", live: "#index-awards" },
      { name: "Nexora", line: "The health company I'm building.", live: LINKS.nexora },
    ],
    bg: "#f3e3c8", ink: "#23160c", accent: "#c8361d",
  },
  {
    id: "robot", exp: 0.26, thing: "A PUMA 560 robot arm", size: "reaches across 1.8 metres",
    title: "It reaches for you.",
    body: "Servo simulates a real industrial robot: all eight ways it can reach a point, and the forces in every joint, checked against published measurements of the real arm.",
    hint: "Move your pointer. The arm follows.",
    projects: [
      { name: "Servo", line: "Robot arm kinematics and dynamics, from scratch.", repo: gh("Servo"), live: "https://servo-livid.vercel.app" },
      { name: "AutoNav", line: "Self-driving stack: see, map, plan, steer.", repo: gh("AutoNav") },
      { name: "Vigil", line: "Notices when a driver is falling asleep.", repo: gh("Vigil"), live: "https://vigil-delta-two.vercel.app" },
    ],
    bg: "#f5b81c", ink: "#1d1503", accent: "#c4260d",
  },
  {
    id: "pitch", exp: 2.02, thing: "A football pitch", size: "105 metres",
    title: "Who owns the space?",
    body: "Touchline turns match video into a map of the pitch in metres. The players here are its real output on a simulated match, where it places them within 0.51 metres from video alone.",
    projects: [{ name: "Touchline", line: "Football video in, tactical map out.", repo: gh("Touchline") }],
    bg: "#0d6b35", ink: "#effff2", accent: "#ffffff",
  },
  {
    id: "akwatia", exp: 4.22, thing: "Akwatia, Ghana", size: "16.6 kilometres across",
    title: "Home ground.",
    body: "This is the real terrain around Akwatia, in Ghana's Eastern Region, a mining town where I grew up. GalamseySentinel looks for illegal gold mining from space and ranks the sites that need attention first.",
    projects: [
      { name: "GalamseySentinel", line: "Finds likely illegal mining in free satellite images.", repo: gh("GalamseySentinel") },
      { name: "Firebrand", line: "Wildfire spread, checked against a real measured burn.", repo: gh("Firebrand"), live: "https://firebrand-alpha.vercel.app" },
    ],
    bg: "#9a3d17", ink: "#fff1e4", accent: "#ffd27a",
  },
  {
    id: "ghana", exp: 5.83, thing: "Ghana", size: "about 670 kilometres long",
    title: "The country I'm building for.",
    body: "Nexora Sentinel forecasts malaria risk region by region. NexoraRisk helps a community health worker spot diabetes risk and explains why, even with no signal.",
    projects: [
      { name: "Nexora Sentinel", line: "Malaria outbreak risk for Africa.", repo: gh("nexora-sentinel"), live: "https://nexora-sentinel.vercel.app" },
      { name: "ClinicalRAG", line: "Medical answers with sources, or an honest refusal.", repo: gh("ClinicalRAG"), live: "https://clinicalrag.vercel.app" },
    ],
    bg: "#0a4a4a", ink: "#f0fff9", accent: "#fcd116",
  },
  {
    id: "earth", exp: 7.105, thing: "Earth", size: "12,742 kilometres",
    title: "Live, right now.",
    body: "The pulses are earthquakes from the last 24 hours, straight from the US Geological Survey.",
    projects: [
      { name: "PulseGlobe", line: "The planet's earthquakes as they happen.", repo: gh("PulseGlobe"), live: "https://eddiegah.github.io/PulseGlobe/" },
      { name: "Flux", line: "Space weather hitting Earth's magnetic field.", repo: gh("flux"), live: "https://flux-rouge-ten.vercel.app" },
      { name: "FlightPulse", line: "Every flight in the air.", repo: gh("flightpulse"), live: "https://flightpulse-ten.vercel.app" },
      { name: "SatellitePulse", line: "Every satellite, in its real orbit.", repo: gh("satellitepulse"), live: "https://satellitepulse.vercel.app" },
    ],
    bg: "#071b3d", ink: "#eaf3ff", accent: "#ff6a4d",
  },
  {
    id: "solar", exp: 12.95, thing: "The solar system", size: "9 billion kilometres",
    title: "Every planet is where it is tonight.",
    body: "The orbits are to scale and the positions are computed for today from NASA's orbital elements, the same way OrbitLive does it. The dots are drawn larger so you can find them.",
    projects: [{ name: "OrbitLive", line: "Fly through the solar system as it is now.", repo: gh("OrbitLive"), live: "https://eddiegah.github.io/OrbitLive/" }],
    bg: "#0b0a1e", ink: "#f2f0ff", accent: "#ffc857",
  },
  {
    id: "galaxy", exp: 20.98, thing: "The Milky Way", size: "100,000 light-years",
    title: "That’s 31 orders of magnitude. What’s next?",
    body: "You are the small red dot. I'm open to research, collaborations and hard problems.",
    projects: [{ name: "Farflung", line: "An endless universe grown from one equation.", repo: gh("Farflung"), live: "https://farflung.vercel.app" }],
    bg: "#12061f", ink: "#fbeeff", accent: "#ff4d4d",
  },
];

/** Projects that are only in the list view. */
export const MORE: (Project & { exp: number })[] = [
  { exp: -0.45, name: "Fathom", line: "A full-text search engine, ranking and all.", repo: gh("Fathom"), live: "https://fathom-livid.vercel.app" },
  { exp: -0.45, name: "Braid", line: "Two people edit one document offline and never conflict.", repo: gh("Braid"), live: "https://braid-rose.vercel.app" },
  { exp: -0.45, name: "SproutDB", line: "A database engine with an on-disk B+ tree.", repo: gh("SproutDB") },
  { exp: -0.45, name: "Piecework", line: "The BitTorrent protocol, implemented.", repo: gh("Piecework") },
  { exp: -0.45, name: "Vect", line: "A compiled language where vectors and calculus are built in.", repo: gh("Vect") },
  { exp: -0.45, name: "Radiant", line: "A light simulator that passes physics tests.", repo: gh("radiant"), live: "https://radiant-jade.vercel.app" },
  { exp: -0.45, name: "Glassbox", line: "Look inside a small transformer while it thinks.", repo: gh("Glassbox") },
  { exp: -0.45, name: "ViT From Scratch", line: "A vision transformer without the prebuilt parts.", repo: gh("ViT-From-Scratch") },
  { exp: -0.45, name: "PRSentinel", line: "Reviews pull requests and comments on the exact line.", repo: gh("PRSentinel") },
  { exp: -0.45, name: "CoWrite", line: "Shared documents, code, calls and chat in one place.", repo: gh("cowrite"), live: "https://cowrite-tawny.vercel.app" },
  { exp: -0.45, name: "SymFM", line: "Discovers the equations behind messy data.", repo: gh("SymFM") },
  { exp: 0, name: "GazeType", line: "Type with your eyes, using a normal webcam.", repo: gh("GazeType") },
  { exp: 0, name: "Sign Language Translator", line: "Reads the ASL alphabet from a webcam.", repo: gh("sign-language-translator") },
  { exp: 0, name: "AsciiMe", line: "Turns a photo into coloured text art.", repo: gh("AsciiMe"), live: "https://ascii-me-psi.vercel.app" },
  { exp: 0, name: "PhysicsLab", line: "Fluid and cloth you can push around.", repo: gh("PhysicsLab"), live: "https://physicslab-lovat.vercel.app" },
];

export const RESEARCH: { title: string; where: string; url?: string }[] = [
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
