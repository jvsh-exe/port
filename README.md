# Jxsh portfolio for Vercel

Extract this ZIP and use the folder containing `vercel.json` and `package.json` as the project root. When using Git, commit the extracted files and folders together. Keep the directory names and capitalisation unchanged.

## Vercel settings

| Setting | Value |
| --- | --- |
| Root Directory | Repository root if these files are at the top level |
| Framework Preset | Other |
| Build Command | `npm run build` |
| Output Directory | `dist` |
| Install Command | Leave empty |

The included Vercel configuration sets the build options. The project uses only Node.js built-ins. No additional environment variables are needed for this frontend.

## Editing and testing

- Edit the page in `web/index.html`, styles in `web/styles.css` and interactions in `web/portfolio.js`. Keep public images, video, fonts and the résumé in `web/assets/`.
- Run `npm test` to build and check the scripts, local file references and page anchors. Run `npm run build` to regenerate the output. Edit the source in `web/` because the build replaces `dist/`.
- The portfolio uses the existing inbox and review service at `https://jxsh-portfolio.boxylynx16.chatgpt.site`. Keep that service running. Sign in to the original site to manage the inbox. This deployment does not host the private dashboard or its database.
- Discord activity uses the existing Lanyard integration. The local Windows Roblox helper stays on the PC. The public website does not read local game files.

## Asset folders

All asset paths below are relative to `web/assets/`. Use lowercase filenames with hyphens. Check the spelling, capitalisation and file extension in both HTML and CSS when moving a file.

| Folder | Contents |
| --- | --- |
| `branding/` | Local favicon, background and optional banners |
| `experience/communities/` | Arifity and Coave Systems |
| `experience/roleplay/` | Byron Bay, Clearwater, Coral Coast, Down Under, Fort Worth and Newcastle |
| `experience/customs/` | Rose and Velocity |
| `experience/corporate/`, `experience/volunteering/` | Space for additional logos |
| `projects/thumbnails/` | Project covers and video posters |
| `projects/videos/` | Techura promo, Flare teaser and extended Flare fallback |
| `documents/resume/` | Downloadable `jxsh-resume.pdf` |
| `fonts/` | Inter, Great Vibes and their licences |
| `education/`, `personal/`, `icons/` | Optional artwork and icons |

The build copies everything in `web/assets/` to the public site. Keep private files and backups outside this directory. Empty categories in the ZIP can be recreated as needed after a Git checkout.

When updating an existing checkout, keep its `.git` directory. Replace the old `web/` directory as a unit so obsolete files are not copied into the build.
