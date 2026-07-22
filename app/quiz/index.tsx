import React, { useState } from "react";
import {
    ActivityIndicator,
    Alert,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";

type QuizQuestion = {
  question: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
};

export default function QuizScreen() {
  const [topic, setTopic] = useState("");
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [selectedAnswers, setSelectedAnswers] = useState<
    Record<number, number>
  >({});
  const [loading, setLoading] = useState(false);
  const [finished, setFinished] = useState(false);

  async function createQuiz() {
    const cleanTopic = topic.trim();

    if (!cleanTopic) {
      Alert.alert(
        "Konu gerekli",
        "Lütfen quiz hazırlanacak konuyu yaz."
      );
      return;
    }

    setLoading(true);
    setQuestions([]);
    setSelectedAnswers({});
    setFinished(false);

    try {
      const response = await fetch(
        "http://192.168.1.105:3000/quiz",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            topic: cleanTopic,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        Alert.alert(
          "Hata",
          data.error || "Quiz oluşturulamadı."
        );
        return;
      }

      if (!Array.isArray(data.questions)) {
        Alert.alert("Hata", "Quiz verisi geçersiz geldi.");
        return;
      }

      setQuestions(data.questions);
    } catch (error) {
      console.log("Quiz bağlantı hatası:", error);

      Alert.alert(
        "Bağlantı hatası",
        "Sunucuya bağlanılamadı. Sunucunun açık olduğundan emin ol."
      );
    } finally {
      setLoading(false);
    }
  }

  function selectAnswer(
    questionIndex: number,
    optionIndex: number
  ) {
    if (finished) {
      return;
    }

    setSelectedAnswers((oldAnswers) => ({
      ...oldAnswers,
      [questionIndex]: optionIndex,
    }));
  }

  function finishQuiz() {
    if (
      Object.keys(selectedAnswers).length !==
      questions.length
    ) {
      Alert.alert(
        "Eksik cevap",
        "Lütfen bütün soruları cevapla."
      );
      return;
    }

    setFinished(true);
  }

  function calculateScore() {
    return questions.reduce((score, item, index) => {
      return selectedAnswers[index] ===
        item.correctAnswer
        ? score + 1
        : score;
    }, 0);
  }

  function resetQuiz() {
    setQuestions([]);
    setSelectedAnswers({});
    setFinished(false);
    setTopic("");
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.title}>📝 AI Quiz</Text>

      <Text style={styles.subtitle}>
        Bir konu yaz, yapay zekâ sana otomatik test
        hazırlasın.
      </Text>

      {questions.length === 0 ? (
        <>
          <TextInput
            style={styles.topicInput}
            placeholder="Örnek: Türev, Osmanlı Tarihi, İngilizce..."
            placeholderTextColor="#8B8B98"
            value={topic}
            onChangeText={setTopic}
            multiline
          />

          <TouchableOpacity
            style={[
              styles.createButton,
              loading && styles.disabledButton,
            ]}
            onPress={createQuiz}
            disabled={loading}
          >
            {loading ? (
              <View style={styles.loadingRow}>
                <ActivityIndicator color="#FFFFFF" />
                <Text style={styles.createButtonText}>
                  Quiz hazırlanıyor...
                </Text>
              </View>
            ) : (
              <Text style={styles.createButtonText}>
                ✨ Quiz Oluştur
              </Text>
            )}
          </TouchableOpacity>
        </>
      ) : (
        <>
          {finished ? (
            <View style={styles.scoreCard}>
              <Text style={styles.scoreTitle}>
                Quiz Tamamlandı 🎉
              </Text>

              <Text style={styles.scoreNumber}>
                {calculateScore()} / {questions.length}
              </Text>

              <Text style={styles.scoreText}>
                doğru cevap
              </Text>
            </View>
          ) : null}

          {questions.map((item, questionIndex) => (
            <View
              key={`${item.question}-${questionIndex}`}
              style={styles.questionCard}
            >
              <Text style={styles.questionNumber}>
                Soru {questionIndex + 1}
              </Text>

              <Text style={styles.questionText}>
                {item.question}
              </Text>

              {item.options.map(
                (option, optionIndex) => {
                  const selected =
                    selectedAnswers[questionIndex] ===
                    optionIndex;

                  const correct =
                    finished &&
                    optionIndex === item.correctAnswer;

                  const wrong =
                    finished &&
                    selected &&
                    optionIndex !== item.correctAnswer;

                  return (
                    <TouchableOpacity
                      key={`${option}-${optionIndex}`}
                      style={[
                        styles.optionButton,
                        selected &&
                          styles.selectedOption,
                        correct &&
                          styles.correctOption,
                        wrong &&
                          styles.wrongOption,
                      ]}
                      onPress={() =>
                        selectAnswer(
                          questionIndex,
                          optionIndex
                        )
                      }
                    >
                      <Text
                        style={[
                          styles.optionText,
                          selected &&
                            styles.selectedOptionText,
                          finished &&
                            correct &&
                            styles.resultOptionText,
                          finished &&
                            wrong &&
                            styles.resultOptionText,
                        ]}
                      >
                        {String.fromCharCode(
                          65 + optionIndex
                        )}
                        ) {option}
                      </Text>
                    </TouchableOpacity>
                  );
                }
              )}

              {finished ? (
                <View style={styles.explanationCard}>
                  <Text style={styles.explanationTitle}>
                    Açıklama
                  </Text>

                  <Text style={styles.explanationText}>
                    {item.explanation}
                  </Text>
                </View>
              ) : null}
            </View>
          ))}

          {!finished ? (
            <TouchableOpacity
              style={styles.finishButton}
              onPress={finishQuiz}
            >
              <Text style={styles.finishButtonText}>
                Quizi Bitir
              </Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={styles.newQuizButton}
              onPress={resetQuiz}
            >
              <Text style={styles.newQuizButtonText}>
                Yeni Quiz Oluştur
              </Text>
            </TouchableOpacity>
          )}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F7FB",
  },

  content: {
    padding: 20,
    paddingTop: 55,
    paddingBottom: 80,
  },

  title: {
    fontSize: 29,
    fontWeight: "bold",
    color: "#111827",
  },

  subtitle: {
    marginTop: 7,
    marginBottom: 22,
    color: "#6B7280",
    fontSize: 16,
    lineHeight: 23,
  },

  topicInput: {
    minHeight: 125,
    padding: 16,
    borderWidth: 1,
    borderColor: "#D9DCE8",
    borderRadius: 16,
    backgroundColor: "#FFFFFF",
    color: "#111827",
    fontSize: 17,
    textAlignVertical: "top",
  },

  createButton: {
    minHeight: 55,
    marginTop: 16,
    borderRadius: 14,
    backgroundColor: "#4F46E5",
    alignItems: "center",
    justifyContent: "center",
  },

  disabledButton: {
    opacity: 0.65,
  },

  loadingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },

  createButtonText: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "bold",
  },

  scoreCard: {
    marginBottom: 20,
    padding: 22,
    borderRadius: 18,
    backgroundColor: "#EEF2FF",
    alignItems: "center",
  },

  scoreTitle: {
    color: "#3730A3",
    fontSize: 20,
    fontWeight: "bold",
  },

  scoreNumber: {
    marginTop: 10,
    color: "#4F46E5",
    fontSize: 39,
    fontWeight: "bold",
  },

  scoreText: {
    color: "#6B7280",
    fontSize: 15,
  },

  questionCard: {
    marginBottom: 18,
    padding: 18,
    borderRadius: 18,
    backgroundColor: "#FFFFFF",
    elevation: 2,
    shadowColor: "#000000",
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: {
      width: 0,
      height: 3,
    },
  },

  questionNumber: {
    color: "#4F46E5",
    fontSize: 14,
    fontWeight: "bold",
  },

  questionText: {
    marginTop: 7,
    marginBottom: 15,
    color: "#111827",
    fontSize: 18,
    fontWeight: "600",
    lineHeight: 26,
  },

  optionButton: {
    minHeight: 49,
    marginBottom: 9,
    paddingHorizontal: 13,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 12,
    backgroundColor: "#F9FAFB",
    justifyContent: "center",
  },

  selectedOption: {
    borderColor: "#4F46E5",
    backgroundColor: "#EEF2FF",
  },

  correctOption: {
    borderColor: "#16A34A",
    backgroundColor: "#DCFCE7",
  },

  wrongOption: {
    borderColor: "#DC2626",
    backgroundColor: "#FEE2E2",
  },

  optionText: {
    color: "#374151",
    fontSize: 16,
    lineHeight: 22,
  },

  selectedOptionText: {
    color: "#3730A3",
    fontWeight: "bold",
  },

  resultOptionText: {
    color: "#111827",
    fontWeight: "bold",
  },

  explanationCard: {
    marginTop: 8,
    padding: 13,
    borderRadius: 11,
    backgroundColor: "#F5F5FF",
  },

  explanationTitle: {
    color: "#4F46E5",
    fontWeight: "bold",
  },

  explanationText: {
    marginTop: 5,
    color: "#4B5563",
    fontSize: 15,
    lineHeight: 22,
  },

  finishButton: {
    minHeight: 54,
    borderRadius: 14,
    backgroundColor: "#4F46E5",
    alignItems: "center",
    justifyContent: "center",
  },

  finishButtonText: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "bold",
  },

  newQuizButton: {
    minHeight: 54,
    borderWidth: 1,
    borderColor: "#4F46E5",
    borderRadius: 14,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },

  newQuizButtonText: {
    color: "#4F46E5",
    fontSize: 18,
    fontWeight: "bold",
  },
});