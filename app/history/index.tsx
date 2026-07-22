import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect } from "expo-router";
import React, {
  useCallback,
  useMemo,
  useState
} from "react";
import {
  Alert,
  FlatList,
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

export default function HistoryScreen() {
  const [history, setHistory] = useState<HistoryItem[]>([]);
const [searchText, setSearchText] =
  useState("");

const [newestFirst, setNewestFirst] =
  useState(true);
  const loadHistory = useCallback(async () => {
    try {
      const savedHistory = await AsyncStorage.getItem(HISTORY_KEY);

      if (!savedHistory) {
        setHistory([]);
        return;
      }

      const parsedHistory: HistoryItem[] = JSON.parse(savedHistory);
      setHistory(parsedHistory);
    } catch (error) {
      console.log("Geçmiş yükleme hatası:", error);
      Alert.alert("Hata", "Geçmiş yüklenemedi.");
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadHistory();
    }, [loadHistory])
  );

  async function deleteItem(id: string) {
    try {
      const updatedHistory = history.filter((item) => item.id !== id);

      await AsyncStorage.setItem(
        HISTORY_KEY,
        JSON.stringify(updatedHistory)
      );

      setHistory(updatedHistory);
    } catch (error) {
      console.log("Silme hatası:", error);
      Alert.alert("Hata", "Çözüm silinemedi.");
    }
  }

  function confirmDelete(id: string) {
    Alert.alert(
      "Çözümü sil",
      "Bu çözümü geçmişten silmek istiyor musun?",
      [
        {
          text: "Vazgeç",
          style: "cancel",
        },
        {
          text: "Sil",
          style: "destructive",
          onPress: () => deleteItem(id),
        },
      ]
    );
  }

  function confirmClearHistory() {
    if (history.length === 0) {
      return;
    }

    Alert.alert(
      "Geçmişi temizle",
      "Tüm çözümler kalıcı olarak silinecek.",
      [
        {
          text: "Vazgeç",
          style: "cancel",
        },
        {
          text: "Tümünü sil",
          style: "destructive",
          onPress: async () => {
            try {
              await AsyncStorage.removeItem(HISTORY_KEY);
              setHistory([]);
            } catch (error) {
              console.log("Geçmiş temizleme hatası:", error);
              Alert.alert("Hata", "Geçmiş temizlenemedi.");
            }
          },
        },
      ]
    );
  }
const filteredHistory = useMemo(() => {
  const cleanSearch = searchText
    .trim()
    .toLocaleLowerCase("tr-TR");

  const filtered = history.filter((item) => {
    if (!cleanSearch) {
      return true;
    }

    return (
      item.question
        .toLocaleLowerCase("tr-TR")
        .includes(cleanSearch) ||
      item.answer
        .toLocaleLowerCase("tr-TR")
        .includes(cleanSearch)
    );
  });

  return [...filtered].sort((a, b) => {
    const firstDate = new Date(
      a.createdAt
    ).getTime();

    const secondDate = new Date(
      b.createdAt
    ).getTime();

    return newestFirst
      ? secondDate - firstDate
      : firstDate - secondDate;
  });
}, [history, searchText, newestFirst]);
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>📜 Çözüm Geçmişi</Text>
          <Text style={styles.subtitle}>
            Daha önce çözdüğün sorular
          </Text>
        </View>

        {history.length > 0 ? (
          <TouchableOpacity
            style={styles.clearButton}
            onPress={confirmClearHistory}
          >
            <Text style={styles.clearButtonText}>Temizle</Text>
          </TouchableOpacity>
        ) : null}
      </View>
      

      <View style={styles.searchContainer}>
        <TextInput
          value={searchText}
          onChangeText={setSearchText}
          placeholder="Soru veya çözüm ara..."
          style={styles.searchInput}
        />

        <TouchableOpacity
          style={styles.sortButton}
          onPress={() => setNewestFirst(!newestFirst)}
        >
          <Text style={styles.sortButtonText}>
            {newestFirst ? "🆕 Yeni" : "📜 Eski"}
          </Text>
        </TouchableOpacity>
      </View>

      <FlatList
    
        data={history}
        keyExtractor={(item) => item.id}
        contentContainerStyle={
          history.length === 0
            ? styles.emptyList
            : styles.listContent
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>🗂️</Text>

            <Text style={styles.emptyTitle}>
              Henüz kayıtlı çözüm yok
            </Text>

            <Text style={styles.emptyText}>
              AI Soru Çöz ekranında çözdüğün sorular burada
              görünecek.
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.date}>
              {new Date(item.createdAt).toLocaleString("tr-TR")}
            </Text>

            <Text style={styles.label}>Soru</Text>
            <Text style={styles.question}>{item.question}</Text>

            <Text style={styles.label}>Çözüm</Text>
            <Text style={styles.answer}>{item.answer}</Text>

            <TouchableOpacity
              style={styles.deleteButton}
              onPress={() => confirmDelete(item.id)}
            >
              <Text style={styles.deleteButtonText}>Sil</Text>
            </TouchableOpacity>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f7fb",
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
    fontSize: 26,
    fontWeight: "bold",
    color: "#171717",
  },

  subtitle: {
    marginTop: 4,
    color: "#6b7280",
    fontSize: 15,
  },

  clearButton: {
    paddingVertical: 9,
    paddingHorizontal: 13,
    borderRadius: 10,
    backgroundColor: "#fee2e2",
  },

  clearButtonText: {
    color: "#c62828",
    fontWeight: "bold",
  },
searchContainer: {
  flexDirection: "row",
  alignItems: "center",
  gap: 10,
  paddingHorizontal: 20,
  marginBottom: 15,
},

searchInput: {
  flex: 1,
  backgroundColor: "#fff",
  borderRadius: 12,
  paddingHorizontal: 15,
  height: 48,
  borderWidth: 1,
  borderColor: "#E5E7EB",
},

sortButton: {
  backgroundColor: "#EEF2FF",
  paddingHorizontal: 15,
  height: 48,
  borderRadius: 12,
  justifyContent: "center",
  alignItems: "center",
},

sortButtonText: {
  color: "#4338CA",
  fontWeight: "bold",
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
    fontSize: 60,
    marginBottom: 15,
  },

  emptyTitle: {
    fontSize: 21,
    fontWeight: "bold",
    color: "#222222",
    textAlign: "center",
  },

  emptyText: {
    marginTop: 8,
    color: "#6b7280",
    fontSize: 16,
    lineHeight: 23,
    textAlign: "center",
  },

  card: {
    marginBottom: 16,
    padding: 18,
    backgroundColor: "#ffffff",
    borderRadius: 16,
    elevation: 3,
    shadowColor: "#000000",
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: {
      width: 0,
      height: 3,
    },
  },

  date: {
    marginBottom: 14,
    color: "#8b8b98",
    fontSize: 13,
  },

  label: {
    marginBottom: 5,
    color: "#4f46e5",
    fontSize: 14,
    fontWeight: "bold",
  },

  question: {
    marginBottom: 16,
    color: "#222222",
    fontSize: 16,
    lineHeight: 23,
  },

  answer: {
    color: "#333333",
    fontSize: 16,
    lineHeight: 24,
  },

  deleteButton: {
    alignSelf: "flex-end",
    marginTop: 16,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 9,
    backgroundColor: "#fff0f0",
  },

  deleteButtonText: {
    color: "#d14343",
    fontWeight: "bold",
  },
});