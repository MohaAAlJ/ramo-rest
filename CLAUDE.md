# Coding standards — ROMA

- **TypeScript strictness**: define narrow domain types; avoid `any` and unchecked casts where possible.
- **Single responsibility (SOLID)**: components present one concern; services handle data access; validate boundaries.
- **DRY**: extract a shared component, utility, or hook when used in multiple places; avoid premature abstractions.
- **KISS/YAGNI**: do not introduce Laravel, an Express server, Redux, heavy state libraries, or design systems for this small menu.
- **Global layout**: one Navbar and Footer, not copies per page; preserve Arabic `dir="rtl"`.
- **Security**: authorization enforced by Supabase RLS, not React checks. Restrict role promotion to trusted SQL. No service-role API keys in frontend or git. Never log credentials.
- **Database**: stable product IDs; categories live in the database; prices nullable, never fabricate values. Change the schema only through new migrations and keep the seed synchronized.
- **Accessibility**: semantic controls, keyboard behavior, input labels, alt text, visible focus, mobile touch targets.
- **Images**: starter photos are local `.webp` assets, dashboard uploads go to the `product-images` bucket; store image paths in records; optimize sizes; no unnecessary third-party images.
- **Maintainability**: explicit names and pure helpers, centralized integrations, small testable units, actionable error messages, no silent failure for critical writes.
- **Verification**: run typecheck, tests and build after every change. Document setup and limitations honestly.
- **Git**: small meaningful commits; normal project-focused commit messages without assistant co-author lines. Never misrepresent code review or tests that were not performed.
