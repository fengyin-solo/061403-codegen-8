<template>
  <div v-if="traderPresent" class="trader-panel">
    <div class="trader-header">
      <h3 class="panel-title">🧑‍🌾 流动商人</h3>
      <span class="trader-timer">停留至第 {{ traderLeaveDay }} 天</span>
    </div>
    <div class="trader-intro">
      <span>"嘿！我这有稀缺的药品和保暖布料，可是冒着暴风雪从南方运来的！用你的木头、兽皮或工具来换吧！"</span>
    </div>
    <div v-if="traderGoods.length === 0" class="trader-empty">
      <span>稀缺的药品和布料已全部被换走了！</span>
    </div>
    <div v-else class="goods-grid">
      <div 
        v-for="offer in traderGoods" 
        :key="offer.id" 
        class="goods-item"
        :class="{ disabled: !canTradeItem(offer) }"
      >
        <div class="goods-icon">{{ offer.icon }}</div>
        <div class="goods-name">{{ offer.name }}</div>
        <div class="goods-desc">{{ offer.desc }}</div>
        <div class="goods-give">
          <span class="give-label">获得：</span>
          <span class="give-value">{{ formatGive(offer.give) }}</span>
        </div>
        <div class="goods-need">
          <span class="need-label">需要：</span>
          <span class="need-value">{{ formatNeed(offer.need) }}</span>
        </div>
        <button 
          class="trade-btn" 
          :disabled="!canTradeItem(offer)"
          @click="$emit('trade', offer.id)"
        >
          {{ canTradeItem(offer) ? '交易' : '资源不足' }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
defineProps({
  traderPresent: { type: Boolean, default: false },
  traderGoods: { type: Array, default: () => [] },
  traderLeaveDay: { type: Number, default: 0 },
  canTradeItem: { type: Function, required: true }
})

defineEmits(['trade'])

const RESOURCE_NAMES = {
  wood: '🪵木头',
  food: '🍖食物',
  hide: '🦊兽皮',
  tools: '🔪工具',
  medicine: '💊药品',
  cloth: '🧶布料',
  heat: '🔥热量',
  temperature: '🌡️体温'
}

function formatGive(give) {
  return Object.entries(give)
    .map(([k, v]) => `+${v} ${RESOURCE_NAMES[k] || k}`)
    .join(' ')
}

function formatNeed(need) {
  return Object.entries(need)
    .map(([k, v]) => `-${v} ${RESOURCE_NAMES[k] || k}`)
    .join(' ')
}
</script>

<style scoped>
.trader-panel {
  background: linear-gradient(135deg, rgba(139, 90, 43, 0.3), rgba(101, 67, 33, 0.2));
  border-radius: 15px;
  padding: 20px;
  backdrop-filter: blur(10px);
  border: 2px solid rgba(218, 165, 32, 0.4);
  box-shadow: 0 0 20px rgba(218, 165, 32, 0.2);
}

.trader-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.panel-title {
  color: #ffd700;
  font-size: 18px;
  margin: 0;
  text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.5);
}

.trader-timer {
  color: rgba(255, 215, 0, 0.8);
  font-size: 12px;
  background: rgba(0, 0, 0, 0.3);
  padding: 4px 10px;
  border-radius: 8px;
}

.trader-intro {
  background: rgba(0, 0, 0, 0.25);
  border-left: 3px solid rgba(218, 165, 32, 0.6);
  padding: 10px 12px;
  border-radius: 6px;
  margin-bottom: 15px;
  color: rgba(255, 255, 255, 0.85);
  font-size: 13px;
  font-style: italic;
}

.trader-empty {
  text-align: center;
  color: rgba(255, 255, 255, 0.6);
  padding: 20px;
  font-size: 14px;
}

.goods-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
  gap: 12px;
}

.goods-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 14px 10px;
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.12), rgba(255, 255, 255, 0.04));
  border: 2px solid rgba(255, 215, 0, 0.25);
  border-radius: 12px;
  color: white;
  transition: all 0.2s ease;
}

.goods-item:hover:not(.disabled) {
  transform: translateY(-3px);
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.2), rgba(255, 215, 0, 0.08));
  box-shadow: 0 5px 15px rgba(218, 165, 32, 0.3);
}

.goods-item.disabled {
  opacity: 0.55;
  filter: grayscale(0.4);
}

.goods-icon {
  font-size: 32px;
}

.goods-name {
  font-size: 14px;
  font-weight: bold;
  color: #ffe066;
}

.goods-desc {
  font-size: 11px;
  color: rgba(255, 255, 255, 0.6);
  text-align: center;
}

.goods-give,
.goods-need {
  font-size: 11px;
  text-align: center;
  width: 100%;
}

.give-label,
.need-label {
  color: rgba(255, 255, 255, 0.5);
}

.give-value {
  color: #66ff99;
  font-weight: bold;
}

.need-value {
  color: #ff9966;
  font-weight: bold;
}

.trade-btn {
  width: 100%;
  padding: 8px 12px;
  margin-top: 4px;
  background: linear-gradient(135deg, #d4a017, #b8860b);
  border: none;
  border-radius: 8px;
  color: #1a1a1a;
  font-size: 13px;
  font-weight: bold;
  cursor: pointer;
  transition: all 0.2s ease;
  font-family: inherit;
}

.trade-btn:hover:not(:disabled) {
  background: linear-gradient(135deg, #ffd700, #d4a017);
  transform: scale(1.03);
}

.trade-btn:active:not(:disabled) {
  transform: scale(0.98);
}

.trade-btn:disabled {
  background: rgba(255, 255, 255, 0.15);
  color: rgba(255, 255, 255, 0.4);
  cursor: not-allowed;
}
</style>
