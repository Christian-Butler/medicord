import WeeklyCalendar from "@/components/calendar";
import CancelAppointmentOverlay from "@/components/cancel-appointment-overlay";
import HoursBooking from "@/components/hours-select";
import ScreenHeader from "@/components/screen-header";
import UpdateAppointmentSuccessOverlay from "@/components/updated-booking-overlay";
import { Buttons, Colors, Sizes } from "@/constants/theme";
import { useAppointment } from "@/src/hooks/useAppointment";
import { useAvailableDates } from "@/src/hooks/useAvailableDates";
import { useAvailableTimes } from "@/src/hooks/useAvailableTimes";
import { useCancelAppointment } from "@/src/hooks/useCancelAppointment";
import { useUpdateAppointment } from "@/src/hooks/useUpdateAppointment";
import { useAddAppointmentToCalendar } from "@/src/hooks/useaddAppointmentToCalendar";
import type { Appointment } from "@/src/types/appointmentTypes";
import {
  buildLocalIsoDateTime,
  getMonthLabel,
  toLocalIsoDate,
  toTimeValue,
} from "@/src/utils/dateTime";
import { MaterialIcons } from "@expo/vector-icons";
import { Checkbox } from "expo-checkbox";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

export default function EditAppointment() {
  const { appointmentId } = useLocalSearchParams<{
    appointmentId?: string;
  }>();

  const {
    appointment,
    loading,
    error: appointmentError,
  } = useAppointment(appointmentId ? String(appointmentId) : undefined);
  const { addToCalendar } = useAddAppointmentToCalendar();
  const { cancelById, cancelling } = useCancelAppointment();
  const [updatedAppointment, setUpdatedAppointment] = useState<Appointment | null>(null);

  const { update, updating, updateError } = useUpdateAppointment();
  const [isChecked, setChecked] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [updateAppointmentOverlay, setUpdateAppointmentOverlay] = useState(false);
  const [showCancelOverlay, setShowCancelOverlay] = useState(false);

  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [calendarWeekStart, setCalendarWeekStart] = useState<string | null>(null);
  const now = new Date();

  const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

  const [viewMonth, setViewMonth] = useState(() => {
    const date = new Date();
    if (date.getDay() === 0) {
      date.setDate(date.getDate() + 1);
    }
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
  });

  function changeMonth(delta: number) {
    const [year, month] = viewMonth.split("-").map(Number);
    const nextMonth = new Date(year, month - 1 + delta, 1);
    const nextMonthValue = `${nextMonth.getFullYear()}-${String(nextMonth.getMonth() + 1).padStart(2, "0")}`;
    if (nextMonthValue < currentMonth) return;

    setViewMonth(nextMonthValue);
    setSelectedDate(null);
    setSelectedTime(null);
    setFormError(null);
  }

  useEffect(() => {
    if (!appointment) return;

    setSelectedDate(toLocalIsoDate(appointment.starts_at));
    setSelectedTime(toTimeValue(appointment.starts_at));
  }, [appointment]);

  const {
    times: freeTimes,
    refetch: refetchTimes,
  } = useAvailableTimes(appointment?.doctor_id ?? undefined, selectedDate || null);
  const {
    availableDates,
    error: availabilityDatesError,
  } = useAvailableDates(
    appointment?.doctor_id ?? undefined,
    calendarWeekStart,
  );


  const originalDate = appointment ? toLocalIsoDate(appointment.starts_at) : null;
  const originalTime = appointment ? toTimeValue(appointment.starts_at) : null;
  const availableTimes =
    originalTime && selectedDate === originalDate && !freeTimes.includes(originalTime)
      ? [...freeTimes, originalTime].sort()
      : freeTimes;

  const { t } = useTranslation();

  async function handleConfirmChanges() {
    setFormError(null);

    if (!appointmentId) {
      setFormError(t(`edit-appointment.missing`));
      return;
    }

    if (!selectedDate) {
      setFormError(t(`edit-appointment.unselectedT`));
      return;
    }

    if (!selectedTime) {
      setFormError(t(`edit-appointment.unselectedT`));
      return;
    }

    if (!isChecked) {
      setFormError(t(`edit-appointment.confirmN`));
      return;
    }

    try {
      const startsAt = buildLocalIsoDateTime(selectedDate, selectedTime);

      const endsAt = new Date(
        new Date(startsAt).getTime() + (appointment?.doctors?.slot_minutes ?? 30) * 60 * 1000
      ).toISOString();

      const updated = await update({
        id: String(appointmentId),
        startsAt,
        endsAt,
      });
      setUpdatedAppointment(updated);
      setUpdateAppointmentOverlay(true);
    } catch (err) {
      console.error("[EditAppointment] update failed:", err);
      setSelectedTime("");
      refetchTimes();
    }
  }

  async function handleCancelAppointment() {
    if (!appointment) return;

    try {
      await cancelById(appointment.id);
      setShowCancelOverlay(false);
      router.back();
    } catch (err) {
      console.error("[EditAppointment] cancel failed:", err);
      Alert.alert(
        t("appointment-details.cancelFailed"),
        err instanceof Error
          ? err.message
          : t("appointment-details.cancelFailed")
      );
    }
  }

  const visibleError =
    formError ?? appointmentError ?? updateError ?? availabilityDatesError;
  const confirm = Boolean(
    appointmentId &&
    selectedDate &&
    selectedTime &&
    isChecked
  );

  return (
    <View style={styles.page}>
      <ScreenHeader title={t(`edit-appointment.name`)} />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >

        <View style={styles.monthContainer}>
          <Text style={{ fontSize: 22 }}>{t(`book-appointment.date`)}</Text>

          <View style={styles.month}>
            <Pressable
              accessibilityRole="button"
              disabled={viewMonth <= currentMonth}
              onPress={() => changeMonth(-1)}
              hitSlop={8}
              style={viewMonth <= currentMonth ? styles.disabledMonthArrow : undefined}
            >
              <MaterialIcons name="chevron-left" size={24} />
            </Pressable>
            <Text>
              {t(`edit-appointment.${getMonthLabel(`${viewMonth}-01`)}`)}{" "}
              {viewMonth.slice(0, 4)}
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => changeMonth(1)}
              hitSlop={8}
            >
              <MaterialIcons name="chevron-right" size={24} />
            </Pressable>
          </View>
        </View>

        <View style={styles.calendarContainer}>
          <WeeklyCalendar
            viewMonth={viewMonth}
            workingDays={appointment?.doctors?.working_days}
            availableDates={availableDates}
            onWeekChange={setCalendarWeekStart}
            selectedDate={selectedDate ?? undefined}
            onSelectDate={(date) => {
              setSelectedDate(date);
              setViewMonth(date.slice(0, 7));
              setSelectedTime("");
              setFormError(null);
            }}
          />
        </View>

        <View style={styles.hoursContainer}>
          <HoursBooking
            selectedTime={selectedTime || undefined}
            availableTimes={selectedDate ? availableTimes : undefined}
            onSelectTime={(time) => {
              setSelectedTime(time);
              setFormError(null);
            }}
          />
        </View>

        {loading ? (
          <View style={styles.statusContainer}>
            <Text style={styles.statusText}>{t(`edit-appointment.loading`)}</Text>
          </View>
        ) : null}

        {visibleError ? (
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>{visibleError}</Text>
          </View>
        ) : null}

        <View style={styles.noticeRow}>
          <Checkbox
            style={{ marginRight: 20 }}
            value={isChecked}
            onValueChange={(value) => {
              setChecked(value);
              setFormError(null);
            }}
          />

          <Text style={styles.noticeText}>
            {t(`edit-appointment.notice`)}
          </Text>
        </View>

        <Pressable
          accessibilityRole="button"
          disabled={!confirm || updating}
          onPress={handleConfirmChanges}
          style={[
            styles.containerButton,
            confirm ? styles.successButton : styles.disabledButton,
            updating ? styles.disabledButton : null,
          ]}
        >
          <Text style={styles.buttonText}>
            {updating ? t(`edit-appointment.saving`) : t(`edit-appointment.confirm`)}
          </Text>
        </Pressable>

        <Pressable
          style={styles.cancelButton}
          accessibilityRole="button"
          disabled={!appointment || cancelling}
          onPress={() => setShowCancelOverlay(true)}
        >
          <Text style={styles.cancelButtonText}>
            {t("appointment-details.delete")}
          </Text>
        </Pressable>
      </ScrollView>

      <CancelAppointmentOverlay
        visible={showCancelOverlay}
        cancelling={cancelling}
        onClose={() => {
          if (!cancelling) setShowCancelOverlay(false);
        }}
        onPostpone={() => setShowCancelOverlay(false)}
        onCancelAppointment={handleCancelAppointment}
      />

      <UpdateAppointmentSuccessOverlay
        visible={updateAppointmentOverlay}
        onAddToCalendar={() => { if (updatedAppointment) addToCalendar(updatedAppointment); }}
        onGoHome={() => {
          setUpdateAppointmentOverlay(false);
          router.replace("/(tabs)");
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: Colors.bg1,
  },

  scroll: {
    flex: 1,
  },

  scrollContent: {
    paddingTop: Sizes.h2,
    paddingBottom: 120,
  },

  sectionTitle: {
    fontSize: Sizes.h4,
    color: Colors.text,
  },

  month: {
    marginTop: Sizes.p0,
    fontSize: Sizes.sm,
    fontWeight: "500",
    backgroundColor: Colors.bg2,
    paddingVertical: Sizes.p2,
    paddingHorizontal: Sizes.p1,
    width: Sizes.width - 230,
    borderRadius: Sizes.p3,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between"
  },

  monthText: {
    fontSize: Sizes.sm,
    fontWeight: "500",
    color: Colors.text,
  },

  disabledMonthArrow: {
    opacity: 0.35,
  },

  monthContainer: {
    flexDirection: "row",
    alignItems: "center",
    width: Sizes.width - 50,
    alignSelf: "center",
    justifyContent: "space-between",
    marginBottom: Sizes.h4,
  },

  calendarContainer: {
    marginBottom: Sizes.h2,
  },

  hoursContainer: {
    marginBottom: Sizes.h3,
  },

  statusContainer: {
    width: "90%",
    alignSelf: "center",
    marginBottom: Sizes.paragraph,
    borderRadius: Sizes.p3,
    backgroundColor: Colors.bg1,
    padding: Sizes.p3,
  },

  statusText: {
    color: Colors.text,
    fontSize: Sizes.sm,
  },

  errorContainer: {
    width: "90%",
    alignSelf: "center",
    marginBottom: Sizes.paragraph,
    borderRadius: Sizes.p3,
    backgroundColor: Colors.infoMuted,
    padding: Sizes.p3,
  },

  errorText: {
    color: Colors.error,
    fontSize: Sizes.sm,
  },

  noticeRow: {
    flexDirection: "row",
    maxWidth: 350,
    justifyContent: "space-between",
    alignSelf: "center",
    alignItems: "center",
  },

  noticeText: {
    fontSize: Sizes.sm,
    lineHeight: Sizes.h4,
    fontWeight: "400",
    maxWidth: 300,
    color: Colors.text,
  },

  containerButton: {
    width: "95%",
    backgroundColor: Colors.primary,
    height: Buttons.height,
    alignItems: "center",
    alignSelf: "center",
    justifyContent: "center",
    marginTop: Sizes.h1,
    paddingTop: 8,
    paddingBottom: 8,
    borderRadius: Sizes.p3,
  },

  disabledButton: {
    opacity: 0.6,
  },

  successButton: {
    backgroundColor: Colors.success,
  },

  cancelButton: {
    marginTop: Sizes.h2,
    marginHorizontal: Sizes.p2,
    flexDirection: "row",
    height: Buttons.height,
    borderRadius: Sizes.p3,
    backgroundColor: Colors.delete,
    alignItems: "center",
    justifyContent: "center",
  },

  cancelButtonText: {
    fontSize: Sizes.paragraph,
    fontWeight: "500",
    color: Colors.bg2,
  },

  buttonText: {
    fontSize: Sizes.paragraph,
    fontWeight: "500",
    color: Colors.bg2,
  },
});