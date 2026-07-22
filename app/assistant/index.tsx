import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

type Message = {
  id: string;
  role: "user" | "assistant";
  text: string;
};

const CHAT_KEY = "ai-study-assistant-chat";

const welcomeMessage: Message = {
  id: "welcome",
  role: "assistant",
  text:
    "Merhaba! 👋 Ben AI ders asistanınım. Anlamadığın konuları açıklayabilir, metinleri özetleyebilir ve sana test soruları hazırlayabilirim.",
};

const quickQuestions = [
  "Bu konuyu basitçe anlat",
  "Bana 5 test sorusu hazırla",
  "Bu metni özetle",
  "Adım adım örnek çöz",
];

export default function AssistantScreen() {
  const [messages, setMessages] = useState<Message[]>([
    welcomeMessage,
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [chatLoaded, setChatLoaded] = useState(false);

  const flatListRef = useRef<FlatList<Message>>(null);

  useEffect(() => {
    loadChat();
  }, []);

  useEffect(() => {
    if (!chatLoaded) {
      return;
    }

    saveChat(messages);

    const timer = setTimeout(() => {
      flatListRef.current?.scrollToEnd({
        animated: true,
      });
    }, 150);

    return () => clearTimeout(timer);
  }, [messages, loading, chatLoaded]);

  async function loadChat() {
    try {
      const savedChat =
        await AsyncStorage.getItem(CHAT_KEY);

      if (savedChat) {
        const parsedChat: Message[] =
          JSON.parse(savedChat);

        if (
          Array.isArray(parsedChat) &&
          parsedChat.length > 0
        ) {
          setMessages(parsedChat);
        }
      }
    } catch (error) {
      console.log("Sohbet yükleme hatası:", error);
    } finally {
      setChatLoaded(true);
    }
  }

  async function saveChat(chatMessages: Message[]) {
    try {
      await AsyncStorage.setItem(
        CHAT_KEY,
        JSON.stringify(chatMessages.slice(-50))
      );
    } catch (error) {
      console.log("Sohbet kaydetme hatası:", error);
    }
  }

  function selectQuickQuestion(question: string) {
    setInput(question);
  }

  async function sendMessage() {
    const cleanInput = input.trim();

    if (!cleanInput || loading) {
      return;
    }

    const userMessage: Message = {
      id: `${Date.now()}-user`,
      role: "user",
      text: cleanInput,
    };

    const previousMessages = [
      ...messages,
      userMessage,
    ];

    setMessages(previousMessages);
    setInput("");
    setLoading(true);

    try {
      const response = await fetch(
       "https://ai-study-lxid.onrender.com /assistant",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            message: cleanInput,
            history: previousMessages
              .filter(
                (message) =>
                  message.id !== "welcome"
              )
              .slice(-10)
              .map((message) => ({
                role: message.role,
                text: message.text,
              })),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error ||
            "Asistandan cevap alınamadı."
        );
      }

      const assistantMessage: Message = {
        id: `${Date.now()}-assistant`,
        role: "assistant",
        text:
          data.answer?.replace(/\*\*/g, "") ||
          "Cevap oluşturulamadı.",
      };

      setMessages((oldMessages) => [
        ...oldMessages,
        assistantMessage,
      ]);
    } catch (error) {
      console.log("Ders asistanı hatası:", error);

      setMessages((oldMessages) => [
        ...oldMessages,
        {
          id: `${Date.now()}-error`,
          role: "assistant",
          text:
            "Sunucuya bağlanamadım. Sunucu terminalinin açık olduğundan ve telefonla bilgisayarın aynı internete bağlı olduğundan emin ol.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function clearChat() {
    Alert.alert(
      "Sohbet temizlensin mi?",
      "Tüm mesajlar kalıcı olarak silinecek.",
      [
        {
          text: "Vazgeç",
          style: "cancel",
        },
        {
          text: "Temizle",
          style: "destructive",
          onPress: async () => {
            setMessages([
              {
                id: `welcome-${Date.now()}`,
                role: "assistant",
                text:
                  "Sohbet temizlendi. Yeni bir ders konusu sorabilirsin. 😊",
              },
            ]);

            await AsyncStorage.removeItem(
              CHAT_KEY
            );
          },
        },
      ]
    );
  }

  function renderMessage({
    item,
  }: {
    item: Message;
  }) {
    const isUser = item.role === "user";

    return (
      <View
        style={[
          styles.messageWrapper,
          isUser
            ? styles.userMessageWrapper
            : styles.assistantMessageWrapper,
        ]}
      >
        <Text style={styles.messageSender}>
          {isUser ? "Sen" : "✨ AI Asistan"}
        </Text>

        <View
          style={[
            styles.messageBubble,
            isUser
              ? styles.userBubble
              : styles.assistantBubble,
          ]}
        >
          <Text
            selectable
            style={[
              styles.messageText,
              isUser
                ? styles.userText
                : styles.assistantText,
            ]}
          >
            {item.text}
          </Text>
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={
        Platform.OS === "ios"
          ? "padding"
          : undefined
      }
      keyboardVerticalOffset={
        Platform.OS === "ios" ? 85 : 0
      }
    >
      <View style={styles.header}>
        <View style={styles.headerIcon}>
          <Text style={styles.headerIconText}>
            💬
          </Text>
        </View>

        <View style={styles.headerTextContainer}>
          <Text style={styles.title}>
            AI Ders Asistanı
          </Text>

          <View style={styles.statusRow}>
            <View style={styles.statusDot} />

            <Text style={styles.subtitle}>
              Çevrimiçi çalışma asistanın
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.clearButton}
          onPress={clearChat}
          disabled={loading}
        >
          <Text style={styles.clearButtonText}>
            Temizle
          </Text>
        </TouchableOpacity>
      </View>

      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={(item) => item.id}
        renderItem={renderMessage}
        contentContainerStyle={styles.messageList}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        onContentSizeChange={() => {
          flatListRef.current?.scrollToEnd({
            animated: true,
          });
        }}
        ListHeaderComponent={
          messages.length <= 1 ? (
            <View style={styles.quickSection}>
              <Text style={styles.quickTitle}>
                Hızlı başlangıç
              </Text>

              <View style={styles.quickQuestions}>
                {quickQuestions.map(
                  (question) => (
                    <TouchableOpacity
                      key={question}
                      style={styles.quickButton}
                      onPress={() =>
                        selectQuickQuestion(
                          question
                        )
                      }
                    >
                      <Text
                        style={
                          styles.quickButtonText
                        }
                      >
                        {question}
                      </Text>
                    </TouchableOpacity>
                  )
                )}
              </View>
            </View>
          ) : null
        }
        ListFooterComponent={
          loading ? (
            <View
              style={[
                styles.messageWrapper,
                styles.assistantMessageWrapper,
              ]}
            >
              <Text style={styles.messageSender}>
                ✨ AI Asistan
              </Text>

              <View
                style={[
                  styles.messageBubble,
                  styles.assistantBubble,
                  styles.loadingBubble,
                ]}
              >
                <ActivityIndicator
                  color="#4F46E5"
                  size="small"
                />

                <Text style={styles.loadingText}>
                  Cevap hazırlanıyor...
                </Text>
              </View>
            </View>
          ) : null
        }
      />

      <View style={styles.inputArea}>
        <TextInput
          style={styles.input}
          placeholder="Bir konu sor veya yardım iste..."
          placeholderTextColor="#8B8B98"
          value={input}
          onChangeText={setInput}
          multiline
          maxLength={1500}
          editable={!loading}
        />

        <TouchableOpacity
          style={[
            styles.sendButton,
            (!input.trim() || loading) &&
              styles.disabledButton,
          ]}
          onPress={sendMessage}
          disabled={!input.trim() || loading}
          activeOpacity={0.8}
        >
          {loading ? (
            <ActivityIndicator
              size="small"
              color="#FFFFFF"
            />
          ) : (
            <Text style={styles.sendButtonText}>
              ➤
            </Text>
          )}
        </TouchableOpacity>
      </View>

      <Text style={styles.warningText}>
        AI cevapları hata içerebilir. Önemli
        bilgileri kontrol et.
      </Text>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F7F7FC",
  },

  header: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#E8E8F0",
    flexDirection: "row",
    alignItems: "center",
  },

  headerIcon: {
    width: 45,
    height: 45,
    borderRadius: 14,
    backgroundColor: "#EEF2FF",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },

  headerIconText: {
    fontSize: 21,
  },

  headerTextContainer: {
    flex: 1,
  },

  title: {
    color: "#18181B",
    fontSize: 20,
    fontWeight: "800",
  },

  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 3,
  },

  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: "#22C55E",
    marginRight: 6,
  },

  subtitle: {
    color: "#71717A",
    fontSize: 12,
  },

  clearButton: {
    marginLeft: 8,
    paddingVertical: 8,
    paddingHorizontal: 11,
    borderRadius: 10,
    backgroundColor: "#EEF2FF",
  },

  clearButtonText: {
    color: "#4F46E5",
    fontSize: 13,
    fontWeight: "800",
  },

  messageList: {
    flexGrow: 1,
    paddingHorizontal: 15,
    paddingTop: 16,
    paddingBottom: 24,
  },

  quickSection: {
    marginBottom: 18,
  },

  quickTitle: {
    marginBottom: 10,
    color: "#71717A",
    fontSize: 13,
    fontWeight: "700",
  },

  quickQuestions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },

  quickButton: {
    paddingVertical: 9,
    paddingHorizontal: 11,
    borderRadius: 12,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#DDDDF0",
  },

  quickButtonText: {
    color: "#4F46E5",
    fontSize: 13,
    fontWeight: "700",
  },

  messageWrapper: {
    maxWidth: "88%",
    marginBottom: 14,
  },

  userMessageWrapper: {
    alignSelf: "flex-end",
    alignItems: "flex-end",
  },

  assistantMessageWrapper: {
    alignSelf: "flex-start",
    alignItems: "flex-start",
  },

  messageSender: {
    marginBottom: 5,
    color: "#8A8A98",
    fontSize: 11,
    fontWeight: "700",
  },

  messageBubble: {
    paddingVertical: 12,
    paddingHorizontal: 15,
    borderRadius: 17,
  },

  userBubble: {
    backgroundColor: "#4F46E5",
    borderBottomRightRadius: 5,
  },

  assistantBubble: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E8E8F0",
    borderBottomLeftRadius: 5,
  },

  messageText: {
    fontSize: 16,
    lineHeight: 24,
  },

  userText: {
    color: "#FFFFFF",
  },

  assistantText: {
    color: "#27272A",
  },

  loadingBubble: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },

  loadingText: {
    color: "#71717A",
    fontSize: 14,
  },

  inputArea: {
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 7,
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1,
    borderTopColor: "#E5E7EB",
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 9,
  },

  input: {
    flex: 1,
    minHeight: 49,
    maxHeight: 125,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: "#D9DCE8",
    borderRadius: 16,
    backgroundColor: "#F9FAFB",
    color: "#18181B",
    fontSize: 16,
    textAlignVertical: "top",
  },

  sendButton: {
    width: 50,
    height: 50,
    borderRadius: 16,
    backgroundColor: "#4F46E5",
    alignItems: "center",
    justifyContent: "center",
  },

  disabledButton: {
    opacity: 0.42,
  },

  sendButtonText: {
    color: "#FFFFFF",
    fontSize: 22,
    fontWeight: "bold",
  },

  warningText: {
    paddingHorizontal: 12,
    paddingBottom: 7,
    backgroundColor: "#FFFFFF",
    color: "#A1A1AA",
    fontSize: 10,
    textAlign: "center",
  },
});