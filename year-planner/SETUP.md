# Put it online for your friends

You need a GitHub account and a free Supabase account. Do the steps in order.

## 1. Make the place where progress is saved

1. Go to https://supabase.com, create an account and a new project. Save the database password in a password manager.
2. Open **SQL Editor**, paste everything from `schema.sql`, and press **Run**. Do this once.
3. Open **Authentication** and find the **Email** sign-in settings. Turn off **Confirm email**. Supabase's built-in mail only sends a few messages an hour, so your friends might never get theirs.
4. In the project's API settings, copy the **Project URL** and the **public key** (called publishable or anon).
5. Paste both into `config.js`.

**Never paste a key called `secret` or `service_role`.** Anyone with that key can read everyone's data. The public key is meant to be seen, because the rules in `schema.sql` protect the data.

## 2. Put it on GitHub

1. In GitHub Desktop, choose **File > Add Local Repository** and pick this folder. If it offers to create a repository, accept.
2. Press **Commit**, then **Publish repository**. Untick **Keep this code private**: a free GitHub account only hosts pages from public repositories. Your planner and your friends' data are not in the code.
3. On github.com, open the repository, then **Settings > Pages**. Choose **Deploy from a branch**, **main**, **/ (root)**, and **Save**.
4. After a minute or two the page shows your address, like `https://your-name.github.io/year-planner/`.
5. Back in Supabase, open **Authentication > URL Configuration** and put that address in **Site URL**.

## 3. Invite friends

1. Open your address and sign up.
2. Open **Feed**, press **Join the feed**, then **Invite friends**. That copies your link.
3. Friends open the link, sign up, press **Join the feed**, and you see each other.

On a phone, add it to the home screen: **Share > Add to Home Screen** in Safari, or the menu in Chrome.

## Good to know

- Only people in your group see your card: name, hours, streak, captions, hearts and when you're focusing. Tasks and notes stay private.
- Anyone who has the invite link can join the group, up to 50 people.
- There is no "forgot password" button yet. It needs an email service connected to Supabase.
- Free Supabase projects pause after about a week with little use. You get an email first, and can resume from the dashboard.
- You run the database, so as its owner you can see what is stored in it. Tell your friends that.
- To move your planner from Claude: **Time > Open your log and backup > Copy a full backup**, then **Restore** in the same place here.
