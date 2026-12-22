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

The original ZIP retains the Worker source, local scripts, backups and unused media. Keep those files outside this public deployment.
