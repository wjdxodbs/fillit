---
paths:
  - "src/AppContent.tsx"
  - "src/screens/DatesListScreen.tsx"
  - "src/components/goals/**"
  - "src/components/home/*Sheet.tsx"
  - "src/components/ThemeSelector.tsx"
  - "src/components/common/BottomSheet.tsx"
  - "src/hooks/useSavedDates.ts"
  - "src/hooks/useBottomSheet.ts"
  - "src/hooks/goals/**"
  - "src/stores/sheetStore.ts"
  - "src/utils/savedDatesStorage.ts"
  - "src/utils/notifications.ts"
  - "src/types/**"
  - "src/constants/licenses.ts"
---

# 목표와 시트

Skia 그림을 넣거나 고칠 때는 [drawing.md](drawing.md)의 "Skia" 절을 먼저 읽는다.

## 목표 저장

목표(`SavedDate`)는 [useSavedDates.ts](../../src/hooks/useSavedDates.ts)로만 바꾼다. AsyncStorage 읽기와 쓰기는 [savedDatesStorage.ts](../../src/utils/savedDatesStorage.ts)가 맡고, 키는 `saved_dates`다.

- 읽기 실패: `loadError`가 `failed`다. 목록을 읽지 못한 채 저장하면 기존 목표가 지워지므로, 바꾸기 전에 저장소를 다시 읽고 그것도 실패하면 저장하지 않는다.
- 깨진 데이터(JSON이 아니거나 배열이 아님): `readSavedDates`가 `CorruptedDatesError`를 던지고 `loadError`는 `corrupted`다. 다시 읽어도 같으므로 읽기 실패와 나눈다. 빈 목록으로 읽지 말 것. 걸어 둔 알림이 취소되고 다음 저장이 원본을 덮어쓴다. 사용자가 `새로 시작하기`를 고르면 `startOver`가 목록을 비운다.
- 목표가 아닌 항목(`null` 등)은 빼고 읽는다.
- id가 없거나 겹치면 목록의 자리 번호로 새로 붙인다. 앱과 위젯이 따로 읽으므로 무작위로 붙이지 말 것. 읽을 때마다 달라져 알림과 위젯이 목표를 찾지 못한다.
- 없는 날짜(13월 등)는 빈 문자열로 읽는다. 날짜가 깨졌는지는 `goalProgress.ts`의 `hasBrokenDates`로만 판단한다. 화면은 그런 목표를 도착한 목표와 함께 두고, 알림은 걸지 않는다.
- 복사본(Android만): AsyncStorage는 저장 공간이 모자라거나 파일이 깨지면 DB를 통째로 지울 수 있다. 그래서 같은 목록을 앱 폴더의 `saved_dates.json`에도 남기고, `saved_dates`가 없으면 `readSavedDates`가 이 파일로 되살린다. 되살려도 사용자에게 알리지 않는다. iOS에서는 이 폴더가 iCloud에 백업되어 앱 정보의 안내와 달라지므로 만들지 않는다.
  - 저장할 때마다 새 목록으로 바꾸고, 읽을 때 원본과 다르면 다시 맞춘다. 복사본을 쓰지 못해도 목표를 읽고 저장하는 것은 막지 않는다.
  - 목표를 모두 지우면 복사본도 지운다. 바뀐 목록을 복사본에 쓰지 못한 채 DB까지 지워지면 그 전 목록으로 돌아간다.
  - 원본이 깨졌을 때는 복사본을 쓰지 않고, 새로 시작하면 복사본도 지운다. 원본이 없는데 복사본이 깨졌으면 빈 목록으로 읽고, 복사본을 읽지 못하면 읽기 실패로 다룬다.
  - 복사본을 바로 덮어쓰지 말 것. 쓰기 전에 파일이 비워져, 공간이 없으면 복사본까지 사라진다. 임시 파일에 쓴 뒤 바꾼다.
  - 읽기와 쓰기는 `inOrder`로 차례로 한다. 겹치면 되살린 옛 목록이 방금 저장한 목록을 덮을 수 있다. `inOrder` 안에서 `readSavedDates`나 `writeSavedDates`를 부르지 말 것. 서로 기다려 멈춘다.
  - 쓰던 목표, 테마, 위젯 설정은 복사하지 않는다. 그래서 DB가 지워지면 목표 위젯은 올해를 보여준다.
- 백업: 이렇게 읽으면서 빠지거나 바뀐 내용이 있으면 `writeSavedDates`가 덮어쓰기 전에 원본을 `saved_dates.backup.*` 키에 남긴다. 남기지 못하면 저장하지 않는다. 읽을 때 백업하지 말 것. 저장 공간이 없으면 멀쩡한 목표와 위젯까지 막힌다. 백업을 되살리는 화면은 없다.
- 쓰던 목표(`goal_draft`): `AddEditGoalModal`이 내용이 바뀔 때마다 남기고, 저장하거나 닫으면 지운다. 새 창도 처음에 지우므로, 남은 내용을 확인하기 전에는 창을 열지 말 것. 앱이 꺼졌다 켜지면 `DatesListScreen`이 목록을 읽은 뒤 창을 다시 연다. 저장 함수는 남기지 않고 새 화면의 것을 넘긴다.
- `date` 필드 하나만 있는 옛 데이터는 `baseDate`와 `targetDate`로 옮겨 읽는다.
- `useSavedDates`는 부를 때마다 목록을 따로 가지고, 저장할 때 그 목록 전체를 쓴다. 두 곳에서 저장하면 옛 목록이 덮어써 목표가 사라질 수 있다. 그래서 저장은 `DatesListScreen`에서만 하고, 시트에는 저장 함수를 넘긴다. `writeSavedDates`를 직접 부르지 말 것. 위젯 설정 화면은 읽기만 한다.
- 목표에 필드를 더하면 `src/types/index.ts`의 `SavedDate`, `savedDatesStorage.ts`의 `migrateSavedDates`와 `readGoalDraft`, `useGoalForm`(초기값과 `isDirty`), `AddEditGoalModal`(`writeGoalDraft`와 `handleSave`)을 함께 고친다. `migrateSavedDates`에 없는 필드는 읽을 때 오류 없이 빠지고, 다음에 저장할 때 지워진다.

## 알림

[notifications.ts](../../src/utils/notifications.ts)가 목표일 하루 전과 당일 오전 9시에 알림을 건다. 채널은 `goal-reminders`다.

- 예약은 목표가 바뀔 때마다 `useSavedDates`가, 앱을 켤 때마다 `AppContent`가 전체를 다시 건다. 앱을 강제로 멈추면 예약이 지워지기 때문이다.
- 켤 때는 아직 허용되지 않았고 `canAskAgain`이 true일 때만 권한을 묻는다. 이미 허용했거나 더 물을 수 없을 때 요청하면 Android가 보이지 않는 권한 화면을 띄워, 켤 때마다 앱이 잠깐 멈춘다.
- 더 물을 수 없게 된 뒤에는 앱 정보 시트에서 켠다. `offerNotifications`는 목표를 저장했을 때 알림이 꺼져 있으면 안내 창을 한 번만 띄우고, 그 창에서도 켤 수 있다.
- 사용자가 직접 켤 때(`showNotificationSettings`)는 `canAskAgain`이 false여도 먼저 권한을 요청한다. 권한 창이 뜰 수 있기 때문이다.
- 목표를 지우면 예약뿐 아니라 이미 와 있는 알림도 지운다. 남아 있는 목표의 온 알림은 건드리지 않는다. 날짜가 깨진 목표는 지운 목표처럼 다룬다.
- 알림 id는 목표 id 뒤에 `_d1`이나 `_dday`를 붙인다. 알림을 더하면 새 접미사를 `REMINDER_ID_SUFFIX`에도 넣는다. 빠지면 알림을 눌러도 목표 목록이 열리지 않고, 목표를 지워도 예약이 남는다.
- 정확한 알람(`SCHEDULE_EXACT_ALARM`)을 켜 달라고 묻는 코드를 넣지 말 것. 일부러 묻지 않는다. 꺼져 있으면 알림이 9시와 10시 사이에 오고, Doze에서는 더 늦는다.

## 앱을 켤 때와 떠날 때 (`AppContent`)

- 스플래시는 `NavigationContainer`가 준비될 때까지 둔다.
- 위젯은 앱을 떠날 때 다시 그린다([widget-native.md](widget-native.md)).

## 목표 화면 (`DatesListScreen`)

- 그날의 하늘과 같은 색의 헤더(`목표`, 개수, `+`)를 위에 고정해 직접 그린다.
- 목록은 `SectionList` 안에서 이어지는 풍경 하나다. 진행 중인 목표마다 언덕 하나(`GoalListItem`)에서 여행자가 깃발을 향해 걷고, 목표일이 가까운 것부터 놓는다.
- 글자는 모든 언덕에서 같다. 첫 언덕만 그림이 더 크고 위에 하늘이 있다.
- 마지막 언덕은 도착한 목표(`ArrivedGoalItem`)가 있는 들판으로 이어진다. 최근 것부터 3개를 보여주고 나머지는 `N개 더 보기`로 연다. 남는 높이는 나무와 작물로 채운다.
- `EmptyGoalPath`는 진행 중인 목표가 없을 때(목표가 없거나 모두 도착)와 목표를 읽지 못했을 때, 저장된 목표가 깨졌을 때 나온다. 이때는 `+`도 가운데 버튼과 같은 일(다시 불러오기, 새로 시작할지 묻기)을 한다. 읽는 동안에는 하늘과 들판의 색만 칠한다.
- 새 목표를 저장하면 그 언덕이 보이게 목록을 옮긴다. 목표일 순서로 놓여 화면 밖에 생길 수 있기 때문이다.
- 목표를 누르면 `GoalItemMenu`가 열린다. `⋮`는 같은 버튼 안의 아이콘일 뿐이다. `+`와 `수정`은 `AddEditGoalModal`을 연다.
- 목록은 땅 바로 위에서 배경색으로 흐려져, 카드가 집과 깃발 뒤로 지나가지 않는다.
- `GoalListItem`은 `React.memo`로 감싼 줄이다. RN 뷰가 언덕 색을 칠하고, 투명한 Skia 띠가 능선, 작물, 여행자, 깃발을 그리고, 그 위에 RN 글자를 얹는다. 줄마다 능선 뒤에 앞 언덕의 아래쪽 색을 칠해 이음새가 보이지 않는다.
- [HillBackdrop.tsx](../../src/components/goals/HillBackdrop.tsx)는 글자 뒤의 언덕 색, 그라데이션, 그림이다. `GoalListItem`, `GoalItemMenu`, `AddEditGoalModal`이 함께 쓴다.
- [SoilButton.tsx](../../src/components/goals/SoilButton.tsx)는 목표 시트와 위젯 설정 화면의 두꺼운 버튼이다.

## 시트 공통

`ThemeSheet`, `AppInfoSheet`, `GoalItemMenu`, `AddEditGoalModal`에 적용된다.

- `Modal`을 쓰지 말 것. `AppContent`의 `SheetHost`가 앱 전체 위에 그린다. `Modal`의 창은 Android 3버튼 바를 폰 설정에 따라 칠해서 흙 아래에 흰 띠가 남았다.
- 열린 시트는 [sheetStore.ts](../../src/stores/sheetStore.ts) 하나에 시트마다 다른 필드로 둔다. 한 시트가 닫히는 동안 다른 시트가 열리기 때문이다.
- `AppContent`는 두 경우에 시트를 닫는다.
  - 내비게이션 상태가 바뀔 때마다 `AddEditGoalModal`만 빼고 모두 닫는다. 위젯의 딥링크나 알림을 눌렀을 때 시트가 다른 화면 위에 남지 않게 한다. `AddEditGoalModal`은 닫으면 쓰던 내용이 사라지므로 열어 둔다.
  - Android가 화면을 새로 만들 때(언어나 디스플레이 크기 설정 변경)는 `AddEditGoalModal`까지 모두 닫는다. 남겨 두면 옛 화면의 목록에 저장하고, 그다음 저장이 그 목표를 지운다. 쓰던 내용(`goal_draft`)은 지우지 않아 목표 화면을 열면 다시 나온다.
- 틀은 [BottomSheet.tsx](../../src/components/common/BottomSheet.tsx)이고, [useBottomSheet.ts](../../src/hooks/useBottomSheet.ts)의 값을 그대로 펼쳐 넘긴다. 시트는 열려 있는 동안만 마운트되고, 이 훅이 높이를 재서 그만큼 올리고 내린다. 동작 줄이기를 켰으면 제자리에서 흐려졌다 나타난다.
- 배경과 시트는 시트가 다 올라온 뒤에만 눌린다. 목표를 빠르게 두 번 눌러도 시트가 닫히거나 시트의 버튼이 눌리지 않게 한다.
- 닫으면서 다른 일을 할 때는 `close`를 쓴다. 다음 시트는 `if (close())`로 바로 열고, 확인 창은 `close(콜백)`으로 다 닫힌 뒤에 띄운다. 이미 닫히는 중이면 `close`가 false를 돌려준다. 확인하지 않으면 빠르게 누른 두 동작이 모두 실행된다.
- 제목에 `headingRef`를 단다. 시트가 다 올라오면 스크린 리더가 그리로 옮겨 간다.

## 목표 메뉴 (`GoalItemMenu`)

깊은 흙 위에 목표의 언덕이 있고, 흙 속에 기간, 하루 한 칸인 밭, `수정`과 `삭제`가 있다. 도착한 목표에는 `삭제`만 있다.

- 날짜가 비었거나 깨진 목표도 열려야 한다. 그래야 지울 수 있다. 이때는 제목과 `삭제`만 보여준다.
- 깨진 날짜로 `getHillColors`를 부르지 말 것. 달이 `NaN`이면 오류를 던진다.
- 시트가 높아져, 그 위로 눌러서 닫을 배경이 남지 않으면 밭을 뺀다. 수정할 때마다 목표일을 더 미룰 수 있어 목표의 길이에는 한도가 없다.

## 추가/수정 시트 (`AddEditGoalModal`)

위에 언덕이 있고, 흙 속에 이름, 시작일, 목표일 칸과 달력이 있다. 컴포넌트 이름에 `Modal`이 있지만 RN의 `Modal`은 쓰지 않는다.

- 달력은 늘 열려 있어 달력 때문에 시트의 높이가 바뀌지 않는다. 키보드는 달력과 버튼만 가리므로 키보드를 피하는 처리를 넣지 말 것. 입력 칸을 더하면 달력 위에 두고, 시트의 크기를 고르는 `ROOMY_HEIGHT`와 `COMPACT_HEIGHT`를 다시 잰다.
- 낮은 화면에서는 크기를 줄이고, 그래도 넘치면 버튼 위쪽 전체가 스크롤된다. 높이가 남으면 날짜 칸을 48dp까지 키운다.
- 날짜 규칙과 달력이 보여줄 값은 [useGoalForm](../../src/hooks/goals/useGoalForm.ts)이 정한다. 목표일은 내일 이후이면서 시작일보다 뒤여야 하고, 오늘부터 3년 뒤까지 고를 수 있다. 시작일은 1년 전까지 고를 수 있다. 목표에 이미 있는 날짜는 이 범위를 벗어나도 그대로 둘 수 있다. 다만 시트를 연 채 자정을 넘기면, 새로 고른 목표일은 오늘이 됐을 때, 원래 목표일은 지났을 때 다시 고르게 한다.

달력([SimpleCalendar.tsx](../../src/components/goals/SimpleCalendar.tsx)):

- 하루가 흙 한 칸이다. 시작일과 목표일은 크림색이고, 그 사이의 날은 목표일이 있는 달의 작물 색이다.
- 연월을 누르면 열두 달이 나오고, 그동안 화살표는 한 해씩 옮긴다. 날짜의 자리를 그대로 두어 시트의 높이가 바뀌지 않는다.
- 날짜는 `YYYY-MM-DD` 문자열로 넘긴다. 그래야 이름을 쓰는 동안 `React.memo`가 통한다. 함께 넘기는 `date`와 콜백도 `useMemo`와 `useCallback`으로 유지한다.
- 한 달의 주는 `useCalendarGrid`가 만든다.

## 앱 정보 시트 (`AppInfoSheet`)

테마 시트 맨 아래의 `앱 정보`로 연다. 알림이 켜져 있는지와 켜는 방법, 위젯을 놓는 방법, 개인정보, 문의, 라이선스, 버전을 보여준다.

- 버전은 `package.json`에서 읽는다. `app.config.js`도 같은 값을 읽는다.
- 라이선스 목록은 [licenses.ts](../../src/constants/licenses.ts)에 있다.
