import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { useEffect, useState } from "react";
import {
    Alert,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from "react-native";
const HISTORY_KEY = "ai-study-history";
const NOTES_KEY = "ai-study-notes";
const GOALS_KEY = "ai-study-goals";
const PDF_HISTORY_KEY = "ai-study-pdf-history";
const PROFILE_NAME_KEY = "ai-study-profile-name";
export default function ProfileScreen() {
    const [questionCount, setQuestionCount] = useState(0);
const [noteCount, setNoteCount] = useState(0);
const [planCount, setPlanCount] = useState(0);
const [pdfCount, setPdfCount] = useState(0);
const [profileName, setProfileName] =
  useState("AI Study Kullanıcısı");

const [editingName, setEditingName] =
  useState(false);
  const totalActivity =
  questionCount + noteCount + planCount + pdfCount;

const level =
  totalActivity >= 100
    ? "💎 Elmas"
    : totalActivity >= 50
    ? "🥇 Altın"
    : totalActivity >= 20
    ? "🥈 Gümüş"
    : "🥉 Başlangıç";

const streak = totalActivity > 0 ? 1 : 0;
const progress = Math.min(totalActivity / 100, 1);
const achievements = [
  {
    icon: "🚀",
    title: "İlk Adım",
    description: "İlk aktiviteni tamamla",
    unlocked: totalActivity >= 1,
  },
  {
    icon: "📄",
    title: "PDF Kaşifi",
    description: "İlk PDF çalışmanı tamamla",
    unlocked: pdfCount >= 1,
  },
  {
    icon: "📝",
    title: "Not Tutucu",
    description: "İlk notunu oluştur",
    unlocked: noteCount >= 1,
  },
  {
    icon: "🎯",
    title: "Hedef Avcısı",
    description: "İlk hedefini oluştur",
    unlocked: planCount >= 1,
  },
  {
    icon: "🧠",
    title: "Soru Ustası",
    description: "İlk sorunu çöz",
    unlocked: questionCount >= 1,
  },
  {
    icon: "🥈",
    title: "Gümüş Seviye",
    description: "20 aktiviteye ulaş",
    unlocked: totalActivity >= 20,
  },
  {
    icon: "🥇",
    title: "Altın Seviye",
    description: "50 aktiviteye ulaş",
    unlocked: totalActivity >= 50,
  },
  {
    icon: "💎",
    title: "Elmas Seviye",
    description: "100 aktiviteye ulaş",
    unlocked: totalActivity >= 100,
  },
];
useEffect(() => {
  loadStats();
}, []);
async function loadStats() {
  try {
    const history = JSON.parse(
      (await AsyncStorage.getItem(HISTORY_KEY)) || "[]"
    );

    const notes = JSON.parse(
      (await AsyncStorage.getItem(NOTES_KEY)) || "[]"
    );

    const goals = JSON.parse(
      (await AsyncStorage.getItem(GOALS_KEY)) || "[]"
    );

    const pdfs = JSON.parse(
      (await AsyncStorage.getItem(PDF_HISTORY_KEY)) || "[]"
    );

    setQuestionCount(history.length);
    setNoteCount(notes.length);
    setPlanCount(goals.length);
    setPdfCount(pdfs.length);
  } catch (error) {
    console.log("Profil istatistik yükleme hatası:", error);
  }
}
async function saveProfileName() {
  const cleanName = profileName.trim();

  if (!cleanName) {
    Alert.alert("Uyarı", "Kullanıcı adı boş bırakılamaz.");
    return;
  }

  try {
    await AsyncStorage.setItem(
      PROFILE_NAME_KEY,
      cleanName
    );

    setProfileName(cleanName);
    setEditingName(false);
  } catch (error) {
    console.log("Profil adı kaydetme hatası:", error);
    Alert.alert("Hata", "Kullanıcı adı kaydedilemedi.");
  }
}
  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.container}
    >
      <View style={styles.header}>
        <Text style={styles.avatar}>👤</Text>

        {editingName ? (
  <View style={styles.nameEditArea}>
    <TextInput
      value={profileName}
      onChangeText={setProfileName}
      style={styles.nameInput}
      placeholder="Adını yaz"
      maxLength={30}
      autoFocus
    />

    <TouchableOpacity
      style={styles.saveNameButton}
      onPress={saveProfileName}
    >
      <Text style={styles.saveNameButtonText}>
        Kaydet
      </Text>
    </TouchableOpacity>
  </View>
) : (
  <View style={styles.nameRow}>
    <Text style={styles.name}>
      {profileName}
    </Text>

    <TouchableOpacity
      style={styles.editNameButton}
      onPress={() => setEditingName(true)}
    >
      <Text style={styles.editNameButtonText}>
        Düzenle
      </Text>
    </TouchableOpacity>
  </View>
)}

        <Text style={styles.subtitle}>
          Derslerini daha verimli çalış.
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>📊 İstatistikler</Text>

        <View style={styles.row}>
          <Text>📄 PDF</Text>
          <Text>{pdfCount}</Text>
        </View>

        <View style={styles.row}>
          <Text>📝 Notlar</Text>
          <Text>{noteCount}</Text>
        </View>

        <View style={styles.row}>
          <Text>🎯 Hedefler</Text>
          <Text>{planCount}</Text>
        </View>

        <View style={styles.row}>
          <Text>🧠 Quiz</Text>
          <Text>{questionCount}</Text>
        </View>
      </View>
<View style={styles.card}>
  <Text style={styles.cardTitle}>🏆 Başarı Durumu</Text>

  <View style={styles.row}>
    <Text>🔥 Günlük Seri</Text>
    <Text>{streak} gün</Text>
  </View>

  <View style={styles.row}>
    <Text>⭐ Seviye</Text>
    <Text>{level}</Text>
  </View>
<View style={styles.progressBar}>
  <View
    style={[
      styles.progressFill,
      {
        width: `${progress * 100}%`,
      },
    ]}
  />
</View>
  <View style={styles.row}>
    <Text>📈 Toplam Aktivite</Text>
    <Text>{totalActivity}</Text>
  </View>
</View>
<View style={styles.card}>
  <Text style={styles.cardTitle}>
    🏅 Başarı Rozetleri
  </Text>

  <View style={styles.achievementGrid}>
    {achievements.map((achievement) => (
      <View
        key={achievement.title}
        style={[
          styles.achievementItem,
          !achievement.unlocked &&
            styles.achievementLocked,
        ]}
      >
        <Text style={styles.achievementIcon}>
          {achievement.unlocked
            ? achievement.icon
            : "🔒"}
        </Text>

        <Text style={styles.achievementTitle}>
          {achievement.title}
        </Text>

        <Text style={styles.achievementDescription}>
          {achievement.description}
        </Text>

        <Text style={styles.achievementStatus}>
          {achievement.unlocked
            ? "Açıldı"
            : "Kilitli"}
        </Text>
      </View>
    ))}
  </View>
</View>
      <View style={styles.card}>
        <Text style={styles.cardTitle}>ℹ️ Uygulama</Text>

        <Text style={styles.info}>
          AI Study, yapay zekâ destekli çalışma asistanıdır.
        </Text>

        <Text style={styles.version}>
          Sürüm 1.0
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
  flex: 1,
  backgroundColor: "#f5f7fb",
},

achievementIcon: {
  fontSize: 31,
  marginBottom: 9,
},

achievementTitle: {
  color: "#27272A",
  fontSize: 14,
  fontWeight: "800",
  textAlign: "center",
},

achievementDescription: {
  marginTop: 6,
  color: "#71717A",
  fontSize: 11,
  lineHeight: 16,
  textAlign: "center",
},

achievementStatus: {
  marginTop: 9,
  color: "#4F46E5",
  fontSize: 11,
  fontWeight: "800",
},

achievementGrid: {
  flexDirection: "row",
  flexWrap: "wrap",
  justifyContent: "space-between",
  marginTop: 15,
},

achievementItem: {
  width: "48%",
  backgroundColor: "#F7F9FC",
  borderRadius: 16,
  padding: 16,
  marginBottom: 12,
  alignItems: "center",
  shadowColor: "#000",
shadowOpacity: 0.08,
shadowRadius: 8,
shadowOffset: { width: 0, height: 4 },
elevation: 3,
},

achievementLocked: {
  opacity: 0.45,
},
progressBar: {
  height: 12,
  marginTop: 15,
  overflow: "hidden",
  borderRadius: 20,
  backgroundColor: "#E5E7EB",
},

progressFill: {
  height: "100%",
  borderRadius: 20,
  backgroundColor: "#4F46E5",
},

  container: {
    padding: 20,
    paddingTop: 60,
    paddingBottom: 40,
  },

  header: {
    alignItems: "center",
    marginBottom: 25,
  },

  avatar: {
    fontSize: 70,
    marginBottom: 10,
  },

  name: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#222",
  },
nameRow: {
  alignItems: "center",
},

editNameButton: {
  marginTop: 10,
  paddingVertical: 8,
  paddingHorizontal: 16,
  backgroundColor: "#EEF2FF",
  borderRadius: 10,
},

editNameButtonText: {
  color: "#4F46E5",
  fontWeight: "bold",
},

nameEditArea: {
  width: "100%",
  alignItems: "center",
},

nameInput: {
  width: "100%",
  borderWidth: 1,
  borderColor: "#D1D5DB",
  borderRadius: 10,
  padding: 12,
  backgroundColor: "#FFFFFF",
  textAlign: "center",
},

saveNameButton: {
  marginTop: 10,
  paddingVertical: 10,
  paddingHorizontal: 18,
  backgroundColor: "#4F46E5",
  borderRadius: 10,
},

saveNameButtonText: {
  color: "#FFFFFF",
  fontWeight: "bold",
},
  subtitle: {
    marginTop: 6,
    color: "#666",
    fontSize: 15,
  },

  card: {
    backgroundColor: "#fff",
    borderRadius: 18,
    padding: 18,
    marginBottom: 18,
    elevation: 3,
  },

  cardTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 15,
  },

  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 10,
    borderBottomWidth: 0.5,
    borderColor: "#ddd",
  },

  info: {
    color: "#555",
    lineHeight: 22,
  },

  version: {
    marginTop: 18,
    color: "#888",
    fontWeight: "bold",
  },
});