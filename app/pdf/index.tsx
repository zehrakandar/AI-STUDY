import AsyncStorage from "@react-native-async-storage/async-storage";
import * as DocumentPicker from "expo-document-picker";
import React, { useState } from "react";

import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
const SERVER_URL = "http://192.168.1.100:3000";
type SelectedPdf = {
  name: string;
  uri: string;
  size?: number;
  mimeType?: string;
};

type FlashCard = {
  question: string;
  answer: string;
};

type QuizQuestion = {
  question: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
}
const PDF_HISTORY_KEY = "ai-study-pdf-history";
const API_URL = "http://192.168.1.100:3000";

export default function PdfScreen() {
  const [selectedPdf, setSelectedPdf] =
    useState<SelectedPdf | null>(null);

  const [summary, setSummary] = useState("");
  const [quizQuestions, setQuizQuestions] =
    useState<QuizQuestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [quizLoading, setQuizLoading] =
  useState(false);
const [selectedAnswers, setSelectedAnswers] = useState<{
  [key: number]: number;
}>({});
const [flashCards, setFlashCards] =
  useState<FlashCard[]>([]);

const [flashcardLoading, setFlashcardLoading] =
  useState(false);

const [currentCardIndex, setCurrentCardIndex] =
  useState(0);

const [showFlashcardAnswer, setShowFlashcardAnswer] =
  useState(false);

const isBusy =
  loading || quizLoading || flashcardLoading;

  async function pickPdf() {
    try {
      const result =
        await DocumentPicker.getDocumentAsync({
          type: "application/pdf",
          copyToCacheDirectory: true,
          multiple: false,
        });

      if (result.canceled) {
        return;
      }

      const file = result.assets[0];

      setSelectedPdf({
        name: file.name,
        uri: file.uri,
        size: file.size,
        mimeType:
          file.mimeType || "application/pdf",
      });

      setSummary("");
      setQuizQuestions([]);
      setSelectedAnswers({});
    } catch (error) {
      console.log("PDF seçme hatası:", error);

      Alert.alert(
        "Hata",
        "PDF dosyası seçilemedi."
      );
    }
  }

  function removePdf() {
    if (isBusy) {
      return;
    }

    setSelectedPdf(null);
    setSummary("");
    setQuizQuestions([]);
    setSelectedAnswers({});
  }

  function formatFileSize(size?: number) {
    if (!size) {
      return "Boyut bilinmiyor";
    }

    if (size < 1024) {
      return `${size} B`;
    }

    if (size < 1024 * 1024) {
      return `${Math.round(size / 1024)} KB`;
    }

    return `${(
      size /
      (1024 * 1024)
    ).toFixed(1)} MB`;
  }

  async function summarizePdf() {
    if (!selectedPdf) {
      Alert.alert(
        "PDF seç",
        "Özet oluşturmak için önce bir PDF seçmelisin."
      );
      return;
    }

    try {
      setLoading(true);
      setSummary("");
      setQuizQuestions([]);
      setSelectedAnswers({});

      const formData = new FormData();

      formData.append(
        "pdf",
        {
          uri: selectedPdf.uri,
          name: selectedPdf.name,
          type:
            selectedPdf.mimeType ||
            "application/pdf",
        } as any
      );

      const response = await fetch(
        `${API_URL}/pdf-summary`,
        {
          method: "POST",
          body: formData,
        }
      );

      const data = await response.json();

      if (!response.ok) {
        Alert.alert(
          "PDF özetlenemedi",
          data.error ||
            "PDF işlenirken bir hata oluştu."
        );
        return;
      }

      const answer =
        typeof data.answer === "string"
          ? data.answer.trim()
          : "";

      if (!answer) {
        Alert.alert(
          "Hata",
          "AI tarafından özet oluşturulamadı."
        );
        return;
      }

      setSummary(
        answer.replace(/\*\*/g, "")
      );
      await savePdfHistory(
  "summary",
  answer.replace(/\*\*/g, "")
);
    } catch (error) {
      console.log(
        "PDF özetleme bağlantı hatası:",
        error
      );

      Alert.alert(
        "Bağlantı hatası",
        "Sunucuya bağlanılamadı. Sunucu terminalinin açık olduğundan ve telefonla bilgisayarın aynı Wi-Fi ağına bağlı olduğundan emin ol."
      );
    } finally {
      setLoading(false);
    }
  }

  async function generatePdfQuiz() {
    if (!selectedPdf) {
      Alert.alert(
        "PDF seç",
        "Test oluşturmak için önce bir PDF seçmelisin."
      );
      return;
    }

    try {
      setQuizLoading(true);
      setSummary("");
      setQuizQuestions([]);
      setSelectedAnswers({});

      const formData = new FormData();

      formData.append(
        "pdf",
        {
          uri: selectedPdf.uri,
          name: selectedPdf.name,
          type:
            selectedPdf.mimeType ||
            "application/pdf",
        } as any
      );

      const response = await fetch(
        `${API_URL}/pdf-quiz`,
        {
          method: "POST",
          body: formData,
        }
      );

      const data = await response.json();

      if (!response.ok) {
        Alert.alert(
          "Test oluşturulamadı",
          data.error ||
            "PDF işlenirken bir hata oluştu."
        );
        return;
      }

      const questions = Array.isArray(
        data.questions
      )
        ? data.questions
        : [];

      if (questions.length === 0) {
        Alert.alert(
          "Hata",
          "AI tarafından test oluşturulamadı."
        );
        return;
      }

      setQuizQuestions(questions);
    } catch (error) {
      console.log(
        "PDF test bağlantı hatası:",
        error
      );

      Alert.alert(
        "Bağlantı hatası",
        "Sunucuya bağlanılamadı. Sunucu terminalinin açık olduğundan ve telefonla bilgisayarın aynı Wi-Fi ağına bağlı olduğundan emin ol."
      );
    } finally {
      setQuizLoading(false);
    }
  }
async function createFlashCards() {
  if (!selectedPdf) {
    Alert.alert("Önce PDF seç.");
    return;
  }

  try {
    setFlashcardLoading(true);
    setFlashCards([]);
    setCurrentCardIndex(0);
    setShowFlashcardAnswer(false);

    const formData = new FormData();

    formData.append("pdf", {
      uri: selectedPdf.uri,
      name: selectedPdf.name,
      type: "application/pdf",
    } as any);

    const response = await fetch(
      `${SERVER_URL}/pdf-flashcards`,
      {
        method: "POST",
        body: formData,
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.error || "Flash kart oluşturulamadı."
      );
    }

    setFlashCards(data.cards || []);
  } catch (error: any) {
    Alert.alert(
      "Hata",
      error.message || "Flash kart oluşturulamadı."
    );
  } finally {
    setFlashcardLoading(false);
  }
}
async function savePdfHistory(
  type: "summary" | "quiz" | "flashcards",
  data: unknown
) {
  if (!selectedPdf) {
    return;
  }

  try {
    const savedText =
      await AsyncStorage.getItem(PDF_HISTORY_KEY);

    const savedItems = savedText
      ? JSON.parse(savedText)
      : [];

    const newItem = {
      id: Date.now().toString(),
      fileName: selectedPdf.name,
      type,
      data,
      createdAt: new Date().toISOString(),
    };

    const updatedItems = [
      newItem,
      ...savedItems,
    ].slice(0, 50);

    await AsyncStorage.setItem(
      PDF_HISTORY_KEY,
      JSON.stringify(updatedItems)
    );
  } catch (error) {
    console.log(
      "PDF geçmişi kaydetme hatası:",
      error
    );
  }
}
  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <View style={styles.headerIcon}>
          <Text style={styles.headerIconText}>
            📄
          </Text>
        </View>

        <View style={styles.headerText}>
          <Text style={styles.title}>
            PDF ile Çalış
          </Text>

          <Text style={styles.subtitle}>
            Ders notlarını özetle ve
            PDF’den test oluştur.
          </Text>
        </View>
      </View>

      <View style={styles.infoCard}>
        <Text style={styles.infoIcon}>
          💡
        </Text>

        <Text style={styles.infoText}>
          Bir ders notu veya kitap PDF’si
          seç. AI içeriği özetlesin veya
          sana özel 10 soruluk test hazırlasın.
        </Text>
      </View>

      <TouchableOpacity
        style={styles.pickButton}
        onPress={pickPdf}
        disabled={isBusy}
        activeOpacity={0.85}
      >
        <Text style={styles.pickButtonIcon}>
          📁
        </Text>

        <Text style={styles.pickButtonText}>
          {selectedPdf
            ? "Başka PDF Seç"
            : "PDF Seç"}
        </Text>
      </TouchableOpacity>

      {selectedPdf ? (
        <View style={styles.fileCard}>
          <View style={styles.fileIconBox}>
            <Text style={styles.fileIcon}>
              📕
            </Text>
          </View>

          <View style={styles.fileInfo}>
            <Text
              style={styles.fileName}
              numberOfLines={2}
            >
              {selectedPdf.name}
            </Text>

            <Text style={styles.fileDetails}>
              {formatFileSize(
                selectedPdf.size
              )}
            </Text>

            <View style={styles.readyRow}>
              <Text style={styles.readyIcon}>
                ✓
              </Text>

              <Text style={styles.readyText}>
                PDF işleme hazır
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.removeButton}
            onPress={removePdf}
            disabled={isBusy}
          >
            <Text
              style={styles.removeButtonText}
            >
              Sil
            </Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.emptyCard}>
          <View style={styles.emptyIconBox}>
            <Text style={styles.emptyIcon}>
              📚
            </Text>
          </View>

          <Text style={styles.emptyTitle}>
            Henüz PDF seçilmedi
          </Text>

          <Text style={styles.emptyText}>
            Telefonundan bir ders notu,
            makale veya kitap PDF’si seç.
          </Text>
        </View>
      )}

      {selectedPdf ? (
        <View>
        <TouchableOpacity
          style={[
            styles.summaryButton,
            isBusy &&
              styles.disabledButton,
          ]}
          onPress={summarizePdf}
          disabled={isBusy}
          activeOpacity={0.85}
        >
          {loading ? (
            <View style={styles.loadingRow}>
              <ActivityIndicator
                size="small"
                color="#FFFFFF"
              />

              <Text
                style={
                  styles.summaryButtonText
                }
              >
                PDF inceleniyor...
              </Text>
            </View>
          ) : (
            <View style={styles.loadingRow}>
              <Text
                style={
                  styles.summaryButtonIcon
                }
              >
                ✨
              </Text>

              <Text
                style={
                  styles.summaryButtonText
                }
              >
                AI ile Özetle
              </Text>
            </View>
          )}
        </TouchableOpacity>
<TouchableOpacity
  style={[
    styles.flashcardButton,
    isBusy && styles.disabledButton,
  ]}
  onPress={createFlashCards}
  disabled={isBusy}
  activeOpacity={0.85}
>
  {flashcardLoading ? (
    <View style={styles.loadingRow}>
      <ActivityIndicator
        size="small"
        color="#FFFFFF"
      />
      <Text style={styles.summaryButtonText}>
        Flash kartlar hazırlanıyor...
      </Text>
    </View>
  ) : (
    <View style={styles.loadingRow}>
      <Text style={styles.summaryButtonIcon}>
        📚
      </Text>
      <Text style={styles.summaryButtonText}>
        Flash Kart Oluştur
      </Text>
    </View>
  )}
</TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.quizButton,
            isBusy &&
              styles.disabledButton,
          ]}
          onPress={generatePdfQuiz}
          disabled={isBusy}
          activeOpacity={0.85}
        >
          {quizLoading ? (
            <View style={styles.loadingRow}>
              <ActivityIndicator
                size="small"
                color="#FFFFFF"
              />

              <Text
                style={
                  styles.summaryButtonText
                }
              >
                Test hazırlanıyor...
              </Text>
            </View>
          ) : (
            <View style={styles.loadingRow}>
              <Text
                style={
                  styles.summaryButtonIcon
                }
              >
                📝
              </Text>

              <Text
                style={
                  styles.summaryButtonText
                }
              >
                PDF’den Test Oluştur
              </Text>
            </View>
          )}
        </TouchableOpacity>
        </View>
        
      ) : null}

      {isBusy ? (
        <View style={styles.processingCard}>
          <View
            style={
              styles.processingIconBox
            }
          >
            <ActivityIndicator
              size="large"
              color="#4F46E5"
            />
          </View>

          <Text
            style={styles.processingTitle}
          >
            {quizLoading
              ? "Test hazırlanıyor"
              : "PDF analiz ediliyor"}
          </Text>

          <Text
            style={
              styles.processingDescription
            }
          >
            {quizLoading
              ? "PDF okunuyor ve içeriğe göre 10 soruluk test hazırlanıyor. Bu işlem biraz sürebilir."
              : "Metin okunuyor ve önemli noktalar hazırlanıyor. Bu işlem PDF’nin uzunluğuna göre biraz sürebilir."}
          </Text>
        </View>
      ) : null}

      {summary && !isBusy ? (
        <View style={styles.summaryCard}>
          <View style={styles.summaryHeader}>
            <View style={styles.successIcon}>
              <Text
                style={
                  styles.successIconText
                }
              >
                ✓
              </Text>
            </View>

            <View style={styles.summaryHeaderText}>
              <Text style={styles.summaryTitle}>
                PDF özeti hazır
              </Text>

              <Text
                style={
                  styles.summarySubtitle
                }
              >
                AI tarafından oluşturuldu
              </Text>
            </View>
          </View>

          <View style={styles.divider} />

          <Text
            style={styles.summaryText}
            selectable
          >
            {summary}
          </Text>

          <TouchableOpacity
            style={styles.newPdfButton}
            onPress={pickPdf}
          >
            <Text
              style={
                styles.newPdfButtonText
              }
            >
              ＋ Yeni PDF Seç
            </Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {quizQuestions.length > 0 &&
      !isBusy ? (
        <View style={styles.quizCard}>
          <View style={styles.summaryHeader}>
            <View style={styles.quizSuccessIcon}>
              <Text
                style={
                  styles.quizSuccessIconText
                }
              >
                📝
              </Text>
            </View>

            <View
              style={
                styles.summaryHeaderText
              }
            >
              <Text style={styles.summaryTitle}>
                PDF testi hazır
              </Text>

              <Text
                style={
                  styles.summarySubtitle
                }
              >
                {quizQuestions.length} soru
                oluşturuldu
              </Text>
            </View>
          </View>

          <View style={styles.divider} />

          {quizQuestions.map(
            (item, questionIndex) => (
              <View
                key={`${questionIndex}-${item.question}`}
                style={styles.questionCard}
              >
                <Text
                  style={
                    styles.questionNumber
                  }
                >
                  Soru {questionIndex + 1}
                </Text>

                <Text
                  style={
                    styles.questionText
                  }
                >
                  {item.question}
                </Text>

                {item.options.map(
                  (option, optionIndex) => {
                    const selectedAnswer =
                      selectedAnswers[questionIndex];
                    const isAnswered =
                      selectedAnswer !== undefined;
                    const isSelected =
                      selectedAnswer === optionIndex;
                    const isCorrect =
                      optionIndex === item.correctAnswer;
                    const isWrongSelected =
                      isAnswered && isSelected && !isCorrect;

                    return (
                      <TouchableOpacity
                        key={`${optionIndex}-${option}`}
                        onPress={() =>
                          setSelectedAnswers((prev) => ({
                            ...prev,
                            [questionIndex]: optionIndex,
                          }))
                        }
                        disabled={isAnswered}
                        activeOpacity={0.8}
                        style={[
                          styles.optionRow,
                          isSelected &&
                            styles.selectedOptionRow,
                          isAnswered &&
                            isCorrect &&
                            styles.correctOptionRow,
                          isWrongSelected &&
                            styles.wrongOptionRow,
                        ]}
                      >
                        <Text
                          style={[
                            styles.optionLetter,
                            isAnswered &&
                              isCorrect &&
                              styles.correctOptionText,
                            isWrongSelected &&
                              styles.wrongOptionText,
                          ]}
                        >
                          {String.fromCharCode(
                            65 + optionIndex
                          )}
                        </Text>

                        <Text
                          style={[
                            styles.optionText,
                            isAnswered &&
                              isCorrect &&
                              styles.correctOptionText,
                            isWrongSelected &&
                              styles.wrongOptionText,
                          ]}
                        >
                          {option}
                        </Text>
                      </TouchableOpacity>
                    );
                  }
                )}

                {selectedAnswers[questionIndex] !==
                undefined ? (
                  <View
                    style={
                      styles.explanationBox
                    }
                  >
                    <Text
                      style={
                        styles.explanationTitle
                      }
                    >
                      {selectedAnswers[questionIndex] ===
                      item.correctAnswer
                        ? "Doğru!"
                        : `Yanlış. Doğru cevap: ${String.fromCharCode(
                            65 + item.correctAnswer
                          )}`}
                    </Text>

                    <Text
                      style={
                        styles.explanationText
                      }
                    >
                      {item.explanation}
                    </Text>
                  </View>
                ) : null}
              </View>
            )
          )}

          <TouchableOpacity
            style={styles.newPdfButton}
            onPress={pickPdf}
          >
            <Text
              style={
                styles.newPdfButtonText
              }
            >
              ＋ Yeni PDF Seç
            </Text>
          </TouchableOpacity>
        </View>
      ) : null}
{flashCards.length > 0 && !isBusy ? (
  <View style={styles.flashcardCard}>
    <Text style={styles.flashcardCounter}>
      Kart {currentCardIndex + 1} / {flashCards.length}
    </Text>

    <Text style={styles.flashcardLabel}>
      Soru
    </Text>

    <Text style={styles.flashcardQuestion}>
      {flashCards[currentCardIndex].question}
    </Text>

    {showFlashcardAnswer ? (
      <View style={styles.flashcardAnswerBox}>
        <Text style={styles.flashcardLabel}>
          Cevap
        </Text>

        <Text style={styles.flashcardAnswer}>
          {flashCards[currentCardIndex].answer}
        </Text>
      </View>
    ) : (
      <TouchableOpacity
        style={styles.showAnswerButton}
        onPress={() =>
          setShowFlashcardAnswer(true)
        }
      >
        <Text style={styles.showAnswerButtonText}>
          Cevabı Göster
        </Text>
      </TouchableOpacity>
    )}

    <View style={styles.flashcardNavigation}>
      <TouchableOpacity
        style={[
          styles.navigationButton,
          currentCardIndex === 0 &&
            styles.disabledButton,
        ]}
        disabled={currentCardIndex === 0}
        onPress={() => {
          setCurrentCardIndex((index) =>
            Math.max(index - 1, 0)
          );
          setShowFlashcardAnswer(false);
        }}
      >
        <Text style={styles.navigationButtonText}>
          ← Önceki
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[
          styles.navigationButton,
          currentCardIndex ===
            flashCards.length - 1 &&
            styles.disabledButton,
        ]}
        disabled={
          currentCardIndex ===
          flashCards.length - 1
        }
        onPress={() => {
          setCurrentCardIndex((index) =>
            Math.min(
              index + 1,
              flashCards.length - 1
            )
          );
          setShowFlashcardAnswer(false);
        }}
      >
        <Text style={styles.navigationButtonText}>
          Sonraki →
        </Text>
      </TouchableOpacity>
    </View>
  </View>
) : null}
      {!summary &&
      quizQuestions.length === 0 &&
      !isBusy ? (
        <View style={styles.featuresCard}>
          <Text style={styles.featuresTitle}>
            PDF araçları neler sunar?
          </Text>

          <View style={styles.featureRow}>
            <Text style={styles.featureIcon}>
              ✓
            </Text>

            <Text style={styles.featureText}>
              Ana başlıklar ve önemli
              kavramlar
            </Text>
          </View>

          <View style={styles.featureRow}>
            <Text style={styles.featureIcon}>
              ✓
            </Text>

            <Text style={styles.featureText}>
              Kısa ve anlaşılır konu özeti
            </Text>
          </View>

          <View style={styles.featureRow}>
            <Text style={styles.featureIcon}>
              ✓
            </Text>

            <Text style={styles.featureText}>
              Sınavda çıkabilecek önemli
              noktalar
            </Text>
          </View>

          <View style={styles.featureRow}>
            <Text style={styles.featureIcon}>
              ✓
            </Text>

            <Text style={styles.featureText}>
              PDF içeriğinden 10 soruluk
              çoktan seçmeli test
            </Text>
          </View>
        </View>
      ) : null}

      <Text style={styles.warningText}>
        Taranmış ve yalnızca fotoğraflardan
        oluşan PDF’lerde metin okunamayabilir.
      </Text>
    </ScrollView>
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
    paddingBottom: 70,
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 18,
  },

  headerIcon: {
    width: 54,
    height: 54,
    borderRadius: 17,
    backgroundColor: "#4F46E5",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },

  headerIconText: {
    fontSize: 25,
  },

  headerText: {
    flex: 1,
  },

  title: {
    color: "#18181B",
    fontSize: 27,
    fontWeight: "800",
  },

  subtitle: {
    marginTop: 3,
    color: "#71717A",
    fontSize: 14,
  },

  infoCard: {
    padding: 14,
    borderRadius: 15,
    backgroundColor: "#EEF2FF",
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 17,
  },

  infoIcon: {
    marginRight: 9,
    fontSize: 18,
  },

  infoText: {
    flex: 1,
    color: "#4338CA",
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "500",
  },

  pickButton: {
    minHeight: 57,
    borderRadius: 15,
    backgroundColor: "#4F46E5",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },

  pickButtonIcon: {
    marginRight: 9,
    fontSize: 21,
  },

  pickButtonText: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "800",
  },

  fileCard: {
    marginTop: 17,
    padding: 14,
    borderRadius: 17,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E3E3ED",
    flexDirection: "row",
    alignItems: "center",
  },

  fileIconBox: {
    width: 50,
    height: 50,
    borderRadius: 15,
    backgroundColor: "#FFF1F2",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 11,
  },

  fileIcon: {
    fontSize: 27,
  },

  fileInfo: {
    flex: 1,
  },

  fileName: {
    color: "#27272A",
    fontSize: 15,
    lineHeight: 20,
    fontWeight: "800",
  },

  fileDetails: {
    marginTop: 3,
    color: "#8A8A98",
    fontSize: 12,
  },

  readyRow: {
    marginTop: 5,
    flexDirection: "row",
    alignItems: "center",
  },

  readyIcon: {
    marginRight: 5,
    color: "#16A34A",
    fontSize: 13,
    fontWeight: "bold",
  },

  readyText: {
    color: "#15803D",
    fontSize: 12,
    fontWeight: "700",
  },

  removeButton: {
    marginLeft: 8,
    paddingVertical: 8,
    paddingHorizontal: 11,
    borderRadius: 10,
    backgroundColor: "#FFF1F2",
  },

  removeButtonText: {
    color: "#DC2626",
    fontSize: 13,
    fontWeight: "800",
  },

  emptyCard: {
    marginTop: 17,
    paddingVertical: 29,
    paddingHorizontal: 20,
    borderRadius: 18,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E3E3ED",
    alignItems: "center",
  },

  emptyIconBox: {
    width: 68,
    height: 68,
    borderRadius: 22,
    backgroundColor: "#EEF2FF",
    alignItems: "center",
    justifyContent: "center",
  },

  emptyIcon: {
    fontSize: 34,
  },

  emptyTitle: {
    marginTop: 13,
    color: "#27272A",
    fontSize: 18,
    fontWeight: "800",
  },

  emptyText: {
    marginTop: 7,
    color: "#71717A",
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center",
  },

  summaryButton: {
    marginTop: 16,
    minHeight: 57,
    borderRadius: 15,
    backgroundColor: "#4F46E5",
    alignItems: "center",
    justifyContent: "center",
  },

  quizButton: {
    marginTop: 11,
    minHeight: 57,
    borderRadius: 15,
    backgroundColor: "#0F766E",
    alignItems: "center",
    justifyContent: "center",
  },
flashcardButton: {
  marginTop: 11,
  minHeight: 57,
  borderRadius: 15,
  backgroundColor: "#7C3AED",
  alignItems: "center",
  justifyContent: "center",
},
  disabledButton: {
    opacity: 0.65,
  },

  loadingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },

  summaryButtonIcon: {
    marginRight: 8,
    fontSize: 18,
  },

  summaryButtonText: {
    marginLeft: 8,
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "800",
  },

  processingCard: {
    marginTop: 18,
    padding: 24,
    borderRadius: 18,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E3E3ED",
    alignItems: "center",
  },

  processingIconBox: {
    width: 62,
    height: 62,
    borderRadius: 20,
    backgroundColor: "#EEF2FF",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 13,
  },

  processingTitle: {
    color: "#27272A",
    fontSize: 17,
    fontWeight: "800",
  },

  processingDescription: {
    marginTop: 6,
    color: "#71717A",
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
  },

  summaryCard: {
    marginTop: 18,
    padding: 17,
    borderRadius: 18,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#DDDDF0",
  },

  summaryHeader: {
    flexDirection: "row",
    alignItems: "center",
  },

  successIcon: {
    width: 41,
    height: 41,
    borderRadius: 13,
    backgroundColor: "#DCFCE7",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },

  successIconText: {
    color: "#16A34A",
    fontSize: 20,
    fontWeight: "bold",
  },

  summaryHeaderText: {
    flex: 1,
  },

  summaryTitle: {
    color: "#27272A",
    fontSize: 18,
    fontWeight: "800",
  },

  summarySubtitle: {
    marginTop: 2,
    color: "#8A8A98",
    fontSize: 12,
  },

  divider: {
    height: 1,
    backgroundColor: "#EFEFF4",
    marginVertical: 15,
  },

  summaryText: {
    color: "#27272A",
    fontSize: 16,
    lineHeight: 26,
  },

  newPdfButton: {
    marginTop: 18,
    minHeight: 49,
    borderRadius: 13,
    backgroundColor: "#EEF2FF",
    alignItems: "center",
    justifyContent: "center",
  },

  newPdfButtonText: {
    color: "#4F46E5",
    fontSize: 15,
    fontWeight: "800",
  },

  quizCard: {
    marginTop: 18,
    padding: 17,
    borderRadius: 18,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#D7E7E4",
  },

  quizSuccessIcon: {
    width: 41,
    height: 41,
    borderRadius: 13,
    backgroundColor: "#CCFBF1",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },

  quizSuccessIconText: {
    fontSize: 19,
  },

  questionCard: {
    marginBottom: 18,
    padding: 15,
    borderRadius: 15,
    backgroundColor: "#FAFAFC",
    borderWidth: 1,
    borderColor: "#E8E8F0",
  },

  questionNumber: {
    color: "#0F766E",
    fontSize: 12,
    fontWeight: "800",
    textTransform: "uppercase",
  },

  questionText: {
    marginTop: 7,
    marginBottom: 12,
    color: "#27272A",
    fontSize: 16,
    lineHeight: 23,
    fontWeight: "800",
  },

  optionRow: {
    marginTop: 8,
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E4E4E7",
    flexDirection: "row",
    alignItems: "flex-start",
  },

  selectedOptionRow: {
    borderWidth: 2,
    borderColor: "#6366F1",
  },

  wrongOptionRow: {
    backgroundColor: "#FEF2F2",
    borderColor: "#FCA5A5",
  },

  correctOptionRow: {
    backgroundColor: "#ECFDF5",
    borderColor: "#86EFAC",
  },

  optionLetter: {
    width: 25,
    color: "#52525B",
    fontSize: 14,
    fontWeight: "900",
  },

  optionText: {
    flex: 1,
    color: "#3F3F46",
    fontSize: 14,
    lineHeight: 20,
  },

  correctOptionText: {
    color: "#15803D",
    fontWeight: "800",
  },

  wrongOptionText: {
    color: "#DC2626",
    fontWeight: "800",
  },

  explanationBox: {
    marginTop: 12,
    padding: 12,
    borderRadius: 12,
    backgroundColor: "#EEF2FF",
  },

  explanationTitle: {
    color: "#4338CA",
    fontSize: 13,
    fontWeight: "900",
  },

  explanationText: {
    marginTop: 5,
    color: "#52525B",
    fontSize: 13,
    lineHeight: 19,
  },

  featuresCard: {
    marginTop: 18,
    padding: 17,
    borderRadius: 17,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E3E3ED",
  },

  featuresTitle: {
    marginBottom: 10,
    color: "#3F3F46",
    fontSize: 16,
    fontWeight: "800",
  },

  featureRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginTop: 8,
  },

  featureIcon: {
    marginRight: 9,
    color: "#4F46E5",
    fontSize: 14,
    fontWeight: "bold",
  },

  featureText: {
    flex: 1,
    color: "#52525B",
    fontSize: 14,
    lineHeight: 20,
  },
flashcardCard: {
  marginTop: 18,
  padding: 20,
  borderRadius: 18,
  backgroundColor: "#FFFFFF",
  borderWidth: 1,
  borderColor: "#DDD6FE",
},

flashcardCounter: {
  color: "#7C3AED",
  fontSize: 13,
  fontWeight: "800",
  textAlign: "center",
},

flashcardLabel: {
  marginTop: 14,
  color: "#7C3AED",
  fontSize: 13,
  fontWeight: "800",
},

flashcardQuestion: {
  marginTop: 8,
  color: "#27272A",
  fontSize: 20,
  lineHeight: 28,
  fontWeight: "800",
  textAlign: "center",
},

flashcardAnswerBox: {
  marginTop: 18,
  padding: 15,
  borderRadius: 14,
  backgroundColor: "#F5F3FF",
},

flashcardAnswer: {
  marginTop: 7,
  color: "#3F3F46",
  fontSize: 16,
  lineHeight: 24,
},

showAnswerButton: {
  marginTop: 20,
  minHeight: 50,
  borderRadius: 13,
  backgroundColor: "#7C3AED",
  alignItems: "center",
  justifyContent: "center",
},

showAnswerButtonText: {
  color: "#FFFFFF",
  fontSize: 16,
  fontWeight: "800",
},

flashcardNavigation: {
  marginTop: 18,
  flexDirection: "row",
  justifyContent: "space-between",
  gap: 10,
},

navigationButton: {
  flex: 1,
  minHeight: 47,
  borderRadius: 12,
  backgroundColor: "#EDE9FE",
  alignItems: "center",
  justifyContent: "center",
},

navigationButtonText: {
  color: "#6D28D9",
  fontSize: 14,
  fontWeight: "800",
},
  warningText: {
    marginTop: 20,
    color: "#A1A1AA",
    fontSize: 11,
    lineHeight: 16,
    textAlign: "center",
  },
});