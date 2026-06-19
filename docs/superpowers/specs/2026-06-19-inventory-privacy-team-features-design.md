# Inventory Privacy + Team Features Design
**Date:** 2026-06-19
**Status:** Approved

---

## Overview

Two related changes:
1. Make inventory private per agent (currently shared across all authenticated users)
2. Add a team feature where any agent can create a team, invite members via link, and get visibility into their members' deals and shared inventory

---

## Decisions Made

| Question | Decision |
|----------|----------|
| Inventory visibility default | Private per agent |
| Team-visible inventory permissions | Team Owner: view only. No edit, no copy. |
| Who can create a team | Anyone. Creator becomes Team Owner. |
| What Team Owner sees | All members' deals + members' team-visible inventory |
| What Members see | Their own data + team-visible inventory from all team members |
| Invite method | Link only (owner generates token, anyone with link can join) |
| On leave/removal | Everything reverts to fully private immediately |

---

## Section 1 — Inventory Privacy

### Database Changes (new migration)

Add to `inventory` table:
- `user_id uuid references profiles(id)` — owner of the listing
- `team_visible boolean not null default false` — whether teammates can see it

Replace existing RLS policy "all authenticated users can read inventory" with:
- **Own inventory:** `user_id = auth.uid()` — full read/write
- **Team-visible inventory:** agent can read rows where `team_visible = true` AND a `broker_agent_links` row exists connecting them to the owner (either as owner or member)

Migration clears all existing inventory rows (`DELETE FROM inventory`) so there is no orphaned data. Fresh start — agents re-enter their listings after the migration.

### API Changes

`GET /api/inventory` — returns:
- All rows where `user_id = current user`
- All rows where `team_visible = true` AND caller is linked to the owner via `broker_agent_links`

All write endpoints (`POST`, `PATCH`, `DELETE /api/inventory/[id]`) set/enforce `user_id = current user`. Agents cannot write to others' listings.

### UI Changes

- Each inventory card gets a Private / Team Visible toggle
- Toggle is only rendered if the agent belongs to a team (has a `broker_agent_links` row)
- Default for all new listings: Private
- Team-visible listings from teammates are displayed read-only (no edit/delete controls shown)

---

## Section 2 — Team Invites

### New Table: `team_invites`

```sql
create table public.team_invites (
  id             uuid        primary key default gen_random_uuid(),
  owner_user_id  uuid        not null references public.profiles(id) on delete cascade,
  token          text        not null unique default encode(gen_random_bytes(32), 'hex'),
  expires_at     timestamptz not null default (now() + interval '30 days'),
  created_at     timestamptz not null default now()
);
```

- One token per owner (upsert on generate — revoke old, issue new)
- Open invite: multiple members can claim the same token
- RLS: owner manages own tokens; authenticated users can read by token

### Reuse: `broker_agent_links`

No schema changes. Semantics shift:
- `broker_user_id` = Team Owner
- `agent_user_id` = Team Member

On member join: insert `broker_agent_links(broker_user_id=owner, agent_user_id=joiner)`.
On member removal or voluntary leave: delete that row + flip all their `team_visible` inventory to `false`.

### New API Endpoints

| Method | Path | Who | Action |
|--------|------|-----|--------|
| `POST` | `/api/team/invite` | Team Owner | Generate/refresh invite token, return shareable URL |
| `GET` | `/api/team/invite/[token]` | Anyone authed | Validate token, return owner name + expiry |
| `POST` | `/api/team/invite/[token]/join` | Any member | Create `broker_agent_links` row |
| `GET` | `/api/team/members` | Team Owner | List all linked members |
| `DELETE` | `/api/team/members/[memberId]` | Team Owner | Remove member + flip their team_visible inventory to false |
| `DELETE` | `/api/team/leave` | Member | Leave team + flip own team_visible inventory to false |

---

## Section 3 — Team Dashboard

### Team Owner (`/dashboard/team`)

- **Member list:** name, active deal count, joined date, Remove button
- **Invite section:** "Generate Invite Link" button — shows the link, one-tap copy, shows expiry date
- **Pipeline view:** read-only Kanban of all members' active deals (reuse existing broker dashboard component, rename)
- **Shared inventory feed:** read-only list of all `team_visible` listings from members

Navigation: "Team" appears in the dashboard sidebar for Team Owners only.

### Member View

- No `/dashboard/team` page
- "Team Visible" toggle appears on inventory cards (only if they belong to a team)
- Settings page shows: "You are part of [Owner Name]'s team" with a Leave Team button

### Leaving / Removal

Triggered by:
- Member taps "Leave Team" in Settings
- Team Owner taps "Remove" on a member

Server-side on either action:
1. Delete `broker_agent_links` row
2. `UPDATE inventory SET team_visible = false WHERE user_id = member_id`

Both happen in a single API call to avoid partial state.

---

## Edge Cases

- **Agent in multiple teams:** Not allowed. An agent can belong to exactly one team at a time. Joining a new team automatically removes them from their current one (delete existing `broker_agent_links` row where `agent_user_id = joiner`, flip their `team_visible` inventory to false, then insert the new link).
- **Team Owner with no members:** Valid state. Team dashboard shows empty member list, invite link is still generatable.
- **Token expiry:** Expired tokens are rejected at `/api/team/invite/[token]/join`. Owner must regenerate. Existing members are not affected.
- **Owner tries to join their own team:** Blocked server-side — `broker_user_id` cannot equal `agent_user_id`.

---

## What We Are NOT Building

- Members cannot see each other's deals (only Team Owner has cross-member visibility)
- Teammates cannot copy, edit, or comment on shared inventory
- No broker license verification or account type distinction
- No team chat, shared notes, or collaborative deal editing
- No per-listing granular sharing (it's all-or-nothing: Private or Team Visible)

---

## Migration Strategy

- New migration file: `015_inventory_privacy_teams.sql`
- Adds `user_id` and `team_visible` to `inventory`
- Adds `team_invites` table
- Updates RLS on `inventory`
- Existing inventory rows are orphaned (no `user_id`) — acceptable, agents re-add
- No breaking changes to `broker_agent_links` schema
