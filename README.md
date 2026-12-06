# SCARE CROW

A mobile-first, voice-guided phone-help prototype by **Dr. Bhavana Arthur** (GPM, Chhattisgarh, India).

## Current prototype
- Large, touch-friendly help buttons
- Hindi and English interface labels, plus regional language choices
- Browser speech input/output where the device browser supports it
- Safety guidance for storage, battery, permissions, Wi-Fi, suspicious messages and phone performance
- Honest capability notice: this website does not perform a full Android malware scan or remove files/apps

## Publish with Cloudflare Pages
This repository is a static website; it does not need a build command.

1. In Cloudflare Dashboard, open **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
2. Select the GitHub repository `bhavanaarthur22-commits/Scare-Crow-` and branch `main`.
3. Choose **None** (or no framework preset).
4. Leave the build command empty.
5. Set the build output directory to `/` (repository root; if the UI rejects this, use `.`).
6. Deploy. Cloudflare will provide the public `*.pages.dev` address.

Cloudflare account authorization and the final Deploy action must be completed by the account owner in the Cloudflare dashboard. Do not change the separate SAKHI AI GPM Worker or repository.

## Important limitations
A normal website cannot inspect every Android app, scan all private files, read full battery health, or silently remove malware. For genuine device security checks, use Android system settings and Google Play Protect. Do not display fabricated scan results or delete user files without explicit confirmation.

`hne-IN`, Bhojpuri and some regional speech recognition may fall back to Hindi depending on the browser/device's available speech services.
