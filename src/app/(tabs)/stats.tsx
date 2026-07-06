import { EMOJIS } from "@/constants/emojis";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";

type SavedMood = {
  emoji: number;
  text: string;
  date: string;
};

type MoodCounts = { [emojiId: number]: number };
type GroupedMoods = (number | null)[];

export default function MoodStats() {
  const [totalEntries, setTotalEntries] = useState(0);
  const [currentStreak, setCurrentStreak] = useState(0);
  const [longestStreak, setLongestStreak] = useState(0);
  const [mostCommonMood, setMostCommonMood] = useState<string>("None");
  const [moodBreakdown, setMoodBreakdown] = useState<MoodCounts>({});
  const [weekMoods, setWeekMoods] = useState<GroupedMoods>([
    null,
    null,
    null,
    null,
    null,
    null,
    null,
  ]);

  useEffect(() => {
    calculateStats();
  }, []);

  const calculateStats = async () => {
    try {
      const existing = await AsyncStorage.getItem("moods");
      if (!existing) return;

      const data: SavedMood[] = JSON.parse(existing);
      setTotalEntries(data.length);

      if (data.length === 0) {
        setCurrentStreak(0);
        setLongestStreak(0);
        setMostCommonMood("None");
        setMoodBreakdown({});
        return;
      }

      const uniqueDates = Array.from(
        new Set(
          data.map((entry) => {
            const d = new Date(entry.date);
            return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
          }),
        ),
      ).sort();

      let current = 0;
      let longest = 0;

      const todayStr = new Date().toISOString().split("T")[0];
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayStr = yesterday.toISOString().split("T")[0];

      const hasLogRecently =
        uniqueDates.includes(todayStr) || uniqueDates.includes(yesterdayStr);

      if (uniqueDates.length > 0) {
        let tempStreak = 1;
        longest = 1;

        for (let i = 1; i < uniqueDates.length; i++) {
          const prevDate = new Date(uniqueDates[i - 1]);
          const currDate = new Date(uniqueDates[i]);

          const diffTime = Math.abs(currDate.getTime() - prevDate.getTime());
          const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

          if (diffDays === 1) {
            tempStreak++;
          } else if (diffDays > 1) {
            tempStreak = 1;
          }

          if (tempStreak > longest) {
            longest = tempStreak;
          }
        }

        if (hasLogRecently) {
          let runningStreak = 1;
          for (let i = uniqueDates.length - 1; i > 0; i--) {
            const prevDate = new Date(uniqueDates[i - 1]);
            const currDate = new Date(uniqueDates[i]);
            const diffDays = Math.ceil(
              Math.abs(currDate.getTime() - prevDate.getTime()) /
                (1000 * 60 * 60 * 24),
            );

            if (diffDays === 1) {
              runningStreak++;
            } else {
              break;
            }
          }
          current = runningStreak;
        } else {
          current = 0;
        }
      }

      setCurrentStreak(current);
      setLongestStreak(longest);

      const counts: MoodCounts = {};
      let maxCount = 0;
      let favoriteMoodName = "None";

      data.forEach((entry) => {
        counts[entry.emoji] = (counts[entry.emoji] || 0) + 1;
        if (counts[entry.emoji] > maxCount) {
          maxCount = counts[entry.emoji];
          const match = EMOJIS.find((e) => e.id === entry.emoji);
          if (match) favoriteMoodName = match.name;
        }
      });
      setMoodBreakdown(counts);
      setMostCommonMood(favoriteMoodName);

      const currentWeek: GroupedMoods = [
        null,
        null,
        null,
        null,
        null,
        null,
        null,
      ];
      const now = new Date();

      let dayOfWeek = now.getDay() - 1;
      if (dayOfWeek === -1) dayOfWeek = 6; // Sunday fix

      const startOfWeek = new Date(now);
      startOfWeek.setDate(now.getDate() - dayOfWeek);
      startOfWeek.setHours(0, 0, 0, 0);

      data.forEach((entry) => {
        const entryDate = new Date(entry.date);
        if (entryDate >= startOfWeek) {
          let entryDayIndex = entryDate.getDay() - 1;
          if (entryDayIndex === -1) entryDayIndex = 6;
          if (entryDayIndex >= 0 && entryDayIndex <= 6) {
            currentWeek[entryDayIndex] = entry.emoji;
          }
        }
      });
      setWeekMoods(currentWeek);
    } catch (error) {
      console.error("Error generating metrics:", error);
    }
  };

  const daysLabels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
    >
      <Text style={styles.pageTitle}>Stats</Text>

      <View style={styles.heroCard}>
        <Text style={styles.fireIcon}>🔥</Text>
        <View style={styles.heroTextContainer}>
          <Text style={styles.cardLabel}>Current Streak</Text>
          <Text style={styles.heroValue}>{currentStreak} days</Text>
          <Text style={styles.cardSubText}>Keep it going!</Text>
        </View>
      </View>

      <View style={styles.gridRow}>
        <View style={styles.miniCard}>
          <Text style={styles.cardLabelText}>Longest Streak</Text>
          <Text style={styles.miniCardValue}>{longestStreak} days</Text>
        </View>
        <View style={styles.miniCard}>
          <Text style={styles.cardLabelText}>Total Entries</Text>
          <Text style={[styles.miniCardValue, { color: "#4CAF50" }]}>
            {totalEntries}
          </Text>
        </View>
      </View>

      <View style={[styles.miniCard, { width: "48%", marginBottom: 24 }]}>
        <Text style={styles.cardLabelText}>Most Common Mood</Text>
        <Text style={styles.commonMoodText}>{mostCommonMood}</Text>
      </View>

      <Text style={styles.sectionHeader}>This Week</Text>
      <View style={styles.weekContainer}>
        {daysLabels.map((day, index) => {
          const matchedEmojiId = weekMoods[index];
          const matchedEmoji = EMOJIS.find((e) => e.id === matchedEmojiId);
          return (
            <View key={day} style={styles.dayColumn}>
              <Text style={styles.dayLabel}>{day}</Text>
              <View
                style={[
                  styles.weekEmojiCircle,
                  matchedEmoji && styles.activeCircle,
                ]}
              >
                <Text style={{ fontSize: 16 }}>
                  {matchedEmoji ? "😐" : "•"}
                </Text>
              </View>
            </View>
          );
        })}
      </View>

      <Text style={styles.sectionHeader}>Mood Breakdown</Text>
      <View style={styles.breakdownCard}>
        {EMOJIS.map((emoji) => {
          const count = moodBreakdown[emoji.id] || 0;
          const percentage =
            totalEntries > 0 ? (count / totalEntries) * 100 : 0;

          return (
            <View key={emoji.id} style={styles.breakdownRow}>
              <Text style={styles.breakdownEmoji}>😐</Text>
              <Text style={styles.breakdownName}>{emoji.name}</Text>

              <View style={styles.progressTrack}>
                <View
                  style={[styles.progressFill, { width: `${percentage}%` }]}
                />
              </View>

              <Text style={styles.breakdownCount}>{count}</Text>
            </View>
          );
        })}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FAFAFC",
    paddingHorizontal: 16,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  pageTitle: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#111",
    marginVertical: 16,
  },
  heroCard: {
    backgroundColor: "#F3EFFF",
    borderRadius: 16,
    padding: 20,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },
  fireIcon: {
    fontSize: 40,
    marginRight: 16,
  },
  heroTextContainer: {
    flex: 1,
  },
  cardLabel: {
    fontSize: 13,
    color: "#666",
  },
  heroValue: {
    fontSize: 26,
    fontWeight: "bold",
    color: "#6200EE",
    marginVertical: 2,
  },
  cardSubText: {
    fontSize: 12,
    color: "#888",
  },
  gridRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  miniCard: {
    backgroundColor: "#FFF",
    borderRadius: 12,
    padding: 16,
    width: "48%",
    borderWidth: 1,
    borderColor: "#EFEFEF",
  },
  cardLabelText: {
    fontSize: 12,
    color: "#777",
    marginBottom: 4,
  },
  miniCardValue: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#6200EE",
  },
  commonMoodText: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#6200EE",
  },
  sectionHeader: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#111",
    marginBottom: 12,
  },
  weekContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: "#FFF",
    padding: 12,
    borderRadius: 12,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: "#EFEFEF",
  },
  dayColumn: {
    alignItems: "center",
  },
  dayLabel: {
    fontSize: 12,
    color: "#666",
    marginBottom: 6,
  },
  weekEmojiCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#F5F5F5",
    justifyContent: "center",
    alignItems: "center",
  },
  activeCircle: {
    backgroundColor: "#E8F5E9",
  },
  breakdownCard: {
    backgroundColor: "#FFF",
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: "#EFEFEF",
  },
  breakdownRow: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 8,
  },
  breakdownEmoji: {
    fontSize: 18,
    marginRight: 8,
  },
  breakdownName: {
    width: 80,
    fontSize: 14,
    color: "#333",
  },
  progressTrack: {
    flex: 1,
    height: 8,
    backgroundColor: "#F0F0F2",
    borderRadius: 4,
    marginHorizontal: 12,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    backgroundColor: "#6200EE",
    borderRadius: 4,
  },
  breakdownCount: {
    fontSize: 14,
    fontWeight: "600",
    color: "#555",
    width: 20,
    textAlign: "right",
  },
});
