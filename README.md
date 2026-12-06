# الجزيرة / Island: a 2D civilization game

لعبة حضارة ثنائية الأبعاد بالعربي المصري: بتجمع موارد من الجزيرة وتصنع أدوات من الحجر للإلكترونيات. الإصدار 3.22.
A 2D civilization game in Egyptian Arabic. Gather resources and build tools from the stone age to electronics. Version 3.22.

## التشغيل / Run

المطلوب: Node.js 18 أو أحدث. / Needs Node.js 18 or newer.

```bash
npm ci            # تثبيت الحزم / install packages
npm run dev       # سيرفر التطوير / dev server (http://localhost:5173)
npm run build     # نسخة الويب في dist/ / web build in dist/
npm run preview   # تجربة نسخة الويب / preview the web build
```

لتفعيل أدوات الاختبار افتح الرابط مع `#dev`. / Open the page with `#dev` for the test hooks.
اللعبة أفقية: لف الموبايل. / The game is landscape: rotate the phone.

## بناء الـ APK / Build the Android APK

مطلوب: JDK 17، وAndroid SDK فيه build-tools 34.0.0 وplatforms/android-34، وملف keystore بتاعك (مش موجود في الريبو ولازم تعمله بنفسك).
Needs: JDK 17, Android SDK with build-tools 34.0.0 and platforms/android-34, and your own keystore (not in the repo, create it yourself).

```bash
npm ci
npm run build:apk          # ينتج dist-apk/app.js و app.css / outputs dist-apk/app.js and app.css

# اعمل keystore مرة واحدة / create a keystore once:
keytool -genkeypair -v -keystore my.keystore -alias island -keyalg RSA -keysize 2048 -validity 10000

export ANDROID_SDK=/path/to/sdk JDK=/path/to/jdk-17 KEYSTORE=$PWD/my.keystore KS_ALIAS=island KS_PASS=your-password
VERSION_CODE=39 VERSION_NAME=3.22 ./android/build-apk.sh
```

الناتج: `island.apk` في جذر المشروع. غيّر `VERSION_CODE` و`VERSION_NAME` (وكمان `android/AndroidManifest.xml`) مع كل إصدار جديد.
Output: `island.apk` in the project root. Bump `VERSION_CODE` and `VERSION_NAME` (and `android/AndroidManifest.xml`) for each release.
Package name: `com.bahaa.island`.

## الهيكل / Layout

- `src/`: كود اللعبة (React + TypeScript + canvas). `App.tsx` الأساسي، `levels.ts` و`levels2.ts` المستويات، `game/` البيانات، `minigames/` الألعاب الصغيرة، `sheets/` الشاشات.
- `src/instinct-files.tsx`: مكتبة أزرار صغيرة بدل `@instinct/files` (الـ alias في ملفات vite).
- `android/`: غلاف الأندرويد (Java + manifest + أيقونات) وسكربت البناء.
- `tools/`: سكربت مساعد واحد.

## ملاحظات / Notes

- التقدم بيتحفظ في localStorage لو المتصفح بيسمح، ولو لأ اللعبة بتشتغل من غير حفظ.
- Progress saves to localStorage when available; otherwise the game runs without saving.
- ملفات `src/photos` و`src/game/*art*` رسومات اللعبة.
