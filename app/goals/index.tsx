import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect } from "expo-router";
import React, { useCallback, useMemo, useState } from "react";
import {
    Alert,
    FlatList,
    Modal,
    Pressable,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";

type GoalItem = {
  id: string;
  title: string;
  target: number;
  current: number;
  unit: string;
  period: string;
  createdAt: string;
};

const GOALS_KEY = "ai-study-goals";

const PERIODS = ["Günlük", "Haftalık", "Aylık"];

const UNITS = [
  "soru",
  "quiz",
  "dakika",
  "saat",
  "görev",
  "not",
];

export default function GoalsScreen() {
  const [goals, setGoals] = useState<GoalItem[]>([]);
  const [modalVisible, setModalVisible] = useState(false);

  const [title, setTitle] = useState("");
  const [targetText, setTargetText] = useState("");
  const [unit, setUnit] = useState("soru");
  const [period, setPeriod] = useState("Günlük");

  const loadGoals = useCallback(async () => {
    try {
      const savedGoals = await AsyncStorage.getItem(GOALS_KEY);

      if (!savedGoals) {
        setGoals([]);
        return;
      }

      const parsedGoals: GoalItem[] = JSON.parse(savedGoals);
      setGoals(parsedGoals);
    } catch (error) {
      console.log("Hedef yükleme hatası:", error);
      Alert.alert("Hata", "Hedefler yüklenemedi.");
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadGoals();
    }, [loadGoals])
  );

  const completedCount = useMemo(
    () =>
      goals.filter((goal) => goal.current >= goal.target).length,
    [goals]
  );

  async function saveGoals(updatedGoals: GoalItem[]) {
    try {
      await AsyncStorage.setItem(
        GOALS_KEY,
        JSON.stringify(updatedGoals)
      );

      setGoals(updatedGoals);
    } catch (error) {
      console.log("Hedef kaydetme hatası:", error);
      Alert.alert("Hata", "Hedef kaydedilemedi.");
    }
  }

  function openGoalModal() {
    setTitle("");
    setTargetText("");
    setUnit("soru");
    setPeriod("Günlük");
    setModalVisible(true);
  }

  async function addGoal() {
    const cleanTitle = title.trim();
    const target = Number(targetText);

    if (!cleanTitle) {
      Alert.alert(
        "Eksik bilgi",
        "Lütfen hedef başlığını yaz."
      );
      return;
    }

    if (!Number.isFinite(target) || target <= 0) {
      Alert.alert(
        "Geçersiz hedef",
        "Lütfen sıfırdan büyük bir hedef değeri yaz."
      );
      return;
    }

    const newGoal: GoalItem = {
      id: `${Date.now()}-${Math.random()}`,
      title: cleanTitle,
      target,
      current: 0,
      unit,
      period,
      createdAt: new Date().toISOString(),
    };

    await saveGoals([newGoal, ...goals]);
    setModalVisible(false);
  }

  async function increaseProgress(id: string) {
    const updatedGoals = goals.map((goal) => {
      if (goal.id !== id) {
        return goal;
      }

      return {
        ...goal,
        current: Math.min(goal.current + 1, goal.target),
      };
    });

    await saveGoals(updatedGoals);
  }

  async function decreaseProgress(id: string) {
    const updatedGoals = goals.map((goal) => {
      if (goal.id !== id) {
        return goal;
      }

      return {
        ...goal,
        current: Math.max(goal.current - 1, 0),
      };
    });

    await saveGoals(updatedGoals);
  }

  function confirmDelete(id: string) {
    Alert.alert(
      "Hedefi sil",
      "Bu hedefi silmek istediğine emin misin?",
      [
        {
          text: "Vazgeç",
          style: "cancel",
        },
        {
          text: "Sil",
          style: "destructive",
          onPress: async () => {
            const updatedGoals = goals.filter(
              (goal) => goal.id !== id
            );

            await saveGoals(updatedGoals);
          },
        },
      ]
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={styles.title}>🎯 Hedeflerim</Text>

          <Text style={styles.subtitle}>
            Kendine hedef koy, ilerlemeni artır.
          </Text>
        </View>

        <TouchableOpacity
          style={styles.addButton}
          onPress={openGoalModal}
        >
          <Text style={styles.addButtonText}>＋</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.summaryCard}>
        <View>
          <Text style={styles.summaryTitle}>
            Tamamlanan hedefler
          </Text>

          <Text style={styles.summaryText}>
            {completedCount} / {goals.length} hedef tamamlandı
          </Text>
        </View>

        <Text style={styles.summaryPercent}>
          %
          {goals.length === 0
            ? 0
            : Math.round(
                (completedCount / goals.length) * 100
              )}
        </Text>
      </View>

      <FlatList
        data={goals}
        keyExtractor={(item) => item.id}
        contentContainerStyle={
          goals.length === 0
            ? styles.emptyList
            : styles.listContent
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>🏁</Text>

            <Text style={styles.emptyTitle}>
              Henüz hedef eklemedin
            </Text>

            <Text style={styles.emptyText}>
              Sağ üstteki artı düğmesine basarak ilk hedefini oluştur.
            </Text>
          </View>
        }
        renderItem={({ item }) => {
          const progress =
            item.target === 0
              ? 0
              : item.current / item.target;

          const completed = item.current >= item.target;

          return (
            <View
              style={[
                styles.goalCard,
                completed && styles.completedGoalCard,
              ]}
            >
              <View style={styles.goalTopRow}>
                <View style={styles.periodBadge}>
                  <Text style={styles.periodBadgeText}>
                    {item.period}
                  </Text>
                </View>

                <TouchableOpacity
                  style={styles.deleteButton}
                  onPress={() => confirmDelete(item.id)}
                >
                  <Text style={styles.deleteButtonText}>
                    Sil
                  </Text>
                </TouchableOpacity>
              </View>

              <Text style={styles.goalTitle}>
                {item.title}
              </Text>

              <Text style={styles.goalProgressText}>
                {item.current} / {item.target} {item.unit}
              </Text>

              <View style={styles.progressBackground}>
                <View
                  style={[
                    styles.progressBar,
                    completed && styles.completedProgressBar,
                    {
                      width: `${Math.min(
                        progress * 100,
                        100
                      )}%`,
                    },
                  ]}
                />
              </View>

              <View style={styles.goalBottomRow}>
                <Text
                  style={[
                    styles.statusText,
                    completed && styles.completedStatusText,
                  ]}
                >
                  {completed
                    ? "Hedef tamamlandı 🎉"
                    : `%${Math.round(progress * 100)} tamamlandı`}
                </Text>

                <View style={styles.counterButtons}>
                  <TouchableOpacity
                    style={styles.counterButton}
                    onPress={() =>
                      decreaseProgress(item.id)
                    }
                  >
                    <Text style={styles.counterButtonText}>
                      −
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.counterButton,
                      styles.increaseButton,
                    ]}
                    onPress={() =>
                      increaseProgress(item.id)
                    }
                  >
                    <Text
                      style={[
                        styles.counterButtonText,
                        styles.increaseButtonText,
                      ]}
                    >
                      ＋
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          );
        }}
      />

      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <Pressable
          style={styles.modalOverlay}
          onPress={() => setModalVisible(false)}
        >
          <Pressable style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              Yeni Hedef Oluştur
            </Text>

            <Text style={styles.fieldLabel}>
              Hedef başlığı
            </Text>

            <TextInput
              style={styles.input}
              placeholder="Örnek: Her gün 20 soru çöz"
              placeholderTextColor="#8B8B98"
              value={title}
              onChangeText={setTitle}
            />

            <Text style={styles.fieldLabel}>
              Hedef miktarı
            </Text>

            <TextInput
              style={styles.input}
              placeholder="Örnek: 20"
              placeholderTextColor="#8B8B98"
              value={targetText}
              onChangeText={setTargetText}
              keyboardType="numeric"
            />

            <Text style={styles.fieldLabel}>
              Birim
            </Text>

            <View style={styles.optionsContainer}>
              {UNITS.map((item) => (
                <TouchableOpacity
                  key={item}
                  style={[
                    styles.option,
                    unit === item && styles.optionSelected,
                  ]}
                  onPress={() => setUnit(item)}
                >
                  <Text
                    style={[
                      styles.optionText,
                      unit === item &&
                        styles.optionTextSelected,
                    ]}
                  >
                    {item}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.fieldLabel}>
              Süre
            </Text>

            <View style={styles.optionsContainer}>
              {PERIODS.map((item) => (
                <TouchableOpacity
                  key={item}
                  style={[
                    styles.option,
                    period === item &&
                      styles.optionSelected,
                  ]}
                  onPress={() => setPeriod(item)}
                >
                  <Text
                    style={[
                      styles.optionText,
                      period === item &&
                        styles.optionTextSelected,
                    ]}
                  >
                    {item}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.cancelButtonText}>
                  Vazgeç
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.saveButton}
                onPress={addGoal}
              >
                <Text style={styles.saveButtonText}>
                  Hedefi Kaydet
                </Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F7FB",
    paddingTop: 55,
  },

  header: {
    paddingHorizontal: 20,
    marginBottom: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  headerText: {
    flex: 1,
    marginRight: 12,
  },

  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#111827",
  },

  subtitle: {
    marginTop: 5,
    fontSize: 15,
    color: "#6B7280",
  },

  addButton: {
    width: 48,
    height: 48,
    borderRadius: 15,
    backgroundColor: "#4F46E5",
    alignItems: "center",
    justifyContent: "center",
  },

  addButtonText: {
    color: "#FFFFFF",
    fontSize: 29,
    lineHeight: 31,
  },

  summaryCard: {
    marginHorizontal: 20,
    marginBottom: 16,
    padding: 18,
    borderRadius: 18,
    backgroundColor: "#FFFFFF",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    elevation: 3,
  },

  summaryTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#111827",
  },

  summaryText: {
    marginTop: 5,
    color: "#6B7280",
    fontSize: 14,
  },

  summaryPercent: {
    fontSize: 27,
    fontWeight: "bold",
    color: "#4F46E5",
  },

  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 100,
  },

  emptyList: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 30,
    paddingBottom: 100,
  },

  emptyContainer: {
    alignItems: "center",
  },

  emptyIcon: {
    fontSize: 60,
  },

  emptyTitle: {
    marginTop: 13,
    fontSize: 21,
    fontWeight: "bold",
    color: "#111827",
    textAlign: "center",
  },

  emptyText: {
    marginTop: 8,
    fontSize: 16,
    lineHeight: 23,
    color: "#6B7280",
    textAlign: "center",
  },

  goalCard: {
    marginBottom: 14,
    padding: 18,
    borderRadius: 18,
    backgroundColor: "#FFFFFF",
    elevation: 2,
  },

  completedGoalCard: {
    backgroundColor: "#F0FDF4",
  },

  goalTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  periodBadge: {
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 9,
    backgroundColor: "#EEF2FF",
  },

  periodBadgeText: {
    color: "#4F46E5",
    fontSize: 13,
    fontWeight: "bold",
  },

  deleteButton: {
    paddingVertical: 7,
    paddingHorizontal: 11,
    borderRadius: 9,
    backgroundColor: "#FFF0F0",
  },

  deleteButtonText: {
    color: "#D14343",
    fontWeight: "bold",
  },

  goalTitle: {
    marginTop: 14,
    fontSize: 19,
    fontWeight: "bold",
    color: "#111827",
  },

  goalProgressText: {
    marginTop: 7,
    fontSize: 15,
    color: "#6B7280",
  },

  progressBackground: {
    height: 11,
    marginTop: 15,
    overflow: "hidden",
    borderRadius: 12,
    backgroundColor: "#E5E7EB",
  },

  progressBar: {
    height: "100%",
    borderRadius: 12,
    backgroundColor: "#4F46E5",
  },

  completedProgressBar: {
    backgroundColor: "#16A34A",
  },

  goalBottomRow: {
    marginTop: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  statusText: {
    flex: 1,
    marginRight: 10,
    fontSize: 14,
    color: "#6B7280",
  },

  completedStatusText: {
    color: "#16A34A",
    fontWeight: "bold",
  },

  counterButtons: {
    flexDirection: "row",
    gap: 8,
  },

  counterButton: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: "#F3F4F6",
    alignItems: "center",
    justifyContent: "center",
  },

  increaseButton: {
    backgroundColor: "#4F46E5",
  },

  counterButtonText: {
    color: "#4B5563",
    fontSize: 21,
    fontWeight: "bold",
  },

  increaseButtonText: {
    color: "#FFFFFF",
  },

  modalOverlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0,0,0,0.35)",
  },

  modalCard: {
    maxHeight: "90%",
    padding: 20,
    paddingBottom: 30,
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },

  modalTitle: {
    marginBottom: 14,
    fontSize: 23,
    fontWeight: "bold",
    color: "#111827",
  },

  fieldLabel: {
    marginTop: 13,
    marginBottom: 8,
    color: "#374151",
    fontSize: 15,
    fontWeight: "bold",
  },

  input: {
    minHeight: 50,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: "#D9DCE5",
    borderRadius: 12,
    backgroundColor: "#FAFAFF",
    color: "#111827",
    fontSize: 16,
  },

  optionsContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },

  option: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: "#F3F4F6",
  },

  optionSelected: {
    backgroundColor: "#4F46E5",
  },

  optionText: {
    color: "#4B5563",
    fontWeight: "600",
  },

  optionTextSelected: {
    color: "#FFFFFF",
  },

  modalButtons: {
    flexDirection: "row",
    gap: 10,
    marginTop: 24,
  },

  cancelButton: {
    flex: 1,
    minHeight: 51,
    borderRadius: 12,
    backgroundColor: "#F3F4F6",
    alignItems: "center",
    justifyContent: "center",
  },

  cancelButtonText: {
    color: "#4B5563",
    fontWeight: "bold",
  },

  saveButton: {
    flex: 1,
    minHeight: 51,
    borderRadius: 12,
    backgroundColor: "#4F46E5",
    alignItems: "center",
    justifyContent: "center",
  },

  saveButtonText: {
    color: "#FFFFFF",
    fontWeight: "bold",
  },
});