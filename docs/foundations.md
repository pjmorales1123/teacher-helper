# Grammar Foundations

Grammar Foundations is the grammar strand of LEVELS. Students start where the placement puts them, learn one topic at a time (story, explicit rule, three drill levels), and keep topics with spaced review. The level (1 to 7) is one level for reading and grammar: a rank goes up only when both parts of its Challenge are passed. Rank never goes down on screen; gaps become Foundation missions.

Code: `src/levels/foundations/`. Content: `src/levels/foundations/content/s0..s2/*.json` (23 topics, all `ai-draft` until the teacher approves them) and `content/story-items.json` (grammar questions inside reading quests). Check content with `node --disable-warning=ExperimentalWarning src/levels/foundations/check-content.ts`.

## Stages
Stage 0 is Level 1 (Sentence basics, below reading rank 1); stage N (1-6) matches reading rank N, shown as Level N+1. Only stages 0-2 have written topics. Placement uses Grammar Rush items for stages 3-6. A rank whose grammar stage has no topics (and none between the student's stage and it) needs no grammar part.

## Topic flow (per student, `lf_topics.state`)
`new` -> `learning` (drill gates, `gate_level` 1..3; 5 items, pass 4) -> `story` (back to the story: its grammar items, pass with at most one miss; first mastery pass) -> `practice` (mixed practice with no tip; each pass adds one) -> `mastered` after 3 passes with at least 1 no-tip pass. Then spaced review boxes 1,3,7,14,30 days, at most 5 review items a day, one per due topic. Two review misses in a row -> `shaky` ("Keep it sharp": one level-2 drill set, pass -> mastered). Missing a gate level twice -> `stuck` flag for the teacher and the lesson is shown again. A mission (`mission=1`) starts at gate level 2 and goes straight to review after level 3.

Review misses on two or more topics of an earlier stage within 14 days open a **Checkpoint** for that stage (10 items, pass 7). Fail -> missed topics become missions. Pass -> those topics go back up.

**Stage Challenge** opens when every topic of the student's stage is mastered: 20 items (14 this stage incl. a typed fix last, 6 earlier stages), pass 80%. Server-picked and server-graded; answers are not sent before the end. One try a day, or any number in class when the teacher sets a class PIN (then the PIN is required).

## Items
Item `type`: `mc` (choices), `short` (typed), `tap` (tap the wrong/target word in `text`), `order` (put `words` in order), `sort` (put `cards` into `groups`), `why` (choose answer `choices`, then a reason from `reasons`). `kind` is the drill kind (see `DRILL_KINDS` in meta.ts: spot, part, sort, choose, fill, order, error, fix, why, better, change, join, read) with a thinking level. Wrong choices carry a mistake code `m`; the topic's `mistakes[code].say` is the targeted re-explanation. Grading is in `grade.ts` (normalises case, commas and the end mark unless the item is `strict`).

Responses: mc/short/tap = string (the choice text / typed text / tapped word), order = array of chunks in order, sort = array of group indexes aligned with `cards`, why = `{ a: choiceText, b: reasonText }`.

## Student API (`/api/student/levels/foundations`, student sign-in)
- `GET /home` -> `{ placed, stage, stageName, written, topics[{id,title,stage,state,gateLevel,passes,mission,assigned,due,status}], missions[], shaky[], reviewDue, checkpoint:{stage,stageName}|null, challenge:{stage,open,topicsLeft,triedToday}, pinRequired, parts:{reading,grammar,grammarNeeded}, next:{kind,topic?,label}, xpToday }`. `next.kind`: placement, review, checkpoint, keep-sharp, mission, topic, mixed, challenge, done.
- `GET /placement` -> `{ stage, stageName, round, items[public] }`; `POST /placement {answers:[{key,r,ms}]}` -> `{done:false, correct, stage, stageName}` or `{done:true, stage, stageName, rank, rankName, missions[titles]}`.
- `GET /topic/:id` -> pack with answers (practice is graded on the device, re-graded on sync): `{ topic:{id,title,stage,stageName,story:{title,text},lesson:{rule,filipino,examples,pair:{right,wrong,note}},mistakes:{code:{say}},status}, row:{state,gateLevel,gateMisses,mission}, read[], check[], gates:{1:[[5],[5],[5]],2:...,3:...}, story[] }`. Items are full instances: `{key,topic,stage,level,kind,type,prompt,why,choices?[{t,ok?,m?}],accept?,wrongs?,strict?,words?,alt?,text?,answer?,groups?,cards?[{t,g}],reasons?}`.
- `GET /review`, `GET /mixed` -> `{ kind, items[], mistakes:{ "topic:code": say, code: say } }`.
- `POST /sync {events:[{eid, kind, topic?, level?, answers:[{key,r,ms}]}]}` -> `{ results:[{eid,kind,correct,total,passed,xp,stuck?,mastered?[],codes[],results[{key,correct,code}]}], home }`. Event kinds: `gate` (topic, level), `story` (topic), `mixed`, `review`, `check` (lesson checks), `read` (story questions). Replaying an `eid` returns the stored result (offline outbox is safe to resend).
- `POST /test/challenge/start {pin}` and `POST /test/checkpoint/start {pin}` -> `{ id, kind, stage, stageName, passMark, items[public] }` (public items have no answers: mc choices are strings, order words shuffled, sort cards without groups). `POST /test/:id/finish {answers}` -> `{ score,total,passed,xp,missions[],rankUp,rankName,nextStage,results[{key,prompt,correct,answer,why,say}] }`.
- Reading quests: their grammar questions are ordinary mc items with `skill: "g:<topic>"`. `POST /quests/:id/finish` result has `grammarPartNeeded: true` when the reading part of the rank Challenge passed but the grammar part is still to do.

## Teacher API (`/api/levels/foundations`, teacher sign-in)
- `GET /overview?section=` -> `{ students[{id,name,section,rank,rankName,placed,stage,stageName,mastered,stageTopics,doing,missions[],shaky,stuck[],flags,checkpoint,lastActive}], weakTopics[{topic,title,wrong,total,rate}], commonMistakes[{topic,title,code,say,times,students}], stuck[{id,name,topics[]}], flags[{id,student_id,name,kind,stage,topic,detail,status,created_at}] }`. Flag kinds: stuck, rapid, ability-jump, speed-change, shared-wrong, pass-then-miss, checkpoint.
- `GET /students/:id` -> `{ student, placed, stage, stageName, checkpoint, placement, topics[all with state], mistakes[{title,code,say,times}], accuracy, answers, tests[], parts[], flags[] }`.
- `POST /students/:id/reset-placement`, `PUT /students/:id/stage {stage}`, `POST /students/:id/assign {topic}`.
- `POST /flags/:id/dismiss`, `POST /flags/:id/resit` (removes the grammar part from that test; the student retakes it, ideally in class with the PIN).
- `GET/PUT /settings {pin:"" or 4-6 digits, grammarRank:boolean}`.
- `GET /bank` -> topics with counts and status; `GET /bank/:id` -> topic with story, lesson, mistakes, items (with kindLabel, bloom); `POST /bank/:id/status {status:"approved"|"ai-draft"}`.
