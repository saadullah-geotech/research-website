# GeoMASS website

A plain website: no build step, no database, no fees. GitHub Pages serves the files as they are.

## Put it online

1. On GitHub, signed in as `saadullah-geotech`, create a new **public** repository named `research-website`.
2. Unzip the package. On the repository page choose **Add file > Upload files** and drag in everything *inside* this website folder, including the `assets` folder. `index.html` must sit at the top level. Click **Commit changes**.
3. Open **Settings > Pages**. Under *Build and deployment* choose **Deploy from a branch**, branch `main`, folder `/ (root)`, then **Save**.
4. After a minute or two the site is at `https://saadullah-geotech.github.io/research-website/`. Check it before moving the domain.

## Connect saadullah.us

Do these in order. GitHub asks for the domain to be added on its side first.

1. GitHub: **Settings > Pages > Custom domain**, type `saadullah.us`, **Save**. GitHub may add a file named `CNAME`; keep it.
2. GoDaddy: **My Products > saadullah.us > DNS**. Delete the old `A` record named `@`, the old `www` record, and any domain forwarding. Leave `MX`, `TXT` and `NS` records alone.
3. GoDaddy: add these records.

| Type | Name | Value |
|---|---|---|
| A | @ | 185.199.108.153 |
| A | @ | 185.199.109.153 |
| A | @ | 185.199.110.153 |
| A | @ | 185.199.111.153 |
| CNAME | www | saadullah-geotech.github.io |

4. Wait. DNS changes can take up to 24 hours. When GitHub shows the DNS check as successful, tick **Enforce HTTPS**.

Keep the assessment form in its own repository. Its address does not change.

## Edit the website

Open `edit.html` on your website, for example `https://saadullah.us/edit.html`, and bookmark it. It is not linked from the site.

* Click any text or photo in the preview to edit it, or open a section on the left.
* **Publish** puts the changes on the website in about two minutes.
* **Earlier versions** brings back any version you published before.
* Unpublished changes are kept in your browser until you publish or discard them.

Anyone can open the editor page, but only someone with your access token can publish.

### Connect the editor once

1. Open https://github.com/settings/personal-access-tokens/new and sign in.
2. Name the token, for example "Website editor", and choose an expiry date. You will need a new token after that date.
3. Repository access: **Only select repositories**, then `research-website`.
4. Permissions: **Contents**, set to **Read and write**.
5. Generate the token, copy it, and paste it in the editor under **Connect to GitHub**.

Treat the token like a password. Do not email it or put it in a file. If it leaks, delete it on the same GitHub page.

### Without a token

In the editor choose **Connect to GitHub > Download files instead**, then upload the files to the repository on github.com. You can also edit `content.js` by hand there.

## Files

| File | What it does |
|---|---|
| `content.js` | All text, papers, people, news and colors |
| `edit.html`, `assets/editor.js` | The editor |
| `assets/theme.js` | Applies the colors and font |
| `*.html` | One file per page |
| `assets/soil-models.js` | Equations and solver for the seven soil models |
| `assets/tools.js` | Tools page: triaxial simulator and Mohr circle |
| `assets/plot.js` | Charts |
| `assets/site.css`, `site.js`, `home.js` | Look, header and footer, home page |
| `assets/ground.js` | Home page drawing and the transitional soils sketch |

Fonts (Source Sans 3, Archivo, STIX Two Text) are included under the SIL Open Font License.
