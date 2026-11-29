import ScreenHeader from "@/components/screen-header";
import { Buttons, Colors, Inputs, Sizes } from "@/constants/theme";
import { useFavouriteDoctors } from "@/src/hooks/useFavoriteDoctors";
import { useToggleFavourite } from "@/src/hooks/useToggleFavorite";
import { MaterialIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Search } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { FlatList, Image, Text, TextInput, TouchableOpacity, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

export default function YourDoctors() {
  const { doctors, loading, error, refetch } = useFavouriteDoctors();
  const { toggle } = useToggleFavourite();
  const [searchQuery, setSearchQuery] = useState("");

  const { t } = useTranslation();

  const filtered = doctors.filter((doc) =>
    doc.full_name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <SafeAreaProvider style={{ backgroundColor: Colors.bg1 }}>
      <ScreenHeader title={t(`your-doctors.title`)} />

      <View
        style={{
          marginHorizontal: Sizes.h4,
          marginTop: Sizes.h3,
          backgroundColor: Colors.bg2,
          borderColor: Colors.secondary,
          borderRadius: Sizes.p3,
          height: Inputs.height,
          paddingHorizontal: Sizes.p2,
          borderWidth: Inputs.w0,
          flexDirection: "row",
          alignItems: "center",
        }}
      >
        <Search size={Sizes.h4} color={Colors.textMuted} />

        <TextInput
          placeholder={t(`find-doctor.search`)}
          placeholderTextColor={Colors.textMuted}
          style={{
            fontSize: Sizes.paragraph,
            color: Colors.text,
            marginLeft: Sizes.p0,
            flex: 1,
          }}
          value={searchQuery}
          onChangeText={setSearchQuery}
          autoCapitalize="words"
          returnKeyType="search"
        />
      </View>

      {loading ? (
        <Text
          style={{
            color: Colors.text,
            fontSize: Sizes.paragraph,
            marginTop: Sizes.h2,
            textAlign: "center",
          }}
        >
          {t(`your-doctors.loading`)}
        </Text>
      ) : error ? (
        <Text
          style={{
            color: Colors.error,
            fontSize: Sizes.paragraph,
            marginTop: Sizes.h2,
            textAlign: "center",
          }}
        >
          {error}
        </Text>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{
            paddingHorizontal: Sizes.h5,
            paddingTop: Sizes.p3,
            paddingBottom: 40,
          }}
          renderItem={({ item }) => (
            <TouchableOpacity
              onPress={() => router.push({
                pathname: "/doctor-details",
                params: { doctorId: item.id },
              })}
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                borderRadius: Sizes.p3,
                paddingVertical: Sizes.p3,
                paddingHorizontal: Sizes.p2,
                backgroundColor: Colors.bg2,
                marginVertical: Sizes.p0,
              }}
            >
              <View style={{ flexDirection: "row", alignItems: "center" }}>
                {item.avatar_url ? (
                  <Image
                    source={{ uri: item.avatar_url }}
                    style={{
                      height: Buttons.imgW,
                      width: Buttons.imgW,
                      borderRadius: Buttons.imgW / 2,
                      marginRight: Sizes.p3,
                    }}
                  />
                ) : (
                  <View
                    style={{
                      height: Buttons.imgW,
                      width: Buttons.imgW,
                      borderRadius: Buttons.imgW / 2,
                      marginRight: Sizes.p3,
                      backgroundColor: Colors.textMuted,
                    }}
                  />
                )}
                <View>
                  <Text
                    style={{
                      color: Colors.text,
                      fontSize: Sizes.paragraph,
                      fontWeight: "500",
                    }}
                  >
                    {item.full_name}
                  </Text>
                  <Text style={{ color: Colors.textMuted, fontSize: Sizes.sm }}>
                    {t(`your-doctors.${item.specialty}`)}
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                onPress={async () => {
                  await toggle(item.id);
                  refetch();
                }}
              >
                <MaterialIcons name="bookmark" size={Sizes.h1} color={Colors.info} />
              </TouchableOpacity>
            </TouchableOpacity>
          )}
          ListEmptyComponent={
            <Text
              style={{
                color: Colors.textMuted,
                marginTop: Sizes.h2,
                textAlign: "center",
              }}
            >
              {t(`your-doctors.noFav`)}
            </Text>
          }
        />
      )}
    </SafeAreaProvider>
  );
}