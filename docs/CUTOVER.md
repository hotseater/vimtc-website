# Cutover runbook: www.vimtc.org → Vercel

Status on 2026-12-29: the rebuilt site is complete on `main` and deployed at https://vimtc.vercel.app (project `vimtc`, team "nooktek's projects"). This document is the order of operations for pointing the real domain at it, what to check, and how to roll back.

## 0. What is true right now

| Item | State |
|---|---|
| Site | All 25 public pages redesigned and live on vimtc.vercel.app; 38 routes build clean. |
| Old URLs | Every WordPress path redirects (home, student application, privacy-policy, old PHP enrollment form, `/wp-content/uploads/*`, theme images, `/index.php`, `/embed`). |
| Canonical URL | Defaults to `https://www.vimtc.org` and is overridden by `NEXT_PUBLIC_SITE_URL`. Sitemap and robots use it. |
| Search ownership | `google8e36b76cb2cc26ff.html` and `BingSiteAuth.xml` are served from the site root, so Search Console and Bing keep their verification. |
| Forms | Contact, appointment, request-info and the application post to the site's own API, email the college through Resend, email the applicant a confirmation, and save to Supabase when its keys are set. On 2026-12-29 the project had **no** environment variables, so no form could send; `RESEND_API_KEY`, `MAIL_FROM`, `MAIL_TO` and `NEXT_PUBLIC_SITE_URL` were set that day through the API and production redeployed. Supabase and Turnstile keys are still unset. |
| Vercel domains | `www.vimtc.org` (primary) and `vimtc.org` (308 redirect to www) are attached to project `vimtc`. Vercel's values for this project: apex A `216.198.79.1` and `64.29.17.1` (or `76.76.21.21`), www CNAME `c9951719442484c1.vercel-dns-017.com` (or `cname.vercel-dns.com`). |
| DNS today | Registered at **GoDaddy** (nameservers ns09/ns10.domaincontrol.com), created 2024-02-13, expires 2029-02-13, transfer lock on. The apex resolves to `35.167.241.91` (Proweaver's AWS host). MX and TXT records must be exported from GoDaddy DNS before anything changes. |
| Resend | `vimtc.org` is added to Resend (us-east-1), status not started. Its records are on subdomains only (`send`, `resend._domainkey`, `rsend`); they are already in the Vercel DNS zone and can also be added at GoDaddy today with no effect on the site or mailboxes (Appendix B). A send-only Resend key is set on the project. |
| Vercel DNS zone | Enabled for `vimtc.org` on 2026-12-29 (nameservers `ns1.vercel-dns.com`, `ns2.vercel-dns.com`). It already holds the apex and wildcard ALIAS records, CAA records and the four Resend records. **It does not yet hold the MX, SPF, DKIM or other records from GoDaddy**; those must be copied in before the nameserver change (section 3a, step 2). |
| Form test | On 2026-12-29 the message, appointment and application forms were submitted against vimtc.vercel.app and accepted; delivery is checked in Resend. |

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
7. **Lower TTLs** on the apex and `www` records to 300 seconds at least 24 hours before the switch if route 3c is used; a nameserver change (route 3b) does not depend on record TTLs.

## 2. Needed from the client

- The GoDaddy login that holds `vimtc.org`, or a person with it who will make the nameserver change and release the auth code. The old WordPress admin was `solomon@kanulaw.com`, so the account may belong to a third party.
- Who hosts the `@vimtc.org` mailboxes (Google Workspace, Microsoft 365, the registrar, Proweaver). The MX records tell us; the client confirms.
- The Proweaver contract end date. Hosting stays live for at least a week after cutover as the rollback path.
- Whether the UserWay accessibility widget account is theirs; it is not on the new site and only comes back if they own it.
- A date and a two-hour window. The switch itself takes minutes; the window is for verification.

## 3. Recommended route: move DNS to Vercel first, then transfer the registration

Because GoDaddy hosts both the registration and the DNS, and the client wants the domain moved as well, the cleanest order is to move DNS hosting to Vercel with a nameserver change, then transfer the registration. DNS then never moves again, and the registrar transfer touches nothing that visitors or email depend on.

### 3a. Build the zone on Vercel (no visitor impact)

1. Done: `vimtc.org` is in the team's Domains with the Vercel DNS zone enabled; nameservers are `ns1.vercel-dns.com` and `ns2.vercel-dns.com`.
2. In the domain's DNS records tab (or `vercel dns add`) recreate **every** record from the GoDaddy export: all MX records (with their priorities), the existing SPF TXT, DKIM and DMARC TXT records, any site-verification TXT, and any CNAMEs. Then add the Resend records from Appendix B.
3. Done: `www.vimtc.org` (primary) and `vimtc.org` (308 redirect) are attached to project `vimtc`; the zone's ALIAS records point at the project.
4. Done for mail and canonical URL: `RESEND_API_KEY`, `MAIL_FROM` (a nooktek.com sender until vimtc.org verifies), `MAIL_TO`, `NEXT_PUBLIC_SITE_URL` are set and production redeployed. Still to add when available: Supabase and Turnstile keys.

CLI equivalent, run on a machine where `vercel` is logged in as the team:

```
vercel switch nookteks-projects
vercel domains add vimtc.org
vercel dns add vimtc.org @ MX <mail host> <priority>      # one per MX record from the export
vercel dns add vimtc.org @ TXT "v=spf1 ... "                 # existing SPF, merged if needed
vercel domains add www.vimtc.org vimtc                       # attach to the project
vercel domains add vimtc.org vimtc
vercel env add NEXT_PUBLIC_SITE_URL production               # https://www.vimtc.org
vercel --prod
```

### 3b. The switch (about 15 minutes)

1. At GoDaddy → vimtc.org → Nameservers → change to `ns1.vercel-dns.com` and `ns2.vercel-dns.com`. Nothing else at GoDaddy changes.
2. Wait for Vercel's Domains page to show the domain as configured and the certificate issued. Nameserver changes propagate within minutes to a few hours.
3. In Resend, click Verify; then set `MAIL_FROM` to `VIMTC Website <noreply@vimtc.org>` and redeploy.
4. Run the checks in section 4. The inbound-email test matters most here, because the MX records now come from Vercel DNS.

Rollback: set the GoDaddy nameservers back to ns09/ns10.domaincontrol.com. GoDaddy keeps the old zone for a while after a nameserver change, so the old site and mail return as the change propagates.

### 3c. Alternative: keep DNS at GoDaddy, change two records

If the client prefers to leave DNS at GoDaddy for now: replace the apex A record `35.167.241.91` with `216.198.79.1` and `64.29.17.1` (or the single `76.76.21.21`) and set `www` to the CNAME `c9951719442484c1.vercel-dns-017.com`; never keep an A and a CNAME on `www` together. Add the Resend records. Leave MX, NS and other TXT records alone. Rollback is restoring those two records. The registration transfer later then has to move DNS anyway, so this route does the DNS work twice.

## 4. Verify (same window)

- `https://www.vimtc.org` loads the new home page with a valid certificate; `https://vimtc.org` and `http://vimtc.org` redirect to it.
- Old URLs redirect: `/home`, `/ministry-training-college-student-application`, `/privacy-policy`, `/wp-content/uploads/2024/02/nh-1.jpg`, `/index.php`.
- `/sitemap.xml` lists 25 URLs on `https://www.vimtc.org`; `/robots.txt` points to it.
- Send one request-info form from the live domain. It arrives at `dean@vimtc.org` and is saved in Supabase.
- Send an email to `dean@vimtc.org` from an outside address and confirm it arrives. If it does not, compare the MX records on Vercel DNS with the GoDaddy export.
- Google Search Console → Sitemaps → submit `https://www.vimtc.org/sitemap.xml`. Bing Webmaster Tools the same.

## 5. Transfer the registration from GoDaddy to Vercel (after DNS is stable)

Eligibility, from the public record: registered 2024-02-13, so well past the 60-day new-registration lock; last updated 2026-08-12, so any 60-day lock from a contact change expired in October 2026. The domain currently carries `clientTransferProhibited`, which is GoDaddy's transfer lock and is removed in step 2.

1. GoDaddy → vimtc.org → Domain Settings: turn off Domain Protection and privacy (both hide the transfer controls and the approval email). Make sure the registrant email is one the client reads.
2. Under Transfer, unlock the domain (up to 90 minutes to take effect).
3. Under Additional Settings → Transfer domain away from GoDaddy, get the authorization code. GoDaddy also emails it to the registrant.
4. Vercel → team Domains → Transfer In → `vimtc.org`, paste the code, pay the transfer fee (it includes one year of renewal, so the expiry moves to 2030). CLI: `vercel domains transfer-in vimtc.org`.
5. Approve the release email from GoDaddy to finish in minutes instead of waiting the five to seven days.
6. Afterwards re-enable privacy and auto-renew at Vercel. DNS is already on Vercel, so nothing changes for visitors or mail.

## 6. After a stable week

1. Tell the client to cancel Proweaver hosting. Keep the WordPress export in the `export` branch as the archive.
2. Purge `w13160.sql` from the `export` branch history (it holds password hashes, FTP and SMTP credentials and PayPal sandbox keys), then force-push that branch. Keep a copy offline for the client.
3. Done 2026-12-29: Vercel Web Analytics and Speed Insights are enabled on the project and mounted in the app. Data appears under the project's Analytics tab.
4. **Search Console ownership.** The current verification file belongs to whichever Google account Proweaver used. The college claims its own: in Search Console under the college's Google account, Add property → URL prefix `https://www.vimtc.org` → HTML tag method; send the tag's content token to NookTek, who adds it as a second entry in the root layout's `verification.google` and deploys; then click Verify. With DNS on Vercel, the TXT-record method works too (`vercel dns add vimtc.org @ TXT google-site-verification=...`). Afterwards the college can remove Proweaver's account from Users and permissions.

## Appendix B: Resend records for vimtc.org

One-click at GoDaddy (adds all four records; safe to do today):

https://domainconnect.godaddy.com/v2/domainTemplates/providers/resend.com/services/mail-send-and-receive-hybrid/apply?domain=vimtc.org (use the full link Resend issued; it carries a signed state and expires)

Or by hand:

| Type | Name | Value | Priority |
|---|---|---|---|
| TXT | `resend._domainkey` | `p=MIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQKBgQDOK03qgNhhNoI1YAeCxuMnvkCC1GvGIUIEAbc65SPRBBpNylWm4k9DHAHGwoClQT6NnyTuG/2T5ub09YV/Ffkx2Wt8zYA4sk5J9+aKSDStshZderH9awAM3yS1XACntaO4JCofGEdyDv4dJaPLkXV1ViZXc2HduoSe19WIVAUEwQIDAQAB` | |
| MX | `send` | `feedback-smtp.us-east-1.amazonses.com` | 10 |
| TXT | `send` | `v=spf1 include:amazonses.com ~all` | |
| CNAME | `rsend` | `send.forge.rmta.net` | |

## Appendix A: note to the client

> We are ready to move www.vimtc.org to the new site. To do it cleanly I need three things: (1) access to the account where vimtc.org's DNS is managed, or a contact there who can add records on the day; (2) confirmation of who hosts your @vimtc.org email, so those records are carried over untouched; (3) a date and a two-hour window. The switch itself takes a few minutes and the old site stays available as a fallback for a week, after which Proweaver can be cancelled. Please do not cancel Proweaver before then.
