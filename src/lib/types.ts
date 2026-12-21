import { z } from "zod";

export const MAX_REQUEST_CHARS = 6000;

export const FieldKeySchema = z.enum([
  "goal",
  "scope",
  "features",
  "content_owner",
  "deadline",
  "budget",
  "platform",
  "approval",
  "done_criteria",
]);

export type FieldKey = z.infer<typeof FieldKeySchema>;

export const FIELD_ORDER: FieldKey[] = [
  "goal",
  "scope",
  "features",
  "content_owner",
  "deadline",
  "budget",
  "platform",
  "approval",
  "done_criteria",
];

export const FIELD_LABELS: Record<FieldKey, string> = {
  goal: "Goal",
  scope: "Pages / scope",
  features: "Features",
  content_owner: "Content owner",
  deadline: "Deadline",
  budget: "Budget",
  platform: "Platform / tech",
  approval: "Approval process",
  done_criteria: "Definition of done",
};

export const StatusSchema = z.enum(["confirmed", "unclear", "missing"]);
export type Status = z.infer<typeof StatusSchema>;

export const SourceKindSchema = z.enum([
  "quote",
  "client_choice",
  "client_reply",
  "edited",
  "missing",
]);
export type SourceKind = z.infer<typeof SourceKindSchema>;

export const SOURCE_LABELS: Record<SourceKind, string> = {
  quote: "From quote",
  client_choice: "Client choice",
  client_reply: "Client reply",
  edited: "Edited by you",
  missing: "Not stated",
};

export const QuestionPrioritySchema = z.enum(["P1", "P2", "P3"]);
export type QuestionPriority = z.infer<typeof QuestionPrioritySchema>;

export const BriefFieldSchema = z.object({
  key: FieldKeySchema,
  label: z.string(),
  status: StatusSchema,
  value: z.string(), // Only populated with concrete fact when confirmed; otherwise "To be confirmed" or guidance
  interpretation: z.string(), // One-line neutral summary
  quote: z.string().nullable(), // Exact substring from client text (or reply)
  quoteVerified: z.boolean().default(false),
  quoteWarning: z.string().nullable().default(null),
  source: SourceKindSchema,
  markerId: z.number().int().positive().nullable().default(null),
  userEdited: z.boolean().default(false),
  chosenByClient: z.boolean().default(false),
  fromReply: z.boolean().default(false),
});
export type BriefField = z.infer<typeof BriefFieldSchema>;

export const ExtractedItemSchema = z.object({
  id: z.string(),
  category: z.enum([
    "deliverable",
    "feature",
    "constraint",
    "date",
    "responsibility",
    "unsettled_decision",
  ]),
  text: z.string(),
  status: StatusSchema,
  quote: z.string().nullable(),
  quoteVerified: z.boolean().default(false),
  checked: z.boolean().default(false),
});
export type ExtractedItem = z.infer<typeof ExtractedItemSchema>;

export const ForkOptionSchema = z.object({
  id: z.string(),
  label: z.string(),
  summary: z.string(),
  scopeImpact: z.string(),
  timeImpact: z.string(),
  briefValue: z.string(),
});
export type ForkOption = z.infer<typeof ForkOptionSchema>;

export const InterpretationForkSchema = z.object({
  id: z.string(),
  term: z.string(),
  quote: z.string(),
  quoteVerified: z.boolean().default(false),
  fieldKey: FieldKeySchema,
  question: z.string(),
  priority: QuestionPrioritySchema,
  options: z.array(ForkOptionSchema).min(2).max(3),
  selectedOptionId: z.string().nullable().default(null),
  customValue: z.string().nullable().default(null),
  markerId: z.number().int().positive().nullable().default(null),
});
export type InterpretationFork = z.infer<typeof InterpretationForkSchema>;

export const ClientQuestionSchema = z.object({
  id: z.string(),
  priority: QuestionPrioritySchema,
  fieldKey: FieldKeySchema.nullable().default(null),
  question: z.string(),
  whyItMatters: z.string(),
  choices: z.array(z.string()).default([]),
  sourceForkId: z.string().nullable().default(null),
});
export type ClientQuestion = z.infer<typeof ClientQuestionSchema>;

export const ContradictionSchema = z.object({
  id: z.string(),
  fieldKey: FieldKeySchema,
  previousQuote: z.string(),
  previousValue: z.string(),
  replyQuote: z.string(),
  replyValue: z.string(),
  explanation: z.string(),
  resolved: z.boolean().default(false),
  chosenSide: z.enum(["previous", "reply", "custom"]).nullable().default(null),
  resolvedValue: z.string().nullable().default(null),
});
export type Contradiction = z.infer<typeof ContradictionSchema>;

export const ReplyUpdateSchema = z.object({
  id: z.string(),
  fieldKey: FieldKeySchema,
  previousStatus: StatusSchema,
  previousValue: z.string(),
  replyQuote: z.string(),
  quoteVerified: z.boolean(),
  newValue: z.string(),
  kind: z.enum(["newly_confirmed", "changed", "clarified"]),
  applied: z.boolean().default(false),
});
export type ReplyUpdate = z.infer<typeof ReplyUpdateSchema>;

export const ReplyComparisonSchema = z.object({
  replyText: z.string(),
  analyzedAt: z.string(),
  updates: z.array(ReplyUpdateSchema),
  contradictions: z.array(ContradictionSchema),
  verifiedReplyQuotes: z.number().int().min(0),
  totalReplyQuotes: z.number().int().min(0),
});
export type ReplyComparison = z.infer<typeof ReplyComparisonSchema>;

export const ProofLockSummarySchema = z.object({
  verified: z.number().int().min(0),
  total: z.number().int().min(0),
  downgraded: z.number().int().min(0),
});
export type ProofLockSummary = z.infer<typeof ProofLockSummarySchema>;

export const EngineModeSchema = z.enum(["llm", "offline"]);
export type EngineMode = z.infer<typeof EngineModeSchema>;

export const AnalysisResultSchema = z.object({
  originalText: z.string(),
  summary: z.string(),
  projectType: z.string(),
  fields: z.array(BriefFieldSchema).length(9),
  extractedItems: z.array(ExtractedItemSchema),
  forks: z.array(InterpretationForkSchema),
  questions: z.array(ClientQuestionSchema),
  proofLock: ProofLockSummarySchema,
  engine: EngineModeSchema,
  providerName: z.string().default("Offline deterministic engine"),
  fallbackReason: z.string().nullable().default(null),
  promptInjectionDetected: z.boolean().default(false),
  contradictionsInSource: z.array(ContradictionSchema).default([]),
  analyzedAt: z.string(),
});
export type AnalysisResult = z.infer<typeof AnalysisResultSchema>;

// Strict request payload schema for POST /api/analyze
export const AnalyzeRequestSchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, "Paste a client request before analysing.")
    .max(MAX_REQUEST_CHARS, `Request must be ${MAX_REQUEST_CHARS.toLocaleString()} characters or fewer.`),
});

// Strict schema expected back from an LLM provider (untrusted external JSON)
export const LLMOutputSchema = z.object({
  summary: z.string().min(1).max(400),
  projectType: z.string().min(1).max(80),
  fields: z
    .array(
      z.object({
        key: FieldKeySchema,
        status: StatusSchema,
        value: z.string().max(400),
        interpretation: z.string().max(260),
        quote: z.string().max(400).nullable(),
      })
    )
    .min(1)
    .max(9),
  extractedItems: z
    .array(
      z.object({
        category: z.enum([
          "deliverable",
          "feature",
          "constraint",
          "date",
          "responsibility",
          "unsettled_decision",
        ]),
        text: z.string().min(1).max(240),
        status: StatusSchema,
        quote: z.string().max(300).nullable(),
      })
    )
    .max(40)
    .default([]),
  forks: z
    .array(
      z.object({
        term: z.string().min(1).max(80),
        quote: z.string().min(1).max(260),
        fieldKey: FieldKeySchema,
        question: z.string().min(1).max(240),
        priority: QuestionPrioritySchema,
        options: z
          .array(
            z.object({
              label: z.string().min(1).max(80),
              summary: z.string().min(1).max(200),
              scopeImpact: z.string().min(1).max(160),
              timeImpact: z.string().min(1).max(100),
              briefValue: z.string().min(1).max(220),
            })
          )
          .min(2)
          .max(3),
      })
    )
    .max(10)
    .default([]),
  questions: z
    .array(
      z.object({
        priority: QuestionPrioritySchema,
        fieldKey: FieldKeySchema.nullable().default(null),
        question: z.string().min(1).max(260),
        whyItMatters: z.string().min(1).max(220),
        choices: z.array(z.string().max(120)).max(5).default([]),
      })
    )
    .max(20)
    .default([]),
  promptInjectionDetected: z.boolean().default(false),
});
export type LLMOutput = z.infer<typeof LLMOutputSchema>;

export interface WorkspaceSnapshot {
  inputText: string;
  analysis: AnalysisResult | null;
  replyComparison: ReplyComparison | null;
  savedAt: string;
}

export interface ReadinessReport {
  percent: number;
  confirmedCount: number;
  unclearCount: number;
  missingCount: number;
  status: "Not ready to quote" | "Almost ready" | "Ready to start";
  segments: Array<{
    key: FieldKey;
    label: string;
    status: Status;
  }>;
}
