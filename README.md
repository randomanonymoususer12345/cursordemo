# Nimbus Hop

Nimbus Hop is a small browser platformer. You play a bird hopping across illustrated sky islands, collecting seeds, flapping, and gliding from cloud to cloud. The game is keyboard-only and aimed at players ages 10 to 60.

There is no backend. The site is static HTML, CSS, and JavaScript.

## Controls

| Action | Keys |
| --- | --- |
| Move | Arrow keys or A / D |
| Jump | Space, W, or Up |
| Air flap | Tap jump once more while airborne |
| Glide | Hold jump while falling |
| Restart | R |
| Pause | Esc or P |

On the title screen, choose **Start flight** to begin. Use the **Sound on** button in the HUD to toggle audio.

## Run locally

From the project folder:

```bash
npx --yes serve .
```

Open the URL that `serve` prints (usually `http://localhost:3000`). A local server is needed because the game loads JavaScript as ES modules.

## Host later

Nimbus Hop is a static site. After the files are in a repository, you can publish them as-is.

**GitHub Pages**

1. Push the project to a GitHub repository.
2. In the repository settings, open **Pages**.
3. Set the source to the branch that contains `index.html` (often `main`) and the root folder.
4. Save, then open the Pages URL GitHub provides.

**Netlify**

1. Sign in to [Netlify](https://www.netlify.com/).
2. Create a new site from the Git repository, or drag the project folder onto Netlify Drop.
3. Leave the build command empty and set the publish directory to the project root (the folder that contains `index.html`).
4. Deploy. Netlify will serve the static files.

No server code, database, or environment variables are required.
