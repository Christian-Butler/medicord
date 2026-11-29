import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import React from "react";
import { Image, Text, View } from "react-native";
import AppIntroSlider from 'react-native-app-intro-slider';
import { useTranslation } from "react-i18next";
import { Colors, Sizes } from '../constants/theme';

export default function OnboardingScreen() {
    const { t } = useTranslation();
    const slides = [
        {
            id: 1,
            title: t("onboarding.slide1Title"),
            description: t("onboarding.slide1Description"),
            image: require('../assets/images/Medicord-Logo.png'),
        },
        {
            id: 2,
            title: t("onboarding.slide2Title"),
            description: t("onboarding.slide2Description"),
            image: require('../assets/images/onboard-img1.webp'),
        },
        {
            id: 3,
            title: t("onboarding.slide3Title"),
            description: t("onboarding.slide3Description"),
            image: require('../assets/images/onboard-img2.webp'),
        }
    ]

    const buttonLabel = (label: string) => {
        return (
            <View style={{
                padding: 12,
            }}>
                <Text style={{
                    paddingRight: Sizes.p3,
                    color: Colors.primary,
                    fontWeight: 500,
                    fontSize: Sizes.h5,
                }}>
                    {label}
                </Text>
            </View>
        )
    }
    return (
        <AppIntroSlider
            data={slides}
            renderItem={({ item }) => {
                return (
                    <View style={{
                        backgroundColor: Colors.bg2,
                        flex: 1,
                        alignItems: 'center',
                        padding: Sizes.p3,
                        paddingTop: 200,
                    }}>
                        <Image
                            source={item.image}
                            style={{
                                marginBottom: Sizes.h2,
                                width: Sizes.width - 80,
                                height: 150,
                            }}
                            resizeMode="contain"
                        />
                        <Text style={{
                            fontWeight: 500,
                            color: Colors.text,
                            fontSize: Sizes.h1,
                        }}>
                            {item.title}
                        </Text>
                        <Text
                            style={{
                                textAlign: 'center',
                                fontWeight: 400,
                                color: Colors.text,
                                fontSize: Sizes.h4,
                                paddingTop: Sizes.sm
                            }}>
                            {item.description}
                        </Text>
                    </View>
                )
            }}
            activeDotStyle={{
                backgroundColor: Colors.primary,
                width: 30,
            }}
            renderNextButton={() => buttonLabel(t("onboarding.next"))}
            renderDoneButton={() => buttonLabel(t("onboarding.done"))}
            onDone={async () => {
                try {
                    await AsyncStorage.setItem('@OnboardingCompleted', 'true');
                    router.replace({ pathname: "/choose-gp", params: { from: "onboarding" } });
                } catch (e) {
                    console.error("Failed to save Onboarding  status", e);
                }
            }}
        />
    )
}