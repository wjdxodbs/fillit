import React, { useMemo } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useTheme } from "../../stores/themeStore";
import { SimpleCalendar } from "./SimpleCalendar";
import { formatDate } from "../../utils/dateUtils";
import type { Theme } from "../../theme";

interface Props {
  modalVisible: boolean;
  editingId: string | null;
  title: string;
  setTitle: (v: string) => void;
  baseDate: string;
  targetDate: string;
  showDatePicker: false | "base" | "target";
  viewYear: number;
  viewMonth: number;
  canGoPrevMonth: boolean;
  canGoNextMonth: boolean;
  calendarMinDate: Date;
  calendarMaxDate: Date;
  calendarSelectedDate: string;
  closeModal: () => void;
  save: () => void;
  canSave: boolean;
  isSaving: boolean;
  goPrevMonth: () => void;
  goNextMonth: () => void;
  openBasePicker: () => void;
  openTargetPicker: () => void;
  onSelectDate: (dateStr: string) => void;
}

const createStyles = (theme: Theme, isDark: boolean) =>
  StyleSheet.create({
    modalOverlay: {
      flex: 1,
      backgroundColor: "rgba(0,0,0,0.75)",
      justifyContent: "center",
      alignItems: "center",
      padding: 24,
    },
    modal: {
      width: "100%",
      maxWidth: 340,
      backgroundColor: theme.gardenCardBg,
      borderRadius: 22,
      borderCurve: "continuous",
      padding: 22,
      borderWidth: 1,
      borderColor: theme.gardenCardBorder,
      boxShadow: isDark
        ? "0 20px 60px rgba(0,0,0,0.6)"
        : "0 20px 60px rgba(31,41,34,0.2)",
    },
    headerRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 9,
      marginBottom: 12,
    },
    headerDot: {
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: theme.grassFilled,
      boxShadow: `0 0 10px ${theme.grassFilled}`,
    },
    headerTitle: {
      fontSize: 20,
      fontWeight: "700",
      color: theme.text,
      letterSpacing: -0.3,
    },
    input: {
      backgroundColor: "transparent",
      paddingVertical: 12,
      paddingHorizontal: 2,
      fontSize: 16,
      color: theme.text,
      borderBottomWidth: 1,
      borderBottomColor: theme.border,
    },
    inputFocused: {
      borderBottomColor: theme.grassFilled,
    },
    dateRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      paddingVertical: 12,
      paddingHorizontal: 2,
      borderBottomWidth: 1,
      borderBottomColor: theme.border,
    },
    dateButton: {
      flex: 1,
      paddingVertical: 2,
      backgroundColor: "transparent",
    },
    dateButtonText: {
      fontSize: 16,
      color: theme.text,
      fontWeight: "500",
    },
    dateButtonPlaceholder: {
      color: theme.textSecondary,
      fontWeight: "400",
    },
    dateButtonActive: {
      color: theme.grassFilled,
      fontWeight: "700",
    },
    dateArrow: {
      fontSize: 13,
      color: theme.textSecondary,
      opacity: 0.5,
    },
    datePickerContainer: {
      marginTop: 16,
      marginBottom: 4,
    },
    modalActions: {
      flexDirection: "row",
      gap: 10,
      marginTop: 16,
    },
    modalBtn: {
      flex: 1,
      paddingVertical: 13,
      borderRadius: 14,
      borderCurve: "continuous",
      alignItems: "center",
      justifyContent: "center",
    },
    cancelBtn: {
      backgroundColor: isDark ? "rgba(255,255,255,0.04)" : "#F4F8F3",
    },
    cancelBtnText: {
      color: theme.heroMutedText,
      fontSize: 14,
      fontWeight: "600",
    },
    saveBtnWrap: {
      flex: 1,
      borderRadius: 14,
      borderCurve: "continuous",
      overflow: "hidden",
      boxShadow: "0 4px 14px rgba(0, 196, 154, 0.3)",
    },
    saveBtnDisabled: {
      opacity: 0.4,
    },
    saveBtnGradient: {
      paddingVertical: 13,
      alignItems: "center",
      justifyContent: "center",
    },
    saveBtnText: {
      color: "#fff",
      fontWeight: "700",
      fontSize: 14,
    },
  });

export function AddEditGoalModal({
  modalVisible,
  editingId,
  title,
  setTitle,
  baseDate,
  targetDate,
  showDatePicker,
  viewYear,
  viewMonth,
  canGoPrevMonth,
  canGoNextMonth,
  calendarMinDate,
  calendarMaxDate,
  calendarSelectedDate,
  closeModal,
  save,
  canSave,
  isSaving,
  goPrevMonth,
  goNextMonth,
  openBasePicker,
  openTargetPicker,
  onSelectDate,
}: Props) {
  const { theme, isDark } = useTheme();
  const styles = useMemo(() => createStyles(theme, isDark), [theme, isDark]);

  return (
    <Modal
      visible={modalVisible}
      transparent
      animationType="fade"
      onRequestClose={closeModal}
      statusBarTranslucent
    >
      <KeyboardAvoidingView
        style={styles.modalOverlay}
        behavior={process.env.EXPO_OS === "ios" ? "padding" : undefined}
        enabled={false}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={closeModal} />
        <Pressable style={styles.modal} onPress={(e) => e.stopPropagation()}>
          <View style={styles.headerRow}>
            <View style={styles.headerDot} />
            <Text style={styles.headerTitle}>
              {editingId ? "목표 수정" : "새 목표"}
            </Text>
          </View>
          <TextInput
            style={[styles.input, title.length > 0 && styles.inputFocused]}
            placeholder="제목"
            placeholderTextColor={theme.textSecondary}
            value={title}
            onChangeText={setTitle}
            maxLength={30}
          />
          <View style={styles.dateRow}>
            <Pressable style={styles.dateButton} onPress={openBasePicker}>
              <Text
                style={[
                  styles.dateButtonText,
                  !baseDate && styles.dateButtonPlaceholder,
                  showDatePicker === "base" && styles.dateButtonActive,
                ]}
              >
                {baseDate ? formatDate(baseDate) : "기준 날짜"}
              </Text>
            </Pressable>
            <Text style={styles.dateArrow}>→</Text>
            <Pressable style={styles.dateButton} onPress={openTargetPicker}>
              <Text
                style={[
                  styles.dateButtonText,
                  !targetDate && styles.dateButtonPlaceholder,
                  showDatePicker === "target" && styles.dateButtonActive,
                ]}
              >
                {targetDate ? formatDate(targetDate) : "목표 날짜"}
              </Text>
            </Pressable>
          </View>
          {showDatePicker && (
            <View style={styles.datePickerContainer}>
              <SimpleCalendar
                year={viewYear}
                month={viewMonth}
                minimumDate={calendarMinDate}
                maximumDate={calendarMaxDate}
                selectedDate={calendarSelectedDate}
                onSelectDate={onSelectDate}
                onPrevMonth={goPrevMonth}
                onNextMonth={goNextMonth}
                canGoPrev={canGoPrevMonth}
                canGoNext={canGoNextMonth}
              />
            </View>
          )}
          <View style={styles.modalActions}>
            <TouchableOpacity
              style={[styles.modalBtn, styles.cancelBtn]}
              onPress={closeModal}
            >
              <Text style={styles.cancelBtnText}>취소</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.saveBtnWrap,
                (!canSave || isSaving) && styles.saveBtnDisabled,
              ]}
              onPress={save}
              disabled={!canSave || isSaving}
              activeOpacity={0.85}
            >
              <LinearGradient
                colors={["#00C49A", "#5BC27F"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.saveBtnGradient}
              >
                {isSaving ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Text style={styles.saveBtnText}>저장</Text>
                )}
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}
