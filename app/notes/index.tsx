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

type NoteItem = {
  id: string;
  title: string;
  content: string;
  subject: string;
  createdAt: string;
};

const NOTES_KEY = "ai-study-notes";

const SUBJECTS = [
  "Genel",
  "Matematik",
  "Fizik",
  "Kimya",
  "Biyoloji",
  "Türkçe",
  "Tarih",
];

export default function NotesScreen() {
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [searchText, setSearchText] = useState("");
  const [modalVisible, setModalVisible] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [subject, setSubject] = useState("Genel");

  const loadNotes = useCallback(async () => {
    try {
      const savedNotes = await AsyncStorage.getItem(NOTES_KEY);

      if (!savedNotes) {
        setNotes([]);
        return;
      }

      const parsedNotes: NoteItem[] = JSON.parse(savedNotes);
      setNotes(parsedNotes);
    } catch (error) {
      console.log("Not yükleme hatası:", error);
      Alert.alert("Hata", "Notlar yüklenemedi.");
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadNotes();
    }, [loadNotes])
  );

  const filteredNotes = useMemo(() => {
    const cleanSearch = searchText.trim().toLocaleLowerCase("tr-TR");

    if (!cleanSearch) {
      return notes;
    }

    return notes.filter((note) => {
      const searchableText = `${note.title} ${note.content} ${note.subject}`
        .toLocaleLowerCase("tr-TR");

      return searchableText.includes(cleanSearch);
    });
  }, [notes, searchText]);

  async function saveNotes(updatedNotes: NoteItem[]) {
    try {
      await AsyncStorage.setItem(
        NOTES_KEY,
        JSON.stringify(updatedNotes)
      );

      setNotes(updatedNotes);
    } catch (error) {
      console.log("Not kaydetme hatası:", error);
      Alert.alert("Hata", "Not kaydedilemedi.");
    }
  }

  function openNewNoteModal() {
    setTitle("");
    setContent("");
    setSubject("Genel");
    setModalVisible(true);
  }

  async function addNote() {
    const cleanTitle = title.trim();
    const cleanContent = content.trim();

    if (!cleanTitle || !cleanContent) {
      Alert.alert(
        "Eksik bilgi",
        "Lütfen not başlığını ve içeriğini doldur."
      );
      return;
    }

    const newNote: NoteItem = {
      id: `${Date.now()}-${Math.random()}`,
      title: cleanTitle,
      content: cleanContent,
      subject,
      createdAt: new Date().toISOString(),
    };

    const updatedNotes = [newNote, ...notes];

    await saveNotes(updatedNotes);
    setModalVisible(false);
  }

  function confirmDelete(id: string) {
    Alert.alert(
      "Notu sil",
      "Bu notu silmek istediğine emin misin?",
      [
        {
          text: "Vazgeç",
          style: "cancel",
        },
        {
          text: "Sil",
          style: "destructive",
          onPress: async () => {
            const updatedNotes = notes.filter(
              (note) => note.id !== id
            );

            await saveNotes(updatedNotes);
          },
        },
      ]
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>📚 Ders Notları</Text>
          <Text style={styles.subtitle}>
            Notlarını kaydet, ara ve tekrar et.
          </Text>
        </View>

        <TouchableOpacity
          style={styles.addButton}
          onPress={openNewNoteModal}
        >
          <Text style={styles.addButtonText}>＋</Text>
        </TouchableOpacity>
      </View>

      <TextInput
        style={styles.searchInput}
        placeholder="Notlarda ara..."
        placeholderTextColor="#8a8a98"
        value={searchText}
        onChangeText={setSearchText}
      />

      <FlatList
        data={filteredNotes}
        keyExtractor={(item) => item.id}
        contentContainerStyle={
          filteredNotes.length === 0
            ? styles.emptyList
            : styles.listContent
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>📝</Text>
            <Text style={styles.emptyTitle}>
              Henüz not eklemedin
            </Text>
            <Text style={styles.emptyText}>
              Sağ üstteki artı düğmesine basarak ilk notunu oluştur.
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.cardTopRow}>
              <View style={styles.subjectBadge}>
                <Text style={styles.subjectText}>
                  {item.subject}
                </Text>
              </View>

              <Text style={styles.date}>
                {new Date(item.createdAt).toLocaleDateString("tr-TR")}
              </Text>
            </View>

            <Text style={styles.noteTitle}>{item.title}</Text>
            <Text style={styles.noteContent}>
              {item.content}
            </Text>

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
              Yeni Not Oluştur
            </Text>

            <TextInput
              style={styles.modalInput}
              placeholder="Not başlığı"
              placeholderTextColor="#8a8a98"
              value={title}
              onChangeText={setTitle}
            />

            <TextInput
              style={[styles.modalInput, styles.contentInput]}
              placeholder="Notunu buraya yaz..."
              placeholderTextColor="#8a8a98"
              value={content}
              onChangeText={setContent}
              multiline
              textAlignVertical="top"
            />

            <Text style={styles.subjectLabel}>Ders seç</Text>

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
                onPress={addNote}
              >
                <Text style={styles.saveButtonText}>
                  Kaydet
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
    justifyContent: "space-between",
    alignItems: "center",
  },

  title: {
    fontSize: 27,
    fontWeight: "bold",
    color: "#111827",
  },

  subtitle: {
    marginTop: 4,
    color: "#6B7280",
    fontSize: 15,
  },

  addButton: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: "#4F46E5",
    alignItems: "center",
    justifyContent: "center",
  },

  addButtonText: {
    color: "#FFFFFF",
    fontSize: 28,
    lineHeight: 30,
  },

  searchInput: {
    marginHorizontal: 20,
    marginBottom: 16,
    paddingHorizontal: 15,
    height: 48,
    borderRadius: 14,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    fontSize: 16,
    color: "#111827",
  },

  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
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
    fontSize: 58,
    marginBottom: 14,
  },

  emptyTitle: {
    fontSize: 21,
    fontWeight: "bold",
    color: "#222222",
  },

  emptyText: {
    marginTop: 8,
    fontSize: 16,
    lineHeight: 23,
    color: "#6B7280",
    textAlign: "center",
  },

  card: {
    marginBottom: 15,
    padding: 18,
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    elevation: 3,
    shadowColor: "#000000",
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: {
      width: 0,
      height: 3,
    },
  },

  cardTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  subjectBadge: {
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 9,
    backgroundColor: "#EEF2FF",
  },

  subjectText: {
    color: "#4F46E5",
    fontSize: 13,
    fontWeight: "bold",
  },

  date: {
    color: "#9CA3AF",
    fontSize: 12,
  },

  noteTitle: {
    marginTop: 13,
    color: "#111827",
    fontSize: 19,
    fontWeight: "bold",
  },

  noteContent: {
    marginTop: 8,
    color: "#4B5563",
    fontSize: 16,
    lineHeight: 23,
  },

  deleteButton: {
    alignSelf: "flex-end",
    marginTop: 15,
    paddingVertical: 7,
    paddingHorizontal: 13,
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
    maxHeight: "88%",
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

  modalInput: {
    marginBottom: 13,
    paddingHorizontal: 14,
    minHeight: 50,
    borderWidth: 1,
    borderColor: "#D9DCE5",
    borderRadius: 12,
    backgroundColor: "#FAFAFF",
    color: "#111827",
    fontSize: 16,
  },

  contentInput: {
    minHeight: 130,
    paddingTop: 14,
  },

  subjectLabel: {
    marginBottom: 9,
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

  modalButtons: {
    flexDirection: "row",
    gap: 10,
    marginTop: 22,
  },

  cancelButton: {
    flex: 1,
    minHeight: 50,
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
    minHeight: 50,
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