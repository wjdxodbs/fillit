const { version } = require("./package.json");

// 두 위젯에 같은 값
const gardenWidget = {
  description: "올해의 밭이나 목표까지 가는 길",
  // 홈 화면의 칸을 다 합친 너비가 이보다 좁으면 위젯 목록에 나오지 않는다
  minWidth: "250dp",
  targetCellWidth: 4,
  // 갤럭시는 최대 높이를 정해도 세 줄까지 늘어난다. 크기를 바꾸지 못하게 하고 두 크기를 따로 둔다
  resizeMode: "none",
  updatePeriodMillis: 0,
  widgetFeatures: "reconfigurable",
};

const widgetConfig = {
  // 위젯은 앱이 불러온 글꼴을 쓰지 못해 네이티브 앱에도 넣는다
  fonts: ["./assets/fonts/Jua-Regular.ttf"],
  // 이름을 바꾸면 이미 놓인 위젯이 사라진다. 더하거나 빼면 widget-task-handler.tsx와 자정 receiver도 고친다
  widgets: [
    {
      ...gardenWidget,
      name: "FillitGrass",
      label: "정원 4x2",
      previewImage: "./assets/widget-preview.png",
      // 이 높이가 가로 화면의 낮은 줄로 세 줄이 되면 런처가 아래의 칸 수를 버리고 세 줄로 놓는다.
      // 더 낮추면 칸 수를 모르는 Android 11 이하에서 한 줄이 될 수 있다
      minHeight: "80dp",
      targetCellHeight: 2,
    },
    {
      ...gardenWidget,
      name: "FillitGrassLow",
      label: "정원 4x1",
      previewImage: "./assets/widget-preview-low.png",
      // 런처가 가로 화면의 낮은 줄(63dp쯤)로도 따지므로 그보다 작아야 한 줄이 된다
      minHeight: "40dp",
      targetCellHeight: 1,
    },
  ],
};

// 로고 뒤의 하늘색
const LOGO_BACKGROUND = "#BEE1F9";

const SPLASH_IMAGE = "./assets/splash-logo.png";

module.exports = {
  expo: {
    name: "Fillit",
    slug: "fillit",
    // 위젯을 누르면 여는 주소(fillit://)
    scheme: "fillit",
    version,
    orientation: "portrait",
    icon: "./assets/logo.png",
    userInterfaceStyle: "automatic",
    ios: {
      supportsTablet: true,
    },
    android: {
      adaptiveIcon: {
        // 폰마다 다른 모양으로 가장자리를 잘라 내므로 logo.png보다 그림이 작다
        foregroundImage: "./assets/adaptive-foreground.png",
        // Android 13부터 있는 테마 아이콘. 투명도만 쓴다
        monochromeImage: "./assets/adaptive-monochrome.png",
        backgroundColor: LOGO_BACKGROUND,
      },
      // 켜면 Android 13~15에서 시트를 닫으려고 누른 뒤로 가기에 앱이 닫힌다(react-native#58407). 고쳐진 RN으로 올린 뒤에 켠다
      predictiveBackGestureEnabled: false,
      package: "com.wjdxodbs.fillit",
      permissions: [
        // 재부팅 뒤 자정 알람을 다시 건다
        "RECEIVE_BOOT_COMPLETED",
        // Android 12와 13에서 목표 알림과 자정 위젯 갱신이 제시간에 온다. 14부터는 사용자가 켜야 한다
        "SCHEDULE_EXACT_ALARM",
      ],
      // 템플릿과 라이브러리가 넣지만 쓰지 않는 권한
      blockedPermissions: [
        "READ_EXTERNAL_STORAGE",
        "WRITE_EXTERNAL_STORAGE",
        "SYSTEM_ALERT_WINDOW",
        // 서버가 보내는 푸시. 목표 알림은 폰 안에서 예약한다
        "com.google.android.c2dm.permission.RECEIVE",
        // 어떤 링크로 설치했는지 확인
        "com.google.android.finsky.permission.BIND_GET_INSTALL_REFERRER_SERVICE",
        // 앱 아이콘의 배지 숫자. 제조사마다 권한이 다르다
        "READ_APP_BADGE",
        "com.anddoes.launcher.permission.UPDATE_COUNT",
        "com.htc.launcher.permission.READ_SETTINGS",
        "com.htc.launcher.permission.UPDATE_SHORTCUT",
        "com.huawei.android.launcher.permission.CHANGE_BADGE",
        "com.huawei.android.launcher.permission.READ_SETTINGS",
        "com.huawei.android.launcher.permission.WRITE_SETTINGS",
        "com.majeur.launcher.permission.UPDATE_BADGE",
        "com.oppo.launcher.permission.READ_SETTINGS",
        "com.oppo.launcher.permission.WRITE_SETTINGS",
        "com.sec.android.provider.badge.permission.READ",
        "com.sec.android.provider.badge.permission.WRITE",
        "com.sonyericsson.home.permission.BROADCAST_BADGE",
        "com.sonymobile.home.permission.PROVIDER_INSERT_BADGE",
        "me.everything.badger.permission.BADGE_COUNT_READ",
        "me.everything.badger.permission.BADGE_COUNT_WRITE",
      ],
    },
    plugins: [
      // 같은 파일을 고치는 플러그인은 뒤에 적은 것부터 실행된다. 아래의 위젯 플러그인이 넣은 화면을 고치므로 맨 앞에 둔다
      "./plugins/withFillitNative.js",
      [
        "expo-splash-screen",
        {
          image: SPLASH_IMAGE,
          // Android 12부터 있는 스플래시 아이콘의 전체 크기. 섬은 잘리지 않는 가운데 원 안에 들어간다
          imageWidth: 288,
          backgroundColor: LOGO_BACKGROUND,
          // 홈의 밤하늘색. 그림을 빼면 하늘색이 깔린 라이트용 그림이 쓰인다
          dark: { image: SPLASH_IMAGE, backgroundColor: "#0E1740" },
        },
      ],
      [
        "expo-navigation-bar",
        {
          // 시스템이 3버튼 자리에 덮는 반투명 막을 끈다. 땅의 흙색이 버튼 자리까지 이어져야 한다
          enforceContrast: false,
          // 흙은 테마와 상관없이 어두워 버튼을 늘 밝게 한다
          style: "light",
        },
      ],
      ["react-native-android-widget", widgetConfig],
      [
        "expo-notifications",
        // Android는 아이콘의 투명도만 쓴다. 배경이 투명한 흰색 그림이어야 한다
        { icon: "./assets/notification-icon.png", color: "#4CBB57" },
      ],
    ],
    extra: {
      eas: {
        projectId: "67b1c8a4-6096-4449-ab31-4d5284e065b9",
      },
    },
  },
};
