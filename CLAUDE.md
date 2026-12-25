# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Fillit** is a React Native/Expo app that visualizes yearly and goal-range progress as a "정원": a floating garden for the year, and hills with a traveler for the goals. The widget shows either one. Core identity: time progresses, the garden fills up one cell a day. Includes an Android home screen widget with automatic midnight updates.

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
npx expo prebuild --platform android --clean
```

**USB-connected Android dev (no Wi-Fi)**: Metro does `adb reverse tcp:8081 tcp:8081` automatically at startup; if reconnecting, rerun manually or restart `npm start`.

No test runner is configured. Type check with `npx tsc --noEmit`.

## Architecture

### Entry Points

- [index.ts](index.ts) — Expo root; registers `widgetTaskHandler` and `WidgetConfigurationScreen`
- [App.tsx](App.tsx) — wraps `SafeAreaProvider` + `AppContent`
- [src/AppContent.tsx](src/AppContent.tsx) — initializes notifications and schedules all goal reminders again on every start (a force stop clears them), redraws the widgets when the user leaves the app, builds `NavigationContainer` theme from `useTheme`, renders `RootTabNavigator`. The splash screen stays until `NavigationContainer` is ready
- [src/navigation/RootTabNavigator.tsx](src/navigation/RootTabNavigator.tsx) — bottom tabs + `linking` config for `fillit://` deep links and tapped notifications (they open the goal list)

### Screen Flow

- **Home tab** → [HomeScreen.tsx](src/screens/HomeScreen.tsx)
  - Full-screen Skia scene (`GardenScene`): a floating island where each day of the year is one cell, 8×4 cells per month
  - Over it, normal RN views: `YearSummary` (date, percent, 지난 날/남은 날 toggle, `ThemeSelector`) and `MonthBar`
  - No scrolling. The layout is a 360-wide design scaled to fit between the status bar and the tab bar. On a low screen only the island gets narrower: the texts and the month bar keep the side margin of the other screens and do not go below 13–14
- **Goals tab** → [DatesListScreen.tsx](src/screens/DatesListScreen.tsx)
  - Fixed sky-colored header (`목표` + count + `+` add button), stack header hidden
  - One continuous landscape in a `SectionList`: each active goal is a hill (`GoalListItem`) where a traveler walks to a flag, nearest target first. The text is the same on every hill; only the first hill's drawing is larger, with the sky above it. The last hill runs into a meadow with the arrived goals (`ArrivedGoalItem`), newest first, 3 shown until `N개 더 보기`. Trees and crops fill whatever height is left below
  - `EmptyGoalPath` when nothing is active (no goals, or all arrived) or the goals could not be read; only the sky color while loading
  - There is no detail screen: tapping a goal opens `GoalItemMenu` with its period, a field of one cell per day, and 수정 and 삭제 (only 삭제 for arrived goals). `⋮` is only an icon inside the same button
  - `+` and 수정 open `AddEditGoalModal`

The stack header is hidden (`DatesStackScreen`); `DatesList` renders its own fixed, sky-colored header.

### State Management

No Redux or Context. Goals are managed via [useSavedDates.ts](src/hooks/useSavedDates.ts), delegating AsyncStorage I/O to [savedDatesStorage.ts](src/utils/savedDatesStorage.ts) (key `saved_dates`). Exposes `loadFailed`, `reload`, `add`, `update`, `remove`; each change reads the storage first if the initial load failed, so that a failed read never leads to a save that erases goals. Corrupted data is different: it is copied to a `saved_dates.backup.*` key and read as an empty list, so the reminders are canceled and the next save replaces it. A date that does not exist (such as month 13) is read as an empty string, and the list puts such a goal with the arrived ones. The hook schedules the reminders of all goals again after each change — never do it from screens.

```typescript
interface SavedDate {
  id: string; // timestamp-based
  title: string;
  baseDate: string; // YYYY-MM-DD
  targetDate: string; // YYYY-MM-DD
}
```

`savedDatesStorage` migrates legacy items with a single `date` field into `baseDate`/`targetDate`.

Theme is Zustand-persisted ([src/stores/themeStore.ts](src/stores/themeStore.ts)). `useTheme()` returns `{ theme, themeMode, isDark, setThemeMode }`; mode is `light | dark | system`, resolved via `useColorScheme()`. The store also passes it to `Appearance`, so that system dialogs follow the app's theme.

### Theme & Garden Palette

`src/theme.ts` defines two themes:

- **Base**: `background`
- **Goal list**: `goalInk`, `goalSubInk`, `goalCardBg`
- **Home**: `homeInk`, `homeButtonBg`, `homeButtonActiveBg`, `homeButtonActiveInk`, `homePanelBg`, `homeMonthTrack`, `homeMonthBorder`, `homeCurrentMonth`

Colors drawn by Skia (sky, grass, crops by month, `HILL_RAMPS` for the goal hills) and `tintNight`, which darkens the land at night, live in [gardenPalette.ts](src/constants/gardenPalette.ts), not in the theme.

`Color = HexColor | RgbaColor`. The widget's texts take hex only, so keep `homeInk`, `goalInk` and `goalSubInk` on hex: [FillitGrassWidget.tsx](src/widgets/FillitGrassWidget.tsx) uses them.

### Components

**공통** (`src/components/common/`)

- [StaticPicture.tsx](src/components/common/StaticPicture.tsx) — memoized `SkiaPictureView`. Use it when the parent re-renders often: the plain view redraws the same picture on every parent render.

**홈 텃밭** (`src/components/home/`)

- [YearSummary.tsx](src/components/home/YearSummary.tsx), [MonthBar.tsx](src/components/home/MonthBar.tsx) — RN overlay; both take `scale`.
- [garden/GardenScene.tsx](src/components/home/garden/GardenScene.tsx) — plays the intro on first mount, on date change and on tap, then stops after 6s. It adds up the time between frames, so it waits while the permission dialog covers the app. Respects reduce motion.
- `garden/scene.ts` → `island.ts`, `backdrop.ts`, `plants.ts` — drawing code on top of the small helpers in `brush.ts`. Code that the widget also draws (plants, figures, hills, sun, moon) takes `Shapes`, the part of the brush that `widgets/svgBrush.ts` implements for SVG too; do not use the Skia canvas there. Everything static is baked into images once (`bake`); a frame only moves those images. The sky has few shapes, so it is a recorded picture instead of a screen-sized image.
- `garden/ground.ts` — the tab bar's ground, house and flag. A single static picture, so it is not baked. The theme sheet reuses its turf, hill and season decorations. `getSeasonName` in `garden/plants.ts` decides the season; snow on the ground (`SNOW_TIMES`) and the end of the falling leaves have their own dates.
- [ThemeSheet.tsx](src/components/home/ThemeSheet.tsx) + `garden/themeWindows.ts` — the theme sheet: the ground rises and three windows in the soil (day / half day, half night / night) pick the theme. The ground follows the date. `getThemeSheetLayout` places both the picture and the RN text. `SheetHost` in `AppContent` draws it (and `AppInfoSheet`, `GoalItemMenu`, `AddEditGoalModal`) over the whole app instead of in a `Modal`: a `Modal` window colors the Android 3-button bar by the phone's setting, which left a white strip under the soil. The open sheets are in one store, [sheetStore.ts](src/stores/sheetStore.ts), with a field for each, because one opens while another still closes. `AppContent` closes every sheet but `AddEditGoalModal` whenever the navigation state changes, so that a widget deep link or a tapped notification does not leave them over another screen. `AddEditGoalModal` stays open, because closing it would lose what the user typed. When Android makes the screen again (language or display size changed), `AppContent` closes all of them: the form would save into the list of the old screen, and the next save would erase that goal.
- [AppInfoSheet.tsx](src/components/home/AppInfoSheet.tsx) — opened by `앱 정보` at the bottom of the theme sheet: whether notifications are on and the way to turn them on, how to add the widget, privacy, contact, licenses and the version (from `package.json`, which `app.config.js` reads too). On start the app asks for the notification permission only while `canAskAgain` is true: otherwise Android opens an invisible permission screen that pauses the app at every start. After that, this sheet is the way, and `offerNotifications` says once, after a goal is saved, that they are off. When a library is added, add its license to [licenses.ts](src/constants/licenses.ts).

Skia without `react-native-reanimated`:

- [metro.config.js](metro.config.js) replaces Skia's video module with an empty one, because it calls Reanimated at import time.
- Use `SkiaPictureView` with a picture from its first render, not `<Canvas>`. `<Canvas>` can make Skia draw on the JS thread and crash Android.

`assets/fonts/Jua-Subset.ttf` holds only `0123456789.%지남음일오늘` and is only for the text Skia draws in `GardenScene`. Skia has no fallback font, so other characters would be missing. RN text uses the full `Jua-Regular.ttf`.

**목표 domain**

- [GoalListItem.tsx](src/components/goals/GoalListItem.tsx) — memoized hill row. RN views paint the hill colors, a transparent Skia strip draws the ridge, crops, traveler and flag, and RN text goes on top. Each row also paints the previous hill's bottom color behind its ridge, so rows join without a seam.
- [ArrivedGoalItem.tsx](src/components/goals/ArrivedGoalItem.tsx), [EmptyGoalPath.tsx](src/components/goals/EmptyGoalPath.tsx) — arrived goal card, and the scene shown when there is no active goal to show.
- `goals/scene/hills.ts`, `goals/scene/figures.ts` — static drawing code, reusing the home garden's brush, plants, seasons and flag. The date sets the season (colors change a little every day; clothes and props change with the season), the target month sets the crop.
- `goals/scene/field.ts` — the goal's field in `GoalItemMenu`. `getFieldLayout` picks the columns and cell size by the number of days. The picture is larger than the field by `FIELD_BLEED`, because plants and the flag stick out and a Skia view clips at its edge.
- [GoalItemMenu.tsx](src/components/goals/GoalItemMenu.tsx) — the goal's hill on top of deep soil, with the period, the field and the buttons in the soil. The field is left out when the sheet would not leave room above it to tap: edits can move the target again and again, so a goal has no maximum length. It must open for goals with an empty or broken date too, so that they can be deleted; it then shows only the title and 삭제. Do not call `getHillColors` there, it throws on a `NaN` month.
- [AddEditGoalModal.tsx](src/components/goals/AddEditGoalModal.tsx) — add/edit sheet (not a `Modal`): the hill on top, name, start and target boxes and the calendar in the soil. The calendar is always open, so the sheet does not change height and the keyboard covers only the calendar and the buttons; there is no keyboard avoidance. It uses smaller sizes when the screen is low, and everything above the buttons scrolls when it still does not fit. `DatesListScreen` opens it and passes the save function: do not call `useSavedDates` in the sheet, each call has its own list.
- [SimpleCalendar.tsx](src/components/goals/SimpleCalendar.tsx) — month calendar where each day is a soil tile; the days from start to target take the color of the target month's crop. Tapping the year and month shows the twelve months instead, and the arrows then move by a year; the days keep their place, so the sheet does not change height. Dates are passed as `YYYY-MM-DD` strings so that `React.memo` works while typing.
- [HillBackdrop.tsx](src/components/goals/HillBackdrop.tsx) — hill colors, gradient and drawing behind the text; shared by `GoalListItem`, `GoalItemMenu` and `AddEditGoalModal`.
- [SoilButton.tsx](src/components/goals/SoilButton.tsx) — thick button of the goal sheets.

**루트**

- [ThemeSelector.tsx](src/components/ThemeSelector.tsx) — gear button on Home; opens `ThemeSheet`.
- [BottomSheet.tsx](src/components/common/BottomSheet.tsx) — backdrop and sliding frame of the four sheets; no `Modal`, so render it from `SheetHost`. Spread the values of `useBottomSheet` into it. The backdrop takes presses only after the sheet is fully up, so that a double tap on a goal does not close it. Give `headingRef` to the title: the screen reader moves there when the sheet is up.

### Hooks

**공통** (`src/hooks/`)

- [useTodayStr.ts](src/hooks/useTodayStr.ts) — `todayStr: "YYYY-MM-DD"`; refreshes on app foreground and at midnight.
- [useJuaFont.ts](src/hooks/useJuaFont.ts) — exports `JUA_FONT` for styles and loads the font. `AppContent` draws nothing until then, because text drawn earlier would keep the default font; the splash screen covers the wait.
- [useReduceMotion.ts](src/hooks/useReduceMotion.ts) — reduce-motion setting; `null` until known.
- [useSavedDates.ts](src/hooks/useSavedDates.ts) — goal CRUD + notifications.
- [useBottomSheet.ts](src/hooks/useBottomSheet.ts) — open/close animation of a sheet that is mounted only while open; slides by the measured height.
- [useHomeLayout.ts](src/hooks/useHomeLayout.ts) — scale and position of the 360-wide home design, shared by `HomeScreen` and the tab bar; exports `TAB_BAR_SPACE` and `HOME_SIDE_MARGIN`.

**목표 도메인** (`src/hooks/goals/`)

- `useCalendarGrid` — the weeks of a month.
- `useGoalForm` — values and date rules of the add/edit sheet and what its calendar shows: the target is from tomorrow and after the start, up to three years from today; the start can be up to one year ago; dates a goal already has stay valid.

### Navigation — Ground Tab Bar

`RootTabNavigator` uses a **custom `tabBar` prop** ([GroundTabBar.tsx](src/navigation/GroundTabBar.tsx)) because RN 7's default `tabBarStyle.position: "absolute"` is unreliable. The bar is the ground at the bottom of the screen: the house is `홈`, the flag is `목표`, and the active one is larger with its name on a cream sign. Its colors and plants follow the date. The drawing is Skia; the names are RN `Text`.

`HomeScreen` fits its layout above the tab bar. Scrolling screens reserve bottom space:

```ts
const TAB_BAR_RESERVE = TAB_BAR_SPACE + 20;
// ... contentContainerStyle: { paddingBottom: TAB_BAR_RESERVE + insets.bottom }
```

`DatesListScreen` also fades its list into the background just above the ground, so cards do not run behind the house and flag.

`GroundTabBar` and the widget setup screen set the system button color with [useLightSystemButtons.ts](src/hooks/useLightSystemButtons.ts) on Android 10+ (older versions paint the system bar themselves): always light, because the soil is dark in both themes. Android resets it when the system theme changes, so the effect also depends on `useColorScheme()`. `androidNavigationBar.enforceContrast: false` in [app.config.js](app.config.js) removes the dark scrim Android puts behind the 3 buttons. It is a native setting: rerun prebuild to apply it locally.

### Constants & Utilities

- [src/constants/fontScale.ts](src/constants/fontScale.ts) — `MAX_FONT_SCALE` (large numbers and headings), `SHEET_MAX_FONT_SCALE` (text in the bottom sheets).
- [src/constants/press.ts](src/constants/press.ts) — `PRESSED_OPACITY`, `LIST_PRESS_DELAY`.
- [src/constants/gridConstants.ts](src/constants/gridConstants.ts) — `WEEKDAYS`.
- [src/utils/yearProgress.ts](src/utils/yearProgress.ts) — `getYearProgress(date)` (one-decimal percent, floored so 100% appears only on Dec 31), `getMonthSpans(year)`.
- [src/utils/goalProgress.ts](src/utils/goalProgress.ts) — `getGoalProgress`: days, percent (floored, so 100% appears only from the target day) and `status` (waiting, walking, today, arrived) of a goal, for the screens and the widget.
- [src/utils/dateUtils.ts](src/utils/dateUtils.ts) — `toDateStr`, `parseDateStr` (returns `month` **0-indexed**), `fromDateStr`, `addDays`, `addMonths` (clamps to the end of the month), `getDaysBetween` (counts both ends), `formatNearDate` (leaves out the year when it is this year).

### Android Widget System

- [FillitGrassWidget.tsx](src/widgets/FillitGrassWidget.tsx) — `YearWidget` (a field of one cell per day) and `GoalWidget` (the hill with the traveler): one SVG picture with `TextWidget` texts over it. The picture takes the click and the screen reader sentence.
- [widgetPictures.ts](src/widgets/widgetPictures.ts) — layouts and SVG pictures for the widget's size. A low widget gets a simpler layout: the year loses the month numbers, and the goal keeps only a path with the traveler, which shrinks when one row is very low so that the plants and the flag stay below the texts, also with a large font setting. The sizes in `app.config.js` decide what the launcher allows: with a `minWidth` wider than all columns of the home screen the widget is missing from the picker, and `minHeight` must be lower than one row of the landscape home screen (about 63dp), or the widget cannot be made one row high. `maxResizeHeight` in `app.config.js` stops it at about two rows (Android 12+), because a taller one only gains empty soil or sky.
- [svgBrush.ts](src/widgets/svgBrush.ts) — `Shapes` that writes SVG, so the widget draws with the app's own code.
- [widgetDataHelpers.ts](src/widgets/widgetDataHelpers.ts) — `findWidgetGoal` and the texts of the widget and the setup screen.
- [widget-task-handler.tsx](src/widgets/widget-task-handler.tsx) — `renderFillitWidget(info, goals)` returns `{ light, dark }`; `updateFillitWidgets()` redraws every placed widget if the date, the font size setting or the goals changed. `AppContent` calls it when the app goes to the background, because drawing the widgets on start or during use delays the screens.
- [widget-config.ts](src/widgets/widget-config.ts) — `WidgetConfig`, `widgetConfigKey(id)`, `readWidgetConfig(id)`. Only the goal's id is stored; title and dates always come from `saved_dates`. A widget whose goal was deleted shows the year.
- [WidgetConfigurationScreen.tsx](src/widgets/WidgetConfigurationScreen.tsx) — setup screen where the user picks the year or a goal; also opened by reconfiguring a placed widget. Pictures in `setupPictures.ts`; `AppInfoSheet` uses its ground too.

The widget's name reaches an existing `android/` folder only with `npx expo prebuild --platform android --clean`: the library's plugin skips a receiver that is already there.

The widget follows the phone's dark setting, not the app's theme, because Android switches between the two pictures itself.

The picture in the widget picker is `assets/widget-preview.png` (`previewImage`).

The setup screen runs in its own activity, outside `App`: it needs its own `SafeAreaProvider` and `useJuaFont`, and hooks of React Navigation crash there. It handles the back button itself, because otherwise the running app behind it takes the press. Update the widget with `requestWidgetUpdateById`, not the screen's `renderWidget` prop: in the installed version the prop cannot draw `{ light, dark }`.

Click uses `clickAction="OPEN_URI"` with `fillit://` deep links. A goal widget opens the goal list; `DateDetail` stays as an `alias` of `DatesList` in the linking config for widgets drawn before the detail screen was removed.

### Native Plugin & Midnight Auto-Update

- [plugins/withFillitNative.js](plugins/withFillitNative.js) — registers the receiver, injects `scheduleNextMidnight()` into `MainApplication.onCreate`, and `onNewIntent` into `MainActivity`: without it, a widget tapped after Android killed the app in the background opens Home instead of the goal list. It also keeps the screens alive when the font size or the window size changes (`configChanges`; after a font size change React Native measures texts with the old size and cuts them off until a restart, and this limits it to the texts that are drawn again; the display density is left out, because Skia keeps the old one until a restart), locks the widget's setup screen to portrait, and sets the window and dialog colors. It stops prebuild when it cannot find the place to change. It must stay first in `plugins`: the later ones run first, and it changes what they add. The deep link (`scheme`) and the permissions, including the blocked ones the template adds, are in [app.config.js](app.config.js)
- [plugins/templates/MidnightWidgetUpdateReceiver.kt](plugins/templates/MidnightWidgetUpdateReceiver.kt) — redraws the widgets at midnight in the phone's time zone and reschedules. Without the exact alarm permission it sets two alarms, one that also comes while the phone sleeps (up to an hour late) and one within ten minutes; the first to come moves both. While a phone lies on its side it tries again every 15 minutes, because the library draws for the current orientation and the picture would be cut off once upright. It runs also after a reboot and when the time zone or the clock changes. Hermes can keep the old time zone until the app process ends, so right after a trip the date may still follow the old zone.

After `npx expo prebuild --platform android --clean`, the Kotlin file lands in the Android package path and the manifest is updated.

### Build Profiles (eas.json)

| Profile       | Output     | Use                 |
| ------------- | ---------- | ------------------- |
| `development` | Dev Client | Local development   |
| `preview`     | APK        | Device install / QA |
| `production`  | AAB        | Play Store. EAS raises the version code by itself |

## Code Guidelines

- Import icons as `import Ionicons from "@expo/vector-icons/Ionicons"`. The package root pulls every icon font into the app.
- Before creating a new utility/component/hook, check if an equivalent already exists.
- Always use `useTodayStr()` instead of `new Date()` directly in components — it refreshes on app foreground and at midnight.
- `parseDateStr(str)` returns `month` as **0-indexed**. Pass it directly to `new Date(year, month, day)`.
- Text sizes: 13 (labels, weekdays, captions), 14 (dates, hints), 16 (buttons, input values), 20 (sheet and empty-state titles), 22 (screen title). Do not add sizes in between. Exceptions are the large numbers with their units, the scaled home, the widget and its setup screen, and text fitted to a drawing or a fixed height (bubbles, signs, the 17.5 goal title in the list).
- Two fonts, split by role and not by size: `fontFamily: JUA_FONT` (titles, goal names, buttons, numbers with their units, input values, signs and bubbles, the date at the top of Home, anything emphasized) and the phone's default font with `fontWeight: "500"` (other dates, labels, weekdays, hints). Do not add a third font, and do not mix the two inside one phrase. Never set `fontWeight` together with `JUA_FONT`: Jua has one weight, and Android falls back to the default font for 700. Characters missing from Jua (rare syllables, hanja, emoji) come from the default font. The widget and its setup screen follow the same split, but a widget text names the font file, `Jua-Regular`, which the `react-native-android-widget` plugin copies into the native app.
- Everything that can be pressed shows it: buttons with a thick edge move down, the rest fade to `PRESSED_OPACITY`. What sits in a scrolling list waits `LIST_PRESS_DELAY`, so that it does not flash while scrolling. Two places do not fade: the home garden, which answers with its intro, and the name box, which only passes the focus to its input.
- `maxFontSizeMultiplier` does not limit `lineHeight` on Android. Use `allowFontScaling={false}` for a text that has a `lineHeight` and must not grow, or leave the `lineHeight` out above the limit (`naturalLine` in the goal sheets). In a `TextInput`, do not override it with `undefined`: the text becomes invisible (`inputLine` in `AddEditGoalModal`).
- Words: `시작일` and `목표일` for the two dates, `도착` for a goal whose target has passed (the app does not know if it was achieved, so not `완료`). Sentences end in 해요체.
- New spacing is a multiple of 4; 2 and 6 only for small gaps. Existing values often fit a drawing or a height calculation, so do not round them.
- Do not add `useMemo`, `useCallback`, or `React.memo` preemptively. Use only for expensive computation, stable refs required by a memoized child, or `FlatList` items.
- Notification scheduling is handled automatically by `useSavedDates` (after each change) and `AppContent` (on start). Do not schedule reminders from screens or components.
- The app does not ask for the exact alarm permission on purpose. Without it, reminders come between 9 and 10, or later in Doze.
- On Android a view that gets its background color only later can lose its rounded corners; set `collapsable={false}` (see the tiles in `SimpleCalendar`).
- Android `boxShadow` on circular views can render as a square — verify on device after adding shadows to small round elements (e.g. calendar day pills, tab bar dots).
- Widget text and backgrounds only accept hex colors.

## Commit Convention

Conventional commits with Korean or English messages. Common prefixes: `feat:`, `fix:`, `chore:`, `style:`, `refactor:`, `perf:`. Scope examples: `feat(widget):`, `feat(android):`, `style(home):`, `fix(widget):`.
