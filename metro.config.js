const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);

// Skia 2.2.12의 동영상 모듈은 불러오는 순간 react-native-reanimated를 호출해서,
// 설치하지 않은 앱은 시작하자마자 멈춘다. 동영상은 쓰지 않으므로 빈 모듈로 바꾼다.
// react-native-reanimated를 설치하면 이 설정은 지워도 된다.
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (
    moduleName === "./useVideoLoading" &&
    context.originModulePath.includes("react-native-skia")
  ) {
    return { type: "empty" };
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
