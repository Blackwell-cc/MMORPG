# Main quest wire contract G10.30
C2S mainQuestAction {requestId,questId,action:"accept"|"interact"|"submit"}
S2C mainQuest MainQuestView from shared/data/main-quests.ts
S2C mainQuestResult {requestId,ok,reason?}
Server broadcasts current episode on join/reconnect/action/credited kill.
Episode 1 stays tutorial. Episodes 2–6 appear only after reported.
Use view.objective.target for navigation and interact; view.npc for accept/submit.
Dialogue comes from server. Buttons based on canAccept/canSubmit; active nonkill objective has interact.
Target point indicators can reuse quest markers, existing art prototype. No invented approved portraits.
Backend sole authority and validates map/range. requestId retry must be same.
UI worktree based on 5edee72. Shared file is added on backend branch; cherry-pick contract commit before typecheck.
