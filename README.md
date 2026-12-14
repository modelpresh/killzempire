# KILLZEMPIRE — member access update

This update replaces the existing website files in the current GitHub repository. It does not create a new Cloudflare project.

## Included
- Keeps the public department database check quiet; technical connection diagnostics are no longer displayed in the public footer.
- Adds member account creation and email/password sign-in using Supabase Auth.
- Stores the member's full name as Supabase Auth user metadata.
- Uses the existing Supabase project URL and publishable key.

## Before testing sign-up
1. In Supabase, open Authentication → Providers and confirm Email is enabled.
2. Open Authentication → URL Configuration. Set the Site URL to `https://killzempire.pages.dev`. Add that URL to the allowed redirect URLs if it is not already present.
3. Email confirmation may be required. A new member must open the confirmation email before signing in when confirmation is enabled.
4. Test with an email address you control. Never share passwords, database passwords, secret keys or service-role keys.

## Deploy
Replace `index.html`, `styles.css`, `app.js`, and `supabase-config.js` in the root of the existing `modelpresh/killzempire` GitHub repository. Leave the existing README untouched if preferred. Commit to `main`; the existing Cloudflare Pages connection should deploy automatically.

## Important limits
This is the first member-authentication stage only. It does not yet provide an admin dashboard, member profile editing, posts, comments, video uploads, messaging, marketplace transactions, or support integrations. Those need separate database policies, storage rules and feature implementation. The app does not write directly to the `profiles` table; if the project uses an automatic profile-creation trigger, it receives the full name as Auth metadata (`full_name`). Verify the profile row is created after a test registration before building dependent features.

The Supabase publishable key is designed for browser use. Keep Row Level Security enabled and never put a secret/service-role key or database password in frontend files.

## Member Dashboard — Stage 1 visual layout

This update adds a signed-in member dashboard using the existing KILLZEMPIRE navy, white, sky-blue and approved soft department colours. After a member successfully signs in, the page reveals:

- A left-side navigation list containing all nine departments.
- A central area with all nine department shortcuts arranged in a 3-by-3 grid.
- A central community-feed preview.
- A right-side area reserved for friends/connections, messages and notifications.
- A mobile layout that stacks the dashboard panels and keeps the nine shortcuts visible.
- A sign-out action within the dashboard.

This is a layout foundation only. The community feed, posts, comments, friends, online presence, messaging, notifications, voice/video calls, and profile/privacy settings are not implemented by this update. The dashboard appears only after Supabase reports an authenticated member session. Existing Supabase configuration and authentication code are retained.

### Deploy this update

In the existing `modelpresh/killzempire` GitHub repository, upload and replace these four files in the repository root:

- `index.html`
- `styles.css`
- `app.js`
- `supabase-config.js`

Use the existing `supabase-config.js` unchanged from your current working site if the extracted copy is identical to the one already in the repository. Do not add the outer `killzempire_supabase_connect` folder as a nested directory. Commit to `main`; the existing Cloudflare Pages integration should start a deployment automatically.

Do not upload any secret key or database password. The browser configuration must use only the Supabase publishable key with Row Level Security enabled.
