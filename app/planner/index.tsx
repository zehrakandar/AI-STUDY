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

type PlanItem = {
  id: string;
  subject: string;
  task: string;
  priority: string;
  time: string;
  completed: boolean;
  createdAt: string;
};

const PLANNER_KEY = "ai-study-planner";
const SERVER_URL = "http://192.168.1.105:3000";
const SUBJECTS = [
  "Matematik",
  "Fizik",
  "Kimya",
  "Biyoloji",
  "Türkçe",
  "Tarih",
  "İngilizce",
  "Genel",
];

export default function PlannerScreen() {
  const [plans, setPlans] = useState<PlanItem[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [subject, setSubject] = useState("Matematik");
  const [task, setTask] = useState("");
  const [time, setTime] = useState("");
  const [priority, setPriority] = useState("Orta");
const [goal, setGoal] = useState("");
const [loadingAI, setLoadingAI] = useState(false);
const [aiModalVisible, setAiModalVisible] = useState(false);
const SERVER_URL = "http://192.168.1.105:3000";
async function generateAIPlan() {
  const cleanGoal = goal.trim();

  if (!cleanGoal) {
    Alert.alert("Eksik bilgi", "Lütfen çalışma hedefini yaz.");
    return;
  }

  try {
    setLoadingAI(true);

    const response = await fetch(`${SERVER_URL}/study-plan`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        goal: cleanGoal,
      }),
    });

    const responseText = await response.text();

let data;

try {
  data = JSON.parse(responseText);
} catch {
  console.log("Sunucudan gelen geçersiz cevap:", responseText);

  throw new Error(
    "Sunucu geçerli bir cevap göndermedi. Sunucu adresini ve terminali kontrol et."
  );
}

    if (!response.ok) {
      throw new Error(
        data.error || "Çalışma planı oluşturulamadı."
      );
    }

    const generatedPlans: PlanItem[] = (
      data.plans || []
    ).map((item: any, index: number) => ({
      id: `${Date.now()}-${index}`,
      subject: item.subject || "Genel",
      task: item.task || "Çalışma görevi",
      time: item.time || "19:00",
      priority: item.priority || "Orta",
      completed: false,
      createdAt: new Date().toISOString(),
    }));

    await savePlans([...generatedPlans, ...plans]);

    setGoal("");
    setAiModalVisible(false);

    Alert.alert(
      "Plan hazır",
      `${generatedPlans.length} görev çalışma planına eklendi.`
    );
  } catch (error: any) {
    console.log("AI plan oluşturma hatası:", error);

    Alert.alert(
      "Hata",
      error.message || "Sunucuya bağlanılamadı."
    );
  } finally {
    setLoadingAI(false);
  }
}
  const loadPlans = useCallback(async () => {
    try {
      const savedPlans = await AsyncStorage.getItem(PLANNER_KEY);

      if (!savedPlans) {
        setPlans([]);
        return;
      }

      const parsedPlans: PlanItem[] = JSON.parse(savedPlans);
      setPlans(parsedPlans);
    } catch (error) {
      console.log("Plan yükleme hatası:", error);
      Alert.alert("Hata", "Çalışma planı yüklenemedi.");
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadPlans();
    }, [loadPlans])
  );

  const completedCount = useMemo(
    () => plans.filter((item) => item.completed).length,
    [plans]
  );

  const progress =
    plans.length === 0 ? 0 : completedCount / plans.length;

  async function savePlans(updatedPlans: PlanItem[]) {
    try {
      await AsyncStorage.setItem(
        PLANNER_KEY,
        JSON.stringify(updatedPlans)
      );

      setPlans(updatedPlans);
    } catch (error) {
      console.log("Plan kaydetme hatası:", error);
      Alert.alert("Hata", "Çalışma planı kaydedilemedi.");
    }
  }

  function openAddModal() {
    setSubject("Matematik");
    setTask("");
    setTime("");
    setModalVisible(true);
  }

  async function addPlan() {
    const cleanTask = task.trim();
    const cleanTime = time.trim();

    if (!cleanTask) {
      Alert.alert(
        "Eksik bilgi",
        "Lütfen çalışacağın konuyu veya görevi yaz."
      );
      return;
    }

    if (!cleanTime) {
      Alert.alert(
        "Eksik bilgi",
        "Lütfen saat bilgisini yaz. Örnek: 19:30"
      );
      return;
    }

    const newPlan: PlanItem = {
      id: `${Date.now()}-${Math.random()}`,
      subject,
      task: cleanTask,
      time: cleanTime,
      priority,
      completed: false,
      createdAt: new Date().toISOString(),
    };

    await savePlans([newPlan, ...plans]);
    setModalVisible(false);
  }

  async function toggleComplete(id: string) {
    const updatedPlans = plans.map((item) =>
      item.id === id
        ? {
            ...item,
            completed: !item.completed,
          }
        : item
    );

    await savePlans(updatedPlans);
  }

  function confirmDelete(id: string) {
    Alert.alert(
      "Planı sil",
      "Bu çalışma planını silmek istiyor musun?",
      [
        {
          text: "Vazgeç",
          style: "cancel",
        },
        {
          text: "Sil",
          style: "destructive",
          onPress: async () => {
            const updatedPlans = plans.filter(
              (item) => item.id !== id
            );

            await savePlans(updatedPlans);
          },
        },
      ]
    );
  }

  function clearCompleted() {
    if (completedCount === 0) {
      Alert.alert(
        "Tamamlanan plan yok",
        "Henüz tamamlanmış bir çalışma planın yok."
      );
      return;
    }

    Alert.alert(
      "Tamamlananları sil",
      "Tamamlanan tüm planlar silinecek.",
      [
        {
          text: "Vazgeç",
          style: "cancel",
        },
        {
          text: "Sil",
          style: "destructive",
          onPress: async () => {
            const activePlans = plans.filter(
              (item) => !item.completed
            );

            await savePlans(activePlans);
          },
        },
      ]
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={styles.title}>📅 Çalışma Planı</Text>
          <Text style={styles.subtitle}>
            Günlük çalışmalarını planla ve takip et.
          </Text>
        </View>

        <TouchableOpacity
          style={styles.addButton}
          onPress={openAddModal}
        >
          <Text style={styles.addButtonText}>＋</Text>
        </TouchableOpacity>
      </View>
<TouchableOpacity
  style={styles.aiButton}
  onPress={() => setAiModalVisible(true)}
>
  <Text style={styles.aiButtonText}>
    🤖 AI ile Çalışma Planı Oluştur
  </Text>
</TouchableOpacity>
      <View style={styles.progressCard}>
        <View style={styles.progressTopRow}>
          <View>
            <Text style={styles.progressTitle}>
              Bugünkü ilerleme
            </Text>

            <Text style={styles.progressText}>
              {completedCount} / {plans.length} görev tamamlandı
            </Text>
          </View>

          <Text style={styles.progressPercent}>
            %{Math.round(progress * 100)}
          </Text>
        </View>

        <View style={styles.progressBackground}>
          <View
            style={[
              styles.progressBar,
              {
                width: `${progress * 100}%`,
              },
            ]}
          />
        </View>
      </View>

      {completedCount > 0 ? (
        <TouchableOpacity
          style={styles.clearCompletedButton}
          onPress={clearCompleted}
        >
          <Text style={styles.clearCompletedText}>
            Tamamlananları temizle
          </Text>
        </TouchableOpacity>
      ) : null}

      <FlatList
        data={plans}
        keyExtractor={(item) => item.id}
        contentContainerStyle={
          plans.length === 0
            ? styles.emptyList
            : styles.listContent
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>🗓️</Text>

            <Text style={styles.emptyTitle}>
              Henüz çalışma planın yok
            </Text>

            <Text style={styles.emptyText}>
              Sağ üstteki artı düğmesine basarak ilk görevini ekle.
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <View
            style={[
              styles.planCard,
              item.completed && styles.completedCard,
            ]}
          >
            <TouchableOpacity
              style={[
                styles.checkButton,
                item.completed && styles.checkedButton,
              ]}
              onPress={() => toggleComplete(item.id)}
            >
              <Text style={styles.checkText}>
                {item.completed ? "✓" : ""}
              </Text>
            </TouchableOpacity>

            <View style={styles.planInfo}>
              <View style={styles.planTopRow}>
                <View style={styles.subjectBadge}>
                  <Text style={styles.subjectBadgeText}>
                    {item.subject}
                  </Text>
                </View>

                <Text style={styles.timeText}>
                  ⏰ {item.time}
                </Text>
              </View>

              <Text
                style={[
                  styles.taskText,
                  item.completed && styles.completedTaskText,
                ]}
              >
                {item.task}
              </Text>
              <Text style={styles.priorityText}>
  🔥 Öncelik: {item.priority || "Orta"}
</Text>
            </View>

            <TouchableOpacity
              style={styles.deleteButton}
              onPress={() => confirmDelete(item.id)}
            >
              <Text style={styles.deleteButtonText}>Sil</Text>
            </TouchableOpacity>
          </View>
        )}
      />
<Modal
  visible={aiModalVisible}
  transparent
  animationType="slide"
  onRequestClose={() => setAiModalVisible(false)}
>
  <Pressable
    style={styles.modalOverlay}
    onPress={() => setAiModalVisible(false)}
  >
    <Pressable style={styles.modalCard}>
      <Text style={styles.modalTitle}>
        🤖 AI Çalışma Planı
      </Text>

      <Text style={styles.fieldLabel}>
        Hedefini yaz
      </Text>

      <TextInput
        style={[styles.input, styles.aiGoalInput]}
        placeholder="Örnek: 20 gün sonra matematik sınavım var. Günde 2 saat çalışabilirim."
        placeholderTextColor="#8B8B98"
        value={goal}
        onChangeText={setGoal}
        multiline
        textAlignVertical="top"
      />

      <View style={styles.modalButtons}>
        <TouchableOpacity
          style={styles.cancelButton}
          onPress={() => setAiModalVisible(false)}
        >
          <Text style={styles.cancelButtonText}>
            Vazgeç
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.saveButton}
          onPress={generateAIPlan}
disabled={loadingAI}
        >
          <Text style={styles.saveButtonText}>
            {loadingAI ? "Hazırlanıyor..." : "Plan Oluştur"}
          </Text>
        </TouchableOpacity>
      </View>
    </Pressable>
  </Pressable>
</Modal>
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
              Yeni Çalışma Planı
            </Text>

            <Text style={styles.fieldLabel}>Ders seç</Text>

            <View style={styles.subjectsContainer}>
              {SUBJECTS.map((item) => (
                <TouchableOpacity
                  key={item}
                  style={[
                    styles.subjectOption,
                    subject === item &&
                      styles.subjectOptionSelected,
                  ]}
                  onPress={() => setSubject(item)}
                >
                  <Text
                    style={[
                      styles.subjectOptionText,
                      subject === item &&
                        styles.subjectOptionTextSelected,
                    ]}
                  >
                    {item}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.fieldLabel}>
              Çalışılacak konu
            </Text>

            <TextInput
              style={styles.input}
              placeholder="Örnek: Türev konu tekrarı"
              placeholderTextColor="#8B8B98"
              value={task}
              onChangeText={setTask}
            />

            <Text style={styles.fieldLabel}>Saat</Text>

            <TextInput
              style={styles.input}
              placeholder="Örnek: 19:30"
              placeholderTextColor="#8B8B98"
              value={time}
              onChangeText={setTime}
              keyboardType="numbers-and-punctuation"
            />
<Text style={styles.fieldLabel}>Öncelik</Text>

<View style={styles.priorityOptions}>
  {["Düşük", "Orta", "Yüksek"].map((item) => (
    <TouchableOpacity
      key={item}
      style={[
        styles.priorityOption,
        priority === item && styles.priorityOptionSelected,
      ]}
      onPress={() => setPriority(item)}
    >
      <Text
        style={[
          styles.priorityOptionText,
          priority === item && styles.priorityOptionTextSelected,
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
                onPress={addPlan}
              >
                <Text style={styles.saveButtonText}>
                  Planı Kaydet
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
priorityText: {
  fontSize: 13,
  color: "#ff7a00",
  fontWeight: "600",
  marginTop: 4,
},
priorityOptions: {
  flexDirection: "row",
  gap: 10,
  marginBottom: 18,
},

priorityOption: {
  flex: 1,
  paddingVertical: 12,
  borderRadius: 12,
  borderWidth: 1,
  borderColor: "#D9DCE5",
  alignItems: "center",
  backgroundColor: "#FAFAFF",
},

priorityOptionSelected: {
  backgroundColor: "#4F46E5",
  borderColor: "#4F46E5",
},

priorityOptionText: {
  color: "#4B5563",
  fontWeight: "600",
},

priorityOptionTextSelected: {
  color: "#FFFFFF",
},
  title: {
    fontSize: 27,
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
aiButton: {
  marginHorizontal: 20,
  marginBottom: 15,
  backgroundColor: "#4F46E5",
  borderRadius: 15,
  paddingVertical: 15,
  alignItems: "center",
  justifyContent: "center",
},

aiButtonText: {
  color: "#FFFFFF",
  fontSize: 16,
  fontWeight: "bold",
},
  progressCard: {
    marginHorizontal: 20,
    marginBottom: 14,
    padding: 18,
    borderRadius: 18,
    backgroundColor: "#FFFFFF",
    elevation: 3,
  },

  progressTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  progressTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#111827",
  },

  progressText: {
    marginTop: 5,
    fontSize: 14,
    color: "#6B7280",
  },

  progressPercent: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#4F46E5",
  },

  progressBackground: {
    height: 10,
    marginTop: 16,
    overflow: "hidden",
    borderRadius: 10,
    backgroundColor: "#E5E7EB",
  },

  progressBar: {
    height: "100%",
    borderRadius: 10,
    backgroundColor: "#4F46E5",
  },

  clearCompletedButton: {
    alignSelf: "flex-end",
    marginRight: 20,
    marginBottom: 12,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: "#EEF2FF",
  },

  clearCompletedText: {
    color: "#4F46E5",
    fontWeight: "bold",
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

  planCard: {
    marginBottom: 13,
    padding: 15,
    borderRadius: 17,
    backgroundColor: "#FFFFFF",
    flexDirection: "row",
    alignItems: "center",
    elevation: 2,
  },

  completedCard: {
    opacity: 0.65,
    backgroundColor: "#F0FDF4",
  },

  checkButton: {
    width: 30,
    height: 30,
    marginRight: 13,
    borderWidth: 2,
    borderColor: "#4F46E5",
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },

  checkedButton: {
    backgroundColor: "#4F46E5",
  },

  checkText: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "bold",
  },

  planInfo: {
    flex: 1,
  },

  planTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  subjectBadge: {
    paddingVertical: 5,
    paddingHorizontal: 9,
    borderRadius: 9,
    backgroundColor: "#EEF2FF",
  },

  subjectBadgeText: {
    color: "#4F46E5",
    fontSize: 12,
    fontWeight: "bold",
  },

  timeText: {
    color: "#6B7280",
    fontSize: 13,
  },

  taskText: {
    marginTop: 9,
    color: "#111827",
    fontSize: 16,
    fontWeight: "600",
  },

  completedTaskText: {
    color: "#6B7280",
    textDecorationLine: "line-through",
  },

  deleteButton: {
    marginLeft: 10,
    paddingVertical: 7,
    paddingHorizontal: 10,
    borderRadius: 9,
    backgroundColor: "#FFF0F0",
  },

  deleteButtonText: {
    color: "#D14343",
    fontWeight: "bold",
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
    marginBottom: 17,
    fontSize: 23,
    fontWeight: "bold",
    color: "#111827",
  },

  fieldLabel: {
    marginTop: 12,
    marginBottom: 8,
    color: "#374151",
    fontSize: 15,
    fontWeight: "bold",
  },

  subjectsContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },

  subjectOption: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: "#F3F4F6",
  },

  subjectOptionSelected: {
    backgroundColor: "#4F46E5",
  },

  subjectOptionText: {
    color: "#4B5563",
    fontWeight: "600",
  },

  subjectOptionTextSelected: {
    color: "#FFFFFF",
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
aiGoalInput: {
  minHeight: 130,
  paddingTop: 14,
},
  modalButtons: {
    flexDirection: "row",
    gap: 10,
    marginTop: 23,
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