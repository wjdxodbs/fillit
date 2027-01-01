const {
  AndroidConfig,
  withAndroidColors,
  withAndroidColorsNight,
  withAndroidManifest,
  withAndroidStyles,
  withGradleProperties,
  withMainActivity,
  withMainApplication,
  withDangerousMod,
} = require("expo/config-plugins");
const path = require("path");
const fs = require("fs");

const SCHEDULE_BLOCK = `    try {
      MidnightWidgetUpdateReceiver.scheduleNextMidnight(this)
    } catch (e: Exception) {
      android.util.Log.e("MainApplication", "scheduleNextMidnight failed", e)
    }
`;
/** 위젯이 없을 때 켠 앱은 자정 알람을 걸지 않으므로, 위젯을 처음 놓을 때 건다 */
const getWidgetEnabledBlock = (androidPackage) => `    @Override
    public void onEnabled(android.content.Context context) {
        super.onEnabled(context);
        ${androidPackage}.MidnightWidgetUpdateReceiver.scheduleNextMidnight(context);
    }
`;
const NEW_INTENT_BLOCK = `  // 뒤에서 종료된 앱이 되살아날 때 처음 실행한 주소가 아니라 방금 누른 위젯의 주소를 읽게 한다
  override fun onNewIntent(intent: android.content.Intent) {
    setIntent(intent)
    super.onNewIntent(intent)
  }

`;

/**
 * 앱 화면이 이런 변경을 직접 받게 한다. 빠진 것이 바뀌면 화면이 새로 만들어져 쓰던 내용이 사라진다.
 * 글자 크기를 바꾸면 React Native가 옛 크기로 잰 자리에 새 크기의 글자를 그려, 앱을 다시 켤 때까지 잘린다. fontScale을 넣으면 그동안 다시 그리는 글자만 잘린다
 */
const MAIN_CONFIG_CHANGES =
  "keyboard|keyboardHidden|orientation|screenSize|smallestScreenSize|screenLayout|uiMode|fontScale";

// 삭제 확인처럼 폰이 그리는 창에서 할 일을 나타내는 버튼의 색
const ACCENT_COLOR = { light: "#c41f45", dark: "#ff9db1" };

/** 자정에 위젯을 다시 그리는 receiver를 AndroidManifest에 등록 */
function withFillitReceiver(config) {
  return withAndroidManifest(config, (config) => {
    const app = AndroidConfig.Manifest.getMainApplicationOrThrow(
      config.modResults,
    );
    const name = ".MidnightWidgetUpdateReceiver";
    app.receiver = [
      ...(app.receiver ?? []).filter((r) => r.$["android:name"] !== name),
      {
        // 자정 알람은 이 receiver를 직접 부르므로 시스템이 보내는 것만 적는다
        $: { "android:name": name, "android:exported": "false" },
        "intent-filter": [
          {
            action: [
              "android.intent.action.BOOT_COMPLETED",
              "android.intent.action.TIMEZONE_CHANGED",
              "android.intent.action.TIME_SET",
            ].map((action) => ({ $: { "android:name": action } })),
          },
        ],
      },
    ];
    return config;
  });
}

// Android 16은 태블릿이나 펼친 폴더블에서 세로 고정을 무시한다. targetSdk 36까지만 이 값으로 되돌릴 수 있다
const KEEP_PORTRAIT = {
  "android:name": "android.window.PROPERTY_COMPAT_ALLOW_RESTRICTED_RESIZABILITY",
  "android:value": "true",
};

/** 쓰던 내용을 지키고, 모든 화면을 세로로 고정 */
function withFillitActivities(config) {
  return withAndroidManifest(config, (config) => {
    const app = AndroidConfig.Manifest.getMainApplicationOrThrow(
      config.modResults,
    );
    const setAttributes = (name, attributes) => {
      const activity = app.activity?.find((a) => a.$["android:name"] === name);
      if (!activity) throw new Error(`화면을 찾지 못했습니다: ${name}`);
      Object.assign(activity.$, attributes);
    };
    setAttributes(".MainActivity", {
      "android:configChanges": MAIN_CONFIG_CHANGES,
    });
    setAttributes(".WidgetConfigurationActivity", {
      "android:configChanges": MAIN_CONFIG_CHANGES,
      "android:screenOrientation": "portrait",
    });
    app.property = [
      ...(app.property ?? []).filter(
        ({ $ }) => $["android:name"] !== KEEP_PORTRAIT["android:name"],
      ),
      { $: KEEP_PORTRAIT },
    ];
    return config;
  });
}

/** 화면이 그려지기 전의 창을 흰색 대신 하늘색으로 하고, 확인 창의 취소와 할 일을 다른 색으로 구분 */
function withFillitStyles(config) {
  const setAccent = (color) => (config) => {
    config.modResults = AndroidConfig.Colors.assignColorValue(
      config.modResults,
      { name: "colorAccent", value: color },
    );
    return config;
  };
  config = withAndroidColors(config, setAccent(ACCENT_COLOR.light));
  config = withAndroidColorsNight(config, setAccent(ACCENT_COLOR.dark));
  return withAndroidStyles(config, (config) => {
    const cancelButton = {
      name: "FillitAlertCancelButton",
      parent: "Widget.AppCompat.Button.ButtonBar.AlertDialog",
    };
    const alert = {
      name: "FillitAlert",
      parent: "ThemeOverlay.AppCompat.Dialog.Alert",
    };
    const appTheme = AndroidConfig.Styles.getAppThemeGroup();
    const items = [
      [cancelButton, "android:textColor", "?android:attr/textColorSecondary"],
      [alert, "buttonBarNegativeButtonStyle", "@style/FillitAlertCancelButton"],
      [appTheme, "alertDialogTheme", "@style/FillitAlert"],
      [appTheme, "colorAccent", "@color/colorAccent"],
      [appTheme, "android:windowBackground", "@color/splashscreen_background"],
    ];
    for (const [parent, name, value] of items) {
      config.modResults = AndroidConfig.Styles.assignStylesValue(
        config.modResults,
        { add: true, parent, name, value },
      );
    }
    return config;
  });
}

const GRADLE_PROPERTIES = {
  // Windows에서 C++ 중간 파일의 경로가 길이 한도를 넘으면 빌드가 멈춘다. CMake가 경로를 줄이게 둔다
  "expo.android.cmakeObjectPathMax": "0",
  // 쓰지 않는 코드와 리소스를 출시용 빌드에서 뺀다
  "android.enableMinifyInReleaseBuilds": "true",
  "android.enableShrinkResourcesInReleaseBuilds": "true",
  // 위젯 라이브러리가 쓰는 WorkManager의 보존 규칙이 옛 방식이다. 켜 두면 R8이 생성자를 지워 앱이 켜지자마자 종료된다
  "android.r8.strictFullModeForKeepRules": "false",
  // 앱에 GIF와 WebP 이미지가 없어 RN의 디코더를 뺀다. <Image>로 쓰게 되면 다시 켠다
  "expo.gif.enabled": "false",
  "expo.webp.enabled": "false",
};

/** gradle.properties에 빌드 설정을 적는다 */
function withFillitGradleProperties(config) {
  return withGradleProperties(config, (config) => {
    config.modResults = [
      ...config.modResults.filter(({ key }) => !(key in GRADLE_PROPERTIES)),
      ...Object.entries(GRADLE_PROPERTIES).map(([key, value]) => ({
        type: "property",
        key,
        value,
      })),
    ];
    return config;
  });
}

/** 파일에서 marker를 찾아 바로 뒤에 code를 넣는다. 자리가 없으면 조용히 빠지지 않게 멈춘다 */
function insertAfter(contents, marker, code) {
  if (contents.includes(code)) return contents;
  if (!contents.includes(marker)) {
    throw new Error(`코드를 넣을 자리를 찾지 못했습니다: ${marker.trim()}`);
  }
  return contents.replace(marker, `${marker}${code}`);
}

/** 앱을 켤 때 자정 알람을 거는 코드를 MainApplication.kt에 추가 */
function withFillitMainApplication(config) {
  return withMainApplication(config, (config) => {
    config.modResults.contents = insertAfter(
      config.modResults.contents,
      "ApplicationLifecycleDispatcher.onApplicationCreate(this)\n",
      SCHEDULE_BLOCK,
    );
    return config;
  });
}

/** 새로 받은 딥링크를 저장하는 onNewIntent를 MainActivity.kt에 추가 */
function withFillitMainActivity(config) {
  return withMainActivity(config, (config) => {
    config.modResults.contents = insertAfter(
      config.modResults.contents,
      "class MainActivity : ReactActivity() {\n",
      NEW_INTENT_BLOCK,
    );
    return config;
  });
}

/** receiver의 Kotlin 파일을 안드로이드 패키지 경로에 복사 */
function withFillitReceiverFile(config) {
  return withDangerousMod(config, [
    "android",
    (config) => {
      const { projectRoot, platformProjectRoot } = config.modRequest;
      const fileName = "MidnightWidgetUpdateReceiver.kt";
      const outDir = path.join(
        platformProjectRoot,
        "app/src/main/java",
        ...config.android.package.split("."),
      );
      fs.mkdirSync(outDir, { recursive: true });
      fs.copyFileSync(
        path.join(projectRoot, "plugins/templates", fileName),
        path.join(outDir, fileName),
      );
      return config;
    },
  ]);
}

/** 위젯 라이브러리가 만든 위젯 클래스마다, 처음 놓일 때 자정 알람을 거는 코드를 추가 */
function withFillitWidgetProviders(config) {
  return withDangerousMod(config, [
    "android",
    (config) => {
      const androidPackage = config.android.package;
      const widgetDir = path.join(
        config.modRequest.platformProjectRoot,
        "app/src/main/java",
        ...androidPackage.split("."),
        "widget",
      );
      for (const fileName of fs.readdirSync(widgetDir)) {
        const filePath = path.join(widgetDir, fileName);
        const contents = insertAfter(
          fs.readFileSync(filePath, "utf8"),
          "extends RNWidgetProvider {\n",
          getWidgetEnabledBlock(androidPackage),
        );
        fs.writeFileSync(filePath, contents);
      }
      return config;
    },
  ]);
}

/** 자정 위젯 갱신, 위젯을 눌러 앱 열기, 화면과 확인 창의 모습에 필요한 네이티브 설정 */
module.exports = (config) =>
  [
    withFillitReceiver,
    withFillitActivities,
    withFillitStyles,
    withFillitGradleProperties,
    withFillitMainApplication,
    withFillitMainActivity,
    withFillitReceiverFile,
    withFillitWidgetProviders,
  ].reduce((current, plugin) => plugin(current), config);
