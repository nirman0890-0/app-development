import { Emoji } from "@/components/emoji";
import { P } from "@/components/p";
import { TextArea } from "@/components/textarea";
import { EMOJIS } from "@/constants/emojis";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useState } from "react";
import { Button, ScrollView, StyleSheet, Text, View } from "react-native";

type SavedMood = {
  emoji: number;
  text: string;
  date: string;
};

type GroupedMoods = {
  [dateKey: string]: SavedMood[];
};

export default function MoodForm() {
  const [selectedEmoji, setSelectedEmoji] = useState<number>();
  const [text, setText] = useState("");
  const [history, setHistory] = useState<SavedMood[]>([]);

  useEffect(() => {
    loadMoods();
  }, []);

  const loadMoods = async () => {
    try {
      const existing = await AsyncStorage.getItem("moods");
      if (existing) {
        const parsed: SavedMood[] = JSON.parse(existing);
        setHistory(parsed.reverse());
      }
    } catch (e) {
      console.error("Failed to load moods", e);
    }
  };

  const getGroupedMoods = (): GroupedMoods => {
    return history.reduce((groups: GroupedMoods, item) => {
      const dateLabel = new Date(item.date).toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
      });
      if (!groups[dateLabel]) {
        groups[dateLabel] = [];
      }
      groups[dateLabel].push(item);
      return groups;
    }, {});
  };

  const groupedHistory = getGroupedMoods();

  return (
    <ScrollView style={styles.screenContainer}>
      <View style={styles.formContainer}>
        <P>How are you feeling today?</P>
        <ScrollView
          horizontal={true}
          contentContainerStyle={styles.emojiContainer}
          showsHorizontalScrollIndicator={false}
        >
          {EMOJIS.map((emoji) => (
            <Emoji
              onPress={() => setSelectedEmoji(emoji.id)}
              text={emoji.name}
              key={emoji.name}
              source={emoji.image}
              isSelected={selectedEmoji === emoji.id}
            />
          ))}
        </ScrollView>
        <View>
          <P>Notes</P>
          <TextArea value={text} onChangeText={(text) => setText(text)} />
        </View>
        <Button
          onPress={async () => {
            if (!selectedEmoji) return;

            const existing = await AsyncStorage.getItem("moods");
            let data: SavedMood[] = [];

            if (existing) {
              data = JSON.parse(existing);
            }

            data.push({
              date: new Date().toISOString(),
              emoji: selectedEmoji,
              text: text,
            });

            await AsyncStorage.setItem("moods", JSON.stringify(data));

            setSelectedEmoji(undefined);
            setText("");
            loadMoods();
          }}
          title="Save Mood"
        />
      </View>

      <View style={styles.historyContainer}>
        {Object.keys(groupedHistory).map((dateHeader) => (
          <View key={dateHeader} style={styles.dateGroup}>
            <Text style={styles.dateHeader}>{dateHeader}</Text>

            {groupedHistory[dateHeader].map((item, index) => {
              const emojiConfig = EMOJIS.find((e) => e.id === item.emoji);

              const timeLabel = new Date(item.date).toLocaleTimeString(
                "en-US",
                {
                  hour: "numeric",
                  minute: "2-digit",
                  hour12: true,
                },
              );

              return (
                <View key={index} style={styles.historyCard}>
                  {emojiConfig && (
                    <Emoji
                      text={emojiConfig.name}
                      source={emojiConfig.image}
                      isSelected={false}
                      onPress={() => {}}
                    />
                  )}
                  <View style={styles.cardTextContent}>
                    <Text style={styles.timeText}>{timeLabel}</Text>
                    <Text style={styles.moodName}>{emojiConfig?.name}</Text>
                    {item.text ? (
                      <Text style={styles.noteText}>{item.text}</Text>
                    ) : null}
                  </View>
                </View>
              );
            })}
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screenContainer: {
    flex: 1,
    padding: 16,
    backgroundColor: "#fff",
  },
  emojiContainer: {
    gap: 8,
    paddingVertical: 8,
  },
  formContainer: {
    gap: 12,
    marginBottom: 24,
  },
  historyContainer: {
    marginTop: 12,
  },
  dateGroup: {
    marginBottom: 20,
  },
  dateHeader: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 8,
  },
  historyCard: {
    flexDirection: "row",
    backgroundColor: "#f9f9f9",
    padding: 12,
    borderRadius: 12,
    alignItems: "center",
    marginBottom: 8,
    borderWidth: 1,
    borderColor: "#eee",
  },
  cardTextContent: {
    flex: 1,
    marginLeft: 12,
  },
  timeText: {
    fontSize: 11,
    color: "#888",
  },
  moodName: {
    fontSize: 15,
    fontWeight: "600",
    color: "#111",
    marginVertical: 2,
  },
  noteText: {
    fontSize: 13,
    color: "#555",
  },
});
