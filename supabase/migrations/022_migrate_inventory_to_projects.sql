-- 022_migrate_inventory_to_projects.sql
-- Groups the flat inventory table into projects + lot_categories, then
-- renames the old table (kept for audit/rollback, not dropped).
--
-- Known limitation (accepted, see design spec section B): legacy row
-- `status` is not preserved as unavailability. Every migrated lot_category
-- starts fully available until an agent links a real deal or adjusts
-- total_count manually.

insert into public.projects (user_id, developer, name)
select distinct user_id, developer, project_name
from public.inventory;

insert into public.lot_categories (
  project_id, label, property_type, unit_type, lot_area_sqm, price_per_sqm, base_price, total_count
)
select
  p.id,
  coalesce(
    i.unit_type,
    case when i.lot_area_sqm is not null then round(i.lot_area_sqm)::text || 'sqm Lot' end,
    'Unit'
  ) as label,
  coalesce(i.property_type, 'condo'),
  i.unit_type,
  i.lot_area_sqm,
  i.price_per_sqm,
  i.price,
  count(*)
from public.inventory i
join public.projects p
  on p.user_id = i.user_id and p.developer = i.developer and p.name = i.project_name
group by
  p.id, i.unit_type, i.property_type, i.lot_area_sqm, i.price_per_sqm, i.price;

alter table public.inventory rename to inventory_legacy;
