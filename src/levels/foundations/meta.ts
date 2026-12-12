// Grammar Foundations ladder: stages, drill kinds and their thinking levels.
export interface StageDef { stage: number; name: string; grade: string; cefr: string; topics: string[] }

/** Stage 0 is Level 1 (below the first reading rank); stages 1-6 match the reading ranks (Level 2-7). Topic names for stages 3-6 are the plan's ladder, not written yet. */
export const STAGES: StageDef[] = [
  { stage: 0, name: "Level 1", grade: "G2–G3", cefr: "pre-A1", topics: ["Sentence or not", "Capital letter and end mark", "am, is, are", "Regular plurals", "Subject pronouns", "Four kinds of sentences"] },
  { stage: 1, name: "Level 2", grade: "G3", cefr: "A1", topics: ["a, an, the", "Irregular plurals", "Verbs with he, she, it", "Past tense with -ed", "my, her, theirs", "there is, there are", "in, on, under", "Yes/no questions with is and do"] },
  { stage: 2, name: "Level 3", grade: "G4", cefr: "A1–A2", topics: ["Irregular past", "much, many, a few", "will and going to", "Pronouns that match", "Adjectives: degree and order", "in, on, at for time", "don't, doesn't, didn't", "Compound subjects and predicates", "and, but, or, so"] },
  { stage: 3, name: "Level 4", grade: "G5", cefr: "A2", topics: ["Continuous tenses", "can, should, must, have to", "Agreement with a phrase between", "Adjective or adverb", "Complex sentences", "Fragments", "Wh-questions with do"] },
  { stage: 4, name: "Level 5", grade: "G6", cefr: "A2–B1", topics: ["Present perfect vs past", "Consistent tense", "each, everyone, either", "I/me, who/whom", "Run-ons and comma splices", "Commas", "Prepositional phrases"] },
  { stage: 5, name: "Level 6", grade: "G7", cefr: "B1", topics: ["Phrases and clauses", "Active and passive", "Past perfect", "Reported speech", "Relative clauses", "Transitions"] },
  { stage: 6, name: "Level 7", grade: "G8", cefr: "B1–B2", topics: ["Parallel structure", "Misplaced modifiers", "Gerunds and infinitives", "Modals of certainty", "Conditionals", "Passive in other tenses", "Cohesive devices"] },
];
export const MAX_STAGE = 6;
export const stageName = (s: number): string => STAGES[s]?.name ?? `Level ${s + 1}`;

export interface DrillKind { id: string; label: string; bloom: string; types: string[] }
export const DRILL_KINDS: DrillKind[] = [
  { id: "spot", label: "Spot it", bloom: "Remember", types: ["mc"] },
  { id: "part", label: "Find the part", bloom: "Understand", types: ["tap"] },
  { id: "sort", label: "Sort it", bloom: "Understand", types: ["sort"] },
  { id: "choose", label: "Choose the form", bloom: "Apply", types: ["mc"] },
  { id: "fill", label: "Fill the gap", bloom: "Apply", types: ["short", "mc"] },
  { id: "order", label: "Put in order", bloom: "Apply", types: ["order"] },
  { id: "error", label: "Find the error", bloom: "Analyse", types: ["mc", "tap"] },
  { id: "fix", label: "Fix it", bloom: "Apply and analyse", types: ["short", "mc"] },
  { id: "why", label: "Answer and say why", bloom: "Understand and analyse", types: ["why"] },
  { id: "better", label: "Which is better?", bloom: "Evaluate", types: ["mc"] },
  { id: "change", label: "Change it", bloom: "Apply", types: ["short"] },
  { id: "join", label: "Join them", bloom: "Create", types: ["short"] },
  { id: "read", label: "Story question", bloom: "Understand", types: ["mc"] },
];
export const kindDef = (id: string): DrillKind | undefined => DRILL_KINDS.find((k) => k.id === id);

/** Mistake codes any topic may use without defining them. */
export const GLOBAL_MISTAKES: Record<string, { say: string; stage: number }> = {
  overcorrect: { say: "That sentence was already right. Read it once more before you change anything.", stage: 0 },
  "missed-error": { say: "There is a mistake in that sentence. Check the word the rule is about.", stage: 0 },
  "word-order": { say: "Start with who or what the sentence is about, then the verb.", stage: 0 },
};

export const GATE = { size: 5, pass: 4, levels: 3 } as const;
export const MIN_PER_LEVEL = 15; // drill instances needed per gate level (5 + two retries of 5)
export const MIN_CHALLENGE = 5; // challenge-pool instances per topic
