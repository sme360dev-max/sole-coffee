# CMS (ready, not connected)

`cms/schemas/index.ts` holds Sanity v3 schemas that match `src/data/*.json` field for field
(`siteSettings`, `business`, `menuSection`, `menuItem` with image and demo flag, `heroRotation`).
Sanity is **not** installed and no project exists; this folder is not part of the build.

To connect it later:

1. Create a Sanity project (`npm create sanity@latest`), dataset `production`.
2. Copy `cms/schemas/index.ts` into the studio's `schemaTypes` and deploy the studio (`npx sanity deploy`).
3. Enter the content (or import `src/data/*.json` with a small script); untick "Placeholder" on each value as the real one goes in.
4. Swap the source in `lib/content.ts`: fetch the same shapes with GROQ **at build time** and pass them through the existing zod schemas. Components do not change, and there is still no server.
5. Add a deploy hook on the host and call it from a Sanity webhook on publish, so a publish rebuilds the static site.

`npm run check:content` stays the pre-launch gate either way.
