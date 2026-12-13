# IntiEdge Insights — backend setup

The Insights blog (`site/insights.html` public page + `site/admin.html` editor) is
fully built and ships with the site. It stays dormant — showing a "coming soon"
state — until a Supabase project is connected. Follow these steps once the
dedicated IntiEdge-owned Supabase account exists.

## Categories and the Friday Insight starter

The editor has a category field with suggestions from existing posts; authors can also type a new category. Categories use the existing excerpt convention (`Category - Summary`), so no new database column or migration is needed. Existing excerpts round-trip unchanged when their category and summary are unchanged. Public filters discover categories from published posts and search titles, summaries and body text in the browser.

The optional Friday Insight starter suggests the next numbered title and formats the headline, story, optional Field Note, question, takeaway, optional hashtags and Shelly's signature. It confirms before replacing existing title/summary/body content. The visual editor remains available for other formats. Preview post reviews content without saving; new posts remain drafts until Published is selected.

Admin tasks appear as left-side tabs on desktop and a compact menu above the workspace on mobile: New post/Edit post, Friday Insight starter, Your posts and Account. Switching tasks preserves writing; Continue to editor applies the Friday format and opens the editor. Editing an existing post opens its editing panel. Arrow keys, Home and End also navigate tasks.

The separate review deployment injects `IE_ADMIN_PREVIEW = true` before loading `admin.js`. This mode reads published posts only, does not load an authenticated session, and blocks saves, deletes, image uploads and account changes. Never inject this flag into the production admin page. Review packaging is separate from `site/`; production authentication and RLS still govern actual publishing.

## 1. Create the project
1. Sign in to the IntiEdge Supabase account and create a new project
   (suggested name `intiedge-insights`, region **Canada Central / ca-central-1**,
   closest to London, ON). The free tier is sufficient.
2. Wait for it to finish provisioning.

## 2. Create the table + security rules
1. Open **SQL Editor** and run the contents of [`schema.sql`](./schema.sql).
   This creates the `posts` table and the Row Level Security policies:
   - anyone can read **published** posts;
   - only the admin email (`shelly@intiedge.com`) can read drafts and
     create/edit/delete posts.
   It also creates a public **`insights-images`** storage bucket (for images
   uploaded from the editor) with the same admin-only write rules.
   - If running the storage statements errors out (some projects restrict DDL
     on the `storage` schema from the SQL Editor), create the bucket by hand
     instead: **Storage → New bucket**, name `insights-images`, toggle **Public**
     on, create. The image **Upload** button in the editor needs this bucket to
     exist; without it, uploads report an error but everything else still works.

## 3. Lock down sign-ups and create Shelly's account
1. **Authentication → Providers → Email**: turn **off** "Allow new users to
   sign up". (Defense in depth — the RLS policy already restricts writes to the
   admin email, but this stops anyone registering at all.)
2. **Authentication → Users → Add user**: email `shelly@intiedge.com`, set a
   temporary password, and tick "Auto Confirm User". Share the temporary
   password with Shelly; she changes it on first login via the admin page's
   "Change password" box.
   - If the admin email is ever different from `shelly@intiedge.com`, change it
     in **both** `schema.sql` (the policy) and `site/insights-config.js`
     (`IE_ADMIN_EMAIL`).

## 4. Point the site at the project
1. **Project Settings → API**, copy:
   - **Project URL**
   - **anon / publishable** key (the public one — safe to embed; security is the
     RLS policies above, not key secrecy).
2. Paste both into [`../site/insights-config.js`](../site/insights-config.js):
   ```js
   window.IE_SUPABASE_URL = 'https://YOUR-REF.supabase.co';
   window.IE_SUPABASE_ANON_KEY = 'YOUR-ANON-KEY';
   ```
3. Commit and deploy.

## 5. Verify
1. Visit `/admin.html`, sign in as Shelly, write a post, tick **Published**,
   save. Use **Preview** to check formatting before saving.
2. Visit `/insights.html` — the post appears; click it to read the full article.
3. Drafts (Published unticked) are visible only in the admin, never publicly.

## Notes
- The editor has a formatting toolbar (Heading / Subheading / Small, Bold,
  Italic, lists, Quote, Link, Image); it inserts lightweight Markdown into the
  body box. You can also type Markdown by hand: `# heading`, `## subheading`,
  `### small`, `**bold**`, `*italic*`, `- list`, `1. list`, `> quote`,
  `[text](https://link)`, `![alt](https://image)`. It is rendered by
  `site/insights-md.js`, which HTML-escapes author text first so posts cannot
  inject scripts. Use **Preview** to see the formatted result live.
- **Date posted** is editable per post (set it on a new post or when editing an
  existing one); it controls both the displayed date and the ordering.
- **Images** upload to the public `insights-images` bucket and are inserted as
  `![alt](url)`. Keep them under 5 MB; the editor rejects larger files.
- No build step or backend server is added; the pages talk to Supabase directly
  from the browser, so the site stays a static deploy on GitHub Pages / Vercel.
