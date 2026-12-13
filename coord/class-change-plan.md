# Class change plan: Hunter Trainee → Warrior (server side · team ข)

14 Dec 2026 · branch `claude/class-change-plan` · **PLAN ONLY: no code until the lead says OK.** "Lnn" = a line of `docs/design/03-2-growth-path.md`.

## 1. The message
- `C2S.changeJob { requestId, jobId: "warrior" }` → `S2C.changeJobResult { requestId, ok, reason?, jobId, fromJobId?, repeated?, growth }`. The protocol change is additions only.
- **Refused (nothing changes):** `not-ready` (part 2 not met) · `unknown-job` · `not-next` (not the next step from the current job) · `too-far` (over `TALK_RANGE` 140 from the trainer) · `not-here` (sent from a field room).
- **Rejected before deciding** (`S2C.rejected`, like growth): `bad-request` · `transferring` · `save-error` (safe to resend).
- **Idempotent without a ledger:** the change only goes one way. If the target is the current job or an earlier one on the path, the answer is `ok, repeated: true` and nothing changes. The saved job is the record, so this holds across reconnects, room changes and restarts.
- **The write is one compare-and-set:** `UPDATE players SET job_id='warrior', job_level=1, job_exp=0 WHERE player_id=? AND job_id='hunter-trainee' AND job_level>=10`. If 0 rows change, re-read and answer `repeated` or `not-ready`.
- **A race to close (found while reading):** kill-reward Job EXP only moves forward (`isAhead`, `sqlite-backend.ts`), so a late trainee reward at Job 10 would overwrite Warrior Job 1. The fix: the reward carries its `jobId`, and the update adds `AND job_id = ?`. No schema change.

## 2. Conditions
- **Job Lv 10:** agreed (L12; trainee row L30, "เลเวลอาชีพ 10").
- **Character Lv 10 too?** The table starts class 1 at Lv 10 (L31), but its condition column says Job 10 only. With today's numbers, Job 10 needs 2,460 Job EXP (about 4,920 base EXP) and Lv 10 needs 2,460 base EXP, so Lv 10 always comes first. **Proposal:** check Job 10 only, with a data switch `changeAt: { jobLevel: 10, level: null }`. **Owner's call.**
- **Where:**
  - **Recommended: talk to ครูฝึก in town.** Codex's V69 town already has a talk spot "ครูฝึก" (marker `hunter`, with a sprite), and the V50 reset demo also uses "ครูฝึกอาเรน in town". It is not an NPC in `npcs.ts` yet.
  - `01-concept.md` L35 calls the change a big milestone. Doing it in town also means no field rewards land during the change.
  - Option B, a menu button anywhere, is cheaper but less of an event. **Owner chooses.** The server builds the NPC version first; option B only drops the range check.

## 3. After the change
| What | Plan | Status |
|---|---|---|
| Job | `warrior`, class 1, Job max 50 | agreed L15, L19, L31 |
| Job Lv / Job EXP | 1 / 0 | implied by L31 (each tier has its own Job max) · **confirm** |
| Old skills and ranks | kept | agreed L18 |
| Skill points | kept. Earned = trainee's 9 + 1 per Warrior Job Lv, derived from data, no new column | follows L18 · trial numbers |
| Stats, stat points, character Lv, HP/MP | unchanged | the extra stat points in L22/L117 are for จุติ (L110) |
| New skills | none by itself. All 11 Warrior skills are already in `SKILLS`; only sweep is `inGame`. Each opens when team ก makes its move | **owner:** L35 wants new skills, moves and look at once |

- **Owner:** may the trainee learn Warrior skills before the change? Today it starts with sweep at rank 2 and can raise it. Keep that for now.
- **Blocker:** character `MAX_LEVEL` is 10 (`progression.ts`, team ก), and the Job EXP table has only 9 steps, so a Warrior would stop at Lv 10 / Job 10. Trial tables up to Lv 50 and Job 50 are needed (the L46–52 shape is a proposal). I can add the Job EXP table in `growth.ts`; the character table is team ก's.

## 4. Save
- **No schema change: stays at v8.** `players.job_id`, `job_level` and `job_exp` exist since v5.
- `growth_requests` can't be reused: `CHECK kind IN ('stats','skills')` and `points_spent >= 1` would need a table rebuild.
- If the owner wants a history of changes (when, from, to), that is a new append-only v9 table `job_changes`. I'll ask first.

## 5. Files and tests
- **shared:**
  - `data/growth.ts`: `JOBS` (id, name, tier, parent, maxLevel, changeAt) and Job EXP per job;
  - `rules/growth.ts`: `decideChangeJob`, plus points and Job EXP per job;
  - `protocol.ts`: additions only;
  - `data/npcs.ts`: ครูฝึก at marker `hunter`.
- **server:**
  - `persistence/types.ts`, `sqlite-backend.ts`, memory backend: the compare-and-set and the reward `jobId` guard;
  - `growth/room-growth.ts`: the handler;
  - `TownRoom.ts`: registers the message;
  - `FieldRoom.ts`: answers `not-here` and passes `jobId` with rewards.
- **client:** a dev-only `__upclass.changeJob(jobId)` and fake-link parity. The window is team ค's phase 2.
- **tools:** a test-server flag to start a player at Job 10.
- **Tests:**
  - **rules:** conditions, points carried over, Job EXP per job;
  - **sqlite:** compare-and-set, replay after a restart, the stale-reward guard;
  - **room:** `too-far`, `not-here`, `transferring`, `save-error`, repeated ×N, reconnect;
  - **owner save:** a copy still loads at v8;
  - **e2e** (muted): town 1366 and 1920 (walk to ครูฝึก, change, see `warrior` at Job 1) and two-players.
