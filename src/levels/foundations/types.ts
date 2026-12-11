// Types for Grammar Foundations: staged topics, diagnostic items, templates.
export type ItemType = "mc" | "short" | "order" | "tap" | "sort" | "why";
export type Pool = "drill" | "challenge";

/** A choice or a typed answer tied to a named mistake (m) or marked correct (ok). */
export interface Choice { t: string; ok?: boolean; m?: string }

export interface ItemBase {
  kind: string; // drill kind id, see DRILL_KINDS
  type: ItemType;
  prompt: string;
  why: string; // the rule, shown after answering
}
export interface McFields { choices: Choice[] }
export interface ShortFields { accept: string[]; wrongs?: Choice[]; strict?: boolean }
export interface OrderFields { words: string[]; alt?: string[][] }
export interface TapFields { text: string; answer: string; wrongs?: Choice[] }
export interface SortFields { groups: string[]; cards: { t: string; g: number }[] }
export interface WhyFields { choices: Choice[]; reasons: Choice[] }

/** One concrete item. Fields beyond ItemBase depend on type. */
export type ItemBody = ItemBase & Partial<McFields & ShortFields & OrderFields & TapFields & SortFields & WhyFields>;

export interface Template extends ItemBody {
  id: string;
  level: 1 | 2 | 3; // gate level: 1 spot it, 2 choose it, 3 fix or make it
  pool: Pool;
  vars?: Record<string, string>[]; // each entry fills {slot} placeholders and yields one instance
}

export interface Mistake { say: string; stage: number }

export interface Topic {
  id: string;
  stage: number;
  order: number;
  title: string;
  deped: string;
  status: "ai-draft" | "approved";
  story: { title: string; text: string; questions: ItemBody[]; grammar: ItemBody[] };
  lesson: {
    rule: string;
    filipino: string;
    examples: string[];
    pair: { right: string; wrong: string; note: string };
    check: ItemBody[];
  };
  mistakes: Record<string, Mistake>;
  templates: Template[];
}

/** An expanded item with a stable key: topic/template/variant, or topic/part/index for fixed items. */
export interface Instance extends ItemBody {
  key: string;
  topic: string;
  stage: number;
  level: number; // 0 for fixed lesson/story items
  pool: Pool | "lesson" | "story";
  template: string;
}

export interface Graded { correct: boolean; code: string | null }
