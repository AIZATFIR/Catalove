-- Public checkout goes through the Catalove API, which validates requests and
-- checks the global order-intake switch before calling these RPCs. Do not let
-- browser clients invoke the order-writing functions directly.
revoke all on function public.submit_order_request_for_store(
  text, text, text, text, text, date, text, integer, text, text, text, integer, text
) from public, anon, authenticated;
grant execute on function public.submit_order_request_for_store(
  text, text, text, text, text, date, text, integer, text, text, text, integer, text
) to service_role;

revoke all on function public.submit_cart_order_for_store(
  text, text, text, text, text, text, jsonb, text
) from public, anon, authenticated;
grant execute on function public.submit_cart_order_for_store(
  text, text, text, text, text, text, jsonb, text
) to service_role;

-- These functions only run as table triggers; public roles never need direct
-- EXECUTE privileges on trigger functions.
revoke all on function public.bind_order_item_to_store() from public, anon, authenticated;
revoke all on function public.enforce_store_catalog_quota() from public, anon, authenticated;
