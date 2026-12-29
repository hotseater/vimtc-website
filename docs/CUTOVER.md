# Cutover runbook: www.vimtc.org → Vercel

Status on 2026-12-29: the rebuilt site is complete on `main` and deployed at https://vimtc.vercel.app (project `vimtc`, team "nooktek's projects"). This document is the order of operations for pointing the real domain at it, what to check, and how to roll back.

## 0. What is true right now

| Item | State |
|---|---|
| Site | All 25 public pages redesigned and live on vimtc.vercel.app; 38 routes build clean. |
| Old URLs | Every WordPress path redirects (home, student application, privacy-policy, old PHP enrollment form, `/wp-content/uploads/*`, theme images, `/index.php`, `/embed`). |
| Canonical URL | Defaults to `https://www.vimtc.org` and is overridden by `NEXT_PUBLIC_SITE_URL`. Sitemap and robots use it. |
| Search ownership | `google8e36b76cb2cc26ff.html` and `BingSiteAuth.xml` are served from the site root, so Search Console and Bing keep their verification. |
| Forms | Contact, appointment, request-info and the application post to the site's own API, email the college through Resend, email the applicant a confirmation, and save to Supabase when its keys are set. |
| DNS today | The apex resolves to `35.167.241.91` (Proweaver's AWS host). MX and TXT records could not be read from the build sandbox: export them from the registrar before touching anything. |

## 1. Before the switch (no visitor impact)

Do these in any order; all can be done days ahead.

1. **Export the current zone** from wherever `vimtc.org`'s DNS is hosted. Save every MX, TXT (SPF, DKIM, DMARC, site verifications) and CNAME record to a file. `dean@vimtc.org` depends on the MX records surviving the move.
2. **Vercel → Project `vimtc` → Settings → Environment Variables** (Production):
   - `NEXT_PUBLIC_SITE_URL` = `https://www.vimtc.org`
   - `RESEND_API_KEY`, `MAIL_FROM`, `MAIL_TO` (already set; confirm `MAIL_FROM` once step 4 is done)
   - `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (project "vimtc-website"; optional, forms still email without them)
   - `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` (optional; create a Turnstile site for `www.vimtc.org` and `vimtc.org`)
   Redeploy after changing them.
3. **Supabase**, once the keys exist locally: `npm run db:migrate` then `npm run db:import-legacy -- /path/to/w13160.sql` to load the 21 historical submissions. Never put `SUPABASE_DB_URL` on Vercel.
4. **Resend → Domains → add `vimtc.org`.** Resend gives DKIM and SPF records. These go into the zone at the same time as the cutover records (step 2 of section 3). Until the domain is verified, `MAIL_FROM` must stay on an already-verified sender or Resend rejects every send.
5. **Vercel → Settings → Domains → add `www.vimtc.org` and `vimtc.org`.** Make `www.vimtc.org` the primary and set `vimtc.org` to redirect to it (the canonical URL is `www`). Vercel then shows the exact A and CNAME values for this project; copy them into section 3. The dashboard's values win over any example in this file.
6. **Test on vimtc.vercel.app**: send the request-info form, the contact form, an appointment, and a full application with a drawn signature. Confirm the college's inbox receives each one and the applicant receives the confirmation.
7. **Lower TTLs** on the apex and `www` records to 300 seconds at least 24 hours before the switch, so the change and any rollback propagate in minutes.

## 2. Needed from the client

- Registrar login for `vimtc.org`, or a person at the registrar who will add records on the day. The old WordPress admin was `solomon@kanulaw.com`, so the domain may be in a third party's account.
- Who hosts the `@vimtc.org` mailboxes (Google Workspace, Microsoft 365, the registrar, Proweaver). The MX records tell us; the client confirms.
- The Proweaver contract end date. Hosting stays live for at least a week after cutover as the rollback path.
- Whether the UserWay accessibility widget account is theirs; it is not on the new site and only comes back if they own it.
- A date and a two-hour window. The switch itself takes minutes; the window is for verification.

## 3. The switch (about 30 minutes)

1. Confirm the zone export from section 1 is saved and readable.
2. At the DNS host, change only these records, using the values Vercel's domain card shows:

   | Type | Name | Value | Note |
   |---|---|---|---|
   | A | `@` | the apex IP Vercel shows (historically `76.76.21.21`) | replace the Proweaver A record `35.167.241.91` |
   | CNAME | `www` | the target Vercel shows (of the form `….vercel-dns-0xx.com`) | replace any existing `www` A or CNAME; never keep both |
   | TXT | as Resend instructs | DKIM and SPF for sending from `@vimtc.org` | if an SPF record already exists, merge Resend's include into it rather than adding a second SPF |
   | MX, other TXT, other CNAMEs | unchanged | | |

   Do not touch NS records. Do not add an A record for `www`.
3. In Vercel's Domains page, wait for both domains to show as valid and for the certificate to issue (usually under five minutes once DNS has propagated).
4. In Resend, click Verify on the domain, then set `MAIL_FROM` to `VIMTC Website <noreply@vimtc.org>` and redeploy.

## 4. Verify (same window)

- `https://www.vimtc.org` loads the new home page with a valid certificate; `https://vimtc.org` and `http://vimtc.org` redirect to it.
- Old URLs redirect: `/home`, `/ministry-training-college-student-application`, `/privacy-policy`, `/wp-content/uploads/2024/02/nh-1.jpg`, `/index.php`.
- `/sitemap.xml` lists 25 URLs on `https://www.vimtc.org`; `/robots.txt` points to it.
- Send one request-info form from the live domain. It arrives at `dean@vimtc.org` and is saved in Supabase.
- Send an email to `dean@vimtc.org` from an outside address and confirm it arrives. If it does not, the MX records changed; restore them from the export.
- Google Search Console → Sitemaps → submit `https://www.vimtc.org/sitemap.xml`. Bing Webmaster Tools the same.
- Raise TTLs back to 3600 after 24 hours of stable traffic.

## 5. Rollback

Restore the apex A record to `35.167.241.91` and the `www` record to its exported value. With 300-second TTLs the old site is back for most visitors within five minutes. Proweaver hosting must still be live for this to work, which is why it is not cancelled until a week after cutover.

## 6. After a stable week

1. Tell the client to cancel Proweaver hosting. Keep the WordPress export in the `export` branch as the archive.
2. Purge `w13160.sql` from the `export` branch history (it holds password hashes, FTP and SMTP credentials and PayPal sandbox keys), then force-push that branch. Keep a copy offline for the client.
3. Domain transfer, if the client wants the domain under their own or NookTek's registrar account: confirm the domain is older than 60 days and not transferred in the last 60, unlock it, obtain the auth code, turn WHOIS privacy off long enough for the approval email, transfer, then re-enable privacy and auto-renew. DNS keeps working throughout because the records move with the zone only if the new registrar also hosts DNS; if DNS stays where it is, nothing changes.
4. Enable Vercel Web Analytics on the project if the client wants visitor counts (cookieless, no banner change needed).

## Appendix: note to the client

> We are ready to move www.vimtc.org to the new site. To do it cleanly I need three things: (1) access to the account where vimtc.org's DNS is managed, or a contact there who can add records on the day; (2) confirmation of who hosts your @vimtc.org email, so those records are carried over untouched; (3) a date and a two-hour window. The switch itself takes a few minutes and the old site stays available as a fallback for a week, after which Proweaver can be cancelled. Please do not cancel Proweaver before then.
