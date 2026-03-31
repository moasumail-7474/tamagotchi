import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View, Text, StyleSheet, SafeAreaView, Alert,
  Animated, StatusBar, TextInput, TouchableOpacity,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

import StatBar from './src/components/StatBar';
import ActionButton from './src/components/ActionButton';
import {
  INITIAL_STATE, STAGES, getMood, MOOD_EMOJI, getPetEmoji,
  tickUpdate, feedPet, playWithPet, putToSleep, healPet, cleanPet,
} from './src/gameLogic';

const SAVE_KEY = '@tamagotchi_save';
const TICK_INTERVAL = 5000;

export default function App() {
  const [pet, setPet] = useState(null);
  const [frame, setFrame] = useState(0);
  const [showName, setShowName] = useState(false);
  const [nameInput, setNameInput] = useState('');
  const bounceAnim = useRef(new Animated.Value(1)).current;
  const shakeAnim = useRef(new Animated.Value(0)).current;

  const savePet = useCallback(async (state) => {
    try {
      await AsyncStorage.setItem(SAVE_KEY, JSON.stringify(state));
    } catch (e) {}
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const saved = await AsyncStorage.getItem(SAVE_KEY);
        if (saved) {
          const loaded = JSON.parse(saved);
          loaded.lastUpdate = Date.now();
          setPet(loaded);
        } else {
          setShowName(true);
        }
      } catch {
        setShowName(true);
      }
    })();
  }, []);

  useEffect(() => {
    if (!pet) return;
    const timer = setInterval(() => {
      setPet(prev => {
        if (!prev) return prev;
        const updated = tickUpdate(prev);
        savePet(updated);
        return updated;
      });
    }, TICK_INTERVAL);
    return () => clearInterval(timer);
  }, [!!pet]);

  useEffect(() => {
    const frameTimer = setInterval(() => setFrame(f => f + 1), 800);
    return () => clearInterval(frameTimer);
  }, []);

  const animateBounce = () => {
    Animated.sequence([
      Animated.spring(bounceAnim, { toValue: 1.4, useNativeDriver: true }),
      Animated.spring(bounceAnim, { toValue: 1, useNativeDriver: true }),
    ]).start();
  };

  const animateShake = () => {
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 50, useNativeDriver: true }),
    ]).start();
  };

  const handleAction = (actionFn, checkFn) => {
    if (!pet || pet.stage === STAGES.DEAD) return;
    if (checkFn && !checkFn(pet)) {
      animateShake();
      return;
    }
    const updated = actionFn(pet);
    setPet(updated);
    savePet(updated);
    animateBounce();
  };

  const startNewGame = (name) => {
    const newPet = { ...INITIAL_STATE, name: name || '콩이', lastUpdate: Date.now() };
    setPet(newPet);
    savePet(newPet);
    setShowName(false);
  };

  const handleReset = () => {
    Alert.alert('새 게임', '현재 캐릭터가 사라집니다. 새로 시작할까요?', [
      { text: '취소', style: 'cancel' },
      { text: '새로 시작', style: 'destructive', onPress: () => { setPet(null); setNameInput(''); setShowName(true); } },
    ]);
  };

  if (showName) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#1a0a2e" />
        <View style={styles.nameScreen}>
          <Text style={styles.eggEmoji}>🥚</Text>
          <Text style={styles.nameTitle}>다마고치</Text>
          <Text style={styles.nameSubtitle}>반려동물 이름을 지어주세요</Text>
          <TextInput
            style={styles.nameInput}
            value={nameInput}
            onChangeText={setNameInput}
            placeholder="이름 입력..."
            placeholderTextColor="#666"
            maxLength={8}
          />
          <TouchableOpacity style={styles.startBtn} onPress={() => startNewGame(nameInput)}>
            <Text style={styles.startBtnText}>시작하기 🐣</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  if (!pet) {
    return (
      <SafeAreaView style={styles.container}>
        <Text style={{ color: '#fff', textAlign: 'center', marginTop: 100 }}>로딩 중...</Text>
      </SafeAreaView>
    );
  }

  const mood = getMood(pet);
  const moodEmoji = MOOD_EMOJI[mood];
  const petEmoji = getPetEmoji(pet.stage, frame);
  const isDead = pet.stage === STAGES.DEAD;
  const isEgg = pet.stage === STAGES.EGG;

  const ageDisplay = () => {
    const mins = Math.floor(pet.age);
    if (mins < 60) return `${mins}분`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}시간`;
    return `${Math.floor(hrs / 24)}일`;
  };

  const stageLabel = {
    [STAGES.EGG]: '알',
    [STAGES.BABY]: '아기',
    [STAGES.CHILD]: '어린이',
    [STAGES.TEEN]: '청소년',
    [STAGES.ADULT]: '성체',
    [STAGES.OLD]: '노인',
    [STAGES.DEAD]: '사망',
  }[pet.stage];

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#1a0a2e" />

      <View style={styles.header}>
        <View>
          <Text style={styles.petName}>{pet.name}</Text>
          <Text style={styles.petInfo}>{stageLabel} · {ageDisplay()} · {pet.weight.toFixed(1)}kg</Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={styles.coins}>🪙 {pet.coins}</Text>
          <TouchableOpacity onPress={handleReset}>
            <Text style={styles.resetBtn}>리셋</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.petArea}>
        <View style={styles.petWindow}>
          {!isDead && !pet.isSleeping && (
            <View style={styles.starsRow}>
              {['✨', '⭐', '💫'].map((s, i) => (
                <Text key={i} style={[styles.star, { opacity: frame % 3 === i ? 1 : 0.2 }]}>{s}</Text>
              ))}
            </View>
          )}
          <Animated.Text
            style={[styles.petEmoji, {
              transform: [{ scale: bounceAnim }, { translateX: shakeAnim }],
            }]}
          >
            {petEmoji}
          </Animated.Text>
          <Text style={styles.moodEmoji}>{moodEmoji}</Text>
          {pet.isSleeping && <Text style={styles.sleepBubble}>💤💤💤</Text>}
          {pet.isSick && !pet.isSleeping && <Text style={styles.sickBubble}>🤢 아파요!</Text>}
        </View>

        <View style={styles.speechBubble}>
          <Text style={styles.speechText}>{getSpeech(pet, mood)}</Text>
        </View>
      </View>

      <View style={styles.statsArea}>
        <StatBar label="허기" value={pet.hunger} type="hunger" icon="🍚" />
        <StatBar label="행복" value={pet.happiness} type="happiness" icon="😊" />
        <StatBar label="에너지" value={pet.energy} type="energy" icon="⚡" />
        <StatBar label="건강" value={pet.health} type="health" icon="❤️" />
      </View>

      <View style={styles.actionsArea}>
        <ActionButton
          icon="🍚" label="먹이기" color="#C0392B"
          disabled={isDead || pet.isSleeping || pet.hunger >= 95}
          onPress={() => handleAction(feedPet, s => s.hunger < 95 && !s.isSleeping)}
        />
        <ActionButton
          icon="🎮" label="놀기" color="#8E44AD"
          disabled={isDead || pet.isSleeping || pet.energy < 15 || isEgg}
          onPress={() => handleAction(playWithPet, s => s.energy >= 15 && !s.isSleeping && s.stage !== STAGES.EGG)}
        />
        <ActionButton
          icon={pet.isSleeping ? '☀️' : '🌙'} label={pet.isSleeping ? '깨우기' : '재우기'} color="#2471A3"
          disabled={isDead}
          onPress={() => handleAction(putToSleep)}
        />
        <ActionButton
          icon="💊" label="치료" color="#1E8449"
          disabled={isDead || !pet.isSick}
          onPress={() => handleAction(healPet, s => s.isSick)}
        />
        <ActionButton
          icon="🛁" label="목욕" color="#1ABC9C"
          disabled={isDead || pet.isSleeping || isEgg}
          onPress={() => handleAction(cleanPet, s => !s.isSleeping && s.stage !== STAGES.EGG)}
        />
      </View>

      {isDead && (
        <TouchableOpacity style={styles.deadBanner} onPress={handleReset}>
          <Text style={styles.deadText}>💀 {pet.name}이(가) 사망했어요... 탭하여 새로 시작</Text>
        </TouchableOpacity>
      )}
    </SafeAreaView>
  );
}

function getSpeech(pet, mood) {
  if (mood === 'dead') return '...';
  if (mood === 'sleeping') return '쿨쿨... 자는 중이에요 😴';
  if (mood === 'sick') return '으윽... 아파요 💊';
  if (mood === 'hungry') return '배고파요! 밥 주세요! 🍚';
  if (mood === 'sad') return '심심해요... 같이 놀아요 🎮';
  if (mood === 'happy') return '행복해요! 최고야! 🌟';
  if (pet.stage === STAGES.EGG) return '곧 태어날 것 같아요... 🥚';
  const neutrals = ['오늘도 잘 부탁해요!', '같이 있으니 좋아요 ☺️', '뭐 먹고 싶다...', '놀고 싶어요!'];
  return neutrals[Math.floor(Date.now() / 10000) % neutrals.length];
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#1a0a2e' },
  nameScreen: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  eggEmoji: { fontSize: 80, marginBottom: 16 },
  nameTitle: { fontSize: 36, fontWeight: 'bold', color: '#fff', marginBottom: 8 },
  nameSubtitle: { fontSize: 16, color: '#aaa', marginBottom: 32 },
  nameInput: {
    backgroundColor: '#2a1a4e', color: '#fff', fontSize: 20,
    textAlign: 'center', padding: 14, borderRadius: 12,
    width: '100%', borderWidth: 1, borderColor: '#5533aa', marginBottom: 20,
  },
  startBtn: { backgroundColor: '#5533aa', paddingVertical: 14, paddingHorizontal: 40, borderRadius: 24 },
  startBtnText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start',
    paddingHorizontal: 20, paddingVertical: 12,
    borderBottomWidth: 1, borderBottomColor: '#2a1a4e',
  },
  petName: { fontSize: 22, fontWeight: 'bold', color: '#fff' },
  petInfo: { fontSize: 12, color: '#888', marginTop: 2 },
  coins: { fontSize: 16, color: '#FFD700', fontWeight: 'bold' },
  resetBtn: { color: '#555', fontSize: 12, marginTop: 4 },
  petArea: { alignItems: 'center', paddingVertical: 12 },
  petWindow: {
    width: 200, height: 200, backgroundColor: '#0d0620',
    borderRadius: 100, borderWidth: 3, borderColor: '#5533aa',
    alignItems: 'center', justifyContent: 'center',
    elevation: 20,
  },
  starsRow: { position: 'absolute', top: 20, flexDirection: 'row', gap: 12 },
  star: { fontSize: 14 },
  petEmoji: { fontSize: 80 },
  moodEmoji: { fontSize: 24, position: 'absolute', bottom: 20, right: 30 },
  sleepBubble: { position: 'absolute', top: 10, fontSize: 18 },
  sickBubble: { position: 'absolute', top: 10, fontSize: 14, color: '#aaffaa' },
  speechBubble: {
    backgroundColor: '#2a1a4e', borderRadius: 16,
    paddingHorizontal: 20, paddingVertical: 8, marginTop: 12, maxWidth: 280,
  },
  speechText: { color: '#ddd', fontSize: 13, textAlign: 'center' },
  statsArea: { paddingVertical: 8, borderTopWidth: 1, borderTopColor: '#2a1a4e', marginTop: 4 },
  actionsArea: {
    flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap',
    paddingHorizontal: 12, paddingVertical: 12,
    borderTopWidth: 1, borderTopColor: '#2a1a4e',
  },
  deadBanner: { backgroundColor: '#4a0000', padding: 16, alignItems: 'center' },
  deadText: { color: '#ff6666', fontSize: 14 },
});
