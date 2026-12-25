import React, { useEffect, useMemo, useState } from "react";
import {
  AppState,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { LinearGradient } from "expo-linear-gradient";
import {
  useSafeAreaFrame,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { version } from "../../../package.json";
import { SHEET_MAX_FONT_SCALE } from "../../constants/fontScale";
import {
  DEEP_SOIL_COLORS,
  SIGN_COLORS,
  SOIL_INK_COLORS,
  tintNight,
} from "../../constants/gardenPalette";
import { LICENSE_TEXT } from "../../constants/licenses";
import { LIST_PRESS_DELAY, PRESSED_OPACITY } from "../../constants/press";
import { useBottomSheet } from "../../hooks/useBottomSheet";
import { HOME_SIDE_MARGIN } from "../../hooks/useHomeLayout";
import { JUA_FONT } from "../../hooks/useJuaFont";
import { useTodayStr } from "../../hooks/useTodayStr";
import { useSheetStore } from "../../stores/sheetStore";
import { useTheme } from "../../stores/themeStore";
import { fromDateStr } from "../../utils/dateUtils";
import {
  areNotificationsOn,
  showNotificationSettings,
} from "../../utils/notifications";
import { getYearProgress } from "../../utils/yearProgress";
import {
  SETUP_HEADROOM,
  SETUP_TURF_HEIGHT,
  createSetupGroundPicture,
} from "../../widgets/setupPictures";
import { BottomSheet } from "../common/BottomSheet";
import { StaticPicture } from "../common/StaticPicture";
import { getSkyColor } from "../goals/scene/hills";

const IS_ANDROID = process.env.EXPO_OS === "android";
/** 나무와 집 위로 보이는 하늘까지의 높이 */
const SKY_HEIGHT = SETUP_HEADROOM + 16;
/** 창이 길어도 눌러서 닫을 수 있게 위에 남기는 높이 */
const MIN_BACKDROP_HEIGHT = 72;

type InfoRowProps = {
  title: string;
  text: string;
  /** 제목 옆 팻말에 쓰는 지금 상태 */
  sign?: string;
  icon?: React.ComponentProps<typeof Ionicons>["name"];
  isExpanded?: boolean;
  onPress?: () => void;
};

function InfoRow({
  title,
  text,
  sign,
  icon,
  isExpanded,
  onPress,
}: InfoRowProps) {
  const content = (
    <>
      <View style={styles.rowTitle}>
        <Text
          maxFontSizeMultiplier={SHEET_MAX_FONT_SCALE}
          style={styles.rowTitleText}
        >
          {title}
        </Text>
        {sign && (
          <View style={styles.sign}>
            <Text
              maxFontSizeMultiplier={SHEET_MAX_FONT_SCALE}
              style={styles.signText}
            >
              {sign}
            </Text>
          </View>
        )}
        {icon && (
          <Ionicons
            name={icon}
            size={18}
            color={SOIL_INK_COLORS.sub}
            style={styles.icon}
          />
        )}
      </View>
      <Text maxFontSizeMultiplier={SHEET_MAX_FONT_SCALE} style={styles.rowText}>
        {text}
      </Text>
    </>
  );
  if (!onPress) {
    return (
      <View accessible style={styles.row}>
        {content}
      </View>
    );
  }
  return (
    <Pressable
      onPress={onPress}
      unstable_pressDelay={LIST_PRESS_DELAY}
      accessibilityRole="button"
      accessibilityLabel={[title, sign, text].filter(Boolean).join(", ")}
      accessibilityState={{ expanded: isExpanded }}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      {content}
    </Pressable>
  );
}

const closeInfo = () => useSheetStore.setState({ isInfoOpen: false });

/** 알림 상태, 위젯 놓는 법, 개인정보, 라이선스를 알려 주는 창. 테마 창에서 연다 */
export function AppInfoSheet() {
  const { close, headingRef, ...sheet } = useBottomSheet(closeInfo);
  const { isDark } = useTheme();
  const { width, height } = useSafeAreaFrame();
  const insets = useSafeAreaInsets();
  const todayStr = useTodayStr();
  const date = useMemo(
    () => ({
      yearRatio: getYearProgress(fromDateStr(todayStr)).ratio,
      isDark,
    }),
    [todayStr, isDark],
  );
  const groundPicture = useMemo(
    () => createSetupGroundPicture(width, date),
    [width, date],
  );
  const [isNotificationOn, setIsNotificationOn] = useState<boolean>();
  const [showsLicenses, setShowsLicenses] = useState(false);

  // 폰 설정이나 권한 창에 다녀오면 다시 확인한다
  useEffect(() => {
    const refresh = () => {
      areNotificationsOn().then(setIsNotificationOn, () => {
        // 확인하지 못하면 켜짐과 꺼짐을 적지 않는다
      });
    };
    refresh();
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") refresh();
    });
    return () => subscription.remove();
  }, []);

  return (
    <BottomSheet
      {...sheet}
      close={close}
      style={{ backgroundColor: getSkyColor("bottom", date) }}
    >
      <LinearGradient
        colors={[
          tintNight(DEEP_SOIL_COLORS.top, isDark),
          tintNight(DEEP_SOIL_COLORS.bottom, isDark),
        ]}
        style={[
          styles.soil,
          { maxHeight: height - insets.top - MIN_BACKDROP_HEIGHT - SKY_HEIGHT },
        ]}
      >
        <ScrollView
          contentContainerStyle={[
            styles.content,
            { paddingBottom: 20 + insets.bottom },
          ]}
          showsVerticalScrollIndicator={false}
        >
          <Text
            ref={headingRef}
            accessibilityRole="header"
            maxFontSizeMultiplier={SHEET_MAX_FONT_SCALE}
            style={styles.title}
          >
            앱 정보
          </Text>
          <InfoRow
            title="목표 알림"
            sign={
              isNotificationOn === undefined
                ? undefined
                : isNotificationOn
                  ? "켜짐"
                  : "꺼짐"
            }
            icon="chevron-forward"
            text={
              isNotificationOn === false
                ? "여기를 눌러 알림을 켜면 목표일 하루 전과 당일 아침 9시쯤에 알려요."
                : "목표일 하루 전과 당일 아침 9시쯤에 알려요."
            }
            onPress={showNotificationSettings}
          />
          {IS_ANDROID && (
            <InfoRow
              title="홈 화면 위젯"
              text="홈 화면의 빈 곳을 길게 누르고 위젯에서 Fillit을 고르면, 올해나 목표를 앱을 열지 않고 볼 수 있어요."
            />
          )}
          <InfoRow
            title="개인정보"
            text={
              IS_ANDROID
                ? "목표와 설정은 이 폰에만 저장하고 다른 곳으로 보내지 않아요. 폰의 백업을 켜 두었다면 폰이 내 구글 계정에 함께 백업해요."
                : "목표와 설정은 이 폰에만 저장하고 다른 곳으로 보내지 않아요."
            }
          />
          <InfoRow
            title="문의"
            text="스토어의 Fillit 페이지에 있는 개발자 연락처로 보내 주세요."
          />
          <InfoRow
            title="오픈소스 라이선스"
            icon={showsLicenses ? "chevron-up" : "chevron-down"}
            isExpanded={showsLicenses}
            text="Fillit을 만드는 데 쓴 글꼴과 프로그램이에요."
            onPress={() => setShowsLicenses(!showsLicenses)}
          />
          {showsLicenses && (
            <Text
              maxFontSizeMultiplier={SHEET_MAX_FONT_SCALE}
              style={styles.licenses}
            >
              {LICENSE_TEXT}
            </Text>
          )}
          <Text
            maxFontSizeMultiplier={SHEET_MAX_FONT_SCALE}
            style={styles.version}
          >
            버전 {version}
          </Text>
        </ScrollView>
        <View style={styles.ground} pointerEvents="none">
          <StaticPicture style={StyleSheet.absoluteFill} picture={groundPicture} />
        </View>
      </LinearGradient>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  soil: {
    marginTop: SKY_HEIGHT,
  },
  ground: {
    position: "absolute",
    top: -SETUP_HEADROOM,
    left: 0,
    right: 0,
    height: SETUP_HEADROOM + SETUP_TURF_HEIGHT,
  },
  content: {
    paddingTop: SETUP_TURF_HEIGHT + 12,
    paddingHorizontal: HOME_SIDE_MARGIN,
  },
  title: {
    marginBottom: 8,
    fontSize: 20,
    fontFamily: JUA_FONT,
    color: SOIL_INK_COLORS.main,
  },
  row: {
    paddingVertical: 8,
  },
  pressed: {
    opacity: PRESSED_OPACITY,
  },
  rowTitle: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  rowTitleText: {
    fontSize: 16,
    fontFamily: JUA_FONT,
    color: SOIL_INK_COLORS.main,
  },
  sign: {
    paddingHorizontal: 8,
    borderRadius: 6,
    backgroundColor: SIGN_COLORS.face,
  },
  signText: {
    fontSize: 13,
    fontFamily: JUA_FONT,
    color: SIGN_COLORS.ink,
  },
  icon: {
    marginLeft: "auto",
  },
  rowText: {
    marginTop: 4,
    fontSize: 14,
    fontWeight: "500",
    color: SOIL_INK_COLORS.sub,
  },
  licenses: {
    marginBottom: 8,
    fontSize: 13,
    fontWeight: "500",
    color: SOIL_INK_COLORS.sub,
  },
  version: {
    marginTop: 12,
    fontSize: 13,
    fontWeight: "500",
    color: SOIL_INK_COLORS.sub,
  },
});
