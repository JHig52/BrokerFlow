-- 012: Performance indexes for common query patterns

-- deals: user_id is the primary RLS/filter predicate on every query
create index if not exists idx_deals_user_id
  on public.deals(user_id);

-- deals: stage is filtered on the pipeline board and broker views
create index if not exists idx_deals_stage
  on public.deals(stage);

-- deals: last_stage_change drives follow-up queries and sorting
create index if not exists idx_deals_last_stage_change
  on public.deals(last_stage_change);

-- deals: created_at used for ordering in broker/agent views
create index if not exists idx_deals_created_at
  on public.deals(created_at);

-- inventory: status is the most common filter on the inventory screen
create index if not exists idx_inventory_status
  on public.inventory(status);

-- inventory: property_type will be filtered as the type selector rolls out
create index if not exists idx_inventory_property_type
  on public.inventory(property_type);

-- inventory: developer + project_name support the ilike search
create index if not exists idx_inventory_developer
  on public.inventory(developer);

-- deal_activity: deal_id is always in the WHERE clause when fetching activity logs
create index if not exists idx_deal_activity_deal_id
  on public.deal_activity(deal_id);

-- deal_activity: created_at used for ORDER BY descending
create index if not exists idx_deal_activity_created_at
  on public.deal_activity(created_at desc);

-- broker_agent_links: broker_user_id is the lookup key for all broker views
create index if not exists idx_broker_agent_links_broker
  on public.broker_agent_links(broker_user_id);
