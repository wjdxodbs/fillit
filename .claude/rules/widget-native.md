---
paths:
  - "src/widgets/**"
  - "plugins/**"
  - "app.config.js"
  - "/index.ts"
  - "src/AppContent.tsx"
  - "src/navigation/GroundTabBar.tsx"
  - "src/navigation/RootTabNavigator.tsx"
---

# Android 위젯과 네이티브 설정

네이티브 설정을 바꾼 뒤의 prebuild는 [CLAUDE.md](../../CLAUDE.md)의 "명령"을 따른다.

## 위젯 그림

- [FillitGrassWidget.tsx](../../src/widgets/FillitGrassWidget.tsx): `YearWidget`(하루가 한 칸인 밭)과 `GoalWidget`(여행자가 있는 언덕). SVG 그림 하나 위에 `TextWidget` 글자를 얹고, 누르기와 스크린 리더 문장은 그림이 받는다.
- [widgetPictures.ts](../../src/widgets/widgetPictures.ts): 위젯 크기에 맞는 배치와 SVG 그림. 앱의 그림 코드를 `svgBrush.ts`로 그대로 쓴다([drawing.md](drawing.md)).
- [widgetDataHelpers.ts](../../src/widgets/widgetDataHelpers.ts): `findWidgetGoal`, 그리고 위젯과 위젯 설정 화면에 쓰는 글자.
- 낮은 위젯은 배치가 단순해진다.
  - 올해: 달 숫자를 뺀다.
  - 목표: 여행자가 걷는 길만 남는다. 한 줄이 아주 낮으면 그림을 줄여, 글자 크기 설정이 커도 식물과 깃발이 글자 아래에 있게 한다.
- 글자 크기는 `FillitGrassWidget.tsx`에 있다. 바꾸면 `widgetPictures.ts`의 글자 자리(`GOAL_TEXT_HEIGHT`, `LOW_TEXT_BOTTOM`, `MONTH_LABEL_HEIGHT`, `soilTop`)도 맞춘다. 제목과 설명만 폰의 글자 크기 설정을 `MAX_FONT_SCALE`까지 따르고, 나머지 글자는 고정이다.
- 올해 위젯의 눈과 꽃잎은 글자 사이의 빈 하늘에만 날린다. 글자 크기나 문구를 바꾸면 `getYearSkyGap`의 폭도 맞춘다. 아니면 숫자에 겹쳐 98.3이 98:3처럼 보인다.
- 글꼴은 앱과 같은 역할로 나누되, 위젯 글자에는 글꼴 파일 이름 `Jua-Regular`를 쓴다. `react-native-android-widget` 플러그인이 이 파일을 네이티브 앱에 복사한다.
- 위젯은 앱의 테마가 아니라 폰의 다크 설정을 따른다. 라이트와 다크 그림을 함께 넘기면 Android가 폰의 설정에 맞는 것을 보여주기 때문이다.

## 위젯 크기와 이름 (`app.config.js`)

- `minWidth`: 홈 화면의 칸을 모두 합친 너비보다 넓으면 위젯이 런처의 위젯 선택 목록에 나오지 않는다.
- 위젯은 4x2(`FillitGrass`)와 4x1(`FillitGrassLow`) 두 개이고, 크기를 바꿀 수 없다(`resizeMode: "none"`). 갤럭시(One UI)에서는 `maxResizeHeight`를 정해도 세 줄까지 늘어났고, 세 줄이면 빈 흙이나 하늘만 늘어난다.
- 두 위젯은 그리는 코드가 같다. 배치는 이름이 아니라 높이로 고른다.
- 위젯 이름(`name`)은 `app.config.js`, `widget-task-handler.tsx`, `MidnightWidgetUpdateReceiver.kt`에 있다. 하나라도 빠지면 그 위젯은 그려지지 않거나 자정에 바뀌지 않는다. 이름을 바꾸면 이미 놓인 위젯이 홈 화면에서 사라진다.
- `minHeight`: 4x1은 가로 홈 화면의 한 줄(약 63dp)보다 낮아야 한 줄로 놓인다. 4x2의 80dp는 가로 홈 화면의 줄 높이로 재도 두 줄이 되는 값이다. 세 줄이 될 만큼 높이면 런처가 `targetCellHeight`를 버리고 세 줄로 놓을 수 있고, 더 낮추면 칸 수를 읽지 않는 Android 11 이하에서 한 줄로 놓일 수 있다.
- 위젯 선택 목록의 그림은 `assets/widget-preview.png`와 `assets/widget-preview-low.png`(`previewImage`)다. 글자까지 든 그림 파일이므로 위젯의 모습을 바꾸면 새로 만든다.
- 이미 있는 `android/` 폴더에서는 `prebuild --clean`을 해야 선택 목록에 보이는 이름(`label`)이 바뀌고, 없앤 위젯이 빠진다. 라이브러리의 플러그인은 `name`이 같은 receiver가 있으면 건너뛰고, 없앤 위젯의 receiver는 지우지 않는다.

## 위젯을 다시 그리는 때

- [widget-task-handler.tsx](../../src/widgets/widget-task-handler.tsx)의 `renderFillitWidget(info, goals)`는 `{ light, dark }`를 돌려준다.
- `updateFillitWidgets()`는 날짜, 글자 크기 설정, 목표 중 하나가 바뀌었으면 놓인 위젯을 모두 다시 그린다. `AppContent`가 앱을 떠날 때 부른다. 켤 때나 쓰는 동안 그리면 화면이 늦어진다. 앱을 켜고 처음 떠날 때는 바뀐 것이 없어도 그린다.
- `widgetTaskHandler`에서는 넘겨받은 크기와 `renderWidget`을 쓰지 말고 `requestWidgetUpdateById`로 그린다. 넘겨받은 크기는 일이 접수된 때의 것이라, 그사이 크기가 바뀌면 그림이 틀보다 좁아진다.
- 위젯마다 `widget_config_<id>`에 무엇을 보여줄지 저장한다([widget-config.ts](../../src/widgets/widget-config.ts)). 목표는 id만 저장하고, 제목과 날짜는 늘 `saved_dates`에서 읽는다. 목표가 지워진 위젯은 올해를 보여준다. 저장된 목표가 깨졌을 때도 같다(`readWidgetGoals`). 잠깐 읽지 못했을 때는 그리지 않아 이전 그림이 남는다.

## 위젯 설정 화면

올해나 목표를 고르는 [WidgetConfigurationScreen.tsx](../../src/widgets/WidgetConfigurationScreen.tsx)다. 놓인 위젯을 다시 설정할 때도 열린다. 동작은 `useWidgetConfiguration.ts`, 그림은 `setupPictures.ts`에 있고, `AppInfoSheet`도 이 그림의 땅을 쓴다.

- `App` 밖의 별도 activity에서 돈다. `SafeAreaProvider`와 `useJuaFont`를 따로 두어야 하고, React Navigation의 훅을 쓰면 앱이 강제 종료된다.
- 뒤로 가기를 직접 처리한다. 아니면 뒤에 켜져 있는 앱이 받는다.
- 위젯은 `requestWidgetUpdateById`로 그린다. 화면이 받는 `renderWidget` prop은 화면이 열린 때의 크기를 쓰므로 쓰지 않는다.

## 위젯 누르기와 딥링크

- `react-native-android-widget`은 0.24에 둔다. 0.25.0부터 0.26.1까지는 위젯을 그린 뒤 크기 정보가 바뀌면 다시 그릴 때까지 누름을 무시한다. 내비게이션 방식만 바꿔도 그렇게 된다. 올리면 3버튼과 제스처를 바꾼 뒤 위젯이 눌리는지 확인한다.
- `clickAction="OPEN_URI"`로 `fillit://` 주소를 연다. 목표 위젯은 목표 목록을 연다.
- `linking` 설정에서 `Dates`의 `alias`인 `DateDetail`을 지우지 말 것. 상세 화면을 없애기 전에 그려진 위젯이 이 주소를 연다.

## 네이티브 플러그인

[withFillitNative.js](../../plugins/withFillitNative.js)가 prebuild 때 하는 일:

- 자정 receiver를 등록하고, `MainApplication.onCreate`와 위젯 클래스의 `onEnabled`(위젯을 처음 놓을 때)에 `scheduleNextMidnight()`를 넣는다. Kotlin 파일은 Android 패키지 경로에 복사한다.
- `MainActivity`에 `onNewIntent`를 넣는다. 없으면 Android가 뒤에서 종료한 앱을 목표 위젯으로 열 때 목표 목록이 아니라 홈이 열린다.
- 글자 크기나 창 크기가 바뀌어도 화면을 유지한다(`configChanges`).
  - 글자 크기를 바꾸면 React Native가 옛 크기로 글자를 재서 앱을 다시 켤 때까지 글자가 잘린다. 이 설정은 잘리는 범위를 다시 그린 글자로 줄일 뿐이다.
  - 화면 밀도(density)는 일부러 뺐다. Skia가 앱을 다시 켤 때까지 옛 밀도를 쓴다.
- 위젯 설정 화면을 세로로 고정한다. 태블릿과 펼친 폴더블에서도 모든 화면이 세로로 남게 한다(`KEEP_PORTRAIT`). targetSdk를 37로 올리면 듣지 않으므로 그때 큰 화면의 배치를 정한다.
- 앱이 그려지기 전의 배경색과 확인 창의 버튼 색을 정한다.
- `gradle.properties`에 빌드 설정을 적는다(`GRADLE_PROPERTIES`). `cmakeObjectPathMax`를 빼면 Windows에서 경로가 길어 C++ 빌드가 멈춘다. 출시용 빌드에서는 R8이 쓰지 않는 코드와 리소스를 뺀다. `strictFullModeForKeepRules`를 빼면 앱이 켜지자마자 종료된다. 네이티브 라이브러리를 더하거나 올리면 출시용 빌드로 확인한다. RN의 GIF와 WebP 디코더도 빼 두었다.

지킬 것:

- `plugins`의 맨 앞에 둔다. 뒤에 적은 플러그인이 먼저 실행되고, 이 플러그인은 그것들이 넣은 내용을 고친다.
- 이 플러그인은 고칠 자리를 찾지 못하면 오류를 던져 prebuild를 멈춘다. 오류 없이 넘어가게 바꾸지 말 것.
- 딥링크(`scheme`)와 권한은 플러그인이 아니라 `app.config.js`에 둔다. 템플릿과 라이브러리가 넣는 권한 중 막은 것도 거기에 있다.
- `SCHEDULE_EXACT_ALARM`은 목표 알림과 자정 갱신이 함께 쓰니 지우지 말 것.

## 자정 갱신

[MidnightWidgetUpdateReceiver.kt](../../plugins/templates/MidnightWidgetUpdateReceiver.kt)가 폰의 시간대로 자정에 위젯을 다시 그리고 다음 자정을 예약한다. 재부팅했을 때와 시간대나 시계를 바꿨을 때도 실행된다.

- 놓인 위젯이 없으면 알람을 걸지 않는다. 앱을 오래 열지 않으면 Android가 알람을 하루 한 번만 보내서, 자정 알람이 그 한 번을 쓰면 아침 9시 목표 알림이 다음 날로 밀린다. 위젯이 있는 앱에는 이 제한이 없다.
- 정확한 알람 권한이 없으면 알람을 두 개 건다. 하나는 폰이 자는 동안에도 오지만 한 시간까지 늦고, 다른 하나는 폰을 쓰는 중이면 10분 안에 온다. 먼저 온 쪽이 둘 다 다음 자정으로 옮긴다.
- 폰이 가로 방향이면 그리지 않고 15분마다 다시 시도한다(태블릿은 그대로 그린다). 라이브러리가 지금 방향의 크기로 그려, 세로로 돌리면 그림이 잘리기 때문이다.
- Hermes는 앱 프로세스가 끝날 때까지 옛 시간대를 쓸 수 있다. 그래서 여행 직후에는 날짜가 옛 시간대를 따를 수 있다.

## 시스템 버튼 색

`app.config.js`의 `expo-navigation-bar` 플러그인(네이티브 설정)과 `AppContent`의 `<NavigationBar>`가 정한다.

- `style: "light"`는 버튼을 늘 밝게 한다. 흙이 두 테마에서 모두 어둡기 때문이다.
- `enforceContrast: false`는 Android가 3버튼 뒤에 까는 어두운 막을 없앤다. 이 값이 true면 React Native가 버튼 색을 시스템 테마에 맞춰 다시 바꾼다.
- Android 9 이하에서는 React Native가 라이트 모드의 버튼을 어둡게 바꿔 흙에 묻히므로 `<NavigationBar style="light" />`로 되돌린다. 위젯 설정 화면은 React Native가 바를 직접 칠하게 둔다.
