const widgetConfig = {
  widgets: [
    {
      name: "FillitGrass",
      label: "잔디 (Fillit)",
      description: "1년 잔디 또는 목표일 잔디",
      minWidth: "360dp",
      minHeight: "110dp",
      targetCellWidth: 4,
      targetCellHeight: 2,
      resizeMode: "horizontal|vertical",
      updatePeriodMillis: 0,
      widgetFeatures: "reconfigurable",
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
    version: "1.0.0",
    orientation: "portrait",
    icon: "./assets/logo.png",
    userInterfaceStyle: "automatic",
    newArchEnabled: true,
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
      edgeToEdgeEnabled: true,
      predictiveBackGestureEnabled: false,
      package: "com.wjdxodbs.fillit",
    },
    // 시스템이 3버튼 자리에 덮는 반투명 막을 끈다. 땅의 흙색이 버튼 자리까지 이어져야 한다
    androidNavigationBar: {
      enforceContrast: false,
    },
    plugins: [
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
      ["react-native-android-widget", widgetConfig],
      [
        "expo-notifications",
        // Android는 아이콘의 투명도만 쓴다. 배경이 투명한 흰색 그림이어야 한다
        { icon: "./assets/notification-icon.png", color: "#4CBB57" },
      ],
      "./plugins/withFillitNative.js",
    ],
    extra: {
      eas: {
        projectId: "67b1c8a4-6096-4449-ab31-4d5284e065b9",
      },
    },
  },
};
