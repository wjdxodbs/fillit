# Fillit

**하루 한 칸 채우는 정원.** 올해가 얼마나 지났는지, 목표까지 얼마나 남았는지를 풍경으로 보여주는 앱입니다.

아직 스토어에 출시하지 않았습니다. 써 보려면 아래 [실행](#실행)을 참고하세요.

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
- **Android 홈 화면 위젯**: 올해나 목표를 골라 놓을 수 있고, 자정 무렵 새 날짜로 갱신됩니다.
- 라이트, 다크, 시스템 테마
- 계정 없이 쓰고, 목표는 폰에 저장합니다.

## 만든 방식

- 언덕, 여행자, 작물은 같은 그림 코드로 앱에서는 Skia, 위젯에서는 SVG로 그립니다.
- 홈의 섬은 미리 이미지로 만들어 두고, 애니메이션 프레임마다 그 이미지를 옮깁니다.
- 자정 위젯 갱신은 Expo config plugin으로 넣은 Kotlin receiver가 맡습니다.

Expo SDK 54, React Native 0.81, TypeScript, Skia, Zustand를 씁니다. 구조와 작업 규칙은 [CLAUDE.md](CLAUDE.md)에 있습니다.

## 실행

Node.js 20.19.4 이상이 필요합니다.

```bash
npm install
npm start          # Expo Go로 실행. 위젯은 쓸 수 없음
npm run android    # 네이티브 빌드. 위젯까지 확인할 때
```

Expo Go는 SDK 54용이어야 하고, [expo.dev/go](https://expo.dev/go)에서 받을 수 있습니다.

`npm run android`에는 JDK 17과 Android SDK 36이 필요합니다. Windows에서는 폴더 경로가 길면 빌드가 실패할 수 있습니다.

`plugins/`나 `app.config.js`의 네이티브 설정을 바꿨다면 `android/` 폴더를 다시 만듭니다. 폴더를 지우고 새로 만들므로 직접 고친 내용은 사라집니다.

```bash
npx expo prebuild --platform android --clean
```

## 배포용 빌드

EAS 프로젝트 권한이 있는 Expo 계정이 필요합니다.

```bash
npm install -g eas-cli
eas login
npm run build:apk                                   # 직접 설치할 APK
eas build --platform android --profile production   # Play 스토어용 AAB
```

## 라이선스

코드와 그림은 허락 없이 사용할 수 없습니다. Jua 글꼴은 [SIL Open Font License 1.1](assets/fonts/Jua-OFL.txt)을 따릅니다.
