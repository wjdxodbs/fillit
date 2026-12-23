import React from "react";
import { SkiaPictureView } from "@shopify/react-native-skia";

/** SkiaPictureView는 부모가 다시 렌더될 때마다 같은 그림도 다시 그린다. 그림이 바뀔 때만 그리게 한다 */
export const StaticPicture = React.memo(SkiaPictureView);
