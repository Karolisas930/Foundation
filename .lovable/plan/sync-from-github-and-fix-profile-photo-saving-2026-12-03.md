# Sync from GitHub and fix profile photo saving

Your uploaded file mostly covers work that is already on GitHub: the Cloudflare upload fixes, the homeowner sign-up fixes, private contractor documents, and the database setup steps. The one task it lists as still open is **saving profile photos**. That's what this plan fixes.

## Step 1: Get the latest version from GitHub
- This project copy is behind GitHub. It doesn't have the Cloudflare upload code or the commits 431bb26 and 5486178.
- Bring every newer GitHub file into this project first, so none of your work there is overwritten.

## Step 2: Make profile photos save permanently
- **Edit profile:** a chosen photo or banner uploads to Cloudflare through the app's existing media upload. Saving the profile then stores the photo address on your profile and account.
- **Contractor sign-up:** the photo picked during registration uploads the same way once the email is confirmed. Before confirmation it is kept on the device so it isn't lost.
- **Everywhere at once:** the top-bar picture, side menu and public profile show the new photo right away and keep it after a refresh or on another device.
- If an upload fails, you see a clear error and your other changes still save.

## Step 3: Check and push
- Run the code checks and test the photo flow as far as this copy allows. It isn't connected to your database or Cloudflare.
- Push the changes to GitHub (Karolis Kiupelis/Foundation, main) on top of the latest version, without overwriting anything.

## Not included
- The test switch that lets unverified contractors contact homeowners. Your notes say to turn it off before launch, so tell me if you want that done too.
- Running the database setup in Supabase. You still do that yourself in the SQL Editor.

## Technical details
- Pull: compare the GitHub tree with the local files three ways, then write the files that are newer on GitHub.
- Use the R2 upload endpoint that is already on GitHub. Save `avatar_url` (and the banner, if a column for it exists) in the profile save, and set `avatar_url` in the user's account details.
- Onboarding: keep `avatarDataUrl` on the device until the email is confirmed, then upload it and save the address during the confirmation step.
