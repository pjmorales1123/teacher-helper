# LEVELS · Implementation handoff

Product owner: Teacher Prince. Repository pjmorales1123/teacher-helper. Target branch claude/levels-grammar-foundations. Baseline 7cecf663087ff73beaff3bd75d3251630c6671c3.

**Outcome:** A student starting with picture-supported English eventually reads unfamiliar fiction and nonfiction, explains answers from evidence, and independently revises writing. The app shows what the learner can do without help. Preserve existing school records.

## Paste this into the coding AI

> Work in pjmorales1123/teacher-helper on claude/levels-grammar-foundations. Read applicable AGENTS.md and docs/levels-v2/README.md. Check git status and current HEAD. Keep unrelated edits intact. Take the first incomplete ticket in TICKETS.md. Read only its relevant contract sections and content rows. Implement it and run its tests. Do not stop at a proposal. Use existing dependencies and patterns. Protect legacy records and keep the pilot default off. Never use real pupil data or send learner work to an external service. Do not deploy. Keep tests honest, especially guessed, hinted and repeated attempts. Record the result, changed paths, commands, remaining risks and next ticket in docs/levels-v2/PROGRESS.md. Commit narrowly when authorized. Continue in order while context permits. If blocked, record the exact blocker and work on an independent ticket. Do not invent curriculum decisions, claim authored content that is only scheduled, or mark a task done without evidence.

## Read by assignment

|File|Use|
|---|---|
|[TICKETS.md](TICKETS.md)|20 ordered engineering jobs and release tests|
|[CONTRACT.md](CONTRACT.md)|Prerequisites, scoring, diagnostics, data, API, UI, offline decisions|
|[Curriculum](MAP.md)|Human-readable teaching sequence with model sentences and expected performance|
|[curriculum.json](curriculum.json)|73 unit records, including 20 short reading models and 20 independent writing prompts|
|[vocabulary.json](vocabulary.json)|648 distinct spellings across 26 themes, before sense expansion|
|[A10.md](A10.md)|First complete lesson script with visual brief, hints and three assessment forms|
|[AUTHORING.md](AUTHORING.md)|Production batches, starter texts, answer keys, grading anchors and item format|
|[PROGRESS.md](PROGRESS.md)|Start and stop record for short coding sessions|

## Cost controls

Use one coding agent and one ticket per context window. Start sessions by reading the latest progress entry. Do not load an entire passage bank or regenerate all content. Filter JSON by ID. Use deterministic tests and local assets. For batch creation reuse the following prompt.

> Content assignment only. Read docs/levels-v2/AUTHORING.md, the named unit row and the current validator. Produce one scheduled batch in the repository’s chosen v2 draft format. Include exact prompts, answer keys, plausible errors, explanations, accessibility equivalents and tests. Keep fixtures separate from scored items. Do not alter the engine. Run validation. Report new unique counts, deficits and draft IDs awaiting review.

## Scope and checkpoints

- Milestone 1, tickets 01–07: demonstrate that a correct retry cannot substitute for independent evidence.
- Milestone 2, tickets 08–10: one illustrated lesson works from student login to delayed review. Show the teacher the end-to-end experience before bulk production.
- Milestone 3, tickets 11–17: signed-in reading, writing, vocabulary, teacher feedback and classroom connectivity.
- Milestone 4, tickets 18–20: review existing banks, create remaining content, test with learners, decide whether to widen access.

This package is a specification and starter content collection. The full production bank, recorded audio, artwork, software changes and classroom validation remain work to do. The previously audited 74 activities are not evidence of 74 mastered competencies.