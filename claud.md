// =========================
// 📁 App.js (Main Entry)
// =========================

import React, { useState } from "react";
import { View, Text, TouchableOpacity, TextInput } from "react-native";
import { evaluate } from "mathjs";
import Voice from "@react-native-voice/voice";

export default function App() {
  const [input, setInput] = useState("");
  const [result, setResult] = useState("");

  // 🎤 Voice Result Handler
  Voice.onSpeechResults = (event) => {
    const spokenText = event.value[0];
    handleVoiceInput(spokenText);
  };

  // 🔄 Convert voice → math expression
  const handleVoiceInput = (text) => {
    let parsed = text
      .replace(/plus/gi, "+")
      .replace(/minus/gi, "-")
      .replace(/into|multiply/gi, "*")
      .replace(/divide|by/gi, "/");

    setInput(parsed);
    calculate(parsed);
  };

  // 🧮 Calculate Result
  const calculate = (expr = input) => {
    try {
      const res = evaluate(expr);
      setResult(res.toString());
    } catch {
      setResult("Error");
    }
  };

  // 🎤 Start Voice
  const startVoice = async () => {
    try {
      await Voice.start("en-US");
    } catch (e) {
      console.log(e);
    }
  };

  // 🔢 Button Press
  const handlePress = (val) => {
    if (val === "=") {
      calculate();
    } else if (val === "C") {
      setInput("");
      setResult("");
    } else {
      setInput(input + val);
    }
  };

  const buttons = [
    "7","8","9","/",
    "4","5","6","*",
    "1","2","3","-",
    "0",".","=","+"
  ];

  return (
    <View style={{ flex: 1, padding: 20, backgroundColor: "#0f0f0f" }}>
      
      {/* Display */}
      <Text style={{ color: "#aaa", fontSize: 24 }}>{input}</Text>
      <Text style={{ color: "#fff", fontSize: 40, marginBottom: 20 }}>
        {result}
      </Text>

      {/* Input Box */}
      <TextInput
        value={input}
        onChangeText={setInput}
        style={{
          backgroundColor: "#222",
          color: "#fff",
          padding: 10,
          marginBottom: 10,
          borderRadius: 10
        }}
        placeholder="Type or speak..."
        placeholderTextColor="#666"
      />

      {/* 🎤 Voice Button */}
      <TouchableOpacity
        onPress={startVoice}
        style={{
          backgroundColor: "#6c5ce7",
          padding: 15,
          borderRadius: 50,
          alignItems: "center",
          marginBottom: 15
        }}
      >
        <Text style={{ color: "#fff" }}>🎤 Speak</Text>
      </TouchableOpacity>

      {/* Buttons Grid */}
      <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
        {buttons.map((btn, i) => (
          <TouchableOpacity
            key={i}
            onPress={() => handlePress(btn)}
            style={{
              width: "25%",
              padding: 20,
              alignItems: "center"
            }}
          >
            <Text style={{ color: "#fff", fontSize: 24 }}>{btn}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Clear Button */}
      <TouchableOpacity
        onPress={() => handlePress("C")}
        style={{
          backgroundColor: "#d63031",
          padding: 15,
          borderRadius: 10,
          marginTop: 10,
          alignItems: "center"
        }}
      >
        <Text style={{ color: "#fff" }}>Clear</Text>
      </TouchableOpacity>
    </View>
  );
}