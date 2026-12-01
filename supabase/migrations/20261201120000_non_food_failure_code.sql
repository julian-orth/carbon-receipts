-- A receipt without anything to calculate (pharmacy, hardware store ...) gets its own failure code.
-- 'cut_off' stays allowed for older rows.
alter table public.receipts
  drop constraint receipts_error_code_check,
  add constraint receipts_error_code_check check (error_code in (
    'not_a_receipt', 'unreadable', 'cut_off', 'no_items', 'non_food', 'quota', 'ai_unavailable',
    'no_file', 'unknown'
  ));
