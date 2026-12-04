# Call Desk — the three saves before any dial

Call Desk queues leads from minute one. **Dialling is gated.** Before the
member's executor may place any non-simulated call, three prerequisites must
read back as saved — all three, no exceptions, no partial credit:

1. **Fish Audio saved** — the member's own Fish account: Joe's voice, the
   member's own phone number, the outbound dial and the inbox sync all run on
   it.
2. **LLM key saved** — the member's thinking key. This is one stack, not two:
   the member's Fish call agent runs on an LLM configured in its Fish agent
   settings, and the member's Joe runs on the same member LLM key.
3. **Agent37 setup for the member's Joe** — an Agent37 instance provisioned on
   the member's own key (provisioning pushes the member's LLM env and
   restarts). Joe is who works the queue, reads the inbox, and reports back.

## The walk (the member's Muse leads; the member only taps)

Keys are entered **only** on secure entry pages in the member's own browser —
never pasted into chat, never into a file, never read aloud to an agent.

1. **Fish Audio.** Send the member to the P&R **/keys** page to save their
   Fish Audio key (they create their own Fish Audio account first if they
   don't have one). Wait for them to finish, then read back `check_my_unlock`:
   Fish must report **saved**.
2. **LLM key.** Same page, same flow: the member saves their own Starimg LLM
   key. Read back `check_my_unlock`: LLM must report **saved**.
3. **Joe on Agent37.** Read `get_my_agent` first. If no agent exists,
   `provision_my_agent` stands one up on the member's saved key. Read back
   `get_my_agent`: the member's Joe must show live.
4. **The member's Fish agent + number.** On the member's own Fish account:
   create (or pick) their call agent with an LLM configured in the agent
   settings (their LLM key) and a voice; get a Fish phone number and bind it
   to that agent. Record only the agent id and number id in the member's
   executor config — ids are not secrets; the key never leaves the /keys save.

## The gate rule (executor-enforced)

Before **every** non-simulated dial, the executor checks the three saves
(`executor/gate.py` is the reference implementation). If any is missing, the
dial refuses and names the exact missing save plus the one step that fixes it:

- Fish missing → *"Fish Audio isn't saved yet — save it on the /keys page,
  then I'll read it back."*
- LLM missing → *"Your thinking key (LLM) isn't saved yet — Joe and your Fish
  agent both think with it. Save it on the /keys page."*
- Joe missing → *"Your agent (Joe) isn't set up on Agent37 yet — provisioning
  takes a minute and runs on your own key."*

A refusal changes nothing: the job stays queued, nothing is dialled, and the
refusal is reported to the member with the fix. SIMULATED jobs are exempt —
they never dial — and lead mapping (connect prompt steps 1–5) is never gated.

## Why all three (say it plainly when asked)

A Fish call agent thinks with an LLM set in its agent settings, and Joe
thinks with the member's LLM key — the same prerequisite stack. Fish without
the LLM is a voice with nothing to say; the LLM without Fish is a brain with
no phone; and without Joe on Agent37 nobody works the queue. All three or no
dial.
