<img src="app/src/main/assets/daybook/logo.png" width="96" alt="Daybook logo">

# Daybook

A private, offline diary for Android: journal, mood, water, habits, expenses, books, shows, a bucket list and letters to your future self.

**[⬇ Download the latest APK](../../releases/latest/download/Daybook.apk)** · [All releases](../../releases) · [Release notes](RELEASE_NOTES.md)

| Today | Calendar | Journal | Insights | Books |
| --- | --- | --- | --- | --- |
| ![Today](app/src/main/assets/daybook/about/today.webp) | ![Calendar](app/src/main/assets/daybook/about/calendar.webp) | ![Journal](app/src/main/assets/daybook/about/journal.webp) | ![Insights](app/src/main/assets/daybook/about/insights.webp) | ![Books](app/src/main/assets/daybook/about/books.webp) |

## Features

- Journal with pages, formatting, photos and videos
- Mood check-ins four times a day, and a daily picture and quote
- Water tracking with your own bottle count, bottle size and minimum
- Custom habits, expense log and insights
- Books and entertainment with search, filters and sorting
- Bucket list and sealed letters to your future self
- Themes (currently `cipla-cat`)

## Install

1. Download the APK on your Android phone (Android 8.0 or newer).
2. Open it and allow installation from your browser when Android asks.
3. To update, install the new APK over the old one. **Do not uninstall first:** uninstalling deletes your diary.

## Privacy and security

- The app requests no permissions and has no internet access. There are no accounts, ads or analytics.
- Your diary is kept in the app’s private storage, which other apps cannot read on a normal, unrooted phone. Android’s cloud backup is turned off.
- The app has no lock of its own and does not encrypt data itself. It relies on your phone’s screen lock and storage encryption.
- **Exported backups are not encrypted.** Anyone who gets the ZIP file can read it.
- A sealed letter is hidden by the app until its date. It is not encrypted.

## Known limitations

- **A backup cannot yet move your whole diary to a new phone.** Restore only brings back today’s entry and habits.
- Backups leave out the text and media of letters that are still sealed.
- Dates use Indian Standard Time and money is shown in ₹.

## Build from source

The app is a small Java Android shell around an HTML, CSS and JavaScript interface. It does not use Gradle or Flutter.

```
app/src/main/
  AndroidManifest.xml   app id and version
  java/                 Android shell: storage, file picker, backup
  res/                  icons and splash screen
  assets/daybook/       the interface and on-device data logic
scripts/build.sh        build and sign
docs/                   developer notes
```

Create your own signing key once, and keep it **outside** this folder:

```sh
keytool -genkeypair -keystore ~/keys/daybook.keystore -alias daybook -keyalg RSA -keysize 2048 -validity 10000
KEYSTORE=~/keys/daybook.keystore KEYPASS=yourpassword sh scripts/build.sh
```

The script lists the tools it needs. An APK signed with your own key cannot update an installed official one.

## License

[MIT](LICENSE) © 2026 Kunal Dahal. See [third-party notices](THIRD_PARTY_NOTICES.md).
