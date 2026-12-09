# SCARE CROW / बिजूका

A mobile-first phone-help website by **Dr. Bhavana Arthur** (GPM, Chhattisgarh, India).

## Current prototype
- English and Hindi interface text and guidance.
- Chhattisgarhi (hne-IN) interface labels and initial help messages.
- Language-specific speech synthesis where the user's browser/device has a matching voice.
- If a dedicated Chhattisgarhi voice is unavailable, the app may use an installed Hindi voice to read Chhattisgarhi text and explicitly labels this fallback in the status message.
- Speech recognition follows the selected supported language when the browser supports it. Otherwise, users can type their question.
- Topic guidance for security, storage, battery, performance, app permissions, Wi-Fi, scams and safe cleanup.
- Honest capability notice: this website does not perform a full Android malware scan, read battery health, or delete files/apps.

## Language availability
Hindi, English and Chhattisgarhi have initial localized interface and help content in this prototype. Other listed languages are marked as coming soon and are not represented as fully translated or voice-enabled. Regional speech availability depends on the browser and installed device voices; support must be tested on real devices.

## Cloudflare Pages deployment
This is a static website and does not require a build command.

1. In Cloudflare Dashboard, open Workers & Pages and select the existing scare-crow Pages project.
2. Keep its connected GitHub repository and production branch settings unchanged.
3. Merge the reviewed changes from fix/regional-language-voice into the production branch to trigger the connected deployment.
4. Confirm the new deployment is successful and test the published site on Android.

Do not change the separate SAKHI AI GPM project, Worker, or repository.

## Important limitations
A normal website cannot inspect every Android app, scan all private files, read full battery health, or silently remove malware. For genuine device security checks, use Android system settings and Google Play Protect. Do not display fabricated scan results or delete user files without explicit confirmation.
