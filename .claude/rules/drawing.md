---
paths:
  - "src/screens/HomeScreen.tsx"
  - "src/hooks/useHomeLayout.ts"
  - "src/components/home/**"
  - "src/components/ThemeSelector.tsx"
  - "src/components/common/StaticPicture.tsx"
  - "src/components/goals/scene/**"
  - "src/components/goals/HillBackdrop.tsx"
  - "src/navigation/GroundTabBar.tsx"
  - "src/navigation/RootTabNavigator.tsx"
  - "src/widgets/svgBrush.ts"
  - "src/widgets/*Pictures.ts"
  - "src/widgets/WidgetConfigurationScreen.tsx"
  - "src/constants/gardenPalette.ts"
  - "src/theme.ts"
  - "src/stores/themeStore.ts"
---

# 그림과 색

## Skia

- `<Canvas>`를 쓰지 말 것. Skia가 JS 스레드에서 그리게 되어 Android에서 앱이 강제 종료될 수 있다. 첫 렌더부터 그림을 넣은 `SkiaPictureView`를 쓴다.
- `react-native-reanimated` 없이 쓴다. Skia에서 Reanimated가 필요한 기능(동영상, 애니메이션 훅)은 쓰지 말 것.
- 경로는 `Skia.PathBuilder.Make()`로 만들고 `detach()`로 꺼낸다. `SkPath`는 만든 뒤에 고칠 수 없다. 다각형은 `Skia.Path.Polygon`을 쓴다.
- 부모가 자주 다시 렌더되면 [StaticPicture](../../src/components/common/StaticPicture.tsx)를 쓴다. `React.memo`로 감싼 `SkiaPictureView`다. 그냥 쓰면 부모가 렌더될 때마다 같은 그림을 다시 그린다.
- Skia 뷰는 가장자리에서 그림을 자른다. 밖으로 나오는 식물이나 깃발이 있으면 그림을 더 크게 잡는다(`FIELD_BLEED`).
- Skia에는 대체 글꼴이 없어, 글꼴에 없는 글자는 나오지 않는다. `assets/fonts/Jua-Subset.ttf`에는 숫자, `.`, `%`, `지남음일오늘` 등 일부 글자만 있고 `GardenScene`에서 Skia로 그리는 글자에만 쓴다. 다른 글자를 그리려면 서브셋을 다시 만든다. RN 글자는 전체 글꼴 `Jua-Regular.ttf`를 쓴다.

## 앱과 위젯이 함께 쓰는 그림

식물, 여행자, 언덕, 해, 달처럼 위젯도 그리는 코드는 `Shapes`를 받는다. `Shapes`는 `garden/brush.ts`의 붓 중에서 [svgBrush.ts](../../src/widgets/svgBrush.ts)가 SVG로도 만드는 부분이다. 이런 코드는 `Shapes`의 함수로만 그린다. `b.canvas`에서는 `save`, `restore`, `translate`, `scale`만 쓰고, 다른 Skia 기능은 쓰지 말 것. 위젯에서 그릴 수 없다.

## 홈 화면

- 화면 전체가 Skia 장면(`GardenScene`)이다. 떠 있는 섬에서 하루가 한 칸이고, 한 달은 8×4칸이다. 그 위에 RN 뷰인 `YearSummary`(날짜, 퍼센트, 지난 날/남은 날 전환, `ThemeSelector`)와 `MonthBar`를 얹는다.
- 스크롤은 없다. 너비 360으로 만든 디자인을 상태 표시줄과 탭 바 사이에 맞춰 키우거나 줄인다. 비율과 자리는 [useHomeLayout](../../src/hooks/useHomeLayout.ts)이 정하고, 탭 바도 같은 값을 쓴다. `TAB_BAR_SPACE`와 `HOME_SIDE_MARGIN`도 여기에 있다.
- 낮은 화면에서는 섬만 좁아진다. 글자와 달 막대는 다른 화면과 같은 좌우 여백을 지키고, 글자는 13~14보다 작아지지 않는다.

## 정원 그림 (`src/components/home/garden/`)

- `GardenScene`은 처음 나타날 때, 날짜가 바뀔 때, 눌렀을 때 연출을 틀고 4.5초 뒤 멈춘다. 프레임 사이의 시간을 더하되 한 번에 100ms(`MAX_FRAME_MS`)까지만 세므로, 권한 창이 앱을 가린 동안에는 연출도 기다린다. 동작 줄이기 설정을 따른다.
- 그리는 코드는 `scene.ts`에서 `island.ts`, `backdrop.ts`, `plants.ts`로 나뉘고, `brush.ts`의 작은 함수를 쓴다.
- `GardenScene`에서 모양이 바뀌지 않는 것은 한 번만 이미지로 굽고(`bake`), 프레임마다 그 이미지를 옮기거나 키우기만 한다. 눈이나 꽃잎처럼 흩날리는 것과 반짝임만 매 프레임 그린다.
- 하늘은 도형이 적어 굽지 않고 기록한 그림(picture)으로 둔다. 화면 크기의 이미지는 메모리를 많이 쓴다.
- 오늘 칸과 말풍선은 작물과 다른 달 팻말보다 앞, 이번 달 팻말보다 뒤에 그린다. 원근과 다르지만 일부러 그렇게 했다. 그래서 이번 달 팻말은 다른 팻말과 함께 굽지 않고 따로 그린다.
- `ground.ts`는 탭 바의 땅, 집, 깃발이다. 움직이지 않아 프레임마다 다시 그릴 일이 없으므로 굽지 않는다. 테마 시트도 이 파일의 잔디, 언덕, 계절 장식을 쓴다.
- 계절은 `plants.ts`의 `getSeasonName`이 정한다. 땅의 눈(`SNOW_TIMES`)과 낙엽이 끝나는 날짜는 따로 정해져 있다.

## 목표 그림 (`src/components/goals/scene/`)

- `hills.ts`와 `figures.ts`는 멈춘 그림이고, 홈 정원의 붓, 식물, 계절, 깃발을 다시 쓴다.
- 오늘 날짜가 계절을 정한다. 색은 날마다 조금씩, 옷과 소품은 계절마다 바뀐다. 작물은 목표일이 있는 달이 정한다. 목록 아래 남는 들판(`createSceneryPicture`)만 오늘의 달을 따른다.
- `field.ts`는 `GoalItemMenu`의 밭이다. `getFieldLayout`이 날짜 수에 맞춰 열 수와 칸 크기를 고른다.

## 테마 시트 그림 (`ThemeSheet`, `garden/themeWindows.ts`)

- `ThemeSelector`(홈의 톱니 버튼)로 연다. 땅이 올라오고, 흙 속의 창문 세 개(낮 / 반은 낮, 반은 밤 / 밤)로 테마를 고른다. 땅의 모습은 날짜를 따른다.
- 그림과 RN 글자의 자리는 모두 `getThemeSheetLayout`이 정한다.
- 시트로서의 규칙은 [goals-sheets.md](goals-sheets.md)의 "시트 공통"에 있다.

## 탭 바 (`GroundTabBar`)

- `RootTabNavigator`의 `tabBar`에 직접 만든 컴포넌트를 넣는다. React Navigation 7의 기본 탭 바는 `tabBarStyle.position: "absolute"`가 안정적이지 않다.
- 화면 아래의 땅이 탭 바다. 집은 `홈`, 깃발은 `목표`이고, 고른 쪽은 더 크게 그리고 이름을 크림색 팻말에 쓴다. 색과 식물은 날짜를 따른다.
- 그림은 Skia, 이름은 RN `Text`다.

## 색과 테마

- [theme.ts](../../src/theme.ts)에는 RN 뷰와 글자의 색을 라이트와 다크로 둔다.
- Skia로 그리는 색(하늘, 잔디, 달마다의 작물, 언덕의 `HILL_RAMPS`)과 밤에 땅을 어둡게 하는 `tintNight`는 테마가 아니라 [gardenPalette.ts](../../src/constants/gardenPalette.ts)에 둔다. 그림과 이어지는 RN 뷰의 색(팻말, 흙, 땅속 글자)도 여기에 둔다.
- `mixColor`, `rampColor`, `tintNight`, `tintNightCrop`은 `#rrggbb`만 읽는다. `rgba()`나 짧은 hex를 넘기지 말 것.
- `useTheme()`은 `{ theme, themeMode, isDark, setThemeMode }`를 돌려준다. 모드는 `light`, `dark`, `system`이고 저장된다.
- [themeStore.ts](../../src/stores/themeStore.ts)는 모드를 `Appearance`에도 넘겨, 시스템 확인 창도 앱의 테마를 따르게 한다.
