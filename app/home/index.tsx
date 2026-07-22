import { router } from "expo-router";
import {
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

export default function HomeScreen() {
  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
    >
      <View style={styles.header}>
        <Text style={styles.logo}>🧠</Text>

        <View style={styles.headerText}>
          <Text style={styles.welcome}>Hoş geldin 👋</Text>

          <Text style={styles.title}>
            Bugün ne çalışmak istersin?
          </Text>
        </View>
      </View>

      <View style={styles.cardContainer}>
        <TouchableOpacity
          style={styles.card}
          onPress={() => router.push("/ai")}
        >
          <Text style={styles.icon}>🤖</Text>
          <Text style={styles.cardTitle}>AI Soru Çöz</Text>
          <Text style={styles.cardText}>
            Sorunu yaz, fotoğraf seç veya kamerayla çek.
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.card}
          onPress={() => router.push("/assistant")}
        >
          <Text style={styles.icon}>💬</Text>
          <Text style={styles.cardTitle}>
            AI Ders Asistanı
          </Text>
          <Text style={styles.cardText}>
            Anlamadığın konuları yapay zekâya sor.
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.card}
          onPress={() => router.push("/history")}
        >
          <Text style={styles.icon}>📜</Text>
          <Text style={styles.cardTitle}>
            Çözüm Geçmişi
          </Text>
          <Text style={styles.cardText}>
            Daha önce çözdüğün soruları görüntüle.
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.card}
          onPress={() => router.push("/notes")}
        >
          <Text style={styles.icon}>📚</Text>
          <Text style={styles.cardTitle}>
            Ders Notları
          </Text>
          <Text style={styles.cardText}>
            Notlarını oluştur, kaydet ve tekrar et.
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.card}
          onPress={() => router.push("/pdf")}
        >
          <Text style={styles.icon}>📄</Text>
          <Text style={styles.cardTitle}>
            PDF ile Çalış
          </Text>
          <Text style={styles.cardText}>
            PDF yükle, özet çıkar ve AI ile çalış.
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.card}
          onPress={() => router.push("/quiz")}
        >
          <Text style={styles.icon}>📝</Text>
          <Text style={styles.cardTitle}>
            Quiz Oluştur
          </Text>
          <Text style={styles.cardText}>
            Yapay zekâ ile otomatik test hazırla.
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
  style={styles.card}
  onPress={() => router.push("/planner")}
>
          <Text style={styles.icon}>📅</Text>
          <Text style={styles.cardTitle}>
            Çalışma Planı
          </Text>
          <Text style={styles.cardText}>
            Günlük çalışma programını oluştur.
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
  style={styles.card}
  onPress={() => router.push("/progress")}
>
          <Text style={styles.icon}>📊</Text>
          <Text style={styles.cardTitle}>İlerleme</Text>
          <Text style={styles.cardText}>
            Çalışma ve başarı durumunu takip et.
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
  style={styles.card}
  onPress={() => router.push("/goals")}
>
          <Text style={styles.icon}>🎯</Text>
          <Text style={styles.cardTitle}>
            Hedeflerim
          </Text>
          <Text style={styles.cardText}>
            Kendine yeni çalışma hedefleri koy.
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F7FB",
  },

  content: {
    padding: 22,
    paddingTop: 55,
    paddingBottom: 110,
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 30,
  },

  headerText: {
    flex: 1,
  },

  logo: {
    fontSize: 48,
    marginRight: 14,
  },

  welcome: {
    fontSize: 16,
    color: "#6B7280",
  },

  title: {
    marginTop: 4,
    fontSize: 24,
    fontWeight: "bold",
    color: "#111827",
  },

  cardContainer: {
    gap: 16,
  },

  card: {
    padding: 20,
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#EEF0F5",

    shadowColor: "#000000",
    shadowOpacity: 0.07,
    shadowRadius: 10,
    shadowOffset: {
      width: 0,
      height: 4,
    },

    elevation: 4,
  },

  icon: {
    fontSize: 34,
    marginBottom: 10,
  },

  cardTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#3157D5",
  },

  cardText: {
    marginTop: 6,
    fontSize: 15,
    lineHeight: 21,
    color: "#6B7280",
  },
});