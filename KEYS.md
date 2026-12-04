# Call Desk — keys & connections

Names and routes only. **Never paste a key value into chat, a file in this
kit, or a prompt.** Every save happens on a secure entry page in the member's
own browser; the member's Muse sends them there, waits, and reads back the
saved/not-saved state. A save without a read-back is not done.

| Key / connection | Service | Purpose in Call Desk | Required? | Where the member gets their own | Verification |
|---|---|---|---|---|---|
| Fish Audio key | Fish Audio (fish.audio) | Joe's voice + the member's own phone number; outbound welcome calls and the call inbox sync | Required before any dial | Member's own Fish Audio account → API keys | `check_my_unlock` reports Fish saved |
| LLM key (Starimg) | Starimg | The thinking key: powers the member's Joe AND the LLM configured inside the member's Fish call agent — one stack, not two | Required before any dial | Member's own Starimg account | `check_my_unlock` reports LLM saved |
| Agent37 instance (Joe) | Agent37 | The member's Joe runs here, provisioned on the member's own LLM key (provision pushes the member's LLM env and restarts) | Required before any dial | Provisioned during setup via the member's bridge record | `get_my_agent` shows the member's agent live |
| P&R bridge code | Plunder & Riffle | Connects the member's Muse to the ecosystem: key saves, unlock read-backs, agent provisioning | Required for setup | Shown once on the member's bridge-code page; entered once on the secure card | `check_my_unlock` answers for the member's record |

Not needed for Call Desk v1: Giphy, the Agent37 renderer save, or any engine
credits. Lead mapping (connect prompt steps 1–5) needs no key at all.
