//import Map from "@/components/map";
import CancelAppointmentOverlay from "@/components/cancel-appointment-overlay";
import ScreenHeader from "@/components/screen-header";
import { Buttons, Colors, Sizes } from "@/constants/theme";
import { useAddAppointmentToCalendar } from "@/src/hooks/useaddAppointmentToCalendar";
import { useAppointment } from "@/src/hooks/useAppointment";
import { useCancelAppointment } from "@/src/hooks/useCancelAppointment";
import { useDocuments } from "@/src/hooks/useDocuments";
import { useOpenDocument } from "@/src/hooks/useOpenDocument";
import { CATEGORY_ICONS } from "@/src/libs/documentLabel";
import { chooseDocumentCategory, pickDocumentFile } from "@/src/libs/documentPicker";
import type { DocumentCategory } from "@/src/types/documentTypes";
import {
  formatAppointmentDate,
  formatAppointmentTime,
} from "@/src/utils/dateTime";
import { MaterialIcons } from "@expo/vector-icons";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import React, { useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

const fallbackAvatar =
  "https://images.pexels.com/photos/6129452/pexels-photo-6129452.jpeg";


export default function AppointmentDetails() {
  const { appointmentId } = useLocalSearchParams<{
    appointmentId?: string;
  }>();

  const { t } = useTranslation();
  const [showCancelOverlay, setShowCancelOverlay] = useState(false);

  const {
    appointment,
    loading,
    error,
  } = useAppointment(appointmentId ? String(appointmentId) : undefined);

  const { addToCalendar, adding } = useAddAppointmentToCalendar();
  const { cancelById, cancelling } = useCancelAppointment();
  const { documents, error: documentsError, refetch } = useDocuments();
  const { open, openingId } = useOpenDocument();
  const [importedDocuments, setImportedDocuments] = useState<
    { name: string; category: DocumentCategory }[]
  >([]);
  const [pickingDocument, setPickingDocument] = useState(false);

  const doctor = appointment?.doctors;
  const doctorName = doctor?.full_name ?? "Unknown doctor";
  const specialty = doctor?.specialty ?? "Specialist";
  const avatar = doctor?.avatar_url ?? fallbackAvatar;
  const doctorLong = doctor?.longitude;
  const doctorLat = doctor?.latitude;

  const location = appointment?.location ?? doctor?.location;
  const locationText = [
    doctor?.clinic_name,
    location ? t(`appointment-details.${location}`) : null,
  ]
    .filter((value): value is string => Boolean(value))
    .filter((value, index, values) => values.indexOf(value) === index)
    .join(", ") || t("appointment-details.noLocation");

  const [showMap, setShowMap] = useState(false);
  const doctorDocuments = useMemo(
    () => appointment?.doctor_id
      ? documents.filter((document) => document.doctor_id === appointment.doctor_id)
      : [],
    [appointment?.doctor_id, documents]
  );

  useFocusEffect(
    useCallback(() => {
      refetch().catch(() => { });
    }, [refetch])
  );

  async function handleImportDocument() {
    setPickingDocument(true);
    try {
      const category = await chooseDocumentCategory();
      if (!category) return;

      const file = await pickDocumentFile();
      if (!file) return;

      setImportedDocuments((current) => [...current, { name: file.name, category }]);
    } catch (err) {
      Alert.alert(
        t("mr-documents.failedTitle"),
        err instanceof Error
          ? err.message
          : t("mr-documents.failed")
      );
    } finally {
      setPickingDocument(false);
    }
  }

  function closeCancelOverlay() {
    if (!cancelling) setShowCancelOverlay(false);
  }

  function handlePostponeAppointment() {
    if (!appointment) return;

    setShowCancelOverlay(false);
    router.push({
      pathname: "/edit-appointment" as never,
      params: { appointmentId: appointment.id },
    });
  }

  async function handleCancelAppointment() {
    if (!appointment) return;

    try {
      await cancelById(appointment.id);
      setShowCancelOverlay(false);
      router.back();
    } catch (err) {
      console.error("[appointmentDetails] cancel failed:", err);
      Alert.alert(
        t("appointment-details.cancelFailed"),
        err instanceof Error ? err.message : t("appointment-details.cancelFailed")
      );
    }
  }

  const dateText = appointment
    ? formatAppointmentDate(appointment.starts_at)
    : "";

  const timeText = appointment
    ? formatAppointmentTime(appointment.starts_at)
    : "";

  return (
    <View style={styles.page}>
      <ScreenHeader title={t(`appointment-details.details`)} />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {loading ? (
          <Text style={styles.statusText}>{t(`appointment-details.loading`)}</Text>
        ) : null}

        {error ? <Text style={styles.errorText}>{t(`appointment-details.${error}`)}</Text> : null}

        {appointment ? (
          <>
            <Text style={styles.confirmedText}>
              {t(`appointment-details.confirmed`)}
            </Text>

            <View style={styles.doctorRow}>
              <Image source={{ uri: avatar }} style={styles.avatar} />

              <View>
                <Text style={styles.doctorName}>{doctorName}</Text>
                <Text style={styles.specialty}>{t(`appointment-details.${specialty}`)}</Text>
              </View>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>
                {t(`appointment-details.transfer`)}

              </Text>

              <Pressable
                accessibilityRole="button"
                disabled={pickingDocument}
                onPress={handleImportDocument}
                style={{ height: Buttons.height, borderRadius: Sizes.p3, backgroundColor: Colors.primary }}
                className=" items-center justify-center"
              >
                <Text
                  style={{ fontWeight: "500", fontSize: Sizes.paragraph, color: Colors.bg2 }}
                >
                  {t(pickingDocument ? "appointment-details.importing" : "appointment-details.import")}
                </Text>
              </Pressable>

              {documentsError ? (
                <Text style={styles.documentError}>
                  {t("appointment-details.documentsLoadFailed")}
                </Text>
              ) : null}

              {importedDocuments.map((document, index) => (
                <View
                  key={`${document.name}-${index}`}
                  style={styles.documentRow}
                >
                  <MaterialIcons name={CATEGORY_ICONS[document.category]} size={Sizes.IconLg} color={Colors.secondary} />
                  <Text numberOfLines={1} style={styles.documentTitle}>
                    {document.name}
                  </Text>
                </View>
              ))}

              {doctorDocuments.map((document) => (
                <Pressable
                  key={document.id}
                  accessibilityRole="button"
                  disabled={openingId === document.id}
                  onPress={() => open(document)}
                  style={styles.documentRow}
                >
                  <MaterialIcons name={CATEGORY_ICONS[document.category]} size={Sizes.IconLg} color={Colors.secondary} />
                  <Text numberOfLines={1} style={styles.documentTitle}>
                    {document.title}
                  </Text>
                </Pressable>
              ))}
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>{t(`appointment-details.when`)}</Text>

              <View style={styles.whenRow}>
                <View>
                  <MaterialIcons
                    name="calendar-month"
                    size={Sizes.IconLg}
                    color={Colors.primary}
                  />
                </View>

                <View style={styles.whenRight}>
                  <Text style={styles.whenText}>
                    {dateText} - {timeText}
                  </Text>

                </View>
              </View>
              <View className="mt-4 flex-row justify-between">

                <Pressable
                  style={styles.callButton}
                  accessibilityRole="button"
                  onPress={() =>
                    router.push({
                      pathname: "/chat-room",
                      params: { doctorId: appointment.doctor_id },
                    })
                  }
                >
                  <MaterialIcons name="message" size={Sizes.h5} color={Colors.secondary} />
                  <Text style={styles.callButtonText}>{t(`Message`)}</Text>
                </Pressable>
              </View>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>{t(`appointment-details.where`)}</Text>
              <Text style={{ fontSize: Sizes.paragraph, marginBottom: Sizes.p0 }} className=" font-regular">{locationText}</Text>

              {/*  {showMap ? <Map
                longitude={doctorLong}
                latitude={doctorLat} /> : null}
              <Pressable
                accessibilityState={{ expanded: showMap }}
                onPress={() => setShowMap((visible) => !visible)}
                style={styles.outlineButton}
              >
                <MaterialIcons name="place" size={Sizes.h4} color={Colors.secondary} />
                <Text style={styles.outlineButtonText}>
                  {t(showMap ? "appointment-details.hideMap" : "appointment-details.map")}
                </Text>
              </Pressable>
              */}
            </View>

            <View style={styles.section}>
              <View
                style={{ marginTop: Sizes.p2 }}
                className="flex-row justify-between">
                <Pressable style={styles.primaryButton} disabled={!appointment || adding}
                  onPress={() => appointment && addToCalendar(appointment)}>
                  <MaterialIcons name="today" size={Sizes.h4} color={Colors.bg2} />
                  <Text style={styles.primaryButtonText}>
                    {t(`appointment-details.calendar`)}
                  </Text>
                </Pressable>

                <Pressable
                  style={styles.postpone}
                  accessibilityRole="button"
                  onPress={() =>
                    router.push({
                      pathname: "/edit-appointment" as never,
                      params: {
                        appointmentId: appointment.id,
                      },
                    })
                  }
                >
                  <MaterialIcons name="edit-calendar" size={Sizes.h4} color={Colors.secondary} />
                  <Text style={styles.outlineButtonText}>
                    {t(`appointment-details.modify`)}
                  </Text>
                </Pressable>

              </View>
              <Pressable
                style={styles.deleteButton}
                accessibilityRole="button"
                disabled={cancelling}
                onPress={() => setShowCancelOverlay(true)}
              >
                <Text style={styles.deleteButtonText}>
                  {t("appointment-details.delete")}
                </Text>
              </Pressable>
            </View>

            <View style={styles.section}>


            </View>


          </>
        ) : null}
      </ScrollView>
      <CancelAppointmentOverlay
        visible={showCancelOverlay}
        cancelling={cancelling}
        onClose={closeCancelOverlay}
        onPostpone={handlePostponeAppointment}
        onCancelAppointment={handleCancelAppointment}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: Colors.bg1,
  },

  header: {
    height: 104,
    backgroundColor: Colors.bg2,
    borderBottomWidth: 2,
    borderBottomColor: Colors.secondary,
    flexDirection: "row",
    alignItems: "center",
    paddingTop: Sizes.h2,
    paddingHorizontal: Sizes.h2,
  },

  backButton: {
    width: 40,
    alignItems: "flex-start",
    justifyContent: "center",
  },

  headerTitle: {
    flex: 1,
    textAlign: "center",
    fontSize: Sizes.h2,
    fontWeight: "400",
    color: Colors.text,
  },

  headerSpacer: {
    width: 40,
  },

  scroll: {
    flex: 1,
  },

  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 36,
    paddingBottom: 54,
  },

  statusText: {
    fontSize: Sizes.sm,
    color: Colors.text,
    marginBottom: Sizes.sm,
  },

  errorText: {
    fontSize: Sizes.sm,
    color: Colors.error,
    marginBottom: Sizes.sm,
  },

  confirmedText: {
    fontSize: Sizes.h4,
    fontWeight: "500",
    color: Colors.text,
    lineHeight: 25,
    marginBottom: 24,
  },

  doctorRow: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "center",
    marginBottom: Sizes.IconNml,
  },

  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    marginRight: 18,
  },

  doctorName: {
    fontSize: Sizes.h4,
    fontWeight: "500",
    color: Colors.text,
  },

  specialty: {
    fontSize: Sizes.paragraph,
    fontWeight: "400",
    color: Colors.text,
    marginTop: 2,
  },

  section: {
    marginBottom: 34,
  },

  sectionTitle: {
    fontSize: Sizes.h4,
    fontWeight: "500",
    color: Colors.text,
    lineHeight: 24,
    marginBottom: 10,
  },
  documentError: {
    color: Colors.error,
    fontSize: Sizes.sm,
    marginTop: Sizes.p2,
  },
  documentRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Sizes.p2,
    paddingVertical: Sizes.p2,
  },
  documentTitle: {
    flex: 1,
    color: Colors.secondary,
    fontSize: Sizes.paragraph,
  },
  postpone: {
    flexDirection: "row",
    gap: Sizes.p0,
    height: Buttons.height,
    borderRadius: Sizes.p3,
    backgroundColor: Colors.bg2,
    paddingHorizontal: Sizes.h2,
    alignItems: "center",
    justifyContent: "center",
  },
  deleteButton: {
    marginTop: Sizes.h2,
    flexDirection: "row",
    height: Buttons.height,
    borderRadius: Sizes.p3,
    backgroundColor: Colors.delete,
    alignItems: "center",
    justifyContent: "center",
  },
  deleteButtonText: {
    fontSize: Sizes.paragraph,
    fontWeight: "500",
    color: Colors.bg2
  },
  outlineButton: {
    flexDirection: "row",
    gap: Sizes.p0,
    height: Buttons.height,
    width: "100%",
    borderRadius: Sizes.p3,
    backgroundColor: Colors.bg2,
    alignItems: "center",
    justifyContent: "center",
  },

  outlineButtonText: {
    fontSize: Sizes.paragraph,
    fontWeight: "500",
    color: Colors.secondary,
  },

  whenRow: {
    flexDirection: "row",
    alignItems: "center",
  },

  whenText: {
    marginLeft: Sizes.p0,
    fontSize: Sizes.paragraph,
    fontWeight: "400",
    color: Colors.text,
  },

  whenRight: {
    flex: 1,
  },

  primaryButton: {
    flexDirection: "row",
    gap: Sizes.p0,
    height: Buttons.height,
    backgroundColor: Colors.primary,
    paddingHorizontal: Sizes.h4,
    borderRadius: Sizes.p3,
    alignItems: "center",
    justifyContent: "center",
  },

  primaryButtonText: {
    fontSize: Sizes.paragraph,
    fontWeight: "500",
    color: Colors.bg2,
  },

  callButton: {
    height: Buttons.height,
    width: "100%",
    borderRadius: Sizes.p3,
    backgroundColor: Colors.bg2,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
  },

  callButtonText: {
    fontSize: Sizes.paragraph,
    fontWeight: "500",
    color: Colors.secondary,
  },
  messageButton: {
    height: Buttons.height,
    width: "100%",
    marginTop: Sizes.p3,
    borderRadius: Sizes.p3,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
  },
});