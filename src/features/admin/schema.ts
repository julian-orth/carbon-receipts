import { z } from 'zod'

const count = z.number().int().nonnegative()
/** A cell that describes a small group of people is left out by the database. */
const maybeHidden = count.nullable()

export const adminDashboardSchema = z.object({
  generated_at: z.string(),
  window_days: count,
  from: z.string(),
  min_group_size: count,
  accounts: z.object({ total: count, new: count, active: count, activated: count }),
  demo: z.object({ logins: count }),
  analyses: z.object({ photo_ok: count, photo_failed: count, manual: count, total: count }),
  daily: z.array(
    z.object({
      day: z.string(),
      new_accounts: count,
      active_accounts: count,
      demo_logins: count,
      done: count,
      review: count,
      failed: count,
      in_progress: count,
      demo_receipts: count,
      ai_requests: count,
    }),
  ),
  failure_codes: z.array(z.object({ code: z.string(), n: count })),
  providers: z.array(z.object({ provider: z.string(), n: count })),
  provider_state: z.array(z.object({ provider: z.string(), exhausted_until: z.string() })),
  quality: z.object({
    items: count,
    with_co2e: count,
    estimated: count,
    from_receipt: count,
    learned: count,
    by_user: count,
    low_confidence: count,
    reviewed: count,
    corrections_learned: count,
  }),
  categories: z.array(z.object({ label: z.string(), n: count })),
  categories_other: count,
  cohorts: z.array(
    z.object({
      week: z.string(),
      accounts: maybeHidden,
      activated: maybeHidden,
      hidden: z.boolean(),
    }),
  ),
  receipts_per_account: z.array(
    z.object({ label: z.string(), accounts: maybeHidden, hidden: z.boolean() }),
  ),
})

export type AdminDashboard = z.infer<typeof adminDashboardSchema>

export const adminUploadsSchema = z.array(
  z.object({
    created_at: z.string(),
    status: z.enum(['pending', 'processing', 'review', 'done', 'failed']),
    source_type: z.string(),
    error_code: z.string().nullable(),
    ai_provider: z.string().nullable(),
    items: count,
    with_co2e: count,
    is_demo: z.boolean(),
  }),
)
export type AdminUpload = z.infer<typeof adminUploadsSchema>[number]
