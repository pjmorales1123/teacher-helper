# LEVELS curriculum rollout

Status: proposed pilot. Existing classes stay on their current pathway until teacher opt-in.

## Coordination

Codex owns sequencing, acceptance checks and integration review. Antigravity (Hydrogen if available) is the proposed editor. Start with A only. Check branch HEAD and local changes first. Leave concurrent edits intact. Report changed paths, checks run, failures and remaining questions. Do not deploy or migrate live records.

## Learning sequence

| Stage | Learner demonstrates | Evidence on a fresh task |
|---|---|---|
| F0 optional | Connect spoken words to print and blend sounds | Read unfamiliar combinations of taught sounds. Offer teacher assessment if audio is unavailable. |
| F1 | Recognize people, things, actions and descriptions | Choose words for a new scene, then identify their jobs in a sentence. |
| F2 | Identify who or what and what happens or is true | Build both “Mia runs” and “Mia is tired” patterns with new words. |
| F3 | Use everyday vocabulary and function words | Follow a new instruction and describe where something is. |
| F4 | Understand connected text | Read a new short story or notice and explain a detail, sequence and word in context. |
| F5 | Express an idea independently | Write two related sentences about an unseen event without tiles. |

Introduce useful words from F1. Reuse them across several short texts. Fade visual hints for print checks. Teach noun and verb as word classes, subject and predicate as sentence roles. Keep optional reading support accessible throughout.

## A — First editing assignment: a teacher-preview lesson

Build a self-contained preview under src/web/js/student/foundations/ with local illustrations and a small fixture. Follow the DOM helpers in src/web/js/ui.js. Inspect lesson.js and runner.js before integrating. Keep the preview isolated from graded attempts, XP, placement and rank. Supply a test harness and exact launch instructions.

1. Show a teenager passing a notebook to a classmate. Model “Ana hands Ben a notebook.” Highlight Ana, hands and notebook in turn. Explain each word’s job in plain English.
2. Ask the learner to select the object, then the action from illustrated choices. Give specific feedback, e.g. “A notebook is the thing Ana gives. Look for what she does.”
3. Offer tap-to-arrange tiles for “Ben opens the notebook.” Allow undo and keyboard selection. Give a hint after a miss.
4. Show a new scene of a student carrying a bag. Ask for a caption without a word bank. Accept different accurate descriptions for teacher review. Never award independent mastery for matching one canned sentence.
5. End with a short text. “Lia carries a bag to class. She opens it and takes out a notebook.” Ask what ‘it’ refers to and what Lia takes out. Record reading separately from the caption in the preview summary.

Check phone width, keyboard access, reduced motion, offline assets, retry behavior and zero writes to existing progress. Use a text alternative for the visual task and distinguish supported attempts. No external image or AI calls. Review with a teacher before expanding the bank.

## B — Progress model and tests

After preview review, add opt-in versioned progress per student, skill and strand under src/levels/. Keep old rank, attempts, rewards and review history readable. Record task identity, context, assistance, date and evidence type. Grade closed items on the server. Keep original writing pending until teacher review for meaning, completeness and independent construction. Separate spelling feedback from meaning.

Pilot the existing three-pass rule across distinct contexts with at least one unassisted transfer. Track delayed retention separately using the existing 1, 3, 7, 14 and 30 day review schedule. Repeated attempts on one prompt count once. Review misses target the affected skill. Calibrate criteria from pilot results.

Test duplicate submissions, hint use, stale retries, pending captions, teacher approval, skipped placement skills, and rollback to the original view. Never infer writing mastery from a legacy grammar score.

## C — Independent progression

Offer separate entry checks. Allow proficient readers to proceed while F5 writing is pending. After shared basics, reading moves from details and sequence through main ideas, inference, evidence and evaluation. Mix fiction and nonfiction from the start. Writing moves from complete sentences through explicit agreement, tense, expansion, paragraph organization, evidence and revision. Vocabulary review draws from both paths.

Replace the single next step in src/web/js/student/levels/index.js for pilot learners only. Show one suggested mission, both strand levels and due words. Give teachers separate filters for reading gaps and pending writing. Test that passing reading changes no writing level and vice versa, including a learner at R4/W2. Verify existing non-pilot challenges remain unchanged.

## D — Classroom pilot

Compare a fresh passage and independent caption before instruction and one week later. Track assisted versus independent success, time on task, teacher review workload and offline failures. Expand only after reviewing missed items and examples of valid alternate answers.
