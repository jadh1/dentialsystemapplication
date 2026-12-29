# Dentisflow Mobile

Patient-first Expo and React Native client for Android and iOS. Development build 0.1.0.

[Project](https://github.com/users/jadh1/projects/3) · [100-ticket review](BACKLOG.md) · [Source and API audit](AUDIT.md) · [System](https://github.com/jadh1/dentalsystem)

## My Teeth

<img src="docs/adult.png" width="30%" alt="Adult upper arch with selected first molar"> <img src="docs/child.png" width="30%" alt="Arabic child profile with primary molars"> <img src="docs/french.png" width="30%" alt="French dark mode dental record">

These captures come from the web export at 390 × 844. Choose **Explore My Teeth**, tap a tooth or its numbered button and switch arches. In Settings select the child profile to switch dentition, or change language and theme. The display uses illustrated overhead crowns and enlarged side views. It is a 2D guide with fictional appointments and procedures. The highlighted surface is approximate. The guide is not a patient scan.

## Development

Use Node 22 or 24 and npm. From a clean checkout run:

```sh
npm ci
npm run check
npm test
npm run web
```

For Android use an Android SDK and emulator or connected test phone with `npm run android`. For iOS use macOS, Xcode and a simulator with `npm run ios`. The identifiers com.dentisflow.mobile are provisional. Local native generation produces ignored directories. Signing is unconfigured.

For a synthetic staging environment only, set EXPO_PUBLIC_API_ORIGIN and EXPO_PUBLIC_WEB_ORIGIN to trusted HTTPS origins without paths in .env.local before bundling. The first hosts /api/v1 and the second hosts /p. Both values are public. Never include credentials or private keys. With no configuration the sample experience works and network actions fail closed.

**Open a clinic link** accepts a pasted check-in URL or treatment estimate URL. Confirm arrival only at the clinic. **Dentisflow sign-in** uses existing account authentication and displays minimum account context. No real charts or family information are fetched. It remains separate from the sample experience.

## Reproduce checks

```sh
npx expo export --platform all --max-workers 2
python -m pip install playwright==1.56.0
python -m playwright install chromium
python -m http.server 8079 -d dist --bind 127.0.0.1
```

Run `python tests/viewport.py` in another terminal. Set CAPTURES to an existing output directory for screenshots. The tests exercise English, Arabic, French, two themes and responsive layouts at 320 × 640, 390 × 844 and 430 × 932. Local clean install, type checking, 27 Jest cases and all three exports passed. A bundle export does not install or run an app on a phone.

Expo keeps one typed UI, SVG renderer, safe-area handling and native capture controls for both platforms. Flutter would need a Dart port and separate native apps would require two UI implementations. The selection follows the approved direction. Runtime comparisons remain pending. Measure cold launch, repeated tooth selection, profile switching, memory and screen reader behavior on matched release devices before accepting DAPP-002 or 098.


## Product and engineering overview

Dentisflow Mobile is a patient-facing dental application project built with Expo, React Native and TypeScript for Android and iOS. Its illustrated dental guide, multilingual interface and clinic-link workflows demonstrate mobile healthcare UX and integration with the Dentisflow system.

### Development status

This is a development build, not a released clinical application. Sample data is fictional; native-device performance and accessibility acceptance remain pending as described above. The illustrated guide is not a diagnostic tool.

