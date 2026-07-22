import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect } from "expo-router";
import React, { useCallback, useMemo, useState } from "react";
import {
    ScrollView,
    StyleSheet,
    Text,
    View,
} from "react-native";

type HistoryItem = {
  id: string;
  question: string;
  answer: string;
  createdAt: string;
};

type PlanItem = {
  id: string;
  subject: string;
  task: string;
  time: string;
  completed: boolean;
  createdAt: string;
};

type NoteItem = {
  id: string;
  title: string;
  content: string;
  subject: string;
  createdAt: string;
};

const HISTORY_KEY = "ai-study-history";
const PLANNER_KEY = "ai-study-planner";
const NOTES_KEY = "ai-study-notes";

export default function ProgressScreen() {
  const [historyCount, setHistoryCount] = useState(0);
  const [planCount, setPlanCount] = useState(0);
  const [completedPlanCount, setCompletedPlanCount] = useState(0);
  const [noteCount, setNoteCount] = useState(0);

  const loadProgress = useCallback(async () => {
    try {
      const [historyText, plannerText, notesText] =
        await Promise.all([
          AsyncStorage.getItem(HISTORY_KEY),
          AsyncStorage.getItem(PLANNER_KEY),
          AsyncStorage.getItem(NOTES_KEY),
        ]);

      const history: HistoryItem[] = historyText
        ? JSON.parse(historyText)
        : [];

      const plans: PlanItem[] = plannerText
        ? JSON.parse(plannerText)
        : [];

      const notes: NoteItem[] = notesText
        ? JSON.parse(notesText)
        : [];

      setHistoryCount(history.length);
      setPlanCount(plans.length);
      setCompletedPlanCount(
        plans.filter((item) => item.completed).length
      );
      setNoteCount(notes.length);
    } catch (error) {
      console.log("İlerleme yükleme hatası:", error);

      setHistoryCount(0);
      setPlanCount(0);
      setCompletedPlanCount(0);
      setNoteCount(0);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadProgress();
    }, [loadProgress])
  );

  const totalActivity =
    historyCount + planCount + noteCount;

  const planProgress =
    planCount === 0
      ? 0
      : completedPlanCount / planCount;

  const generalProgress = useMemo(() => {
    const score =
      historyCount * 5 +
      noteCount * 4 +
      completedPlanCount * 8;

    return Math.min(score, 100);
  }, [
    historyCount,
    noteCount,
    completedPlanCount,
  ]);

  const streak =
    totalActivity > 0 ? 1 : 0;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
    >
      <View style={styles.header}>
        <Text style={styles.title}>📊 İlerleme</Text>

        <Text style={styles.subtitle}>
          Çalışma performansını ve gelişimini takip et.
        </Text>
      </View>

      <View style={styles.mainProgressCard}>
        <View style={styles.mainProgressTop}>
          <View>
            <Text style={styles.mainProgressTitle}>
              Genel ilerleme
            </Text>

            <Text style={styles.mainProgressDescription}>
              Çözümler, notlar ve tamamlanan görevler
            </Text>
          </View>

          <Text style={styles.mainProgressPercent}>
            %{generalProgress}
          </Text>
        </View>

        <View style={styles.progressBackground}>
          <View
            style={[
              styles.progressBar,
              {
                width: `${generalProgress}%`,
              },
            ]}
          />
        </View>
      </View>

      <Text style={styles.sectionTitle}>
        İstatistiklerim
      </Text>

      <View style={styles.statsGrid}>
        <View style={styles.statCard}>
          <Text style={styles.statIcon}>🤖</Text>
          <Text style={styles.statNumber}>
            {historyCount}
          </Text>
          <Text style={styles.statLabel}>
            Çözülen soru
          </Text>
        </View>

        <View style={styles.statCard}>
          <Text style={styles.statIcon}>📚</Text>
          <Text style={styles.statNumber}>
            {noteCount}
          </Text>
          <Text style={styles.statLabel}>
            Ders notu
          </Text>
        </View>

        <View style={styles.statCard}>
          <Text style={styles.statIcon}>📅</Text>
          <Text style={styles.statNumber}>
            {planCount}
          </Text>
          <Text style={styles.statLabel}>
            Planlanan görev
          </Text>
        </View>

        <View style={styles.statCard}>
          <Text style={styles.statIcon}>✅</Text>
          <Text style={styles.statNumber}>
            {completedPlanCount}
          </Text>
          <Text style={styles.statLabel}>
            Tamamlanan görev
          </Text>
        </View>

        <View style={styles.statCard}>
          <Text style={styles.statIcon}>🔥</Text>
          <Text style={styles.statNumber}>
            {streak}
          </Text>
          <Text style={styles.statLabel}>
            Günlük seri
          </Text>
        </View>

        <View style={styles.statCard}>
          <Text style={styles.statIcon}>⭐</Text>
          <Text style={styles.statNumber}>
            {totalActivity}
          </Text>
          <Text style={styles.statLabel}>
            Toplam aktivite
          </Text>
        </View>
      </View>

      <Text style={styles.sectionTitle}>
        Çalışma planı başarısı
      </Text>

      <View style={styles.detailCard}>
        <View style={styles.detailTopRow}>
          <View>
            <Text style={styles.detailTitle}>
              Görev tamamlanma oranı
            </Text>

            <Text style={styles.detailText}>
              {completedPlanCount} / {planCount} görev tamamlandı
            </Text>
          </View>

          <Text style={styles.detailPercent}>
            %{Math.round(planProgress * 100)}
          </Text>
        </View>

        <View style={styles.progressBackground}>
          <View
            style={[
              styles.successProgressBar,
              {
                width: `${planProgress * 100}%`,
              },
            ]}
          />
        </View>
      </View>

      <View style={styles.tipCard}>
        <Text style={styles.tipTitle}>
          💡 Günün önerisi
        </Text>

        <Text style={styles.tipText}>
          Her gün en az bir soru çözmek ve bir çalışma
          görevini tamamlamak düzenli ilerlemene yardımcı olur.
        </Text>
      </View>

      <View style={styles.badgeCard}>
        <Text style={styles.badgeIcon}>🏅</Text>

        <View style={styles.badgeInfo}>
          <Text style={styles.badgeTitle}>
            İlk başarı rozeti
          </Text>

          <Text style={styles.badgeText}>
            10 toplam aktiviteye ulaştığında ilk rozetini
            kazanacaksın.
          </Text>

          <View style={styles.badgeProgressBackground}>
            <View
              style={[
                styles.badgeProgressBar,
                {
                  width: `${Math.min(
                    (totalActivity / 10) * 100,
                    100
                  )}%`,
                },
              ]}
            />
          </View>

          <Text style={styles.badgeProgressText}>
            {Math.min(totalActivity, 10)} / 10 aktivite
          </Text>
        </View>
      </View>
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
    paddingBottom: 110,
  },

  header: {
    marginBottom: 20,
  },

  title: {
    fontSize: 29,
    fontWeight: "bold",
    color: "#111827",
  },

  subtitle: {
    marginTop: 6,
    fontSize: 16,
    lineHeight: 23,
    color: "#6B7280",
  },

  mainProgressCard: {
    padding: 19,
    borderRadius: 19,
    backgroundColor: "#FFFFFF",
    elevation: 3,
    shadowColor: "#000000",
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: {
      width: 0,
      height: 3,
    },
  },

  mainProgressTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  mainProgressTitle: {
    fontSize: 19,
    fontWeight: "bold",
    color: "#111827",
  },

  mainProgressDescription: {
    marginTop: 5,
    maxWidth: 230,
    fontSize: 14,
    color: "#6B7280",
  },

  mainProgressPercent: {
    fontSize: 29,
    fontWeight: "bold",
    color: "#4F46E5",
  },

  progressBackground: {
    height: 11,
    marginTop: 17,
    overflow: "hidden",
    borderRadius: 12,
    backgroundColor: "#E5E7EB",
  },

  progressBar: {
    height: "100%",
    borderRadius: 12,
    backgroundColor: "#4F46E5",
  },

  sectionTitle: {
    marginTop: 25,
    marginBottom: 13,
    fontSize: 20,
    fontWeight: "bold",
    color: "#111827",
  },

  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },

  statCard: {
    width: "47.8%",
    minHeight: 138,
    padding: 17,
    borderRadius: 18,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    elevation: 2,
  },

  statIcon: {
    fontSize: 31,
  },

  statNumber: {
    marginTop: 7,
    fontSize: 28,
    fontWeight: "bold",
    color: "#4F46E5",
  },

  statLabel: {
    marginTop: 5,
    fontSize: 14,
    color: "#6B7280",
    textAlign: "center",
  },

  detailCard: {
    padding: 18,
    borderRadius: 18,
    backgroundColor: "#FFFFFF",
    elevation: 2,
  },

  detailTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  detailTitle: {
    fontSize: 17,
    fontWeight: "bold",
    color: "#111827",
  },

  detailText: {
    marginTop: 5,
    fontSize: 14,
    color: "#6B7280",
  },

  detailPercent: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#16A34A",
  },

  successProgressBar: {
    height: "100%",
    borderRadius: 12,
    backgroundColor: "#16A34A",
  },

  tipCard: {
    marginTop: 17,
    padding: 18,
    borderRadius: 17,
    backgroundColor: "#EEF2FF",
  },

  tipTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#3730A3",
  },

  tipText: {
    marginTop: 8,
    fontSize: 15,
    lineHeight: 22,
    color: "#4B5563",
  },

  badgeCard: {
    marginTop: 17,
    padding: 18,
    borderRadius: 18,
    backgroundColor: "#FFFFFF",
    flexDirection: "row",
    elevation: 2,
  },

  badgeIcon: {
    marginRight: 14,
    fontSize: 44,
  },

  badgeInfo: {
    flex: 1,
  },

  badgeTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#111827",
  },

  badgeText: {
    marginTop: 6,
    fontSize: 14,
    lineHeight: 21,
    color: "#6B7280",
  },

  badgeProgressBackground: {
    height: 9,
    marginTop: 14,
    overflow: "hidden",
    borderRadius: 10,
    backgroundColor: "#E5E7EB",
  },

  badgeProgressBar: {
    height: "100%",
    borderRadius: 10,
    backgroundColor: "#F59E0B",
  },

  badgeProgressText: {
    marginTop: 7,
    fontSize: 13,
    color: "#6B7280",
    textAlign: "right",
  },
});