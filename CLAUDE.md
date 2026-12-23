# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Fillit** is a React Native/Expo app that visualizes yearly and goal-range progress as a grass-grid "정원". Core identity: time progresses, the garden fills up one cell a day. Includes an Android home screen widget with automatic midnight (KST) updates.

- Language: Korean (UI text and comments)
- Platforms: Android & iOS (Android widget is Android-only)
- Expo SDK 54 / React Native 0.81
- **Expo Go compatibility**: `npx expo start` (no flags) + Expo Go works for day-to-day JS development. Native features (widget, background native code) require a Dev Build / preview APK. If Metro is started with `--dev-client`, Expo Go is blocked — drop the flag to use Expo Go.

## Commands

```bash
npm start              # Expo dev server (Expo Go compatible)
npm run android        # Native build → install → run on Android (needs Java 17)
npm run ios            # Native build → run on iOS simulator
npm run build:apk      # EAS cloud APK (eas build --platform android --profile preview)
```

**Regenerate Android native folder after plugin changes**:

```bash
npx expo prebuild --platform android
```

**USB-connected Android dev (no Wi-Fi)**: Metro does `adb reverse tcp:8081 tcp:8081` automatically at startup; if reconnecting, rerun manually or restart `npm start`.

No test runner is configured. Type check with `npx tsc --noEmit`.

## Architecture

### Entry Points

- [index.ts](index.ts) — Expo root; registers `widgetTaskHandler` and `WidgetConfigurationScreen`
- [App.tsx](App.tsx) — wraps `SafeAreaProvider` + `AppContent`
- [src/AppContent.tsx](src/AppContent.tsx) — initializes notifications, triggers widget update on mount, builds `NavigationContainer` theme from `useTheme`, renders `RootTabNavigator`
- [src/navigation/RootTabNavigator.tsx](src/navigation/RootTabNavigator.tsx) — bottom tabs + `linking` config for `fillit://` deep links

### Screen Flow

- **Home tab** → [HomeScreen.tsx](src/screens/HomeScreen.tsx)
  - Full-screen Skia scene (`GardenScene`): a floating island where each day of the year is one cell, 8×4 cells per month
  - Over it, normal RN views: `YearSummary` (date, percent, 지난 날/남은 날 toggle, `ThemeSelector`) and `MonthBar`
  - No scrolling. The layout is a 360-wide design scaled to fit between the status bar and the tab bar
- **Goals tab** → [DatesListScreen.tsx](src/screens/DatesListScreen.tsx)
  - Custom header (dot + `목표` + `+` add button), stack header hidden
  - `SectionList` grouped as `진행 중 · N` / `완료 · N`; empty state and `SkeletonGoalList` while loading
  - Rows = `GoalListItem` (progress gradient fill on a glass card); tapping `⋯` opens `GoalItemMenu` bottom sheet
- **Goals tab → DateDetail** → [DateDetailScreen.tsx](src/screens/DateDetailScreen.tsx)
  - Stack header hidden; custom header = `chevron-back` + title (no dot, no underline)
  - `HomeHero` reused with `title`/`subtitle` props + `HomeCard` titled `N일의 정원` wrapping `RangeGrassGrid`

**Stack header policy**: `DatesStackScreen` sets `headerShown: false` for both `DatesList` and `DateDetail`; each screen renders its own header so all three screens share the Garden header language. `RootTabNavigator` hides the tab bar on `DateDetail` via `tabBarStyle: { display: 'none' }` in the `Dates` tab `options`.

### State Management

No Redux or Context. Goals are managed via [useSavedDates.ts](src/hooks/useSavedDates.ts), delegating AsyncStorage I/O to [savedDatesStorage.ts](src/utils/savedDatesStorage.ts) (key `saved_dates`). Exposes `add`, `update`, `remove`. Notification scheduling is done inside the hook — never from screens.

```typescript
interface SavedDate {
  id: string; // timestamp-based
  title: string;
  baseDate: string; // YYYY-MM-DD
  targetDate: string; // YYYY-MM-DD
}
```

`savedDatesStorage` migrates legacy items with a single `date` field into `baseDate`/`targetDate`.

Theme is Zustand-persisted ([src/stores/themeStore.ts](src/stores/themeStore.ts)). `useTheme()` returns `{ theme, themeMode, isDark, setThemeMode }`; mode is `light | dark | system`, resolved via `useColorScheme()`.

### Theme & Garden Palette

`src/theme.ts` defines two themes with a Garden token set on top of base colors:

- **Base**: `background`, `surface`, `text`, `textSecondary`, `border`, `grassFilled` (#5BC27F light / #00C49A dark), `grassEmpty`, `danger`
- **Hero (gradient card)**: `heroGradientStart`, `heroGradientEnd`, `heroBorder`, `heroChipBg`, `heroChipBorder`, `heroBarTrack`, `heroMutedText`
- **Garden card**: `gardenCardBg`, `gardenCardBorder`
- **Home**: `homeInk`, `homeButtonBg`, `homeButtonActiveBg`, `homeButtonActiveInk`, `homePanelBg`, `homeMonthTrack`, `homeMonthBorder`, `homeCurrentMonth`

Colors drawn by Skia (sky, grass, crops by month) live in [gardenPalette.ts](src/constants/gardenPalette.ts), not in the theme.

`Color = HexColor | RgbaColor`. Widget only supports solid hex — keep `grassEmpty` on hex, not rgba, since [FillitGrassWidget.tsx](src/widgets/FillitGrassWidget.tsx) consumes `theme.grassEmpty` directly.

### Components

**Garden / shared** (`src/components/home/`, `src/components/common/`)

- [HomeHero.tsx](src/components/home/HomeHero.tsx) — gradient hero card. Props: `progress, elapsed, remaining, title, subtitle`. Used on `DateDetailScreen` only.
- [HomeCard.tsx](src/components/home/HomeCard.tsx) — glass card wrapper; exports `HOME_CARD_PADDING = 18`. Light mode has a subtle green-tinted `boxShadow`; dark has none.
- [GrassGrid.tsx](src/components/common/GrassGrid.tsx) — row renderer; today cell uses multi-shadow (`boxShadow` array) to draw ring + glow. Cells are rounded squares (`borderRadius: cellSize * 0.25`).
- [DayCell.tsx](src/components/common/DayCell.tsx) — passthrough `View`; exports `CellState = "empty" | "filled" | "today"`.

**홈 텃밭** (`src/components/home/`)

- [YearSummary.tsx](src/components/home/YearSummary.tsx), [MonthBar.tsx](src/components/home/MonthBar.tsx) — RN overlay; both take `scale` and a `fontFamily` (Jua subset).
- [garden/GardenScene.tsx](src/components/home/garden/GardenScene.tsx) — plays the intro on first mount, on date change and on tap, then stops after 6s. Respects reduce motion.
- `garden/scene.ts` → `island.ts`, `backdrop.ts`, `plants.ts` — drawing code on top of the small helpers in `brush.ts`. Everything static is baked into images once (`bake`); a frame only moves those images. The sky has few shapes, so it is a recorded picture instead of a screen-sized image.
- `garden/ground.ts` — the tab bar's ground, house and flag. A single static picture, so it is not baked. The theme sheet reuses its turf, hill and seasons.
- [ThemeSheet.tsx](src/components/home/ThemeSheet.tsx) + `garden/themeWindows.ts` — the theme sheet: the ground rises and three windows in the soil (day / half day, half night / night) pick the theme. The ground follows the date. `getThemeSheetLayout` places both the picture and the RN text. `ThemeSheetHost` in `AppContent` draws it over the whole app instead of in a `Modal`: a `Modal` window colors the Android 3-button bar by the phone's setting, which left a white strip under the soil. `AppContent` closes it whenever the navigation state changes, so a widget deep link does not leave it over another screen.

Skia without `react-native-reanimated`:

- [metro.config.js](metro.config.js) replaces Skia's video module with an empty one, because it calls Reanimated at import time.
- Use `SkiaPictureView` with a picture from its first render, not `<Canvas>`. `<Canvas>` can make Skia draw on the JS thread and crash Android.

`assets/fonts/Jua-Subset.ttf` holds only `0123456789.%지남음일오늘`. Text with other characters must not use it.

**목표 domain**

- [RangeGrassGrid.tsx](src/components/goals/RangeGrassGrid.tsx) — custom range grid; also accepts `extraPadding`.
- [GoalListItem.tsx](src/components/goals/GoalListItem.tsx) — memoized row; left-to-right progress gradient fill under the content; right side shows `NN%` (or `완료`) badge.
- [GoalItemMenu.tsx](src/components/goals/GoalItemMenu.tsx) — bottom sheet with 수정/삭제.
- [AddEditGoalModal.tsx](src/components/goals/AddEditGoalModal.tsx) — center modal (kept centered intentionally so the inline `SimpleCalendar` doesn't bloat a bottom sheet). Glow dot + title header, underline inputs, `LinearGradient` save button.
- [SimpleCalendar.tsx](src/components/goals/SimpleCalendar.tsx) — inline month calendar; selected day is a circle (borderRadius = cell width) + `backgroundColor: theme.grassFilled`.
- [SkeletonGoalList.tsx](src/components/goals/SkeletonGoalList.tsx) — shimmer loader.

**루트**

- [ThemeSelector.tsx](src/components/ThemeSelector.tsx) — theme button on Home; opens `ThemeSheet` through [themeSheetStore.ts](src/stores/themeSheetStore.ts).
- [BottomSheet.tsx](src/components/common/BottomSheet.tsx) — shared animated sheet; background is `theme.gardenCardBg` with `gardenCardBorder` on top/left/right for a glass feel.

### Hooks

**공통** (`src/hooks/`)

- [useTodayStr.ts](src/hooks/useTodayStr.ts) — `todayStr: "YYYY-MM-DD"`; refreshes on screen focus, on app foreground and at midnight.
- [useReduceMotion.ts](src/hooks/useReduceMotion.ts) — reduce-motion setting; `null` until known.
- [useSavedDates.ts](src/hooks/useSavedDates.ts) — goal CRUD + notifications.
- [useBottomSheet.ts](src/hooks/useBottomSheet.ts) — animated sheet open/close state.
- [useHomeLayout.ts](src/hooks/useHomeLayout.ts) — scale and position of the 360-wide home design, shared by `HomeScreen` and the tab bar; exports `TAB_BAR_SPACE` and `HOME_SIDE_MARGIN`.
- [useCellSize.ts](src/hooks/useCellSize.ts) — `useCellSize(extraPadding)`. `extraPadding` is the horizontal padding eaten by a parent (`HOME_CARD_PADDING * 2` when inside `HomeCard`).

**목표 도메인** (`src/hooks/goals/`)

- `useGoalProgress`, `useGoalForm`, `useDatePickerState`, `useCalendarGrid`.

### Navigation — Ground Tab Bar

`RootTabNavigator` uses a **custom `tabBar` prop** ([GroundTabBar.tsx](src/navigation/GroundTabBar.tsx)) because RN 7's default `tabBarStyle.position: "absolute"` is unreliable. The bar is the ground at the bottom of the screen: the house is `홈`, the flag is `목표`, and the active one is larger with its name on a cream sign. Its colors and plants follow the date. The drawing is Skia; the names are RN `Text`.

`HomeScreen` fits its layout above the tab bar. Scrolling screens reserve bottom space:

```ts
const TAB_BAR_RESERVE = TAB_BAR_SPACE + 32;
// ... contentContainerStyle: { paddingBottom: TAB_BAR_RESERVE + insets.bottom }
```

`DatesListScreen` also fades its list into the background just above the ground, so cards do not run behind the house and flag.

`DateDetail` hides the tab bar through per-screen `tabBarStyle: { display: 'none' }`. `GroundTabBar` then turns transparent instead of unmounting: a remounted Skia view draws later than the text and flickers.

`GroundTabBar` also sets the system button color with `expo-navigation-bar` on Android 10+ (older versions paint the system bar themselves): light while the ground is visible, otherwise it follows the app theme. Android resets it when the system theme changes, so the effect also depends on `useColorScheme()`. `androidNavigationBar.enforceContrast: false` in [app.config.js](app.config.js) removes the dark scrim Android puts behind the 3 buttons. It is a native setting: rerun prebuild to apply it locally.

### Growth Stage (Garden metaphor)

[src/utils/growthStage.ts](src/utils/growthStage.ts) maps `progress (0–100)` to a stage emoji: 🌰 → 🌱 → 🌿 → 🪴 → 🌳 → 🌸. `HomeHero` shows it (per-goal progress).

### Constants & Utilities

- [src/constants/gridConstants.ts](src/constants/gridConstants.ts) — `COLUMNS` (16), `CELL_GAP`, `GRID_HORIZONTAL_PADDING` (screen-level padding only; card inner padding is `HOME_CARD_PADDING * 2` passed via `extraPadding`), `WEEKDAYS`, `resolveCellState`.
- [src/utils/yearProgress.ts](src/utils/yearProgress.ts) — `getYearProgress(date)` (one-decimal percent, floored so 100% appears only on Dec 31), `getMonthSpans(year)`.
- [src/utils/dateUtils.ts](src/utils/dateUtils.ts) — `toDateStr`, `formatDate`, `formatDateRange`, `formatDateComponents`, `parseDateStr` (returns `month` **0-indexed**), `fromDateStr`, `getDaysBetween`, `getElapsedDays`, `getDayOfYear`, `isLeapYear`, `calcProgress`, `chunkArray`.

### Android Widget System

- [FillitGrassWidget.tsx](src/widgets/FillitGrassWidget.tsx) — widget UI via `react-native-android-widget`
- [widgetDataHelpers.ts](src/widgets/widgetDataHelpers.ts) — `getYearWidgetData`, `getSavedDateWidgetData`, `getWidgetDataForConfig`; all return a `clickUrl`
- [widget-task-handler.tsx](src/widgets/widget-task-handler.tsx) — `renderFillitWidget(data)` + `resetWidgetsForGoal(id)`
- [widget-config.ts](src/widgets/widget-config.ts) — `WidgetConfig`, `widgetConfigKey(id)`, `readWidgetConfig(id)`
- [WidgetConfigurationScreen.tsx](src/widgets/WidgetConfigurationScreen.tsx) — widget setup screen

Two modes: `"year"` (current year) or `"date"` (saved goal). Click uses `clickAction="OPEN_URI"` with `fillit://` deep links — deep link to `DateDetail` requires `initialRouteName: "DatesList"` in the linking config.

### Native Plugin & Midnight Auto-Update

- [plugins/withFillitNative.js](plugins/withFillitNative.js) — adds `SCHEDULE_EXACT_ALARM`, `RECEIVE_BOOT_COMPLETED`, registers the receiver, injects `scheduleNextMidnight()` into `MainApplication.onCreate`
- [plugins/templates/MidnightWidgetUpdateReceiver.kt](plugins/templates/MidnightWidgetUpdateReceiver.kt) — fires at 00:00 KST, reschedules; also handles `BOOT_COMPLETED`

After `npx expo prebuild --platform android`, the Kotlin file lands in the Android package path and the manifest is updated.

### Build Profiles (eas.json)

| Profile       | Output     | Use                 |
| ------------- | ---------- | ------------------- |
| `development` | Dev Client | Local development   |
| `preview`     | APK        | Device install / QA |
| `production`  | AAB        | Play Store          |

## Code Guidelines

- Before creating a new utility/component/hook, check if an equivalent already exists. `HomeHero` and `HomeCard` are the Garden building blocks — reuse them.
- Always use `useTodayStr()` instead of `new Date()` directly in components — it refreshes on screen focus, on app foreground and at midnight.
- `parseDateStr(str)` returns `month` as **0-indexed**. Pass it directly to `new Date(year, month, day)`.
- Do not add `useMemo`, `useCallback`, or `React.memo` preemptively. Use only for expensive computation, stable refs required by a memoized child, or `FlatList` items.
- Notification scheduling is handled automatically inside `useSavedDates`. Do not call notification functions directly from screens or components.
- When placing a grass grid inside a `HomeCard`, pass `extraPadding={HOME_CARD_PADDING * 2}` so cells fit exactly; otherwise the grid overflows the card.
- Android `boxShadow` on circular views can render as a square — verify on device after adding shadows to small round elements (e.g. calendar day pills, tab bar dots).
- Widget text / backgrounds only accept hex colors. If a theme token becomes rgba, widget code must avoid it.

## Commit Convention

Conventional commits with Korean or English messages. Common prefixes: `feat:`, `fix:`, `chore:`, `style:`, `refactor:`, `perf:`. Scope examples: `feat(widget):`, `feat(android):`, `style(home):`, `fix(widget):`.
