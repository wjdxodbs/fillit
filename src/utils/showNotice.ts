import { Alert } from "react-native";

/** 알리기만 하는 창. 버튼을 넘기지 않으면 Android가 영어 OK를 넣고, 뒤로 가기로 닫히지 않는다 */
export const showNotice = (title: string, message: string) =>
  Alert.alert(title, message, [{ text: "닫기" }], { cancelable: true });
