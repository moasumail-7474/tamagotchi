// 다마고치 게임 로직

export const STAGES = {
  EGG: 'egg',
  BABY: 'baby',
  CHILD: 'child',
  TEEN: 'teen',
  ADULT: 'adult',
  OLD: 'old',
  DEAD: 'dead',
};

export const STAGE_AGES = {
  [STAGES.EGG]: 0,
  [STAGES.BABY]: 1,
  [STAGES.CHILD]: 5,
  [STAGES.TEEN]: 15,
  [STAGES.ADULT]: 30,
  [STAGES.OLD]: 60,
};

export const PET_EMOJI = {
  [STAGES.EGG]: ['🥚'],
  [STAGES.BABY]: ['🐣', '🐥'],
  [STAGES.CHILD]: ['🐤', '🐧'],
  [STAGES.TEEN]: ['🐦', '🦜'],
  [STAGES.ADULT]: ['🦅', '🦚'],
  [STAGES.OLD]: ['🦉'],
  [STAGES.DEAD]: ['💀'],
};

export const MOOD_EMOJI = {
  happy: '😊',
  neutral: '😐',
  sad: '😢',
  sick: '🤒',
  sleeping: '😴',
  hungry: '😋',
  dead: '💀',
};

export const INITIAL_STATE = {
  name: '콩이',
  stage: STAGES.EGG,
  age: 0,           // 시간(분) 단위
  hunger: 80,       // 0-100 (100=배부름)
  happiness: 80,    // 0-100
  energy: 80,       // 0-100
  health: 100,      // 0-100
  weight: 5,        // kg
  isSleeping: false,
  isSick: false,
  lastUpdate: Date.now(),
  coins: 0,
  totalCareActions: 0,
};

export function getStageFromAge(age) {
  if (age < STAGE_AGES[STAGES.BABY]) return STAGES.EGG;
  if (age < STAGE_AGES[STAGES.CHILD]) return STAGES.BABY;
  if (age < STAGE_AGES[STAGES.TEEN]) return STAGES.CHILD;
  if (age < STAGE_AGES[STAGES.ADULT]) return STAGES.TEEN;
  if (age < STAGE_AGES[STAGES.OLD]) return STAGES.ADULT;
  return STAGES.OLD;
}

export function getPetEmoji(stage, frame = 0) {
  const emojis = PET_EMOJI[stage] || ['❓'];
  return emojis[frame % emojis.length];
}

export function getMood(state) {
  if (state.stage === STAGES.DEAD) return 'dead';
  if (state.isSleeping) return 'sleeping';
  if (state.isSick) return 'sick';
  if (state.hunger < 20) return 'hungry';
  if (state.happiness < 30) return 'sad';
  if (state.happiness > 70 && state.hunger > 60) return 'happy';
  return 'neutral';
}

// 시간 경과에 따른 스탯 변화 (1분마다 호출)
export function tickUpdate(state) {
  if (state.stage === STAGES.DEAD) return state;

  const now = Date.now();
  const elapsed = (now - state.lastUpdate) / 1000 / 60; // 분 단위
  if (elapsed < 0.1) return state; // 너무 짧으면 스킵

  let newState = { ...state, lastUpdate: now };

  // 나이 증가
  newState.age = state.age + elapsed;
  newState.stage = getStageFromAge(newState.age);

  if (newState.isSleeping) {
    // 잠자는 중: 에너지 회복, 허기 천천히 감소
    newState.energy = Math.min(100, state.energy + elapsed * 5);
    newState.hunger = Math.max(0, state.hunger - elapsed * 0.5);
    // 에너지가 다 차면 깨어남
    if (newState.energy >= 100) {
      newState.isSleeping = false;
    }
  } else {
    // 깨어있는 중
    const rate = newState.stage === STAGES.EGG ? 0.3 : 1;
    newState.hunger = Math.max(0, state.hunger - elapsed * 1.5 * rate);
    newState.happiness = Math.max(0, state.happiness - elapsed * 1.0 * rate);
    newState.energy = Math.max(0, state.energy - elapsed * 0.8 * rate);
  }

  // 건강 계산
  if (newState.hunger < 20 || newState.energy < 10) {
    newState.health = Math.max(0, state.health - elapsed * 2);
    if (!newState.isSick && newState.health < 50) {
      newState.isSick = true;
    }
  } else if (!newState.isSick) {
    newState.health = Math.min(100, state.health + elapsed * 0.5);
  }

  // 사망 조건
  if (newState.health <= 0) {
    newState.stage = STAGES.DEAD;
  }

  return newState;
}

// 먹이주기
export function feedPet(state) {
  if (state.isSleeping || state.stage === STAGES.DEAD) return state;
  return {
    ...state,
    hunger: Math.min(100, state.hunger + 25),
    weight: state.weight + 0.1,
    happiness: Math.min(100, state.happiness + 5),
    totalCareActions: state.totalCareActions + 1,
    coins: state.coins + 1,
  };
}

// 놀아주기
export function playWithPet(state) {
  if (state.isSleeping || state.stage === STAGES.DEAD) return state;
  if (state.energy < 15) return state; // 에너지 부족
  return {
    ...state,
    happiness: Math.min(100, state.happiness + 20),
    energy: Math.max(0, state.energy - 15),
    hunger: Math.max(0, state.hunger - 5),
    weight: Math.max(1, state.weight - 0.05),
    totalCareActions: state.totalCareActions + 1,
    coins: state.coins + 2,
  };
}

// 재우기
export function putToSleep(state) {
  if (state.stage === STAGES.DEAD) return state;
  return {
    ...state,
    isSleeping: !state.isSleeping,
  };
}

// 치료
export function healPet(state) {
  if (!state.isSick || state.stage === STAGES.DEAD) return state;
  return {
    ...state,
    isSick: false,
    health: Math.min(100, state.health + 30),
    totalCareActions: state.totalCareActions + 1,
    coins: state.coins + 3,
  };
}

// 목욕
export function cleanPet(state) {
  if (state.isSleeping || state.stage === STAGES.DEAD) return state;
  return {
    ...state,
    happiness: Math.min(100, state.happiness + 10),
    health: Math.min(100, state.health + 5),
    totalCareActions: state.totalCareActions + 1,
    coins: state.coins + 1,
  };
}
