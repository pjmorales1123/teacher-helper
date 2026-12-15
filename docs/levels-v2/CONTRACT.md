# Product and engineering contract

## Where this fits

Teacher Helper is a self-hosted English intervention app for Filipino secondary students. A student with beginner English deserves age-appropriate content. Use classroom, community and family situations. Avoid public ability labels, invented real student records, compulsory personal disclosures, premium services and required internet access during lessons. Target a 10–15 minute session with resume anywhere. These are design defaults to validate locally.

At baseline 7cecf66, src/levels/english.ts mixes tuple content, access rules, grading and storage. Its repeated assisted answer can become passed. The English map exists alongside older grammar and reading cards in src/web/js/student/levels/index.js. The student component is src/web/js/student/foundations/english.js. The two previews use pilot.js and preview.js in that directory. Existing practice responses use english_practice, keyed by student, lesson and numeric position. Avoid renumbering, overwriting or interpreting these as verified mastery. Older quests, reading placement, grammar content, attendance and assessment workflows must keep working.

## Product decisions

- Gate by individual skills rather than an average. F0 is optional word-reading support. A01 through E08 run in ID order by default. C vocabulary packs are recommended concurrently, never a bulk prerequisite. Require previously taught words or offer a short preview before a new story. Contextual microtexts start within A. D08 unlocks both E01 and R01. E08 unlocks W01. R and W each advance in their own order. Never require W for R or R for W. V is open from day one.
- Skill IDs are immutable. Each row in curriculum.json defines a unit and its observable outcome. Track separate facets recognize, apply, transfer and retain. Grammar names can appear after the learner sees the function. A learner identifying a noun need not yet distinguish subject from predicate.
- New students see one starting action. Existing students see Resume and their usual class work. Keep the old path reachable under Other practice. Use a per-section feature flag default off. Do not show two competing placements. A teacher may assign a single prerequisite, open an extension or record assessed prior learning with scope, reason and time. Keep teacher overrides distinct from evidence.
- Placement recommends a starting unit. Sample A03, A04, B04, C01, D03 and D05 in pairs using fresh items. Stop after a pair with a miss and recommend the earliest weak skill. Offer ungraded guided practice immediately. Two misses reading familiar printed words after correct picture recognition suggest optional F0 and teacher listening. A strong reader may try a D08 transfer check and a separate E08 sample. Only verified challenge evidence or a logged teacher decision clears prerequisites. Never infer writing from reading. Offer skip placement and start A01.
- One session has up to three due items, one new concept, guided use and a short exit task. Save after each response. Prefer a waiting revision, then a due review, then a weak prerequisite, then alternate available pathways. Cap reminders. Keep manual path choice available. If all writing is pending, offer reading or vocabulary. No forced idle screen.

## Evidence state machine

Default scoring below is a pilot choice. Version it. Calibrate with independent teacher judgments before counting outcomes in reports.

1. New → learning on first exposure. Demonstration, hint, replay after feedback, solved example, practice retry and tile rebuilding earn practice credit only. Allow unlimited practice.
2. After guided success offer a check. Assemble six unseen items across three distinct contexts, two per context, with at least two different formats. Reserve the final two for transfer. Hold all corrective feedback until submission. Require at least 5/6 on first attempts, both transfer items correct, no hints and all contexts attempted. Require at least one constructed or observed response where the target is production. A supported check becomes practice, never a permanent failure.
3. Failed check → specific feedback and contrast example → guided retry → another unseen form. Never repeat the same stem with shuffled choices as proof. Record evidence per item, never aggregate best guesses across failed forms. Two failed checks trigger teacher flag. Exhaustion offers an alternate teacher observation, practice and other unlocked work. Missing items are a content gap, not learner failure.
4. Passing grants independent status and opens the next unit. Retention requires a fresh two-item probe after at least 24 hours. Schedule subsequent probes after 3, 7, 14 and 30 days from successful review. A miss moves only that skill to review and schedules a different probe after reteaching. Preserve previously opened work. Do not reset XP or public rank. After the final interval use occasional mixed practice.
5. E and W use two different independent writing prompts instead of six closed questions. Teacher scores each 0–2 for meaning, target skill, organization and conventions. 0 absent or unclear, 1 partly effective or inconsistent, 2 clear and consistent. Pass each at 6/8 or higher with meaning and target both 2. Interpret organization as logical word order for captions. Mark modeled or assisted work as practice. Revision keeps history. After assisted revision use an unseen independent prompt. Use one fresh short teacher-rated writing sample for delayed retention. No automatic exact-match scoring of original language.
6. Word evidence is separate. Recognition by picture or meaning, comprehension in a sentence, active use by recall or teacher review, then a delayed check in another context. No word promoted on one match. Do not demand an illustration for abstract words. Demonstrate relations, sentence frames and contrasting situations. A word may be familiar in one sense but new in another. Use a stable sense ID.
7. XP rewards effort independently. Default pilot awards no new currency. A later opt-in may award small participation rewards once per activity per day. No paid hints, punitive streak reset, forced timer or section ranking by reading ability.

## Data and boundaries

Use existing Node/TypeScript, Express, node:sqlite and native DOM helpers. Inspect src/app.ts, src/db/connection.ts, src/db/schema.ts, src/levels/student-routes.ts, src/levels/teacher-routes.ts, src/web/js/api.js, src/web/js/teacher/foundations/class.js and src/web/sw.js. Follow existing migrations, demo and error conventions. Verify startup, backup, import, student deletion and reset paths. Do not install a UI framework or send learner text to external services.

Suggested additive tables. Include student FK using existing update/delete conventions. UTC server timestamps, explicit indexes on due work and queue status. Bind parameters. Run numbered migrations twice in tests.

|Table|Key and minimum fields|
|---|---|
|lv2_sections|section PK, enabled, curriculumVersion|
|lv2_sessions|opaque ID, student, skill, mode, contentVersion, policyVersion, ordered item IDs, status, created, closed|
|lv2_evidence|event ID, student, session, item ID, context ID, firstAnswer, outcome, help flags, server time, idempotency key, request hash. Unique student + idempotency key and session + scored slot|
|lv2_skills|student + skill PK, state, openedAt, reviewBox, dueAt, version. Derivable from events|
|lv2_drafts|ID, student, prompt ID, revision, previous ID, body, status, updatedAt. Unique student + prompt + revision|
|lv2_reviews|ID, draft ID unique, authorized reviewer, rubric JSON, one strength, next action, createdAt|
|lv2_overrides|student, skill, action, actor, reason, timestamp, revokedAt|
|lv2_words|student + sense ID, recognition, context, usage, box, dueAt|

Immutable released content IDs include skill, context, form and revision. A changed answer requires a new revision. Keep previous keys until open sessions close. Serve only the current safe display payload. Never serialize the entire bank, scoring keys, future forms, rejected answer history from other students or unreleased drafts. Server validates ownership and scope on every operation. Never accept student identity, timestamps, grade, score, due date or mastery from client.

### Proposed API

Mount under existing authenticated student /api/student/levels/v2 and teacher /api/levels/v2 routers. Keep prior URLs working.

|Route|Request → result|
|---|---|
|GET /home|skill summaries, due count, next action and open pathways. No test keys|
|POST /sessions|skillId, mode, requestId → sessionId, version, safe first display slot or resumed session|
|POST /sessions/:id/answers|slotId, response, requestId, version → acknowledgement, next slot, practice feedback or final summary|
|POST /sessions/:id/help|slotId, kind → record support before serving assistance|
|PUT /drafts/:id|body, expectedRevision, requestId → saved revision or conflict|
|POST /drafts/:id/submit|expectedRevision, requestId → pending review|
|GET /feedback|own reviewed work and next actions|
|Teacher GET /overview|section, skill, page → counts, missing evidence, review flags and scoped students|
|Teacher GET /queue|section, status, page → prompt, rubric, draft and history|
|Teacher POST /reviews|draftId, revision, rubric, strength, nextAction, requestId → server decision|
|Teacher POST /overrides|student, skill, reason, action → logged change|
|Teacher PUT /sections|section, enabled, version → current flag|

Example answer body {"slotId":"s3","response":{"choiceId":"c2"},"requestId":"generated-uuid","version":3}. On a check return {"recorded":true,"version":4,"next":{"slotId":"s4","kind":"order","tokens":["…"]}}. No correctness until closed. Validate response against issued options and tile multiplicities. Reject missing, malformed, excessive or unsupported payloads. Use 400 validation, 401 login, 403 access, 404 unknown, 409 stale or closed, 503 offline. Handle concurrent requests in one transaction. Identical retry returns original receipt. Changed body with reused ID conflicts. A reload resumes the same form. A double tap cannot award two passes.

## Student and teacher experience

Home: greeting, one Continue action with a short reason, pathway cards and due words. Show “2 of 3 contexts practised” separately from “independent” and “review due.” No invented percentages. Map: expandable units with lock reason, prerequisite link, practice again and a visible way back. Lesson: one action per screen, image first, short directions, optional local audio, Undo, Check, help, save state and exit. Reader: adjustable type and spacing, optional glossary in practice, questions beside or below text, evidence selection and no forced scrolling reset. Writing: planning space, draft autosave, explicit submission, receipt, prior version and next action. Avoid erasing drafts on errors.

Teacher overview: section filter, pathway, last activity, evidence count, overdue probes, misconceptions and pending work. Click a skill to see missed contexts and a short reteach suggestion. Group by shared need without public labels. Review queue shows one draft at a time, compare revisions, rubric anchors, strength and one actionable suggestion. Example “You named the person clearly. Add what she did after the bell.” Require feedback on revision. Allow return to queue, next response and conflict recovery. CSV export reflects current authorized filters and neutralizes formula-like text. No public learner rankings.

Visual language: warm white page, deep navy ink, teal actions, amber highlights with dark text. Use existing CSS variables where compatible. Rounded scene panels, consistent original teenage characters, school uniforms, familiar Philippine locations and simple depth. Keep 44 px touch targets, visible focus, readable text at 200% zoom and 320 px width. Never rely only on color or drag. Use local SVG layers, accessible descriptions, captions, motion under one second and reduced-motion alternatives. Avoid emoji-only instructional pictures. One motif per world: school courtyard, classroom, town map, reading corner, writing desk. Optional mascot gives a specific clue. No decorative interruption while reading.

Offline priority: classroom LAN server with internet disconnected must support all core lessons. A disconnected device is different. Cache versioned public assets only. Never cache authenticated API responses in a shared service worker. With no server, permit downloaded public practice and explicitly mark it ungraded. Keep text in the current view on save failure, warn before leaving, and restore from server after reconnect. No persistent student writing on shared devices by default. Account switching clears memory. Recheck connectivity before issuing a scored form. No external fonts, trackers, AI calls or CDN dependencies.