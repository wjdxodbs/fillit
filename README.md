# Fillit

**하루에 한 칸씩 저절로 차는 정원.** 올해가 얼마나 지났는지, 목표까지 얼마나 남았는지를 풍경으로 보여주는 앱입니다.

아직 스토어에 출시하지 않아 바로 설치할 수는 없습니다. 개발 환경이 있다면 아래 [실행](#실행)을 참고하세요. 지금은 Android에서만 확인했습니다.

<table>
  <tr>
    <td><img src="assets/readme/home.png" width="240" alt="하루가 한 칸인 떠 있는 섬이 70.9% 채워진 홈 화면"></td>
    <td><img src="assets/readme/goals.png" width="240" alt="여행자가 언덕길을 따라 깃발로 걸어가는 목표 화면"></td>
    <td><img src="assets/readme/widget.png" width="240" alt="Android 홈 화면에 놓인 목표 위젯과 올해 위젯"></td>
  </tr>
  <tr>
    <td align="center">올해</td>
    <td align="center">목표</td>
    <td align="center">위젯</td>
  </tr>
</table>

## 기능

- **올해**: 하루가 한 칸인 떠 있는 섬. 달마다 다른 작물이 자랍니다.
- **목표**: 시작일과 목표일을 정하면 여행자가 깃발까지 걸어갑니다. 목표일 하루 전과 당일 오전 9시쯤 알려 줍니다.
- **Android 홈 화면 위젯**: 4x2와 4x1 두 가지입니다. 올해와 목표 중 하나를 골라 보여주고, 자정 무렵 새 날짜로 갱신됩니다.
- 라이트, 다크, 시스템 테마
- 계정 없이 쓰고, 목표는 폰에 저장합니다.

## 만든 방식

- 위젯에서는 Skia를 쓸 수 없습니다. 그래서 언덕, 여행자, 작물의 그림 코드를 하나로 두고, 앱에서는 Skia로, 위젯에서는 SVG로 그립니다.
- 홈의 섬은 매 프레임 다시 그리면 화면이 끊깁니다. 그래서 한 번만 그려 이미지로 만들고, 프레임마다 그 이미지를 옮겨 그립니다.
- 앱을 열지 않아도 위젯의 날짜가 바뀌도록, Expo config plugin으로 넣은 Kotlin receiver가 자정 무렵 갱신을 요청합니다.

Expo SDK 58, React Native 0.88, TypeScript, Skia, Zustand를 씁니다. 구조와 작업 규칙은 [CLAUDE.md](CLAUDE.md)에 있습니다.

## 실행

Node.js 22(22.13 이상), 24(24.3 이상), 26 이상 중 하나가 필요합니다.

```bash
npm install

# Expo Go로 실행. 위젯은 쓸 수 없음
npm start

# 네이티브 빌드. 위젯까지 확인할 때
npm run android
```

Expo Go는 SDK 58용이어야 합니다. [expo.dev/go](https://expo.dev/go)에서 SDK 58을 골라 Android 폰이나 에뮬레이터에 설치합니다.

`npm run android`에는 JDK 17과 Android SDK 37, 연결한 폰이나 에뮬레이터가 필요합니다. `ANDROID_HOME` 환경 변수에는 Android SDK 폴더를 지정합니다. Windows에서는 폴더 경로가 길면 빌드가 실패할 수 있으니 `C:\dev\fillit`처럼 짧은 경로에 두세요.

`plugins/`나 `app.config.js`의 네이티브 설정을 바꿨다면 아래 명령으로 `android/` 폴더를 다시 만드세요. 폴더를 지우고 새로 만들므로 그 안에서 직접 고친 내용은 사라집니다.

```bash
npx expo prebuild --platform android --clean
```

## 배포용 빌드

EAS 프로젝트 권한이 있는 Expo 계정이 필요합니다.

```bash
npm install -g eas-cli
eas login

# 직접 설치할 APK
npm run build:apk

# Play 스토어용 AAB
eas build --platform android --profile production
```

## 라이선스

코드와 그림을 내려받아 직접 실행해 보는 것은 괜찮습니다. 그 밖의 사용과 배포에는 허락이 필요합니다. Jua 글꼴은 [SIL Open Font License 1.1](assets/fonts/Jua-OFL.txt)을 따릅니다.
