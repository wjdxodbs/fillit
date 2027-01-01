# CLAUDE.md

이 저장소에서 작업하는 Claude Code(claude.ai/code)와 개발자가 함께 읽는 문서다. 한국어 `~한다`체로 쓰고, 금지는 `~하지 말 것`으로 쓴다.

영역별 주의사항은 `.claude/rules/`에 있다. Claude Code는 관련 파일을 읽거나 고칠 때 해당 문서를 함께 읽는다. 셸 명령으로만 고치면 읽지 않으므로 먼저 직접 읽는다.

- [.claude/rules/goals-sheets.md](.claude/rules/goals-sheets.md): 목표 저장, 알림, 목표 화면, 시트
- [.claude/rules/drawing.md](.claude/rules/drawing.md): Skia, 홈의 정원, 목표의 언덕, 탭 바, 색
- [.claude/rules/widget-native.md](.claude/rules/widget-native.md): Android 위젯, 네이티브 플러그인, 자정 갱신

## 프로젝트 개요

**Fillit**은 올해와 목표 기간이 얼마나 지났는지를 "정원"으로 보여주는 앱이다. 올해는 떠 있는 섬, 목표는 여행자가 걷는 언덕으로 그린다. 위젯은 올해(하루가 한 칸인 밭)와 목표(언덕) 중 하나를 보여준다. 핵심은 시간이 흐르면 정원이 하루에 한 칸씩 찬다는 것이다.

- 화면 문구와 주석은 한국어로 쓴다.
- 플랫폼은 Android와 iOS이고, 위젯은 Android에만 있다. iOS에서 실행해 확인한 기록은 없다.
- Expo SDK 58, React Native 0.88을 쓴다.
- 평소 JS 개발은 `npx expo start`(플래그 없이)와 Expo Go로 할 수 있다.
- 위젯과 네이티브 코드는 `npm run android`로 만든 빌드나 preview APK에서만 확인할 수 있다.
- `--dev-client`로 켜면 Expo Go가 아니라 개발용 빌드를 찾는다. 플래그를 빼고 다시 켜거나 터미널에서 `s`를 누른다.

## 명령

```bash
npm start              # 개발 서버 (Expo Go)
npm run android        # Android 네이티브 빌드, 설치, 실행 (JDK 17 필요)
npx tsc --noEmit       # 타입 검사. 테스트 러너는 없다
npm run lint           # React와 Expo의 공식 규칙 검사 (ESLint)
npm run build:apk      # EAS에서 APK 빌드 (preview 프로필)
npx expo prebuild --platform android --clean   # android/ 폴더를 다시 만든다
```

- `plugins/`나 `app.config.js`의 네이티브 설정을 바꿨으면 `prebuild --clean`을 먼저 실행한다. `npm run android`는 `android/`가 이미 있으면 옛 설정 그대로 빌드한다.
- `prebuild`는 `--clean`을 빼도 `android/`를 지우고 새로 만들므로 그 안에서 직접 고친 내용은 사라진다.
- USB로 연결한 Android 폰에는 `npm start` 터미널에서 `a`를 누르면 `adb reverse tcp:8081 tcp:8081`이 자동으로 걸린다. 케이블을 다시 꽂았으면 `a`를 다시 누르거나 이 명령을 직접 실행한다. 다만 Expo Go는 기본으로 PC의 LAN 주소로 접속하므로, 같은 Wi-Fi가 아니면 `npx expo start --localhost`로 켜고 `a`를 누른다. 에뮬레이터에서 `npm run android`로 만든 앱을 쓸 때는 `--localhost`로 켜지 말 것. 서버가 에뮬레이터의 접속을 거절한다(403).

빌드 프로필(`eas.json`):

| 프로필 | 결과 | 용도 |
| --- | --- | --- |
| `preview` | APK | 폰에 설치해 확인 |
| `production` | AAB | Play Store. 버전 코드는 EAS가 올린다 |

## 꼭 지킬 것

어기면 데이터가 사라지거나 앱이 강제 종료되거나 화면이 깨질 수 있다. 자세한 이유는 영역별 문서에 있다.

- 목표를 추가, 수정, 삭제하는 `useSavedDates`는 `DatesListScreen` 한 곳에만 둔다. 부를 때마다 목록이 따로 생겨, 다른 화면이나 시트에서 저장하면 옛 목록이 덮어써 목표가 사라질 수 있다. 시트에는 저장 함수를 넘기고, `writeSavedDates`를 직접 부르지 말 것. 읽기만 하는 것은 된다(위젯 설정 화면).
- 화면이나 컴포넌트에서 목표 알림을 예약하지 말 것. `useSavedDates`(목표가 바뀔 때마다)와 `AppContent`(켤 때)가 알아서 한다.
- 아래에서 올라오는 시트에 `Modal`을 쓰지 말 것. `AppContent`의 `SheetHost`에 그린다.
- Skia의 `<Canvas>`를 쓰지 말 것. Android에서 앱이 강제 종료될 수 있다. 첫 렌더부터 그림을 넣은 `SkiaPictureView`를 쓴다.
- `react-native-reanimated`는 없다. 움직임은 RN의 `Animated`나 `requestAnimationFrame`으로 만든다.
- `JUA_FONT`와 `fontWeight`를 함께 쓰지 말 것. Jua는 굵기가 하나라, 700을 주면 Android가 기본 글꼴로 바꾼다.
- `mixColor`, `rampColor`, `tintNight`, `tintNightCrop`에는 `#rrggbb`만 넘긴다.
- `app.config.js`의 `plugins`에서 `withFillitNative.js`는 맨 앞에 둔다.
- 라이브러리를 추가하면 라이선스를 [licenses.ts](src/constants/licenses.ts)에도 넣는다. 함께 앱에 들어가는 하위 라이브러리와 네이티브 라이브러리도 넣는다.

## 구조

| 위치 | 하는 일 |
| --- | --- |
| [index.ts](index.ts), [App.tsx](App.tsx) | 앱, 위젯을 그리는 `widgetTaskHandler`, 위젯 설정 화면(위젯에 올해와 목표 중 무엇을 보여줄지 고른다)을 등록한다 |
| [src/AppContent.tsx](src/AppContent.tsx) | 앱을 켤 때와 떠날 때 할 일(알림, 위젯), 내비게이션, `SheetHost` |
| [src/navigation/](src/navigation/) | 탭 두 개와 땅 모양의 탭 바, `fillit://` 딥링크. 누른 알림은 목표 목록을 연다 |
| [src/screens/](src/screens/) | 홈(`HomeScreen`)과 목표(`DatesListScreen`) |
| [src/components/home/](src/components/home/) | 홈의 글자와 달 막대, 테마 시트, 앱 정보 시트. `garden/`은 정원 그림. 테마 시트를 여는 톱니 버튼은 `src/components/ThemeSelector.tsx`다 |
| [src/components/goals/](src/components/goals/) | 목표 언덕, 목표 메뉴, 추가/수정 시트, 달력. `scene/`은 언덕과 밭 그림 |
| [src/components/common/](src/components/common/) | `BottomSheet`(시트의 틀), `StaticPicture`(멈춘 Skia 그림), `Announcer`(스크린 리더에 알리는 문장), `ErrorBoundary`(정원 그림을 준비하거나 첫 장면을 그리다 오류가 나면 그림만 뺀다. `requestAnimationFrame` 안의 오류는 잡지 못한다) |
| [src/hooks/](src/hooks/), [src/stores/](src/stores/) | 목표 데이터는 `useSavedDates`, 테마와 열린 시트는 Zustand store |
| [src/theme.ts](src/theme.ts), [src/constants/](src/constants/) | 테마 색, 그림의 색, 글자 크기 한도, 눌림 값, 라이선스 |
| [src/utils/](src/utils/) | 저장, 알림, 날짜와 진행률 계산 |
| [src/types/](src/types/) | 목표의 타입(`SavedDate`, `GoalInput`) |
| [src/widgets/](src/widgets/), [plugins/](plugins/) | Android 위젯과 네이티브 설정 |

목표의 상세 화면은 없다. 목표를 누르면 `GoalItemMenu` 시트가 열린다.

함께 쓰는 훅과 함수:

- [useTodayStr](src/hooks/useTodayStr.ts): 오늘 날짜 `YYYY-MM-DD`. 앱으로 돌아올 때와 자정에 바뀐다. 컴포넌트에서 `new Date()`로 오늘을 구하지 말고 이것을 쓴다.
- [useJuaFont](src/hooks/useJuaFont.ts): 글꼴과 아이콘을 불러오고, 스타일에 쓸 `JUA_FONT`를 내보낸다. 먼저 그린 글자는 기본 글꼴로 남으므로 `AppContent`는 글꼴이 준비될 때까지 아무것도 그리지 않는다. 그동안은 스플래시가 덮는다.
- [useSceneDate](src/hooks/useSceneDate.ts): 그림의 계절과 밤낮(`SceneDate`). 시트에서 그림을 그릴 때 쓴다.
- [useReduceMotion](src/hooks/useReduceMotion.ts): 동작 줄이기 설정. 알기 전에는 `null`이다.
- [dateUtils](src/utils/dateUtils.ts): `toDateStr`, `parseDateStr`, `fromDateStr`, `addDays`, `addMonths`(옮긴 달에 그 날짜가 없으면 말일로 한다), `getDaysBetween`(양 끝을 모두 센다), `formatNearDate`(올해면 연도를 뺀다).
- `parseDateStr`의 `month`는 **0부터** 센다. `new Date(year, month, day)`에 그대로 넘긴다.
- [yearProgress](src/utils/yearProgress.ts), [goalProgress](src/utils/goalProgress.ts): 앱과 위젯이 함께 쓰는 진행률. 퍼센트를 내림해서, 올해는 12월 31일에만, 목표는 목표일부터 100%가 된다. 올해는 소수 한 자리까지 쓴다.
- [showNotice](src/utils/showNotice.ts): 실패했을 때처럼 알리기만 하는 창. `Alert.alert`에 버튼을 넘기지 않으면 Android가 영어 `OK`를 넣는다.
- [announce](src/components/common/Announcer.tsx): 화면에 글자로 나타나지 않는 변화를 스크린 리더에 알린다. `AccessibilityInfo.announceForAccessibility`를 직접 쓰지 말 것. Android 16부터 스크린 리더가 무시할 수 있다.
- [keepWords](src/utils/keepWords.ts): 여러 줄이 될 수 있는 한글을 띄어쓰기에서만 줄바꿈하게 한다. 보이지 않는 글자를 넣으므로 스크린 리더에는 원래 글자를 `accessibilityLabel`로 준다.

스크롤되는 화면은 탭 바에 가리지 않게 아래 여백을 둔다(`TAB_BAR_SPACE`는 [useHomeLayout.ts](src/hooks/useHomeLayout.ts)에 있다):

```ts
const TAB_BAR_RESERVE = TAB_BAR_SPACE + 20;
// contentContainerStyle: { paddingBottom: TAB_BAR_RESERVE + insets.bottom }
```

## 작성 규칙

### 글꼴과 글자 크기

- 크기는 다음만 쓰고 중간 크기를 더하지 말 것: 13(라벨, 요일, 설명), 14(날짜, 안내), 16(버튼, 입력값), 20(시트와 빈 화면의 제목), 22(화면 제목).
- 크기의 예외: 큰 숫자와 그 단위, 화면에 맞춰 크기가 바뀌는 홈, 위젯과 위젯 설정 화면, 그림이나 정해진 높이에 맞춘 글자(말풍선, 팻말, 목록의 17.5 목표 이름).
- 글꼴은 크기가 아니라 역할로 나눈다. 세 번째 글꼴을 더하지 말고, 한 구절 안에서 둘을 섞지 말 것.
  - `fontFamily: JUA_FONT`: 제목, 목표 이름, 버튼, 숫자와 그 단위, 입력값, 팻말과 말풍선, 홈 맨 위의 날짜, 강조하는 글자
  - 폰의 기본 글꼴과 `fontWeight: "500"`: 그 밖의 날짜, 라벨, 요일, 안내
- Jua에 없는 글자(드문 음절, 한자, 이모지)는 기본 글꼴로 나온다.
- 큰 글자 설정의 한도는 [fontScale.ts](src/constants/fontScale.ts)에 있다. 위젯 밖에서는 다음처럼 쓴다.
  - `MAX_FONT_SCALE`: 큰 숫자, 홈, 탭 바, 달력, 추가/수정 시트와 위젯 설정 화면의 제목
  - `SHEET_MAX_FONT_SCALE`: 시트의 나머지 글자와 `SoilButton`
  - 말풍선처럼 그림에 맞춘 글자는 커지지 않게 하고(`maxFontSizeMultiplier={1}`), 줄이 바뀌고 스크롤되는 글(목표 화면, 앱 정보, 위젯 설정 화면의 나머지 글자)에는 한도를 두지 않는다.
- Android에서 `maxFontSizeMultiplier`는 `lineHeight`가 커지는 것을 막지 못한다. `lineHeight`가 있는 글자는 다음처럼 한다.
  - 커지면 안 되면 `allowFontScaling={false}`를 쓴다.
  - 한도까지 커져도 되면, 글자 크기 설정이 한도를 넘을 때 `lineHeight`를 뺀다(목표 시트의 `naturalLine`).
- `TextInput`에는 글자 크기 설정이 한도 이하일 때만 `lineHeight`를 넣는다(`AddEditGoalModal`의 `inputLine`). `undefined`로 덮어쓰지 말 것. 글자가 보이지 않는다.

### 문구, 여백, 누름 표시

- 날짜 두 개는 `시작일`과 `목표일`로 쓴다. 목표일이 지난 목표는 `도착`이다. 이뤘는지는 앱이 모르므로 `완료`라고 쓰지 말 것.
- 화면의 문장은 해요체로 끝낸다.
- 새 여백은 4의 배수로 하고, 2와 6은 작은 틈에만 쓴다. 지금 있는 값은 그림이나 높이 계산에 맞춘 것이 많으니 반올림하지 말 것.
- 누를 수 있는 것은 모두 눌림을 보여준다. 두꺼운 버튼은 내려가고, 나머지는 `PRESSED_OPACITY`로 흐려진다([press.ts](src/constants/press.ts)).
- 스크롤되는 목록 안에서는 `LIST_PRESS_DELAY`만큼 기다려, 스크롤할 때 번쩍이지 않게 한다.
- 흐려지지 않는 곳: 홈의 정원은 연출로 답하고, 추가/수정 시트의 이름 칸은 입력란에 포커스만 준다. 눌러서 시트를 닫는 배경에도 눌림 표시가 없다.

### 코드

- 상태 관리에 Redux와 Context를 쓰지 말 것. Zustand store나 훅을 쓴다.
- 유틸, 컴포넌트, 훅을 만들기 전에 같은 것이 있는지 먼저 찾는다.
- 아이콘은 `import Ionicons from "@react-native-vector-icons/ionicons"`로 불러온다. 글꼴은 `useJuaFont`가 미리 불러온다. 다른 아이콘 묶음을 더하면 그 글꼴도 거기에 넣는다.
- `useMemo`, `useCallback`, `React.memo`를 미리 넣지 말 것. 무거운 계산, 테마로 만든 스타일, `React.memo`로 감싼 자식에게 넘기는 참조, effect나 다른 메모의 의존값, 목록의 항목에만 쓴다.
- Android에서 배경색을 나중에 받는 뷰는 둥근 모서리를 잃을 수 있다. `collapsable={false}`를 준다(`SimpleCalendar`의 칸).
- Android에서 둥근 뷰의 `boxShadow`는 네모로 그려질 수 있다. 작고 둥근 요소에 그림자를 넣으면 기기에서 확인한다.

## 커밋

Conventional commits 형식에 한국어 메시지를 쓴다. 접두사는 `feat:`, `fix:`, `chore:`, `style:`, `refactor:`, `perf:`, `docs:`이고, scope는 보통 붙이지 않는다.
