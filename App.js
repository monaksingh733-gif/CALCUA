import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  View,
  Text,
  Animated,
  TextInput,
  StyleSheet,
  StatusBar,
  SafeAreaView,
  Alert,
  Vibration,
  Platform,
  PermissionsAndroid,
  Pressable,
} from "react-native";
import { evaluate } from "mathjs";
import Voice from "@react-native-voice/voice";

// ─────────────────── Animated Button Component ───────────────────
function CalcButton({ label, onPress, style, textStyle, isWide }) {
  const scale = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scale, {
      toValue: 0.88,
      stiffness: 500,
      damping: 20,
      mass: 0.6,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scale, {
      toValue: 1,
      stiffness: 400,
      damping: 15,
      mass: 0.8,
      useNativeDriver: true,
    }).start();
  };

  return (
    <Pressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[styles.btn, style, isWide && styles.btnWide]}
    >
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          {
            borderRadius: 16,
            transform: [{ scale }],
          },
          style,
        ]}
      />
      <Animated.Text
        style={[
          styles.btnText,
          textStyle,
          {
            transform: [{ scale }],
          },
        ]}
      >
        {label}
      </Animated.Text>
    </Pressable>
  );
}

// ─────────────────── Animated Voice Button ───────────────────
function VoiceButton({ isListening, onPress }) {
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const glowOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (isListening) {
      const pulse = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.03,
            duration: 800,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 800,
            useNativeDriver: true,
          }),
        ])
      );
      const glow = Animated.loop(
        Animated.sequence([
          Animated.timing(glowOpacity, {
            toValue: 0.6,
            duration: 1000,
            useNativeDriver: true,
          }),
          Animated.timing(glowOpacity, {
            toValue: 0.1,
            duration: 1000,
            useNativeDriver: true,
          }),
        ])
      );
      pulse.start();
      glow.start();
      return () => {
        pulse.stop();
        glow.stop();
      };
    } else {
      pulseAnim.setValue(1);
      glowOpacity.setValue(0);
    }
  }, [isListening]);

  return (
    <Animated.View
      style={[
        styles.voiceBtnWrapper,
        {
          transform: [{ scale: pulseAnim }],
        },
      ]}
    >
      {isListening && (
        <Animated.View
          style={[
            styles.voiceGlow,
            {
              opacity: glowOpacity,
            },
          ]}
        />
      )}
      <Pressable
        onPress={onPress}
        style={[styles.voiceBtn, isListening && styles.voiceBtnActive]}
      >
        <Text
          style={[
            styles.voiceBtnText,
            isListening && styles.voiceBtnTextActive,
          ]}
        >
          {isListening ? "■  Listening…" : "🎤  Speak Expression"}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

// ─────────────────── Result Fade-In Component ───────────────────
function ResultDisplay({ result, input }) {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(10)).current;
  const prevResult = useRef(result);

  useEffect(() => {
    if (result !== prevResult.current && result) {
      fadeAnim.setValue(0);
      slideAnim.setValue(10);
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 250,
          useNativeDriver: true,
        }),
      ]).start();
      prevResult.current = result;
    } else if (!result) {
      fadeAnim.setValue(0);
      prevResult.current = result;
    }
  }, [result]);

  const isError = result && isNaN(parseFloat(result));

  return (
    <Animated.View
      style={{
        opacity: result ? fadeAnim : 0,
        transform: [{ translateY: slideAnim }],
      }}
    >
      <Text
        style={[styles.resultText, isError && styles.resultError]}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {result ? (isError ? result : `= ${result}`) : ""}
      </Text>
    </Animated.View>
  );
}

// ─────────────────── Display Glow Component ───────────────────
function DisplayGlow({ hasResult }) {
  const glowAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(glowAnim, {
      toValue: hasResult ? 1 : 0,
      duration: 400,
      useNativeDriver: false,
    }).start();
  }, [hasResult]);

  return (
    <Animated.View
      style={[
        styles.displayGlow,
        {
          opacity: glowAnim,
        },
      ]}
    />
  );
}

// ═══════════════════════════════════════════════════════════════
// Main App
// ═══════════════════════════════════════════════════════════════
export default function App() {
  const [input, setInput] = useState("");
  const [result, setResult] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [partialText, setPartialText] = useState("");

  // ─────────────────── Calculate ───────────────────
  const calculate = useCallback((expr) => {
    try {
      if (!expr || expr.trim() === "") {
        setResult("");
        return;
      }

      if (/\/\s*0(?![0-9.])/.test(expr)) {
        setResult("Cannot divide by zero");
        return;
      }

      if (!/^[0-9+\-*/.%^()\s]+$/.test(expr)) {
        setResult("Invalid characters");
        return;
      }

      let parenCount = 0;
      for (let i = 0; i < expr.length; i++) {
        if (expr[i] === "(") parenCount++;
        if (expr[i] === ")") parenCount--;
        if (parenCount < 0) {
          setResult("Mismatched parentheses");
          return;
        }
      }
      if (parenCount !== 0) {
        setResult("Mismatched parentheses");
        return;
      }

      const sanitized = expr.replace(/%/g, "/100");
      const res = evaluate(sanitized);

      if (!isFinite(res)) {
        setResult(res === Infinity ? "Infinity" : "Undefined");
        return;
      }

      const formatted = Number.isInteger(res)
        ? res.toString()
        : parseFloat(res.toPrecision(10)).toString();

      setResult(formatted);
    } catch {
      setResult("Error");
    }
  }, []);

  // ─────────────────── Voice → Math ───────────────────
  const handleVoiceInput = useCallback(
    (text) => {
      let parsed = text
        .toLowerCase()
        .replace(
          /\b(what is|what's|calculate|compute|solve|evaluate|the answer is|equals|equal to|result)\b/gi,
          ""
        )
        .replace(/divided by|divide by|divided into|over/gi, " / ")
        .replace(
          /multiplied by|multiplied with|times|into|multiply by|product of/gi,
          " * "
        )
        .replace(/subtracted from|minus|less|take away|subtract/gi, " - ")
        .replace(/added to|plus|add|and/gi, " + ")
        .replace(/percent|per cent|of a hundred|percent of/gi, "%")
        .replace(/power of|raised to|to the power of|to the/gi, " ^ ")
        .replace(/\bof\b/gi, " * ")
        .replace(/point|dot/gi, ".")
        .replace(/\btwenty\s*one\b/gi, "21")
        .replace(/\btwenty\s*two\b/gi, "22")
        .replace(/\btwenty\s*three\b/gi, "23")
        .replace(/\btwenty\s*four\b/gi, "24")
        .replace(/\btwenty\s*five\b/gi, "25")
        .replace(/\btwenty\s*six\b/gi, "26")
        .replace(/\btwenty\s*seven\b/gi, "27")
        .replace(/\btwenty\s*eight\b/gi, "28")
        .replace(/\btwenty\s*nine\b/gi, "29")
        .replace(/\bthirty\s*one\b/gi, "31")
        .replace(/\bthirty\s*two\b/gi, "32")
        .replace(/\bthirty\s*three\b/gi, "33")
        .replace(/\bthirty\s*four\b/gi, "34")
        .replace(/\bthirty\s*five\b/gi, "35")
        .replace(/\bthirty\s*six\b/gi, "36")
        .replace(/\bthirty\s*seven\b/gi, "37")
        .replace(/\bthirty\s*eight\b/gi, "38")
        .replace(/\bthirty\s*nine\b/gi, "39")
        .replace(/\bforty\s*one\b/gi, "41")
        .replace(/\bforty\s*two\b/gi, "42")
        .replace(/\bforty\s*three\b/gi, "43")
        .replace(/\bforty\s*four\b/gi, "44")
        .replace(/\bforty\s*five\b/gi, "45")
        .replace(/\bforty\s*six\b/gi, "46")
        .replace(/\bforty\s*seven\b/gi, "47")
        .replace(/\bforty\s*eight\b/gi, "48")
        .replace(/\bforty\s*nine\b/gi, "49")
        .replace(/\bfifty\s*one\b/gi, "51")
        .replace(/\bfifty\s*two\b/gi, "52")
        .replace(/\bfifty\s*three\b/gi, "53")
        .replace(/\bfifty\s*four\b/gi, "54")
        .replace(/\bfifty\s*five\b/gi, "55")
        .replace(/\bfifty\s*six\b/gi, "56")
        .replace(/\bfifty\s*seven\b/gi, "57")
        .replace(/\bfifty\s*eight\b/gi, "58")
        .replace(/\bfifty\s*nine\b/gi, "59")
        .replace(/\bsixty\s*one\b/gi, "61")
        .replace(/\bsixty\s*two\b/gi, "62")
        .replace(/\bsixty\s*three\b/gi, "63")
        .replace(/\bsixty\s*four\b/gi, "64")
        .replace(/\bsixty\s*five\b/gi, "65")
        .replace(/\bsixty\s*six\b/gi, "66")
        .replace(/\bsixty\s*seven\b/gi, "67")
        .replace(/\bsixty\s*eight\b/gi, "68")
        .replace(/\bsixty\s*nine\b/gi, "69")
        .replace(/\bseventy\s*one\b/gi, "71")
        .replace(/\bseventy\s*two\b/gi, "72")
        .replace(/\bseventy\s*three\b/gi, "73")
        .replace(/\bseventy\s*four\b/gi, "74")
        .replace(/\bseventy\s*five\b/gi, "75")
        .replace(/\bseventy\s*six\b/gi, "76")
        .replace(/\bseventy\s*seven\b/gi, "77")
        .replace(/\bseventy\s*eight\b/gi, "78")
        .replace(/\bseventy\s*nine\b/gi, "79")
        .replace(/\beighty\s*one\b/gi, "81")
        .replace(/\beighty\s*two\b/gi, "82")
        .replace(/\beighty\s*three\b/gi, "83")
        .replace(/\beighty\s*four\b/gi, "84")
        .replace(/\beighty\s*five\b/gi, "85")
        .replace(/\beighty\s*six\b/gi, "86")
        .replace(/\beighty\s*seven\b/gi, "87")
        .replace(/\beighty\s*eight\b/gi, "88")
        .replace(/\beighty\s*nine\b/gi, "89")
        .replace(/\bninety\s*one\b/gi, "91")
        .replace(/\bninety\s*two\b/gi, "92")
        .replace(/\bninety\s*three\b/gi, "93")
        .replace(/\bninety\s*four\b/gi, "94")
        .replace(/\bninety\s*five\b/gi, "95")
        .replace(/\bninety\s*six\b/gi, "96")
        .replace(/\bninety\s*seven\b/gi, "97")
        .replace(/\bninety\s*eight\b/gi, "98")
        .replace(/\bninety\s*nine\b/gi, "99")
        .replace(/\btwenty\b/gi, "20")
        .replace(/\bthirty\b/gi, "30")
        .replace(/\bforty\b/gi, "40")
        .replace(/\bfifty\b/gi, "50")
        .replace(/\bsixty\b/gi, "60")
        .replace(/\bseventy\b/gi, "70")
        .replace(/\beighty\b/gi, "80")
        .replace(/\bninety\b/gi, "90")
        .replace(/\bhundred\b/gi, "00")
        .replace(/\bthousand\b/gi, "000")
        .replace(/\bzero\b/gi, "0")
        .replace(/\bone\b/gi, "1")
        .replace(/\btwo\b/gi, "2")
        .replace(/\bthree\b/gi, "3")
        .replace(/\bfour\b/gi, "4")
        .replace(/\bfive\b/gi, "5")
        .replace(/\bsix\b/gi, "6")
        .replace(/\bseven\b/gi, "7")
        .replace(/\beight\b/gi, "8")
        .replace(/\bnine\b/gi, "9")
        .replace(/\bten\b/gi, "10")
        .replace(/\s+/g, "")
        .replace(/[^0-9+\-*/.%^()]/g, "");

      if (!parsed || parsed.trim() === "") {
        setInput("");
        setResult("No expression detected");
        return;
      }

      setInput(parsed);
      calculate(parsed);
    },
    [calculate]
  );

  const handleVoiceInputRef = useRef(handleVoiceInput);
  useEffect(() => {
    handleVoiceInputRef.current = handleVoiceInput;
  }, [handleVoiceInput]);

  // ─────────────────── Voice Setup ───────────────────
  useEffect(() => {
    Voice.onSpeechStart = () => setIsListening(true);
    Voice.onSpeechEnd = () => setIsListening(false);
    Voice.onSpeechPartialResults = (event) => {
      if (event.value && event.value.length > 0) {
        setPartialText(event.value[0]);
      }
    };
    Voice.onSpeechResults = (event) => {
      setPartialText("");
      if (event.value && event.value.length > 0) {
        handleVoiceInputRef.current(event.value[0]);
      }
    };
    Voice.onSpeechError = (e) => {
      setIsListening(false);
      setPartialText("");
      const code = e?.error?.code;
      const message = e?.error?.message || "";
      if (code === "7") return;
      let errorMessage = "Could not recognise speech. Please try again.";
      if (code === "5" || message.includes("network")) {
        errorMessage = "Network error. Please check your internet connection.";
      } else if (code === "6" || message.includes("timeout")) {
        errorMessage = "Speech recognition timed out. Please try again.";
      } else if (code === "8" || message.includes("busy")) {
        errorMessage =
          "Speech recognition service is busy. Please wait and try again.";
      }
      Alert.alert("Voice Error", errorMessage);
    };
    return () => {
      Voice.destroy().then(() => Voice.removeAllListeners());
    };
  }, []);

  // ─────────────────── Voice Button ───────────────────
  const requestMicrophonePermission = async () => {
    if (Platform.OS !== "android") return true;
    try {
      const alreadyGranted = await PermissionsAndroid.check(
        PermissionsAndroid.PERMISSIONS.RECORD_AUDIO
      );
      if (alreadyGranted) return true;
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
        {
          title: "Microphone Permission",
          message:
            "CALCUS needs microphone access to listen to voice expressions.",
          buttonPositive: "Allow",
          buttonNegative: "Deny",
        }
      );
      return granted === PermissionsAndroid.RESULTS.GRANTED;
    } catch {
      return false;
    }
  };

  const startVoice = async () => {
    try {
      if (isListening) {
        await Voice.stop();
        setIsListening(false);
        setPartialText("");
        return;
      }
      const hasPermission = await requestMicrophonePermission();
      if (!hasPermission) {
        Alert.alert(
          "Permission Required",
          "Microphone access is needed for voice input. Please enable it in Settings."
        );
        return;
      }
      const isAvailable = await Voice.isAvailable();
      if (!isAvailable) {
        Alert.alert(
          "Voice Unavailable",
          "Speech recognition is not available on this device."
        );
        return;
      }
      setPartialText("");
      await Voice.start("en-US", {
        EXTRA_LANGUAGE_MODEL: "LANGUAGE_MODEL_FREE_FORM",
        EXTRA_PARTIAL_RESULTS: true,
        EXTRA_MAX_RESULTS: 5,
      });
    } catch {
      Alert.alert(
        "Voice Error",
        "Failed to start voice recognition. Please try again."
      );
    }
  };

  // ─────────────────── Handlers ───────────────────
  const handleInputChange = (text) => {
    if (text.length > 50) return;
    setInput(text);
    calculate(text);
  };

  const handlePress = (val) => {
    Vibration.vibrate(30);
    if (val === "=") {
      calculate(input);
    } else if (val === "C") {
      setInput("");
      setResult("");
    } else if (val === "⌫") {
      setInput((prev) => {
        const updated = prev.slice(0, -1);
        calculate(updated);
        return updated;
      });
    } else {
      setInput((prev) => {
        if (prev.length >= 50) return prev;
        const updated = prev + val;
        calculate(updated);
        return updated;
      });
    }
  };

  // ─────────────────── Layout Data ───────────────────
  const rows = [
    ["C", "⌫", "%", "/"],
    ["7", "8", "9", "*"],
    ["4", "5", "6", "-"],
    ["1", "2", "3", "+"],
    ["0", ".", "="],
  ];

  const getButtonStyle = (btn) => {
    if (btn === "C") return styles.btnClear;
    if (btn === "⌫") return styles.btnDelete;
    if (["/", "*", "-", "+", "%"].includes(btn)) return styles.btnOp;
    if (btn === "=") return styles.btnEquals;
    return styles.btnDefault;
  };

  const getTextStyle = (btn) => {
    if (["/", "*", "-", "+", "%", "="].includes(btn)) return styles.btnTextOp;
    if (btn === "C") return styles.btnTextClear;
    if (btn === "⌫") return styles.btnTextDelete;
    return styles.btnText;
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" backgroundColor="#06060c" />

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerRow}>
          <Text style={styles.headerTitle}>CALCUS</Text>
          <View style={styles.headerBadge}>
            <Text style={styles.headerBadgeText}>AI</Text>
          </View>
        </View>
        <Text style={styles.headerSub}>Voice-Powered Calculator</Text>
      </View>

      {/* Display */}
      <View style={styles.displayOuter}>
        <View style={styles.displayInner}>
          <DisplayGlow hasResult={!!result} />
          <TextInput
            value={input}
            onChangeText={handleInputChange}
            style={styles.inputField}
            placeholder="Type or speak an expression…"
            placeholderTextColor="#3d3b4f"
            multiline
            textAlignVertical="bottom"
            keyboardType="numbers-and-punctuation"
            selectionColor="#7c5cfc"
          />
          {partialText ? (
            <Text style={styles.partialText} numberOfLines={1}>
              {partialText}
            </Text>
          ) : null}
          <ResultDisplay result={result} input={input} />
        </View>
      </View>

      {/* Voice Button */}
      <View style={styles.voiceSection}>
        <VoiceButton isListening={isListening} onPress={startVoice} />
      </View>

      {/* Keypad */}
      <View style={styles.keypad}>
        {rows.map((row, ri) => (
          <View key={ri} style={styles.row}>
            {row.map((btn, bi) => (
              <CalcButton
                key={`${ri}-${bi}`}
                label={btn}
                onPress={() => handlePress(btn)}
                style={getButtonStyle(btn)}
                textStyle={getTextStyle(btn)}
                isWide={btn === "0"}
              />
            ))}
          </View>
        ))}
      </View>
    </SafeAreaView>
  );
}

// ═══════════════════════════════════════════════════════════════
// Styles
// ═══════════════════════════════════════════════════════════════
const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: "#06060c",
  },

  // ── Header ──
  header: {
    paddingHorizontal: 26,
    paddingTop: 16,
    paddingBottom: 12,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: "800",
    color: "#9b7dff",
    letterSpacing: 6,
  },
  headerBadge: {
    backgroundColor: "rgba(124, 92, 252, 0.1)",
    borderWidth: 1,
    borderColor: "rgba(124, 92, 252, 0.25)",
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  headerBadgeText: {
    fontSize: 10,
    fontWeight: "800",
    color: "#9b7dff",
    letterSpacing: 1.5,
  },
  headerSub: {
    fontSize: 10,
    color: "#4e4c5e",
    letterSpacing: 3,
    textTransform: "uppercase",
    marginTop: 4,
  },

  // ── Display ──
  displayOuter: {
    marginHorizontal: 16,
    marginBottom: 14,
    borderRadius: 24,
    backgroundColor: "rgba(124, 92, 252, 0.04)",
    padding: 1,
  },
  displayInner: {
    backgroundColor: "rgba(10, 10, 20, 0.92)",
    borderRadius: 23,
    padding: 22,
    minHeight: 130,
    justifyContent: "flex-end",
    overflow: "hidden",
    position: "relative",
  },
  displayGlow: {
    position: "absolute",
    bottom: -30,
    right: -30,
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: "rgba(124, 92, 252, 0.25)",
    zIndex: 0,
  },
  inputField: {
    color: "#8a889a",
    fontSize: 20,
    textAlign: "right",
    marginBottom: 8,
    zIndex: 1,
  },
  partialText: {
    color: "#b4a0ff",
    fontSize: 14,
    textAlign: "right",
    marginBottom: 6,
    fontStyle: "italic",
    zIndex: 1,
  },
  resultText: {
    color: "#f0eef6",
    fontSize: 40,
    fontWeight: "800",
    textAlign: "right",
    letterSpacing: -1,
    zIndex: 1,
  },
  resultError: {
    color: "#f2555a",
    fontSize: 22,
  },

  // ── Voice ──
  voiceSection: {
    marginHorizontal: 16,
    marginBottom: 14,
  },
  voiceBtnWrapper: {
    position: "relative",
  },
  voiceGlow: {
    position: "absolute",
    top: -15,
    left: "30%",
    right: "30%",
    height: 60,
    borderRadius: 30,
    backgroundColor: "rgba(242, 85, 90, 0.2)",
    zIndex: 0,
  },
  voiceBtn: {
    backgroundColor: "rgba(124, 92, 252, 0.08)",
    borderRadius: 50,
    paddingVertical: 15,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(124, 92, 252, 0.18)",
    zIndex: 1,
  },
  voiceBtnActive: {
    backgroundColor: "rgba(242, 85, 90, 0.1)",
    borderColor: "rgba(242, 85, 90, 0.25)",
  },
  voiceBtnText: {
    color: "#b4a0ff",
    fontSize: 13,
    fontWeight: "700",
    letterSpacing: 1,
  },
  voiceBtnTextActive: {
    color: "#f2555a",
  },

  // ── Keypad ──
  keypad: {
    flex: 1,
    paddingHorizontal: 14,
    paddingBottom: 10,
  },
  row: {
    flexDirection: "row",
    flex: 1,
    gap: 10,
    marginBottom: 10,
  },
  btn: {
    flex: 1,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
    position: "relative",
  },
  btnWide: {
    flex: 2.15,
  },
  btnDefault: {
    backgroundColor: "rgba(16, 16, 30, 0.65)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.04)",
  },
  btnOp: {
    backgroundColor: "rgba(124, 92, 252, 0.07)",
    borderWidth: 1,
    borderColor: "rgba(124, 92, 252, 0.14)",
  },
  btnEquals: {
    backgroundColor: "#7c5cfc",
    borderWidth: 0,
    shadowColor: "#7c5cfc",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 6,
  },
  btnClear: {
    backgroundColor: "rgba(242, 85, 90, 0.08)",
    borderWidth: 1,
    borderColor: "rgba(242, 85, 90, 0.16)",
  },
  btnDelete: {
    backgroundColor: "rgba(240, 160, 48, 0.08)",
    borderWidth: 1,
    borderColor: "rgba(240, 160, 48, 0.16)",
  },
  btnText: {
    color: "#f0eef6",
    fontSize: 22,
    fontWeight: "600",
    zIndex: 1,
  },
  btnTextOp: {
    color: "#b4a0ff",
    fontSize: 24,
    fontWeight: "700",
    zIndex: 1,
  },
  btnTextClear: {
    color: "#f2555a",
    fontSize: 18,
    fontWeight: "800",
    zIndex: 1,
  },
  btnTextDelete: {
    color: "#f0a030",
    fontSize: 20,
    fontWeight: "800",
    zIndex: 1,
  },
});
