# Book downloads: QA handoff

## Status

- Production catalog loads all nine published books. Its PDF controls are hidden. The book detail page for *Introducción a la Antropología* still has a “Descargar Ahora” button that does not open a form.
- On the branded QA catalog, the *¡Déjalo ser!* form opens. A synthetic QA submission failed to deliver the PDF. Successful end-to-end delivery and request recording were not verified.
- [PR #130](https://github.com/herzenco/Humanismo_Evolutivo/pull/130) localized the failure message. This branch keeps that copy and shows it inside the download dialog.
- [PR #129](https://github.com/herzenco/Humanismo_Evolutivo/pull/129) is the separate production rollback. It is not a restoration patch and is not included in this branch.
- `POST /api/book-downloads` returns 503 before any database call when `createNewsletterClient()` is null. That happens unless `NEWSLETTER_ENVIRONMENT` is `qa` or `production`, `NEWSLETTER_SUPABASE_URL` is an `https` `*.supabase.co` origin, and `NEWSLETTER_SUPABASE_SECRET_KEY` starts with `sb_secret_`. The QA project has the URL and environment names set, and it has `NEWSLETTER_SUPABASE_PUBLISHABLE_KEY`, but it does not have `NEWSLETTER_SUPABASE_SECRET_KEY`. The download function is granted only to `service_role`, so the publishable key cannot replace the secret. The same missing client makes `POST /api/boletin` return 503.

## Continue in QA

1. Use the dedicated Marketing QA Vercel project and the isolated QA database. Confirm the server-only intake configuration and the existing download-registration function are available as documented in [the release workflow](RELEASE_WORKFLOW.md). Never use production credentials in QA.
2. Deploy to the dedicated QA project following the documented branch workflow. On the branded QA catalog, submit the form for *¡Déjalo ser!* with a synthetic test address. Verify that the browser downloads a valid PDF and that the request appears in the QA registry. Repeat with a second book and verify the same address retains both titles.
3. Separately test the download button on a book detail page. When downloads are disabled, that page should not show an inactive download button. Verify the catalog still lists nine books and excludes book 6.
4. Do not promote to public production until that QA evidence is recorded and the production cutover prerequisites have been checked separately.
