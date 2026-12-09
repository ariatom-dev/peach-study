# Sign-up and password reset: Supabase setup

The app side of sign-up, email confirmation and "Forgot password" is fixed and tested. Some of what makes
these emails work lives in your **Supabase dashboard**, which code cannot change. If a link in an email goes to
the wrong place, or an email never arrives, check the four things below (about 5 minutes).

## 1. Site URL and Redirect URLs  (the #1 cause of "the link in my email doesn't work")
Supabase dashboard > **Authentication > URL Configuration**

- **Site URL**: your live address, for example `https://your-app.vercel.app`. The default is
  `http://localhost:3000`, which makes every email link point at a page that does not exist on your computer.
- **Redirect URLs**: add all of these (swap in your real address):
  - `https://your-app.vercel.app`
  - `https://your-app.vercel.app/**`
  - `http://localhost:5173/**`   (for `npm run dev`)

## 2. Email templates  (so the email has a code AND a working link)
Supabase dashboard > **Authentication > Emails > Templates**

The app lets people either type the 6-digit code or click the link. The default templates only contain a link
that goes through Supabase's own address, which breaks if step 1 is not perfect. These templates include the code
and a link that comes straight back to your app.

**Confirm sign up**: Subject: `Confirm your Intellectual Peach account`
```html
<h2>Welcome to Intellectual Peach 🍑</h2>
<p>Your confirmation code is:</p>
<p style="font-size:28px;letter-spacing:6px;font-weight:bold">{{ .Token }}</p>
<p>Or <a href="{{ .SiteURL }}/?token_hash={{ .TokenHash }}&type=signup">click here to confirm your email</a>.</p>
<p style="color:#888;font-size:12px">If you did not sign up, you can ignore this email.</p>
```

**Reset password**: Subject: `Reset your Intellectual Peach password`
```html
<h2>Reset your password</h2>
<p>Your reset code is:</p>
<p style="font-size:28px;letter-spacing:6px;font-weight:bold">{{ .Token }}</p>
<p>Or <a href="{{ .SiteURL }}/?token_hash={{ .TokenHash }}&type=recovery">click here to choose a new password</a>.</p>
<p style="color:#888;font-size:12px">If you did not ask for this, you can ignore this email. Your password stays the same.</p>
```

## 3. Email sending limits  (the usual cause of errors on "Forgot password")
Supabase's built-in email service is meant for testing: it only sends **a few emails per hour for the whole project**,
and one address can only be emailed **once per minute**. When it runs out the app now says
"Too many emails have been requested just now" (or "please wait N seconds"). To remove the limit:

- **Project Settings > Authentication > SMTP Settings**: turn on **Custom SMTP** and enter a provider
  (Resend, Brevo, Postmark, SendGrid, Gmail app password...). Then raise
  **Authentication > Rate Limits** if you like.

If the app shows "The email could not be sent", the SMTP details are wrong or the sender address is not verified
with your provider.

## 4. A few switches worth checking
- **Authentication > Sign In / Providers > Email**: "Confirm email" is on (people confirm with the code),
  and "Email OTP Length" is **6**.
- **Authentication > Sign In / Providers**: "Allow new users to sign up" is on, or sign-up shows
  "New sign-ups are turned off".
- The `.env` file (or your host's environment variables) has `VITE_SUPABASE_URL` and
  `VITE_SUPABASE_PUBLISHABLE_KEY`. If they are missing, the sign-in page now says so instead of staying blank.
  On Vercel/Netlify, add them under the project's Environment Variables and redeploy.

## What the messages mean
| You see | Cause | Fix |
|---|---|---|
| Link opens a page that cannot be reached / wrong site | Site URL still `localhost:3000` | Step 1 |
| "This link has expired or was already used" | Links work once; email apps sometimes "pre-open" them | Request a new one and use the code instead |
| "Too many emails have been requested" / "please wait N seconds" | Email limit | Wait, or Step 3 |
| "The email could not be sent" | SMTP setup problem | Step 3 |
| "Email or password is not right" | Wrong password, or email not confirmed yet | Confirm email, or "Forgot password?" |
| The email has no code, only a link | Default template | Step 2 |
