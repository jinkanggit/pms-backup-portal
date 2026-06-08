<template>
	<el-main class="voice-assistant">
		<!-- 录音控制区 -->
		<div class="recorder-section">
			<div class="recorder-main">
				<!-- 声波动画 -->
				<canvas ref="waveCanvas" class="wave-canvas" :class="{ active: isRecording }"></canvas>

				<!-- 麦克风按钮 -->
				<div class="mic-button-wrap">
					<button
						class="mic-button"
						:class="{ recording: isRecording, processing: isProcessing }"
						:disabled="isProcessing"
						@click="toggleRecording"
					>
						<el-icon :size="32" v-if="!isRecording && !isProcessing"><el-icon-microphone /></el-icon>
						<el-icon :size="32" v-else-if="isProcessing"><el-icon-loading /></el-icon>
						<div class="stop-icon" v-else></div>
					</button>
					<p class="mic-status">
						{{ isRecording ? '录音中，点击停止' : isProcessing ? 'AI识别中...' : '点击开始录音' }}
					</p>
				</div>

				<!-- 录音时长 -->
				<div class="recording-info" v-if="isRecording">
					<span class="recording-dot"></span>
					<span>{{ formatDuration(recordingDuration) }}</span>
					<span class="max-duration">/ {{ formatDuration(maxRecordingTime) }}</span>
				</div>
				<!-- 录音进度条 -->
				<div class="recording-progress" v-if="isRecording">
					<div class="recording-progress-bar" :style="{ width: (recordingDuration / maxRecordingTime * 100) + '%' }" :class="{ warning: recordingDuration > maxRecordingTime - 30 }"></div>
				</div>

				<!-- 浏览器不支持提示 -->
				<div class="not-supported" v-if="!speechSupported && !mediaSupported">
					<el-alert title="当前浏览器不支持语音识别功能" description="请使用 Chrome 或 Edge 浏览器，并确保通过 HTTPS 或 localhost 访问" type="warning" :closable="false" show-icon />
				</div>

				<!-- TTS开关 -->
				<div class="tts-control">
					<el-switch v-model="ttsEnabled" size="small" active-text="语音播报" @change="onTtsChange" />
				</div>
			</div>
		</div>

		<!-- 实时文本区 -->
		<div class="text-section" v-if="interimText || finalText">
			<el-card shadow="never">
				<template #header>
					<div class="section-header">
						<span>识别结果</span>
						<el-button type="primary" size="small" link @click="clearText">清空</el-button>
					</div>
				</template>
				<div class="text-display">
					<span class="final-text">{{ finalText }}</span>
					<span class="interim-text" v-if="interimText">{{ interimText }}</span>
					<span class="cursor-blink" v-if="isRecording">|</span>
				</div>
				<div class="text-edit" v-if="!isRecording && finalText && !parsedResult">
					<el-input v-model="editedText" type="textarea" :rows="2" placeholder="可编辑修正识别文本" />
					<el-button type="primary" style="margin-top: 10px;" :loading="isParsing" @click="parseText">
						AI 智能解析
					</el-button>
				</div>
			</el-card>
		</div>

		<!-- 结果卡片区 -->
		<div class="result-section" v-if="parsedResult">
			<el-card shadow="never">
				<template #header>
					<div class="section-header">
						<span>AI 解析结果</span>
						<div class="section-header-actions">
							<el-button size="small" link @click="speakResult">朗读</el-button>
							<el-button size="small" link @click="resetAll">重新录音</el-button>
						</div>
					</div>
				</template>
				<el-form :model="eventForm" label-width="80px" size="default">
					<el-row :gutter="20">
						<el-col :span="12">
							<el-form-item label="标题">
								<el-input v-model="eventForm.title" placeholder="事件标题" />
							</el-form-item>
						</el-col>
						<el-col :span="12">
							<el-form-item label="分类">
								<el-select v-model="eventForm.category" placeholder="选择分类" style="width: 100%;">
									<el-option label="工作" value="WORK" />
									<el-option label="个人" value="PERSONAL" />
									<el-option label="健康" value="HEALTH" />
									<el-option label="学习" value="STUDY" />
									<el-option label="财务" value="FINANCE" />
									<el-option label="购物" value="SHOPPING" />
									<el-option label="旅行" value="TRAVEL" />
									<el-option label="家庭" value="FAMILY" />
									<el-option label="社交" value="SOCIAL" />
									<el-option label="其他" value="OTHER" />
								</el-select>
							</el-form-item>
						</el-col>
					</el-row>
					<el-form-item label="内容">
						<el-input v-model="eventForm.content" type="textarea" :rows="2" placeholder="事件内容" />
					</el-form-item>
					<el-row :gutter="20">
						<el-col :span="8">
							<el-form-item label="开始时间">
								<el-date-picker v-model="eventForm.startTime" type="datetime" placeholder="选择时间" style="width: 100%;" value-format="YYYY-MM-DDTHH:mm:ss" />
							</el-form-item>
						</el-col>
						<el-col :span="8">
							<el-form-item label="结束时间">
								<el-date-picker v-model="eventForm.endTime" type="datetime" placeholder="选择时间" style="width: 100%;" value-format="YYYY-MM-DDTHH:mm:ss" />
							</el-form-item>
						</el-col>
						<el-col :span="8">
							<el-form-item label="优先级">
								<el-select v-model="eventForm.priority" placeholder="优先级" style="width: 100%;">
									<el-option label="紧急" value="URGENT" />
									<el-option label="高" value="HIGH" />
									<el-option label="中" value="MEDIUM" />
									<el-option label="低" value="LOW" />
								</el-select>
							</el-form-item>
						</el-col>
					</el-row>
					<el-row :gutter="20">
						<el-col :span="8">
							<el-form-item label="地点">
								<el-input v-model="eventForm.location" placeholder="地点" />
							</el-form-item>
						</el-col>
						<el-col :span="8">
							<el-form-item label="提醒">
								<el-switch v-model="eventForm.hasReminder" />
							</el-form-item>
						</el-col>
						<el-col :span="8" v-if="eventForm.hasReminder">
							<el-form-item label="提前(分)">
								<el-input-number v-model="eventForm.reminderMinutesBefore" :min="1" :max="1440" />
							</el-form-item>
						</el-col>
					</el-row>
					<el-form-item>
						<el-button type="primary" :loading="isCreating" @click="createEvent">确认并创建事务</el-button>
						<el-button @click="reParse">重新识别</el-button>
						<el-button type="danger" link @click="discardResult">丢弃</el-button>
					</el-form-item>
				</el-form>
			</el-card>
		</div>

		<!-- 历史记录区 -->
		<div class="history-section" v-if="historyList.length > 0">
			<el-card shadow="never">
				<template #header>
					<div class="section-header">
						<span>本次会话记录</span>
						<el-button type="danger" size="small" link @click="historyList = []">清空</el-button>
					</div>
				</template>
				<el-timeline>
					<el-timeline-item v-for="(item, index) in historyList" :key="index" :timestamp="item.time" placement="top">
						<el-tag :type="item.status === 'confirmed' ? 'success' : item.status === 'discarded' ? 'info' : 'warning'" size="small">
							{{ item.status === 'confirmed' ? '已创建' : item.status === 'discarded' ? '已丢弃' : '待确认' }}
						</el-tag>
						{{ item.title }}
					</el-timeline-item>
				</el-timeline>
			</el-card>
		</div>
	</el-main>
</template>

<script>
import { ref, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { parseVoiceText, transcribeAudio, checkVoiceStatus } from '@/api/voice'
import { createEvent as createEventApi } from '@/api/event'
import { ElMessage } from 'element-plus'

export default {
	name: 'AiVoice',
	setup() {
		// 状态
		const isRecording = ref(false)
		const isProcessing = ref(false)
		const isParsing = ref(false)
		const isCreating = ref(false)
		const interimText = ref('')
		const finalText = ref('')
		const editedText = ref('')
		const parsedResult = ref(null)
		const recordingDuration = ref(0)
		const historyList = ref([])
		const maxRecordingTime = 300 // 5分钟
		const ttsEnabled = ref(localStorage.getItem('voiceTtsEnabled') !== 'false')

		// 能力检测
		const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
		const speechSupported = ref(!!SpeechRecognition)
		const mediaSupported = ref(!!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia))

		// Web Speech API 开关：默认关闭，从系统配置读取
		// 需要Google服务器支持，国内网络通常不可用
		let useWebSpeechApi = localStorage.getItem('voiceUseWebSpeechApi') === 'true'

		// 录音相关
		let recognition = null
		let mediaRecorder = null
		let audioChunks = []
		let audioStream = null
		let audioContext = null
		let analyser = null
		let animationId = null
		let durationTimer = null
		let idleAnimationId = null

		// Canvas
		const waveCanvas = ref(null)

		// 事件表单
		const eventForm = ref({
			title: '',
			content: '',
			startTime: null,
			endTime: null,
			category: 'OTHER',
			priority: 'MEDIUM',
			hasReminder: false,
			reminderMinutesBefore: 15,
			location: ''
		})

		// 初始化 Web Speech API
		const initSpeechRecognition = () => {
			if (!SpeechRecognition) return
			recognition = new SpeechRecognition()
			recognition.continuous = true
			recognition.interimResults = true
			recognition.lang = 'zh-CN'
			recognition.maxAlternatives = 1

			recognition.onresult = (event) => {
				let interim = ''
				let final = ''
				for (let i = 0; i < event.results.length; i++) {
					const transcript = event.results[i][0].transcript
					if (event.results[i].isFinal) {
						final += transcript
					} else {
						interim += transcript
					}
				}
				finalText.value = final
				interimText.value = interim
			}

			recognition.onerror = (event) => {
				console.error('Speech recognition error:', event.error)
				if (event.error === 'not-allowed') {
					ElMessage.error('麦克风权限被拒绝，请在浏览器设置中允许')
					stopRecording()
				} else if (event.error === 'network') {
					// 网络错误（国内无法连接Google服务器），自动关闭Web Speech API
					console.warn('Web Speech API网络错误，自动切换到后端ASR')
					useWebSpeechApi = false
					localStorage.setItem('voiceUseWebSpeechApi', 'false')
					stopRecording()
					ElMessage.info('Web Speech API无法连接（需Google服务器），已自动切换到后端ASR模式')
					setTimeout(() => { startRecording() }, 500)
				} else if (event.error !== 'aborted') {
					ElMessage.warning('语音识别出错: ' + event.error)
					stopRecording()
				} else {
					stopRecording()
				}
			}

			recognition.onend = () => {
				if (isRecording.value) {
					// 自动重启（continuous模式下可能意外停止）
					try { recognition.start() } catch (e) { /* ignore */ }
				}
			}
		}

		// 初始化声波动画
		const initWaveAnimation = async () => {
			try {
				audioStream = await navigator.mediaDevices.getUserMedia({ audio: true })
				audioContext = new (window.AudioContext || window.webkitAudioContext)()
				analyser = audioContext.createAnalyser()
				analyser.fftSize = 256
				const source = audioContext.createMediaStreamSource(audioStream)
				source.connect(analyser)
				drawWave()
			} catch (e) {
				console.warn('无法获取音频流用于可视化:', e)
			}
		}

		// 绘制声波
		const drawWave = () => {
			const canvas = waveCanvas.value
			if (!canvas || !analyser) return

			const ctx = canvas.getContext('2d')
			const bufferLength = analyser.frequencyBinCount
			const dataArray = new Uint8Array(bufferLength)

			const draw = () => {
				animationId = requestAnimationFrame(draw)
				analyser.getByteFrequencyData(dataArray)

				const width = canvas.width
				const height = canvas.height
				ctx.clearRect(0, 0, width, height)

				// 录音状态 - 动态波形
				const barWidth = (width / bufferLength) * 2
				let x = 0
				for (let i = 0; i < bufferLength; i++) {
					const barHeight = (dataArray[i] / 255) * height * 0.8
					const gradient = ctx.createLinearGradient(0, height / 2 - barHeight / 2, 0, height / 2 + barHeight / 2)
					gradient.addColorStop(0, 'rgba(64, 158, 255, 0.8)')
					gradient.addColorStop(0.5, 'rgba(64, 158, 255, 1)')
					gradient.addColorStop(1, 'rgba(64, 158, 255, 0.8)')

					ctx.fillStyle = gradient
					ctx.fillRect(x, height / 2 - barHeight / 2, barWidth - 1, barHeight)
					x += barWidth
				}
			}
			draw()
		}

		// 开始录音
		const startRecording = async () => {
			isRecording.value = true
			isProcessing.value = false
			interimText.value = ''
			finalText.value = ''
			parsedResult.value = null
			recordingDuration.value = 0

			// 停止待机动画
			stopIdleAnimation()

			// 启动声波动画
			await initWaveAnimation()

			if (speechSupported.value && useWebSpeechApi) {
				// 模式A: Web Speech API（需Google服务器，国内默认关闭）
				initSpeechRecognition()
				recognition.start()
			} else if (mediaSupported.value) {
				// 模式B: MediaRecorder + 后端ASR
				try {
					// 复用initWaveAnimation已获取的stream，避免重复请求麦克风权限
					const stream = audioStream || await navigator.mediaDevices.getUserMedia({ audio: true })
					if (!audioStream) audioStream = stream
					mediaRecorder = new MediaRecorder(stream)
					audioChunks = []
					mediaRecorder.ondataavailable = (e) => {
						audioChunks.push(e.data)
					}
					mediaRecorder.onstop = () => {
						handleRecordingStop()
					}
					mediaRecorder.start()
				} catch (e) {
					ElMessage.error('无法访问麦克风: ' + e.message)
					isRecording.value = false
					return
				}
			}

			// 计时器
			durationTimer = setInterval(() => {
				recordingDuration.value++
				if (recordingDuration.value >= maxRecordingTime) {
					stopRecording()
					ElMessage.info('已达到最大录音时长(5分钟)')
				}
			}, 1000)
		}

		// 停止录音
		const stopRecording = () => {
			isRecording.value = false
			clearInterval(durationTimer)

			if (recognition) {
				try { recognition.stop() } catch (e) { /* ignore */ }
			}

			if (mediaRecorder && mediaRecorder.state === 'recording') {
				mediaRecorder.stop()
			}

			// 停止声波动画
			if (animationId) {
				cancelAnimationFrame(animationId)
			}
			if (audioStream) {
				audioStream.getTracks().forEach(track => track.stop())
				audioStream = null
			}
			if (audioContext) {
				audioContext.close()
				audioContext = null
				analyser = null
			}

			// 重启待机动画
			startIdleAnimation()

			// Web Speech API 模式：录音结束后自动解析
			if (speechSupported.value && finalText.value) {
				editedText.value = finalText.value
				parseText()
			}
		}

		// MediaRecorder 降级：录音结束后转写
		const handleRecordingStop = async () => {
			if (audioChunks.length === 0) return
			isProcessing.value = true
			try {
				const audioBlob = new Blob(audioChunks, { type: 'audio/webm' })
				const formData = new FormData()
				formData.append('file', audioBlob, 'recording.webm')
				formData.append('provider', 'deepseek')
				const res = await transcribeAudio(formData)
				if (res && res.code === 200) {
					finalText.value = res.data
					editedText.value = res.data
					parseText()
				} else {
					ElMessage.error('音频转写失败')
				}
			} catch (e) {
				ElMessage.error('音频转写失败: ' + e.message)
			} finally {
				isProcessing.value = false
			}
		}

		// 切换录音
		const toggleRecording = () => {
			if (isRecording.value) {
				stopRecording()
			} else {
				startRecording()
			}
		}

		// AI 解析文本
		const parseText = async () => {
			const text = editedText.value || finalText.value
			if (!text || !text.trim()) {
				ElMessage.warning('请先录入语音内容')
				return
			}
			isParsing.value = true
			try {
				const res = await parseVoiceText(text, 'deepseek')
				if (res && res.code === 200 && res.data) {
					parsedResult.value = res.data
					eventForm.value = {
						title: res.data.title || '',
						content: res.data.content || '',
						startTime: res.data.startTime,
						endTime: res.data.endTime,
						category: res.data.category || 'OTHER',
						priority: res.data.priority || 'MEDIUM',
						hasReminder: res.data.hasReminder || false,
						reminderMinutesBefore: res.data.reminderMinutesBefore || 15,
						location: res.data.location || ''
					}
					// TTS朗读解析结果
					speak('已识别事务：' + (res.data.title || '未命名'))
				} else {
					ElMessage.error('AI解析失败')
				}
			} catch (e) {
				ElMessage.error('AI解析失败: ' + e.message)
			} finally {
				isParsing.value = false
			}
		}

		// 创建事务
		const createEvent = async () => {
			if (!eventForm.value.title) {
				ElMessage.warning('请填写标题')
				return
			}
			isCreating.value = true
			try {
				const payload = {
					eventTitle: eventForm.value.title,
					eventNotes: eventForm.value.content,
					category: eventForm.value.category,
					priority: eventForm.value.priority,
					startTime: eventForm.value.startTime,
					endTime: eventForm.value.endTime,
					location: eventForm.value.location,
					reminderType: eventForm.value.hasReminder ? 'EMAIL' : 'NONE',
					reminderMinutesBefore: eventForm.value.hasReminder ? eventForm.value.reminderMinutesBefore : 0,
					status: 'PENDING'
				}
				const res = await createEventApi(payload)
				if (res && res.code === 200) {
					ElMessage.success('事务创建成功！')
					speak('事务已创建')
					historyList.value.unshift({
						title: eventForm.value.title,
						time: new Date().toLocaleTimeString(),
						status: 'confirmed'
					})
					resetAll()
				} else {
					ElMessage.error('创建事务失败')
				}
			} catch (e) {
				ElMessage.error('创建事务失败: ' + e.message)
			} finally {
				isCreating.value = false
			}
		}

		// 重新识别
		const reParse = () => {
			parsedResult.value = null
			editedText.value = finalText.value
		}

		// 丢弃结果
		const discardResult = () => {
			historyList.value.unshift({
				title: eventForm.value.title || '未命名',
				time: new Date().toLocaleTimeString(),
				status: 'discarded'
			})
			parsedResult.value = null
			finalText.value = ''
			interimText.value = ''
			editedText.value = ''
		}

		// 清空文本
		const clearText = () => {
			finalText.value = ''
			interimText.value = ''
			editedText.value = ''
			parsedResult.value = null
		}

		// 重置全部
		const resetAll = () => {
			parsedResult.value = null
			finalText.value = ''
			interimText.value = ''
			editedText.value = ''
		}

		// 格式化时长
		const formatDuration = (seconds) => {
			const m = Math.floor(seconds / 60)
			const s = seconds % 60
			return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
		}

		// TTS朗读
		const speak = (text) => {
			if (!ttsEnabled.value || !window.speechSynthesis) return
			window.speechSynthesis.cancel()
			const utterance = new SpeechSynthesisUtterance(text)
			utterance.lang = 'zh-CN'
			utterance.rate = 1.1
			window.speechSynthesis.speak(utterance)
		}

		// 朗读解析结果详情
		const speakResult = () => {
			const form = eventForm.value
			let text = '识别结果：'
			if (form.title) text += form.title + '。'
			if (form.startTime) text += '开始时间：' + form.startTime + '。'
			if (form.endTime) text += '结束时间：' + form.endTime + '。'
			if (form.location) text += '地点：' + form.location + '。'
			speak(text)
		}

		// TTS开关切换
		const onTtsChange = (val) => {
			localStorage.setItem('voiceTtsEnabled', val)
			if (!val) {
				window.speechSynthesis.cancel()
			}
		}

		// 待机声波动画
		const startIdleAnimation = () => {
			const canvas = waveCanvas.value
			if (!canvas) return
			const ctx = canvas.getContext('2d')
			const width = canvas.width
			const height = canvas.height

			const draw = () => {
				idleAnimationId = requestAnimationFrame(draw)
				ctx.clearRect(0, 0, width, height)

				const time = Date.now() / 1000
				ctx.beginPath()
				ctx.strokeStyle = 'rgba(64, 158, 255, 0.3)'
				ctx.lineWidth = 2

				for (let x = 0; x < width; x++) {
					const normalX = x / width
					const y = height / 2 + Math.sin(normalX * 4 * Math.PI + time * 1.5) * height * 0.06
					if (x === 0) {
						ctx.moveTo(x, y)
					} else {
						ctx.lineTo(x, y)
					}
				}
				ctx.stroke()
			}
			draw()
		}

		const stopIdleAnimation = () => {
			if (idleAnimationId) {
				cancelAnimationFrame(idleAnimationId)
				idleAnimationId = null
			}
		}

		// 初始化 Canvas
		onMounted(() => {
			nextTick(() => {
				const canvas = waveCanvas.value
				if (canvas) {
					canvas.width = canvas.offsetWidth * 2
					canvas.height = canvas.offsetHeight * 2
					startIdleAnimation()
				}
			})
			// 从后端加载语音配置
			checkVoiceStatus().then(res => {
				if (res && res.code === 200 && res.data) {
					// 如果后端配置了Web Speech API开关，优先使用
					if (res.data.webSpeechApi !== undefined) {
						useWebSpeechApi = res.data.webSpeechApi === true
						localStorage.setItem('voiceUseWebSpeechApi', String(useWebSpeechApi))
					}
				}
			}).catch(() => {
				// 后端不可用时使用localStorage缓存
			})
		})

		onBeforeUnmount(() => {
			if (isRecording.value) stopRecording()
			stopIdleAnimation()
			if (animationId) cancelAnimationFrame(animationId)
			if (audioStream) audioStream.getTracks().forEach(track => track.stop())
			if (audioContext) audioContext.close()
			if (window.speechSynthesis) window.speechSynthesis.cancel()
		})

		return {
			isRecording,
			isProcessing,
			isParsing,
			isCreating,
			interimText,
			finalText,
			editedText,
			parsedResult,
			recordingDuration,
			historyList,
			speechSupported,
			mediaSupported,
			waveCanvas,
			eventForm,
			maxRecordingTime,
			ttsEnabled,
			toggleRecording,
			parseText,
			createEvent,
			reParse,
			discardResult,
			clearText,
			resetAll,
			formatDuration,
			speakResult,
			onTtsChange
		}
	}
}
</script>

<style lang="scss" scoped>
.voice-assistant {
	max-width: 800px;
	margin: 0 auto;
	padding: 16px;
}

/* 录音控制区 */
.recorder-section {
	margin-bottom: 16px;
}

.recorder-main {
	display: flex;
	flex-direction: column;
	align-items: center;
	padding: 16px;
	background: #fff;
	border-radius: 8px;
	box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
	border: 1px solid #ebf0f5;
}

.wave-canvas {
	width: 100%;
	height: 50px;
	margin-bottom: 12px;
	border-radius: 6px;
	background: #fafbfc;
}

.mic-button-wrap {
	display: flex;
	flex-direction: column;
	align-items: center;
	gap: 8px;
}

.mic-button {
	width: 60px;
	height: 60px;
	border-radius: 50%;
	border: 2px solid #409eff;
	background: #fff;
	color: #409eff;
	cursor: pointer;
	display: flex;
	align-items: center;
	justify-content: center;
	transition: all 0.2s ease;
	box-shadow: 0 2px 8px rgba(64, 158, 255, 0.15);

	&:hover {
		background: #f0f7ff;
		transform: scale(1.05);
	}

	&.recording {
		background: #f56c6c;
		border-color: #f56c6c;
		color: #fff;
		animation: pulse 1.5s infinite;
		box-shadow: 0 2px 12px rgba(245, 108, 108, 0.3);
	}

	&.processing {
		background: #e6a23c;
		border-color: #e6a23c;
		color: #fff;
		cursor: wait;
	}

	&:disabled {
		cursor: not-allowed;
		opacity: 0.7;
	}
}

.stop-icon {
	width: 18px;
	height: 18px;
	background: #fff;
	border-radius: 3px;
}

.mic-status {
	font-size: 13px;
	color: #8c9096;
	margin: 0;
}

.recording-info {
	display: flex;
	align-items: center;
	gap: 6px;
	margin-top: 8px;
	font-size: 13px;
	color: #f56c6c;
	font-weight: 500;
}

.recording-dot {
	width: 6px;
	height: 6px;
	border-radius: 50%;
	background: #f56c6c;
	animation: blink 1s infinite;
}

.max-duration {
	color: #c0c4cc;
	font-weight: normal;
}

.recording-progress {
	width: 100%;
	height: 4px;
	background: #f0f2f5;
	border-radius: 2px;
	margin-top: 8px;
	overflow: hidden;
}

.recording-progress-bar {
	height: 100%;
	background: #409eff;
	border-radius: 2px;
	transition: width 1s linear;

	&.warning {
		background: #e6a23c;
	}
}

.tts-control {
	margin-top: 10px;
}

.section-header-actions {
	display: flex;
	align-items: center;
	gap: 4px;
}

.not-supported {
	width: 100%;
	margin-top: 12px;
}

@keyframes pulse {
	0% { box-shadow: 0 0 0 0 rgba(245, 108, 108, 0.3); }
	70% { box-shadow: 0 0 0 15px rgba(245, 108, 108, 0); }
	100% { box-shadow: 0 0 0 0 rgba(245, 108, 108, 0); }
}

@keyframes blink {
	0%, 100% { opacity: 1; }
	50% { opacity: 0.3; }
}

/* 文本区 */
.text-section {
	margin-bottom: 16px;
}

.section-header {
	display: flex;
	justify-content: space-between;
	align-items: center;
	font-weight: 500;
	font-size: 14px;
}

.text-display {
	font-size: 14px;
	line-height: 1.6;
	min-height: 36px;
	padding: 6px 0;
}

.final-text {
	color: #303133;
}

.interim-text {
	color: #909399;
	font-style: italic;
}

.cursor-blink {
	animation: blink 0.8s infinite;
	color: #409eff;
	font-weight: bold;
}

.text-edit {
	margin-top: 10px;
	border-top: 1px solid #f0f2f5;
	padding-top: 10px;
}

/* 结果卡片区 */
.result-section {
	margin-bottom: 16px;
}

/* 历史记录区 */
.history-section {
	margin-bottom: 16px;
}
</style>
