import AsyncStorage from "@react-native-async-storage/async-storage";
import * as ImagePicker from "expo-image-picker";
import React, { useState } from "react";

import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

type HistoryItem = {
  id: string;
  question: string;
  answer: string;
  createdAt: string;
};

const HISTORY_KEY = "ai-study-history";

export default function AIScreen() {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [loading, setLoading] = useState(false);
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);

  const hasQuestion = question.trim().length > 0;
  const hasContent = hasQuestion || Boolean(imageBase64);

  function saveSelectedImage(uri: string, base64?: string | null) {
    setImageUri(uri);
    setImageBase64(base64 ?? null);
    setAnswer("");
  }

  async function pickImage() {
    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          "İzin gerekli",
          "Galeriden fotoğraf seçebilmek için galeri izni vermelisin."
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        quality: 0.7,
        base64: true,
      });

      if (!result.canceled && result.assets.length > 0) {
        const selectedImage = result.assets[0];

        saveSelectedImage(selectedImage.uri, selectedImage.base64);
      }
    } catch (error) {
      console.log("Galeri hatası:", error);
      Alert.alert("Hata", "Fotoğraf seçilemedi.");
    }
  }

  async function takePhoto() {
    try {
      const permission =
        await ImagePicker.requestCameraPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          "İzin gerekli",
          "Kamerayla soru çekebilmek için kamera izni vermelisin."
        );
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        quality: 0.7,
        base64: true,
      });

      if (!result.canceled && result.assets.length > 0) {
        const capturedImage = result.assets[0];

        saveSelectedImage(capturedImage.uri, capturedImage.base64);
      }
    } catch (error) {
      console.log("Kamera hatası:", error);
      Alert.alert("Hata", "Kamera açılamadı.");
    }
  }

  function removeImage() {
    setImageUri(null);
    setImageBase64(null);
    setAnswer("");
  }

  function startNewQuestion() {
    setQuestion("");
    setAnswer("");
    setImageUri(null);
    setImageBase64(null);
  }

  async function saveToHistory(
    savedQuestion: string,
    savedAnswer: string
  ) {
    try {
      const oldHistoryText =
        await AsyncStorage.getItem(HISTORY_KEY);

      const oldHistory: HistoryItem[] = oldHistoryText
        ? JSON.parse(oldHistoryText)
        : [];

      const newItem: HistoryItem = {
        id: `${Date.now()}-${Math.random()}`,
        question:
          savedQuestion || "Fotoğraftan çözülen soru",
        answer: savedAnswer,
        createdAt: new Date().toISOString(),
      };

      const updatedHistory = [
        newItem,
        ...oldHistory,
      ].slice(0, 100);

      await AsyncStorage.setItem(
        HISTORY_KEY,
        JSON.stringify(updatedHistory)
      );
    } catch (error) {
      console.log("Geçmişe kaydetme hatası:", error);
    }
  }

  async function solve() {
    const cleanQuestion = question.trim();

    if (!cleanQuestion && !imageBase64) {
      Alert.alert(
        "Soru ekle",
        "Lütfen bir soru yaz, galeriden fotoğraf seç veya kamerayla çek."
      );
      return;
    }

    setLoading(true);
    setAnswer("");

    try {
      const response = await fetch(
        https://ai-study-lxid.onrender.com"/ask",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            question: cleanQuestion,
            imageBase64,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setAnswer(
          data.error ||
            "Cevap alınamadı. Lütfen tekrar dene."
        );
        return;
      }

      const cleanAnswer = (
        data.answer || "Cevap üretilemedi."
      ).replace(/\*\*/g, "");

      setAnswer(cleanAnswer);

      await saveToHistory(
        cleanQuestion,
        cleanAnswer
      );
    } catch (error) {
      console.log("Bağlantı hatası:", error);

      setAnswer(
        "Sunucuya bağlanılamadı.\n\nBilgisayar ve telefonun aynı internete bağlı olduğundan ve sunucunun açık olduğundan emin ol."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={
        Platform.OS === "ios" ? "padding" : undefined
      }
    >
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View style={styles.aiIcon}>
            <Text style={styles.aiIconText}>✨</Text>
          </View>

          <View style={styles.headerTextContainer}>
            <Text style={styles.title}>
              AI Soru Çöz
            </Text>

            <Text style={styles.subtitle}>
              Yapay zekâ destekli çalışma asistanın
            </Text>
          </View>
        </View>

        <View style={styles.infoCard}>
          <Text style={styles.infoIcon}>💡</Text>

          <Text style={styles.infoText}>
            Sorunu yazabilir, galeriden seçebilir
            veya kamerayla çekebilirsin.
          </Text>
        </View>

        <View style={styles.questionCard}>
          <View style={styles.inputHeader}>
            <Text style={styles.inputTitle}>
              Sorun
            </Text>

            <Text style={styles.characterCount}>
              {question.length}/1000
            </Text>
          </View>

          <TextInput
            style={styles.input}
            placeholder="Örneğin: Bu matematik sorusunu adım adım çöz..."
            placeholderTextColor="#9A9AA8"
            multiline
            maxLength={1000}
            value={question}
            onChangeText={(text) => {
              setQuestion(text);
              setAnswer("");
            }}
          />
        </View>

        {imageUri ? (
          <View style={styles.imageCard}>
            <View style={styles.imageHeader}>
              <Text style={styles.imageTitle}>
                Eklenen fotoğraf
              </Text>

              <TouchableOpacity
                onPress={removeImage}
                disabled={loading}
              >
                <Text style={styles.removeButtonText}>
                  Kaldır
                </Text>
              </TouchableOpacity>
            </View>

            <Image
              source={{ uri: imageUri }}
              style={styles.selectedImage}
            />

            <View style={styles.imageSuccessRow}>
              <Text style={styles.imageSuccessIcon}>
                ✓
              </Text>

              <Text style={styles.imageSuccessText}>
                Fotoğraf çözüm için hazır
              </Text>
            </View>
          </View>
        ) : null}

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            Soru fotoğrafı ekle
          </Text>
        </View>

        <View style={styles.photoButtonsContainer}>
          <TouchableOpacity
            style={styles.photoButton}
            onPress={takePhoto}
            disabled={loading}
            activeOpacity={0.8}
          >
            <View style={styles.photoIconContainer}>
              <Text style={styles.photoIcon}>
                📸
              </Text>
            </View>

            <Text style={styles.photoButtonTitle}>
              Kamera
            </Text>

            <Text style={styles.photoButtonSubtitle}>
              Yeni fotoğraf çek
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.photoButton}
            onPress={pickImage}
            disabled={loading}
            activeOpacity={0.8}
          >
            <View style={styles.photoIconContainer}>
              <Text style={styles.photoIcon}>
                🖼️
              </Text>
            </View>

            <Text style={styles.photoButtonTitle}>
              Galeri
            </Text>

            <Text style={styles.photoButtonSubtitle}>
              Fotoğraf seç
            </Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={[
            styles.solveButton,
            (!hasContent || loading) &&
              styles.disabledButton,
          ]}
          onPress={solve}
          disabled={!hasContent || loading}
          activeOpacity={0.85}
        >
          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator
                color="#FFFFFF"
                size="small"
              />

              <Text style={styles.solveButtonText}>
                Sorun çözülüyor...
              </Text>
            </View>
          ) : (
            <View style={styles.solveButtonContent}>
              <Text style={styles.solveButtonIcon}>
                ✨
              </Text>

              <Text style={styles.solveButtonText}>
                Soruyu Çöz
              </Text>
            </View>
          )}
        </TouchableOpacity>

        {loading ? (
          <View style={styles.loadingCard}>
            <View style={styles.loadingAnimation}>
              <ActivityIndicator
                color="#4F46E5"
                size="large"
              />
            </View>

            <Text style={styles.loadingTitle}>
              AI sorunu inceliyor
            </Text>

            <Text style={styles.loadingDescription}>
              En doğru ve anlaşılır çözüm
              hazırlanıyor.
            </Text>
          </View>
        ) : null}

        {answer && !loading ? (
          <View style={styles.answerCard}>
            <View style={styles.answerHeader}>
              <View style={styles.answerTitleRow}>
                <View style={styles.answerIcon}>
                  <Text style={styles.answerIconText}>
                    ✓
                  </Text>
                </View>

                <View>
                  <Text style={styles.answerTitle}>
                    Çözüm hazır
                  </Text>

                  <Text style={styles.answerSubtitle}>
                    Geçmişe otomatik kaydedildi
                  </Text>
                </View>
              </View>
            </View>

            <View style={styles.answerDivider} />

            <Text
              style={styles.answerText}
              selectable
            >
              {answer}
            </Text>

            <TouchableOpacity
              style={styles.newQuestionButton}
              onPress={startNewQuestion}
              activeOpacity={0.8}
            >
              <Text style={styles.newQuestionButtonText}>
                ＋ Yeni Soru Sor
              </Text>
            </TouchableOpacity>
          </View>
        ) : null}

        <Text style={styles.footerText}>
          AI cevapları hata içerebilir. Önemli
          bilgileri kontrol etmeyi unutma.
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#F7F7FC",
  },

  container: {
    flexGrow: 1,
    paddingHorizontal: 18,
    paddingTop: 20,
    paddingBottom: 50,
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 18,
  },

  aiIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: "#4F46E5",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },

  aiIconText: {
    fontSize: 25,
  },

  headerTextContainer: {
    flex: 1,
  },

  title: {
    fontSize: 27,
    fontWeight: "800",
    color: "#18181B",
  },

  subtitle: {
    marginTop: 3,
    color: "#71717A",
    fontSize: 14,
  },

  infoCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    padding: 14,
    borderRadius: 14,
    backgroundColor: "#EEF2FF",
    marginBottom: 16,
  },

  infoIcon: {
    fontSize: 18,
    marginRight: 9,
  },

  infoText: {
    flex: 1,
    color: "#4338CA",
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "500",
  },

  questionCard: {
    padding: 15,
    borderRadius: 17,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E6E6F0",
  },

  inputHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },

  inputTitle: {
    color: "#27272A",
    fontSize: 16,
    fontWeight: "700",
  },

  characterCount: {
    color: "#A1A1AA",
    fontSize: 12,
  },

  input: {
    minHeight: 135,
    fontSize: 16,
    lineHeight: 23,
    color: "#18181B",
    textAlignVertical: "top",
    padding: 0,
  },

  imageCard: {
    marginTop: 15,
    padding: 13,
    borderRadius: 17,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E6E6F0",
  },

  imageHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 11,
  },

  imageTitle: {
    color: "#27272A",
    fontSize: 15,
    fontWeight: "700",
  },

  removeButtonText: {
    color: "#DC2626",
    fontSize: 14,
    fontWeight: "700",
  },

  selectedImage: {
    width: "100%",
    height: 225,
    borderRadius: 13,
    resizeMode: "contain",
    backgroundColor: "#F4F4F5",
  },

  imageSuccessRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 10,
  },

  imageSuccessIcon: {
    color: "#16A34A",
    fontSize: 16,
    fontWeight: "bold",
    marginRight: 7,
  },

  imageSuccessText: {
    color: "#15803D",
    fontSize: 13,
    fontWeight: "600",
  },

  sectionHeader: {
    marginTop: 19,
    marginBottom: 10,
  },

  sectionTitle: {
    color: "#3F3F46",
    fontSize: 15,
    fontWeight: "700",
  },

  photoButtonsContainer: {
    flexDirection: "row",
    gap: 11,
  },

  photoButton: {
    flex: 1,
    minHeight: 120,
    padding: 13,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#DDDDF0",
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },

  photoIconContainer: {
    width: 43,
    height: 43,
    borderRadius: 13,
    backgroundColor: "#EEF2FF",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },

  photoIcon: {
    fontSize: 21,
  },

  photoButtonTitle: {
    color: "#27272A",
    fontSize: 15,
    fontWeight: "800",
  },

  photoButtonSubtitle: {
    marginTop: 3,
    color: "#8A8A98",
    fontSize: 12,
  },

  solveButton: {
    marginTop: 16,
    minHeight: 57,
    borderRadius: 15,
    backgroundColor: "#4F46E5",
    alignItems: "center",
    justifyContent: "center",
  },

  disabledButton: {
    opacity: 0.45,
  },

  solveButtonContent: {
    flexDirection: "row",
    alignItems: "center",
  },

  solveButtonIcon: {
    fontSize: 18,
    marginRight: 8,
  },

  loadingContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },

  solveButtonText: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "800",
  },

  loadingCard: {
    marginTop: 20,
    padding: 25,
    borderRadius: 18,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E6E6F0",
  },

  loadingAnimation: {
    width: 60,
    height: 60,
    borderRadius: 20,
    backgroundColor: "#EEF2FF",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 13,
  },

  loadingTitle: {
    color: "#27272A",
    fontSize: 17,
    fontWeight: "800",
  },

  loadingDescription: {
    marginTop: 5,
    color: "#71717A",
    fontSize: 14,
    textAlign: "center",
  },

  answerCard: {
    marginTop: 20,
    padding: 17,
    borderRadius: 18,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#DDDDF0",
  },

  answerHeader: {
    flexDirection: "row",
    alignItems: "center",
  },

  answerTitleRow: {
    flexDirection: "row",
    alignItems: "center",
  },

  answerIcon: {
    width: 39,
    height: 39,
    borderRadius: 12,
    backgroundColor: "#DCFCE7",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },

  answerIconText: {
    color: "#16A34A",
    fontSize: 20,
    fontWeight: "bold",
  },

  answerTitle: {
    color: "#27272A",
    fontSize: 18,
    fontWeight: "800",
  },

  answerSubtitle: {
    marginTop: 2,
    color: "#8A8A98",
    fontSize: 12,
  },

  answerDivider: {
    height: 1,
    backgroundColor: "#EFEFF4",
    marginVertical: 15,
  },

  answerText: {
    color: "#27272A",
    fontSize: 16,
    lineHeight: 26,
  },

  newQuestionButton: {
    marginTop: 18,
    minHeight: 49,
    borderRadius: 13,
    backgroundColor: "#EEF2FF",
    alignItems: "center",
    justifyContent: "center",
  },

  newQuestionButtonText: {
    color: "#4F46E5",
    fontSize: 15,
    fontWeight: "800",
  },

  footerText: {
    marginTop: 22,
    color: "#A1A1AA",
    fontSize: 12,
    lineHeight: 17,
    textAlign: "center",
  },
});