import { ref, computed, onMounted, onUnmounted } from 'vue'

export function useGame() {
  const temperature = ref(80)
  const heat = ref(50)
  const wood = ref(10)
  const food = ref(5)
  const hide = ref(0)
  const tools = ref(0)
  const medicine = ref(0)
  const cloth = ref(0)
  const isDay = ref(true)
  const dayCount = ref(1)
  const isBlizzard = ref(false)
  const gameOver = ref(false)
  const gameOverReason = ref('')
  const actionLog = ref([])
  const traderPresent = ref(false)
  const traderGoods = ref([])
  const traderLeaveDay = ref(0)

  const DAY_DURATION = 30000
  const NIGHT_DURATION = 20000
  const HEAT_CONSUMPTION_RATE = 2
  const BLIZZARD_CHANCE = 0.15
  const TRADER_VISIT_INTERVAL = 3
  const TRADER_STAY_DAYS = 2

  const TRADER_OFFERS = [
    { id: 'medicine_wood_1', name: '药品', icon: '💊', give: { medicine: 1 }, need: { wood: 8 }, desc: '治疗伤病' },
    { id: 'medicine_wood_2', name: '药品', icon: '💊', give: { medicine: 2 }, need: { wood: 15 }, desc: '治疗伤病' },
    { id: 'medicine_hide_1', name: '药品', icon: '💊', give: { medicine: 1 }, need: { hide: 4 }, desc: '治疗伤病' },
    { id: 'medicine_hide_2', name: '药品', icon: '💊', give: { medicine: 3 }, need: { hide: 10 }, desc: '治疗伤病' },
    { id: 'medicine_tools_1', name: '药品', icon: '💊', give: { medicine: 2 }, need: { tools: 1 }, desc: '治疗伤病' },
    { id: 'medicine_tools_2', name: '药品', icon: '💊', give: { medicine: 5 }, need: { tools: 2 }, desc: '治疗伤病' },
    { id: 'medicine_mix_1', name: '药品', icon: '💊', give: { medicine: 1 }, need: { wood: 4, hide: 2 }, desc: '治疗伤病' },
    { id: 'medicine_mix_2', name: '药品', icon: '💊', give: { medicine: 2 }, need: { wood: 6, tools: 1 }, desc: '治疗伤病' },
    { id: 'cloth_wood_1', name: '保暖布料', icon: '🧶', give: { cloth: 1 }, need: { wood: 6 }, desc: '抵御严寒' },
    { id: 'cloth_wood_2', name: '保暖布料', icon: '🧶', give: { cloth: 2 }, need: { wood: 11 }, desc: '抵御严寒' },
    { id: 'cloth_hide_1', name: '保暖布料', icon: '🧶', give: { cloth: 1 }, need: { hide: 3 }, desc: '抵御严寒' },
    { id: 'cloth_hide_2', name: '保暖布料', icon: '🧶', give: { cloth: 3 }, need: { hide: 8 }, desc: '抵御严寒' },
    { id: 'cloth_tools_1', name: '保暖布料', icon: '🧶', give: { cloth: 1 }, need: { tools: 1 }, desc: '抵御严寒' },
    { id: 'cloth_tools_2', name: '保暖布料', icon: '🧶', give: { cloth: 2 }, need: { tools: 1, hide: 2 }, desc: '抵御严寒' },
    { id: 'cloth_mix_1', name: '保暖布料', icon: '🧶', give: { cloth: 1 }, need: { wood: 3, hide: 1 }, desc: '抵御严寒' },
    { id: 'cloth_mix_2', name: '保暖布料', icon: '🧶', give: { cloth: 2 }, need: { wood: 5, tools: 1 }, desc: '抵御严寒' },
    { id: 'bundle_1', name: '紧急补给包', icon: '🎁', give: { medicine: 1, cloth: 1 }, need: { wood: 10, hide: 3 }, desc: '药品+布料 各1份' },
    { id: 'bundle_2', name: '豪华补给包', icon: '🎁', give: { medicine: 2, cloth: 2 }, need: { tools: 2, hide: 5 }, desc: '药品+布料 各2份' }
  ]

  let dayNightTimer = null
  let nightConsumptionTimer = null
  let autoSaveTimer = null

  const isNight = computed(() => !isDay.value)
  const isDanger = computed(() => temperature.value < 30)
  const canMakeFire = computed(() => wood.value >= 3)
  const canHunt = computed(() => tools.value > 0)
  const huntSuccessRate = computed(() => 0.3 + tools.value * 0.15)

  function addLog(message, type = 'info') {
    const timestamp = new Date().toLocaleTimeString()
    actionLog.value.unshift({ message, type, timestamp })
    if (actionLog.value.length > 20) {
      actionLog.value.pop()
    }
  }

  function checkGameOver() {
    if (temperature.value <= 20) {
      gameOver.value = true
      gameOverReason.value = '体温过低，你在严寒中失去了意识...'
      stopTimers()
      addLog('游戏结束：体温过低！', 'danger')
    }
    if (temperature.value >= 100) {
      temperature.value = 100
    }
  }

  function consumeHeat() {
    if (gameOver.value) return
    
    const multiplier = isBlizzard.value ? 2 : 1
    const consumption = HEAT_CONSUMPTION_RATE * multiplier
    
    if (heat.value >= consumption) {
      heat.value -= consumption
      if (temperature.value < 80) {
        temperature.value = Math.min(80, temperature.value + 1)
      }
    } else {
      heat.value = 0
      temperature.value = Math.max(0, temperature.value - consumption)
      addLog('热量不足！体温正在下降...', 'warning')
    }
    
    checkGameOver()
  }

  function startNightCycle() {
    addLog(`夜幕降临，第 ${dayCount.value} 天结束`, 'info')
    nightConsumptionTimer = setInterval(() => {
      consumeHeat()
    }, 1000)
    
    if (Math.random() < BLIZZARD_CHANCE) {
      triggerBlizzard()
    }
  }

  function startDayCycle() {
    dayCount.value++
    addLog(`天亮了，第 ${dayCount.value} 天开始`, 'success')
    isBlizzard.value = false
    if (nightConsumptionTimer) {
      clearInterval(nightConsumptionTimer)
      nightConsumptionTimer = null
    }
    checkTraderVisit()
  }

  function toggleDayNight() {
    isDay.value = !isDay.value
    if (isDay.value) {
      startDayCycle()
    } else {
      startNightCycle()
    }
  }

  function triggerBlizzard() {
    isBlizzard.value = true
    addLog('⚠️ 暴风雪来袭！所有消耗加倍！', 'danger')
  }

  function generateTraderGoods() {
    const shuffled = [...TRADER_OFFERS].sort(() => Math.random() - 0.5)
    return shuffled.slice(0, 4 + Math.floor(Math.random() * 3))
  }

  function triggerTraderVisit() {
    traderPresent.value = true
    traderGoods.value = generateTraderGoods()
    traderLeaveDay.value = dayCount.value + TRADER_STAY_DAYS
    addLog('🧑‍🌾 流动商人来访！他带来了稀缺的药品和保暖布料，这可是有钱也买不到的好东西！', 'success')
  }

  function checkTraderVisit() {
    if (!traderPresent.value && dayCount.value > 1 && dayCount.value % TRADER_VISIT_INTERVAL === 1) {
      triggerTraderVisit()
    }
    if (traderPresent.value && dayCount.value >= traderLeaveDay.value) {
      traderPresent.value = false
      traderGoods.value = []
      addLog('商人带着剩下的稀缺物资离开了营地。下次再来碰碰运气吧！', 'info')
    }
  }

  function canTrade(offer) {
    const resourceMap = { wood, food, hide, tools, medicine, cloth, heat }
    for (const [resource, amount] of Object.entries(offer.need)) {
      const res = resourceMap[resource]
      if (!res || res.value < amount) return false
    }
    return true
  }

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

  function executeTrade(offerId) {
    const offer = traderGoods.value.find(o => o.id === offerId)
    if (!offer) {
      addLog('交易不存在！', 'warning')
      return false
    }

    const resourceMap = { wood, food, hide, tools, medicine, cloth, heat }
    for (const [resource, amount] of Object.entries(offer.need)) {
      const res = resourceMap[resource]
      if (!res || res.value < amount) {
        addLog(`资源不足：缺少 ${RESOURCE_NAMES[resource] || resource}`, 'warning')
        return false
      }
    }

    for (const [resource, amount] of Object.entries(offer.need)) {
      const res = resourceMap[resource]
      res.value -= amount
    }

    for (const [resource, amount] of Object.entries(offer.give)) {
      const res = resourceMap[resource]
      if (res) {
        if (resource === 'heat' || resource === 'temperature') {
          res.value = Math.min(100, res.value + amount)
        } else {
          res.value += amount
        }
      }
    }

    const needStr = Object.entries(offer.need)
      .map(([k, v]) => `${v} ${RESOURCE_NAMES[k] || k}`)
      .join(' + ')
    const giveStr = Object.entries(offer.give)
      .map(([k, v]) => `${v} ${RESOURCE_NAMES[k] || k}`)
      .join(' + ')
    addLog(`✨ 交易成功：用 ${needStr} 换取稀缺物资 ${giveStr}`, 'success')

    traderGoods.value = traderGoods.value.filter(o => o.id !== offerId)
    return true
  }

  function chopWood() {
    if (gameOver.value || isNight.value) return
    
    const multiplier = isBlizzard.value ? 2 : 1
    const tempCost = 5 * multiplier
    
    temperature.value = Math.max(0, temperature.value - tempCost)
    const woodGained = Math.floor(Math.random() * 3) + 2
    wood.value += woodGained
    
    addLog(`砍柴：获得 ${woodGained} 木头，消耗 ${tempCost} 体温`, 'action')
    
    if (Math.random() < BLIZZARD_CHANCE * 0.5) {
      triggerBlizzard()
    }
    
    checkGameOver()
  }

  function hunt() {
    if (gameOver.value || isNight.value) return
    
    const multiplier = isBlizzard.value ? 2 : 1
    const tempCost = 8 * multiplier
    
    temperature.value = Math.max(0, temperature.value - tempCost)
    
    if (Math.random() < huntSuccessRate.value) {
      const foodGained = Math.floor(Math.random() * 3) + 2
      const hideGained = Math.floor(Math.random() * 2) + 1
      food.value += foodGained
      hide.value += hideGained
      addLog(`狩猎成功：获得 ${foodGained} 食物，${hideGained} 兽皮，消耗 ${tempCost} 体温`, 'success')
    } else {
      addLog(`狩猎失败：消耗 ${tempCost} 体温，空手而归`, 'warning')
    }
    
    if (Math.random() < BLIZZARD_CHANCE * 0.5) {
      triggerBlizzard()
    }
    
    checkGameOver()
  }

  function makeTools() {
    if (gameOver.value || isNight.value) return
    if (wood.value < 2 || hide.value < 1) {
      addLog('材料不足：需要 2 木头和 1 兽皮', 'warning')
      return
    }
    
    const multiplier = isBlizzard.value ? 2 : 1
    const tempCost = 6 * multiplier
    
    wood.value -= 2
    hide.value -= 1
    tools.value += 1
    temperature.value = Math.max(0, temperature.value - tempCost)
    
    addLog(`制作工具：获得 1 工具，消耗 ${tempCost} 体温`, 'success')
    checkGameOver()
  }

  function makeFire() {
    if (gameOver.value || !canMakeFire.value) {
      addLog('木头不足：生火需要 3 木头', 'warning')
      return
    }
    
    wood.value -= 3
    const heatGained = Math.floor(Math.random() * 20) + 25
    heat.value = Math.min(100, heat.value + heatGained)
    temperature.value = Math.min(100, temperature.value + 10)
    
    addLog(`生火：获得 ${heatGained} 热量，体温上升 10`, 'success')
  }

  function eatFood() {
    if (gameOver.value || food.value < 1) {
      addLog('没有食物了！', 'warning')
      return
    }
    
    food.value -= 1
    const tempGained = Math.floor(Math.random() * 10) + 5
    temperature.value = Math.min(100, temperature.value + tempGained)
    
    addLog(`进食：体温恢复 ${tempGained}`, 'success')
  }

  function startTimers() {
    dayNightTimer = setInterval(() => {
      toggleDayNight()
    }, isDay.value ? DAY_DURATION : NIGHT_DURATION)
    
    autoSaveTimer = setInterval(() => {
      saveGame('auto')
    }, 10000)
  }

  function stopTimers() {
    if (dayNightTimer) {
      clearInterval(dayNightTimer)
      dayNightTimer = null
    }
    if (nightConsumptionTimer) {
      clearInterval(nightConsumptionTimer)
      nightConsumptionTimer = null
    }
    if (autoSaveTimer) {
      clearInterval(autoSaveTimer)
      autoSaveTimer = null
    }
  }

  function saveGame(slot = 'manual') {
    const gameState = {
      temperature: temperature.value,
      heat: heat.value,
      wood: wood.value,
      food: food.value,
      hide: hide.value,
      tools: tools.value,
      medicine: medicine.value,
      cloth: cloth.value,
      isDay: isDay.value,
      dayCount: dayCount.value,
      isBlizzard: isBlizzard.value,
      traderPresent: traderPresent.value,
      traderGoods: traderGoods.value,
      traderLeaveDay: traderLeaveDay.value,
      savedAt: Date.now()
    }
    localStorage.setItem(`snowSurvival_${slot}`, JSON.stringify(gameState))
    addLog(`游戏已保存到存档位：${slot === 'auto' ? '自动存档' : slot}`, 'info')
  }

  function loadGame(slot = 'auto') {
    const saved = localStorage.getItem(`snowSurvival_${slot}`)
    if (!saved) {
      addLog('没有找到存档', 'warning')
      return false
    }
    
    try {
      const gameState = JSON.parse(saved)
      temperature.value = gameState.temperature
      heat.value = gameState.heat
      wood.value = gameState.wood
      food.value = gameState.food
      hide.value = gameState.hide
      tools.value = gameState.tools
      medicine.value = gameState.medicine || 0
      cloth.value = gameState.cloth || 0
      isDay.value = gameState.isDay
      dayCount.value = gameState.dayCount
      isBlizzard.value = gameState.isBlizzard
      traderPresent.value = gameState.traderPresent || false
      traderGoods.value = gameState.traderGoods || []
      traderLeaveDay.value = gameState.traderLeaveDay || 0
      gameOver.value = false
      gameOverReason.value = ''
      actionLog.value = []
      
      stopTimers()
      startTimers()
      
      if (!isDay.value) {
        startNightCycle()
      }
      
      addLog(`成功加载存档：${slot === 'auto' ? '自动存档' : slot}`, 'success')
      return true
    } catch (e) {
      addLog('存档损坏，无法加载', 'danger')
      return false
    }
  }

  function getSaveSlots() {
    const slots = []
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (key.startsWith('snowSurvival_')) {
        const slotName = key.replace('snowSurvival_', '')
        try {
          const data = JSON.parse(localStorage.getItem(key))
          slots.push({
            name: slotName,
            dayCount: data.dayCount,
            savedAt: data.savedAt
          })
        } catch (e) {}
      }
    }
    return slots
  }

  function deleteSave(slot) {
    localStorage.removeItem(`snowSurvival_${slot}`)
    addLog(`已删除存档：${slot}`, 'info')
  }

  function restartGame() {
    temperature.value = 80
    heat.value = 50
    wood.value = 10
    food.value = 5
    hide.value = 0
    tools.value = 0
    medicine.value = 0
    cloth.value = 0
    isDay.value = true
    dayCount.value = 1
    isBlizzard.value = false
    traderPresent.value = false
    traderGoods.value = []
    traderLeaveDay.value = 0
    gameOver.value = false
    gameOverReason.value = ''
    actionLog.value = []
    
    stopTimers()
    startTimers()
    
    addLog('新游戏开始！祝你好运！', 'success')
  }

  onMounted(() => {
    startTimers()
    addLog('欢迎来到雪地生存！白天收集资源，夜晚保持温暖。', 'info')
  })

  onUnmounted(() => {
    stopTimers()
  })

  return {
    temperature,
    heat,
    wood,
    food,
    hide,
    tools,
    medicine,
    cloth,
    isDay,
    isNight,
    dayCount,
    isBlizzard,
    gameOver,
    gameOverReason,
    actionLog,
    isDanger,
    canMakeFire,
    canHunt,
    huntSuccessRate,
    traderPresent,
    traderGoods,
    traderLeaveDay,
    canTrade,
    executeTrade,
    chopWood,
    hunt,
    makeTools,
    makeFire,
    eatFood,
    saveGame,
    loadGame,
    getSaveSlots,
    deleteSave,
    restartGame
  }
}
