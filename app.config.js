const widgetConfig = {
  widgets: [
    {
      name: "FillitGrass",
      label: "잔디 (FillIt)",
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

module.exports = {
  expo: {
    name: "FillIt",
    slug: "fillit",
    version: "1.0.0",
    orientation: "portrait",
    icon: "./assets/logo.png",
    userInterfaceStyle: "automatic",
    newArchEnabled: true,
    splash: {
      image: "./assets/splash-logo.png",
      resizeMode: "contain",
      backgroundColor: "#000000",
    },
    ios: {
      supportsTablet: true,
    },
    android: {
      adaptiveIcon: {
        foregroundImage: "./assets/logo.png",
        backgroundColor: "#000000",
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
      ["react-native-android-widget", widgetConfig],
      [
        "expo-notifications",
        // Android는 아이콘의 투명도만 쓴다. 배경이 투명한 흰색 그림이어야 한다
        { icon: "./assets/notification-icon.png", color: "#00C49A" },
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
