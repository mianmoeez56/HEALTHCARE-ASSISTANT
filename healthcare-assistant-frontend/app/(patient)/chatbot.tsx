import { useEffect, useRef, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  View,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  Animated,
  Easing,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Text, TextInput } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { chatbotApi, ChatThread } from '../../services/api';
import { Gradient } from '../../components/Gradient';
import { LoadingPulse } from '../../components/LoadingPulse';
import { colors, gradients, radius, shadows, spacing } from '../../constants/theme';

type ChatBlock =
  | { kind: 'h3' | 'h4'; text: string }
  | { kind: 'bullet'; text: string }
  | { kind: 'divider' }
  | { kind: 'paragraph'; text: string };

function cleanMarkdownInline(text: string): string {
  return text.replace(/\*\*(.*?)\*\*/g, '$1').replace(/\*(.*?)\*/g, '$1').trim();
}

function parseChatContent(content: string): ChatBlock[] {
  return content
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      if (/^(\*\*\*|---)$/.test(line)) return { kind: 'divider' } as ChatBlock;
      if (line.startsWith('### ')) {
        return { kind: 'h3', text: cleanMarkdownInline(line.replace(/^###\s+/, '')) } as ChatBlock;
      }
      if (line.startsWith('#### ')) {
        return { kind: 'h4', text: cleanMarkdownInline(line.replace(/^####\s+/, '')) } as ChatBlock;
      }
      if (/^([*-])\s+/.test(line)) {
        return { kind: 'bullet', text: cleanMarkdownInline(line.replace(/^([*-])\s+/, '')) } as ChatBlock;
      }
      return { kind: 'paragraph', text: cleanMarkdownInline(line) } as ChatBlock;
    });
}

const QUICK_PROMPTS = [
  'What are some healthy breakfast ideas?',
  'How can I reduce stress naturally?',
  'Tips for better sleep quality',
  'Safe exercises for lower back pain',
];

function TypingIndicator() {
  const a = useRef(new Animated.Value(0)).current;
  const b = useRef(new Animated.Value(0)).current;
  const c = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const mk = (v: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(v, { toValue: 1, duration: 350, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
          Animated.timing(v, { toValue: 0, duration: 350, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        ]),
      );
    const loops = [mk(a, 0), mk(b, 120), mk(c, 240)];
    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
  }, []);

  return (
    <View style={styles.typingBubble}>
      {[a, b, c].map((v, i) => (
        <Animated.View
          key={i}
          style={[
            styles.typingDot,
            {
              opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] }),
              transform: [
                { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -3] }) },
              ],
            },
          ]}
        />
      ))}
    </View>
  );
}

export default function ChatbotScreen() {
  const [message, setMessage] = useState('');
  const [selectedThreadId, setSelectedThreadId] = useState<number | null>(null);
  const [isComposingNewChat, setIsComposingNewChat] = useState(false);
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const queryClient = useQueryClient();
  const scrollRef = useRef<ScrollView>(null);

  const threadsQuery = useQuery({
    queryKey: ['chatbot-threads'],
    queryFn: async () => (await chatbotApi.threads()).data,
  });

  const historyQuery = useQuery({
    queryKey: ['chatbot-history', selectedThreadId],
    queryFn: async () => (await chatbotApi.history(selectedThreadId ?? undefined)).data,
  });

  const sendMutation = useMutation({
    mutationFn: () => chatbotApi.send(message.trim(), selectedThreadId ?? undefined),
    onSuccess: async (response) => {
      setMessage('');
      const thread = response.data.thread;
      setIsComposingNewChat(false);
      setSelectedThreadId(thread.id);
      await queryClient.invalidateQueries({ queryKey: ['chatbot-threads'] });
      await queryClient.invalidateQueries({ queryKey: ['chatbot-history', thread.id] });
    },
  });

  useEffect(() => {
    if (!isComposingNewChat && selectedThreadId === null && threadsQuery.data?.length) {
      setSelectedThreadId(threadsQuery.data[0].id);
    }
  }, [threadsQuery.data, selectedThreadId, isComposingNewChat]);

  useEffect(() => {
    scrollRef.current?.scrollToEnd({ animated: true });
  }, [historyQuery.data, sendMutation.isPending]);

  const activeThread = (threadsQuery.data ?? []).find((t) => t.id === selectedThreadId) || null;
  const threads = threadsQuery.data ?? [];
  const history = historyQuery.data ?? [];
  const canSend = message.trim().length > 0 && !sendMutation.isPending;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Gradient colors={gradients.heroTeal} style={styles.header}>
          <View style={styles.decorOrb} />
          <View style={styles.headerRow}>
            <Pressable
              onPress={() => setSidebarVisible((v) => !v)}
              style={styles.headerIconBtn}
            >
              <MaterialCommunityIcons name={sidebarVisible ? 'close' : 'menu'} size={20} color="#fff" />
            </Pressable>
            <View style={{ flex: 1 }}>
              <Text style={styles.headerTitle}>AI Health Assistant</Text>
              <Text style={styles.headerSubtitle} numberOfLines={1}>
                {activeThread ? activeThread.title : 'General health questions'}
              </Text>
            </View>
            <Pressable
              onPress={() => {
                setIsComposingNewChat(true);
                setSelectedThreadId(null);
              }}
              style={styles.headerIconBtn}
            >
              <MaterialCommunityIcons name="plus" size={20} color="#fff" />
            </Pressable>
          </View>
        </Gradient>

        <View style={styles.body}>
          {sidebarVisible ? (
            <View style={styles.threadListWrap}>
              <Text style={styles.threadListTitle}>Conversations</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.threadListContent}
              >
                <Pressable
                  onPress={() => {
                    setIsComposingNewChat(true);
                    setSelectedThreadId(null);
                    setSidebarVisible(false);
                  }}
                  style={[styles.threadPill, styles.newPill]}
                >
                  <MaterialCommunityIcons name="plus" size={14} color={colors.primary} />
                  <Text style={[styles.threadPillText, { color: colors.primary }]}>New</Text>
                </Pressable>
                {threads.slice(0, 15).map((thread: ChatThread) => {
                  const active = thread.id === selectedThreadId;
                  return (
                    <Pressable
                      key={thread.id}
                      onPress={() => {
                        setIsComposingNewChat(false);
                        setSelectedThreadId(thread.id);
                        setSidebarVisible(false);
                      }}
                      style={[
                        styles.threadPill,
                        active ? styles.threadPillActive : styles.threadPillInactive,
                      ]}
                    >
                      <MaterialCommunityIcons
                        name="message-text-outline"
                        size={13}
                        color={active ? '#fff' : colors.textSecondary}
                      />
                      <Text
                        numberOfLines={1}
                        ellipsizeMode="tail"
                        style={[
                          styles.threadPillText,
                          active ? styles.threadPillTextActive : styles.threadPillTextInactive,
                        ]}
                      >
                        {thread.title}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>
          ) : null}

          <ScrollView
            ref={scrollRef}
            style={styles.chatArea}
            contentContainerStyle={styles.chatContent}
            showsVerticalScrollIndicator={false}
          >
            {selectedThreadId === null && !history.length ? (
              <View style={styles.welcome}>
                <View style={styles.welcomeIcon}>
                  <MaterialCommunityIcons name="robot-happy" size={36} color="#fff" />
                </View>
                <Text style={styles.welcomeTitle}>How can I help today?</Text>
                <Text style={styles.welcomeDesc}>
                  Ask me anything about general health, wellness, or lifestyle.
                </Text>
                <View style={styles.promptsGrid}>
                  {QUICK_PROMPTS.map((p) => (
                    <Pressable
                      key={p}
                      onPress={() => setMessage(p)}
                      style={styles.promptCard}
                    >
                      <MaterialCommunityIcons
                        name="lightbulb-on-outline"
                        size={16}
                        color={colors.teal}
                      />
                      <Text style={styles.promptText}>{p}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            ) : historyQuery.isLoading ? (
              <LoadingPulse label="Loading conversation" />
            ) : (
              history.map((m) => (
                <View
                  key={m.id}
                  style={[
                    styles.messageRow,
                    m.role === 'user' ? styles.messageRowUser : styles.messageRowBot,
                  ]}
                >
                  {m.role === 'assistant' ? (
                    <View style={styles.avatarBot}>
                      <MaterialCommunityIcons name="robot-happy" size={14} color="#fff" />
                    </View>
                  ) : null}
                  <View
                    style={[
                      styles.bubble,
                      m.role === 'user' ? styles.bubbleUser : styles.bubbleBot,
                    ]}
                  >
                    {m.role === 'assistant' ? (
                      <View style={styles.botContent}>
                        {parseChatContent(m.content).map((block, idx) => {
                          if (block.kind === 'divider') {
                            return <View key={`d-${idx}`} style={styles.divider} />;
                          }
                          if (block.kind === 'h3') {
                            return (
                              <Text key={`h3-${idx}`} style={styles.h3}>
                                {block.text}
                              </Text>
                            );
                          }
                          if (block.kind === 'h4') {
                            return (
                              <Text key={`h4-${idx}`} style={styles.h4}>
                                {block.text}
                              </Text>
                            );
                          }
                          if (block.kind === 'bullet') {
                            return (
                              <View key={`b-${idx}`} style={styles.bulletRow}>
                                <View style={styles.bulletDot} />
                                <Text style={styles.botText}>{block.text}</Text>
                              </View>
                            );
                          }
                          return (
                            <Text key={`p-${idx}`} style={styles.botText}>
                              {block.text}
                            </Text>
                          );
                        })}
                      </View>
                    ) : (
                      <Text style={styles.userText}>{m.content}</Text>
                    )}
                  </View>
                </View>
              ))
            )}
            {sendMutation.isPending ? (
              <View style={[styles.messageRow, styles.messageRowBot]}>
                <View style={styles.avatarBot}>
                  <MaterialCommunityIcons name="robot-happy" size={14} color="#fff" />
                </View>
                <TypingIndicator />
              </View>
            ) : null}
          </ScrollView>

          <View style={styles.inputBar}>
            <TextInput
              mode="outlined"
              placeholder="Ask a health question..."
              value={message}
              onChangeText={setMessage}
              multiline
              style={styles.input}
              outlineStyle={styles.inputOutline}
              dense
            />
            <Pressable
              onPress={() => canSend && sendMutation.mutate()}
              style={[styles.sendBtn, !canSend && styles.sendBtnDisabled]}
            >
              <MaterialCommunityIcons
                name={sendMutation.isPending ? 'dots-horizontal' : 'send'}
                size={18}
                color="#fff"
              />
            </Pressable>
          </View>

          <Text style={styles.disclaimer}>
            Informational only. For emergencies or diagnosis, contact a licensed doctor.
          </Text>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
    borderBottomLeftRadius: radius.lg,
    borderBottomRightRadius: radius.lg,
    position: 'relative',
    overflow: 'hidden',
  },
  decorOrb: {
    position: 'absolute',
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: 'rgba(255,255,255,0.08)',
    top: -60,
    right: -40,
  },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, zIndex: 2 },
  headerIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
  },
  headerTitle: { color: '#fff', fontSize: 17, fontWeight: '800', letterSpacing: -0.3 },
  headerSubtitle: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 12,
    marginTop: 2,
    fontWeight: '500',
  },
  body: { flex: 1, paddingHorizontal: spacing.lg, paddingTop: spacing.md },
  threadListWrap: {
    marginBottom: spacing.sm,
  },
  threadListTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textTertiary,
    marginBottom: spacing.sm,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  threadListContent: { gap: 8, paddingRight: 12 },
  threadPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.pill,
    maxWidth: 180,
  },
  threadPillActive: { backgroundColor: colors.primary },
  threadPillInactive: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  newPill: {
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  threadPillText: { fontSize: 12, fontWeight: '600' },
  threadPillTextActive: { color: '#fff' },
  threadPillTextInactive: { color: colors.textSecondary },
  chatArea: { flex: 1 },
  chatContent: { paddingBottom: spacing.md, gap: spacing.sm },
  welcome: { alignItems: 'center', paddingVertical: spacing.xl },
  welcomeIcon: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: colors.teal,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.colored(colors.teal),
    marginBottom: spacing.md,
  },
  welcomeTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.textPrimary,
    letterSpacing: -0.3,
  },
  welcomeDesc: {
    color: colors.textSecondary,
    fontSize: 14,
    textAlign: 'center',
    marginTop: 4,
    marginBottom: spacing.xl,
    paddingHorizontal: spacing.md,
  },
  promptsGrid: { gap: spacing.sm, width: '100%' },
  promptCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    paddingVertical: 12,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    ...shadows.sm,
  },
  promptText: { color: colors.textPrimary, fontSize: 13.5, fontWeight: '500', flex: 1 },
  messageRow: { flexDirection: 'row', gap: 8, alignItems: 'flex-end' },
  messageRowUser: { justifyContent: 'flex-end' },
  messageRowBot: { justifyContent: 'flex-start' },
  avatarBot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.teal,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bubble: {
    maxWidth: '82%',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: radius.lg,
  },
  bubbleUser: {
    backgroundColor: colors.primary,
    borderBottomRightRadius: 6,
    ...shadows.sm,
  },
  bubbleBot: {
    backgroundColor: colors.surface,
    borderBottomLeftRadius: 6,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    ...shadows.sm,
  },
  userText: { color: '#fff', fontSize: 14, lineHeight: 19 },
  botContent: { gap: 4 },
  botText: { color: colors.textPrimary, fontSize: 14, lineHeight: 20 },
  h3: { fontSize: 14.5, fontWeight: '800', color: colors.textPrimary, marginTop: 4 },
  h4: { fontSize: 13.5, fontWeight: '700', color: colors.textPrimary, marginTop: 2 },
  bulletRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
  bulletDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.teal,
    marginTop: 8,
  },
  divider: { height: 1, backgroundColor: colors.divider, marginVertical: 4 },
  typingBubble: {
    flexDirection: 'row',
    gap: 4,
    backgroundColor: colors.surface,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: radius.lg,
    borderBottomLeftRadius: 6,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    ...shadows.sm,
  },
  typingDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.teal },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
    paddingTop: spacing.sm,
  },
  input: { flex: 1, backgroundColor: colors.surface, maxHeight: 100 },
  inputOutline: { borderRadius: radius.lg },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.colored(colors.primary),
  },
  sendBtnDisabled: { backgroundColor: colors.textTertiary, shadowOpacity: 0, elevation: 0 },
  disclaimer: {
    color: colors.textTertiary,
    fontSize: 10.5,
    textAlign: 'center',
    paddingVertical: spacing.sm,
    fontWeight: '500',
  },
});
