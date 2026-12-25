import React from "react";
import { PixelRatio } from "react-native";
import {
  FlexWidget,
  OverlapWidget,
  SvgWidget,
  TextWidget,
} from "react-native-android-widget";
import { getHillLayout } from "../components/goals/scene/hills";
import { MAX_FONT_SCALE } from "../constants/fontScale";
import { RED_INK_COLOR, SOIL_INK_COLORS } from "../constants/gardenPalette";
import { darkTheme, lightTheme } from "../theme";
import type { SavedDate } from "../types";
import { fromDateStr, parseDateStr } from "../utils/dateUtils";
import { getYearProgress } from "../utils/yearProgress";
import {
  getGoalWidgetData,
  getYearTexts,
  type WidgetTexts,
} from "./widgetDataHelpers";
import {
  GOAL_TEXT_HEIGHT,
  MONTH_LABEL_HEIGHT,
  WIDGET_MARGIN,
  createGoalSvg,
  createYearSvg,
  getGoalWidgetLayout,
  getYearWidgetLayout,
  type WidgetSize,
} from "./widgetPictures";

/** 네이티브 앱에 넣은 글꼴 파일의 이름. 위젯은 앱이 불러온 글꼴(JUA_FONT)을 쓰지 못한다 */
const JUA_FILE = "Jua-Regular";
const CORNER_RADIUS = 24;
const TITLE_SIZE = 18;
const DETAIL_SIZE = 13;
const UNIT_SIZE = 15;
/** 글자 크기에 대한 기준선 아래 여백의 비율. Jua와 폰 기본 글꼴이 거의 같다 */
const DESCENT_RATIO = 0.24;
const MONTHS = Array.from({ length: 12 }, (_, month) => month);

type HexColor = `#${string}`;

/** 폰의 글자 크기 설정. MAX_FONT_SCALE까지만 따른다 */
const getTextScale = () =>
  Math.min(PixelRatio.getFontScale(), MAX_FONT_SCALE);

type LabelProps = {
  text: string;
  size: number;
  color: string;
  /** 강조하는 글자. 아니면 폰 기본 글꼴이다 */
  isJua?: boolean;
  /** 폰의 글자 크기 설정을 따른다 */
  isScaled?: boolean;
};

/** 한 줄 글자. 넘치면 말줄임표로 줄인다 */
function Label({ text, size, color, isJua, isScaled }: LabelProps) {
  const scale = isScaled ? getTextScale() : 1;
  return (
    <TextWidget
      text={text}
      maxLines={1}
      truncate="END"
      allowFontScaling={false}
      style={{
        fontSize: size * scale,
        color: color as HexColor,
        ...(isJua ? { fontFamily: JUA_FILE } : { fontWeight: "500" }),
      }}
    />
  );
}

type TextRowProps = {
  texts: WidgetTexts;
  ink: string;
  detailInk: string;
  numberSize: number;
  /** 제목 옆에 설명을 둔다. 높이가 모자랄 때 쓴다 */
  isInline?: boolean;
};

/** 왼쪽에 제목과 설명, 오른쪽에 큰 숫자 */
function TextRow({ texts, ink, detailInk, numberSize, isInline }: TextRowProps) {
  const { title, detail, number, unit } = texts;
  // 위젯에는 기준선 맞춤이 없어, 작은 글자를 여백 차이만큼 올려 큰 숫자에 맞춘다
  const getLift = (size: number) => (numberSize - size) * DESCENT_RATIO;
  return (
    <FlexWidget
      style={{
        width: "match_parent",
        flexDirection: "row",
        alignItems: "flex-end",
      }}
    >
      <FlexWidget
        style={{
          flex: 1,
          flexDirection: isInline ? "row" : "column",
          alignItems: isInline ? "flex-end" : "flex-start",
          marginRight: 10,
        }}
      >
        <FlexWidget style={{ marginBottom: isInline ? getLift(TITLE_SIZE) : 0 }}>
          <Label text={title} size={TITLE_SIZE} color={ink} isJua isScaled />
        </FlexWidget>
        <FlexWidget
          style={{
            marginLeft: isInline ? 8 : 0,
            marginBottom: getLift(DETAIL_SIZE),
          }}
        >
          <Label text={detail} size={DETAIL_SIZE} color={detailInk} isScaled />
        </FlexWidget>
      </FlexWidget>
      {number && (
        <FlexWidget style={{ flexDirection: "row", alignItems: "flex-end" }}>
          <Label text={number} size={numberSize} color={ink} isJua />
          {unit && (
            <FlexWidget style={{ marginLeft: 3, marginBottom: getLift(UNIT_SIZE) }}>
              <Label text={unit} size={UNIT_SIZE} color={ink} isJua />
            </FlexWidget>
          )}
        </FlexWidget>
      )}
    </FlexWidget>
  );
}

type WidgetFrameProps = {
  svg: string;
  /** 스크린 리더가 읽는 문장 */
  label: string;
  /** 눌렀을 때 여는 딥링크 */
  clickUrl: string;
  children: React.ReactNode;
};

/** 그림 위에 글자를 겹치는 둥근 위젯 */
function WidgetFrame({ svg, label, clickUrl, children }: WidgetFrameProps) {
  return (
    <OverlapWidget
      style={{
        width: "match_parent",
        height: "match_parent",
        borderRadius: CORNER_RADIUS,
        overflow: "hidden",
      }}
    >
      {/* 맨 바깥에 설명을 달면 스크린 리더가 두 번 읽을 수 있어 누르는 그림에만 단다 */}
      <SvgWidget
        svg={svg}
        clickAction="OPEN_URI"
        clickActionData={{ uri: clickUrl }}
        accessibilityLabel={label}
        style={{ width: "match_parent", height: "match_parent" }}
      />
      {/* 라이브러리는 목록 안에 든 false를 거르지 않아 오류를 낸다 */}
      {React.Children.toArray(children)}
    </OverlapWidget>
  );
}

type WidgetProps = {
  size: WidgetSize;
  todayStr: string;
  isDark: boolean;
};

/** 하루가 한 칸인 올해의 밭 */
export function YearWidget({ size, todayStr, isDark }: WidgetProps) {
  const theme = isDark ? darkTheme : lightTheme;
  const progress = getYearProgress(fromDateStr(todayStr));
  const texts = getYearTexts(progress);
  const layout = getYearWidgetLayout(size);
  return (
    <WidgetFrame
      svg={createYearSvg(size, getTextScale(), progress, isDark)}
      label={texts.spoken}
      clickUrl="fillit://Home"
    >
      <FlexWidget
        style={{
          width: "match_parent",
          height: layout.soilTop,
          justifyContent: "center",
          paddingHorizontal: WIDGET_MARGIN,
        }}
      >
        <TextRow
          texts={texts}
          ink={theme.homeInk}
          detailInk={theme.homeInk}
          numberSize={layout.isLow ? 28 : 38}
          isInline={layout.isLow}
        />
      </FlexWidget>
      {!layout.isLow && (
        <FlexWidget
          style={{
            flexDirection: "row",
            width: layout.monthWidth * MONTHS.length,
            height: MONTH_LABEL_HEIGHT,
            marginLeft: layout.labelLeft,
            marginTop: layout.labelTop,
          }}
        >
          {MONTHS.map((month) => (
            <FlexWidget
              key={month}
              style={{
                // flex만 주면 글자 폭에 남은 폭을 더해 두 자리 달이 넓어진다
                width: 0,
                flex: 1,
                height: "match_parent",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Label
                text={String(month + 1)}
                size={12}
                color={
                  month === progress.month ? RED_INK_COLOR : SOIL_INK_COLORS.sub
                }
                isJua
              />
            </FlexWidget>
          ))}
        </FlexWidget>
      )}
    </WidgetFrame>
  );
}

/** 목표의 깃발까지 걸어가는 언덕 */
export function GoalWidget({
  goal,
  size,
  todayStr,
  isDark,
}: WidgetProps & { goal: SavedDate }) {
  const theme = isDark ? darkTheme : lightTheme;
  const textScale = getTextScale();
  const { isLow, ridgeTop, hillIndex } = getGoalWidgetLayout(size, textScale);
  const { isBroken, status, ratio, progressPercent, texts } = getGoalWidgetData(
    goal,
    todayStr,
  );
  const month = isBroken ? NaN : parseDateStr(goal.targetDate).month;
  const { pill } = getHillLayout({
    width: size.width,
    index: hillIndex,
    status,
    ratio,
  });
  const percent = `${progressPercent}%`;
  return (
    <WidgetFrame
      svg={createGoalSvg({
        size,
        textScale,
        status,
        ratio,
        month,
        date: {
          yearRatio: getYearProgress(fromDateStr(todayStr)).ratio,
          isDark,
        },
      })}
      label={texts.spoken}
      clickUrl="fillit://DatesList"
    >
      <FlexWidget
        style={{
          width: "match_parent",
          height: isLow ? "wrap_content" : GOAL_TEXT_HEIGHT,
          marginTop: isLow ? 0 : ridgeTop,
          justifyContent: isLow ? "flex-start" : "flex-end",
          paddingHorizontal: WIDGET_MARGIN,
          paddingTop: isLow ? 7 : 0,
          paddingBottom: isLow ? 0 : 6,
        }}
      >
        <TextRow
          // 낮으면 말풍선이 없으므로 퍼센트를 날짜 앞에 적는다
          texts={
            isLow && status === "walking"
              ? { ...texts, detail: `${percent} · ${texts.detail}` }
              : texts
          }
          ink={isLow ? theme.homeInk : theme.goalInk}
          detailInk={isLow ? theme.homeInk : theme.goalSubInk}
          numberSize={(isLow ? 32 : 38) - (texts.unit ? 0 : 6)}
        />
      </FlexWidget>
      {!isLow && status !== "arrived" && (
        <FlexWidget
          style={{
            width: pill.width,
            height: pill.height,
            marginLeft: pill.left,
            marginTop: ridgeTop + pill.top,
            borderRadius: pill.height / 2,
            backgroundColor: "#ffffff",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Label
            text={status === "waiting" ? "시작 전" : percent}
            size={status === "waiting" ? 13 : 15.5}
            color={RED_INK_COLOR}
            isJua
          />
        </FlexWidget>
      )}
    </WidgetFrame>
  );
}
