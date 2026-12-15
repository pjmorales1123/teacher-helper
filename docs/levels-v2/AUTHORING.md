# Content production guide

curriculum.json holds the planned progression. F0 is optional. A Discover English, B How sentences work, C Everyday English, D Stories and meaning, E Express yourself, R Reading, W Writing. vocabulary.json is a parallel strand. A word appearing in more than one context is intentional. The inventory contains one spelling entry per word. Add separate senses where needed, e.g. light as weight versus illumination. The IDs are internal. Display friendly titles.

## Unit production counts

|Family|Per unit release minimum|How to use supplied material|
|---|---|---|
|F0|3 sound sets, 6 blending demonstrations, 12 recognition prompts, 3 observed readings|Short a, i and e first. Include map/mat, sit/sip, pen/pet. Teacher models if audio unavailable. Do not grade a regional accent.|
|A–D|2 demonstrations, 2 contrasts, 4 guided actions, 4 independent practices, 3 forms of 6 unseen items, 3 pairs for retention|Use teach, model, practice and success fields. D uses different microstories across forms. Add fresh review pairs before later intervals or use observation.|
|E and W|1 model, 1 flawed response, 2 guided repairs, 2 independent prompts, 1 fresh delayed prompt, 1 alternate prompt|Use W editKey as a sample correction. A different valid revision goes to human review. E tasks require authoring the second prompt.|
|R|30 distinct texts per unit, 5 tasks each|10 narratives, 10 informational texts, 5 functional texts and 5 linked-source tasks. Keep 6 texts for independent forms and 5 for review. The supplied short texts are warm-ups, outside these totals.|
|V|4 interactions per sense|Recognition, in-context choice, active use, delayed application. Group 5 words per session with 2 familiar words mixed in. Split the final short batch across previous sets.|

Volume check: 44 A–D units × 36 learning events = 1,584, including demonstrations. Reading requires 300 texts and 1,500 tasks. Vocabulary requires at least 2,592 interactions. Count unique tasks and delivered attempts separately. Never count a shuffled option order as another item.

## Content batches

- Slice S: A10 end to end with sample placements, one R01 reading and one teacher-reviewed E01 caption in a test fixture. Prove every renderer before making large banks.
- A1: F0 and A01–A06. Classroom establishing shot, a student helping a driver, school gate, market, cat and bag, lift/drop/push clips, different colored bags. V01–V04.
- A2: A07–A12. Reuse characters and locations, show singular and group changes, counters, timelines and speed. V05–V09.
- B1: B01–06. Alternate complete subjects and one-word subjects. Explicitly contrast “runs” as verb with “the runner” as subject. Use the existing notebook scene for giving. B2: B07–12. Mix statements, negatives, questions, instructions, fragments and punctuation. V10, V24.
- C1: C01–06 with V01, V11–16, V26. C2: C07–12 with V17–22. One authentic artifact per unit such as a fare board, price tag, menu or schedule. All necessary facts must appear on screen.
- D1: D01–04. Use 10–40 word scenes fading from three frames to one. D2: D05–08. Use 40–100 word texts with no illustration on the final check. V23 and V25. E1: E01–04. E2: E05–08. Progress from visible caption to original paragraph. Recycle V24.
- For each R level create six batches of five texts. Batch 1 and 2 narratives, 3 and 4 informational, 5 functional, 6 linked sources. Assign each passage a role before publication. Follow targetWords for complete texts. Increase complexity through structure, viewpoint and reasoning. Alternate settings and character names. Avoid making poverty, travel, disability or home internet a prerequisite for answering.
- Build W01–02, W03–04, W05–06, W07–08, W09–10 in pairs. Revisit earlier patterns in later compositions. Add a short conference checklist and anonymized high, partial and beginning response for each target. Advanced grammar extensions after W06: simple and perfect aspects, active/passive voice, relative clauses, conditionals, reported speech, parallelism and sentence variety. Anchor each in revising a real message.
- Vocabulary runs independently. Each theme uses object recognition when appropriate and functional language in dialogue. Cycle at least three earlier words through the next story. Separate text difficulty from familiarity with the setting.

## Exact authoring examples

### Vocabulary cycle · classroom

|Word|Plain meaning|Model|New prompt with key|
|---|---|---|---|
|borrow|use for a while with permission|May I borrow your pen?|I need your ruler for a minute. May I ___ it? → borrow|
|lend|let someone use something for a while|I can lend you mine.|You need paper. I can ___ you my pad. → lend|
|return|give something back|I return the pen to Ana.|The owner needs it again. I must ___ it. → return|
|beside|next to|The bag is beside the desk.|Move a key next to the book. Complete “The key is ___ the book.” → beside, next to|
|before|earlier than|Wash your hands before lunch.|I packed before I left. What came first? → packing|

Story: “Pia left her ruler at home. Before class, she asked Leo, ‘May I borrow yours?’ Leo agreed to lend it to her. Pia used it to draw a line. Then she put it beside Leo’s book. ‘Thanks,’ she said. ‘I promised to return it before lunch.’”

Ask who owns the ruler (Leo), what Pia did first (asked permission before using it), what it refers to (ruler), where she left it (beside Leo’s book), and how we know she intended to give it back (her promise). Now ask for a two-line exchange borrowing another object. Accept polite variants. Retry with a library card scenario, not a name swap.

### R01 full passage · fiction · The Second Whistle

“Jessa heard the first whistle while she was tying her shoes. She ran to the court, but her teammates were already walking away. A puddle covered one end of the court. The coach pointed to the gym. When the second whistle sounded, Jessa was inside, ready for practice.”

1. What was Jessa doing at the first whistle? Tying her shoes. Distractors entering the gym and leaving school. Direct the learner to the opening clause.
2. Choose the detail that explains the move. A puddle covered part of the court. Explain that a whistle signals a change but does not explain why.
3. Order tying shoes, reaching the court and entering the gym. Use these three event IDs.
4. Where was Jessa at the second whistle? In the gym. Accept “inside the gym.” Prompt the learner to connect the final two sentences.
5. Write the coach’s message to a late teammate. An acceptable response is “Practice is in the gym because the court is wet.” Require the new place and a plausible reason. Record writing separately.

### Teacher review anchors · E01

Scene: two students carry a blue box together. Strong: “Two students carry a blue box.” Meaning 2, target 2, organization 2, conventions 2. Developing: “Two students carries a box.” Meaning 2, target 2 for accurate caption, organization 2, conventions 1. Discuss agreement without failing description. Beginning: “Blue box.” Meaning 1, target 1, organization 1, conventions 1. Prompt “Who is moving it? Add what they do.” When the task is W02 the agreement error directly affects target skill.

## Data contract and validation

Each authored item has id, revision, unitId, skill, phase, contextId, formId, kind, stimulusId, prompt, display, responseSpec, serverKey, feedbackByError, accessibleVariant, supportFlags, estimatedSeconds, authorStatus. Valid phases demo, guided, practice, check, transfer, retention. Valid kinds hotspot, sort, match, choose, move, order, fill, edit, evidence, caption, draft, observe. Admit only kinds implemented and tested. Keep serverKey, feedback, rubric anchors and editorial notes private until appropriate.

Example author record:
~~~json
{"id":"A10-A-01","revision":1,"unitId":"A10","skill":"position","phase":"check","contextId":"study-desk","formId":"A","kind":"choose","stimulusId":"art-104","prompt":"Where is the pen?","display":{"options":["in","beside","on","under"]},"responseSpec":{"type":"one"},"serverKey":"in","feedbackByError":{"beside":"Look at the wall of the case.","on":"The pen is below the rim.","under":"The pen is inside the case."},"accessibleVariant":"A10-observe-01","supportFlags":[],"estimatedSeconds":20,"authorStatus":"draft"}
~~~

Validate graph, form coverage, key uniqueness, answer plausibility, spelling, contextual sense, media licenses, fallback text and leakage into options or asset names. Require teacher review before pilot publication. Keep draft, reviewed, published and retired statuses. No live AI dependency. Original short texts in this pack are illustrative drafts. Treat all targets as provisional until a classroom trial.