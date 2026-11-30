import ScreenHeader from "@/components/screen-header";
import { Buttons, Colors, Inputs, Sizes } from "@/constants/theme";
import { searchDoctors } from "@/src/api/doctors/api";
import { useFavouriteDoctors } from "@/src/hooks/useFavoriteDoctors";
import { useToggleFavourite } from "@/src/hooks/useToggleFavorite";
import { MaterialIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Search } from "lucide-react-native";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { FlatList, Image, Pressable, Text, TextInput, TouchableOpacity, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

export default function YourDoctors() {
  const { doctors, loading, error, refetch } = useFavouriteDoctors();
  const { toggle } = useToggleFavourite();
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const { t } = useTranslation();

  useEffect(() => {
    const trimmedQuery = searchQuery.trim();

    if (!trimmedQuery) {
      setSearchResults([]);
      setSearchError(null);
      setSearchLoading(false);
      return;
    }

    let cancelled = false;
    const timeout = setTimeout(async () => {
      try {
        setSearchLoading(true);
        setSearchError(null);
        const results = await searchDoctors(trimmedQuery);
        if (!cancelled) setSearchResults(results);
      } catch {
        if (!cancelled) setSearchError(t(`find-doctor.noSearch`));
      } finally {
        if (!cancelled) setSearchLoading(false);
      }
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(timeout);
    };
  }, [searchQuery, t]);

  const favouriteIds = useMemo(
    () => new Set(doctors.map((doctor) => doctor.id)),
    [doctors],
  );
  const isSearching = searchQuery.trim().length > 0;
  const filtered = isSearching ? searchResults : doctors;
  const visibleLoading = isSearching ? searchLoading : loading;
  const visibleError = isSearching ? searchError : error;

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

      {visibleLoading ? (
        <Text
          style={{
            color: Colors.text,
            fontSize: Sizes.paragraph,
            marginTop: Sizes.h2,
            textAlign: "center",
          }}
        >
          {isSearching ? t(`find-doctor.searching`) : t(`your-doctors.loading`)}
        </Text>
      ) : visibleError ? (
        <Text
          style={{
            color: Colors.error,
            fontSize: Sizes.paragraph,
            marginTop: Sizes.h2,
            textAlign: "center",
          }}
        >
          {visibleError}
        </Text>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{
            paddingHorizontal: Sizes.h5,
            paddingTop: Sizes.h4,
            paddingBottom: 40,
          }}
          renderItem={({ item }) => (
            <View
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
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={item.full_name}
                onPress={() =>
                  router.push({
                    pathname: "/doctor-details",
                    params: { doctorId: item.id },
                  })
                }
                style={{ flex: 1, flexDirection: "row", alignItems: "center", paddingVertical: Sizes.p1, paddingHorizontal: Sizes.p1 }}
              >
                {item.avatar_url ? (
                  <Image
                    source={{ uri: item.avatar_url }}
                    style={{
                      height: Sizes.imgApt,
                      width: Sizes.imgApt,
                      borderRadius: Buttons.imgW,
                      marginRight: Sizes.p3,
                    }}
                  />
                ) : (
                  <View
                    style={{
                      height: Sizes.imgApt,
                      width: Sizes.imgApt,
                      borderRadius: Buttons.imgW,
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
                      paddingBottom: Sizes.p1,
                      fontWeight: "500",
                    }}
                  >
                    {item.full_name}
                  </Text>
                  <Text style={{ color: Colors.textMuted, fontSize: Sizes.sm }}>
                    {t(`your-doctors.${item.specialty}`)}
                  </Text>
                </View>
              </Pressable>

              <TouchableOpacity
                onPress={async () => {
                  await toggle(item.id);
                  refetch();
                }}
              >
                <MaterialIcons
                  name={favouriteIds.has(item.id) ? "bookmark" : "bookmark-border"}
                  size={Sizes.h1}
                  color={Colors.info}
                />
              </TouchableOpacity>
            </View>
          )}
          ListEmptyComponent={
            <Text
              style={{
                color: Colors.textMuted,
                marginTop: Sizes.h2,
                textAlign: "center",
              }}
            >
              {isSearching ? t(`find-doctor.noDoctors`) : t(`your-doctors.noFav`)}
            </Text>
          }
        />
      )}
    </SafeAreaProvider>
  );
}