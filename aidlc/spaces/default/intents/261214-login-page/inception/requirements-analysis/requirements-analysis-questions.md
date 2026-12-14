# Requirements Analysis Questions: Login Page Interface

Initial description: "add login page interface"

Context from the code scan: Throughline is a static-export Next.js app with no server, no accounts and no sign-in today. All data lives in the browser's `localStorage`. Because there is no server, a login page built only inside this app can hide the screen but cannot truly stop someone from reaching the data or the site. Real access control would need a hosted service (Supabase/Firebase) or protection in front of the site (Cloudflare Access), as the README notes.

## Q1. [Product owner] What should signing in actually do?

The answer decides whether this is a screen only or a working login, and how much has to be built.

A. Interface only: build the login screen (layout, fields, validation, error states) with sign-in wired to a placeholder, ready to connect to a real service later
B. Local gate: a simple passcode or password checked in the browser that hides the app until entered (convenience only, not real security)
C. Real accounts: connect to a hosted auth service (for example Supabase or Firebase) so users have real accounts and sign-in
D. Site-level protection: keep the app as is and protect the whole site with Cloudflare Access; the in-app page is only a branded entry screen
X. Other (please specify)

[Answer]: A

## Q2. [Designer] Where should the login page appear in the app?

The app is one page today, with Today/Plan/Progress switched by the `#` part of the URL.

A. A separate `/login` page (its own URL)
B. A full-screen screen shown before the app whenever the user is not signed in, at the same URL
C. A new hash view like the others (`#login`)
X. Other (please specify)

[Answer]: A

## Q3. [Product owner] Which ways of signing in should the screen offer?

A. Email and password
B. Email magic link (enter email, get a sign-in link)
C. Email and password, plus a "Continue with Google" button
D. Passcode only (one field, no email)
X. Other (please specify)

[Answer]: A

## Q4. [Product owner] Which extras should the login screen include? (select all that apply)

A. "Forgot password?" link
B. "Create account" / sign-up link
C. "Remember me" checkbox
D. Show/hide password toggle
E. None of these
X. Other (please specify)

[Answer]: D
