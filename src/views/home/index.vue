<template>
	<div class="dashboard-container">
		<el-main v-if="pageLoading">
			<el-card shadow="never">
				<el-skeleton :rows="1"></el-skeleton>
			</el-card>
			<el-card shadow="never" style="margin-top: 15px;">
				<el-skeleton></el-skeleton>
			</el-card>
		</el-main>

		<div v-else class="dashboard-content">
			<panel-group />

			<div class="dashboard-toolbar">
				<el-button size="small" :loading="excelLoading" @click="exportExcel">
					<el-icon><Download /></el-icon> 导出Excel
				</el-button>
				<el-button size="small" :loading="pdfLoading" @click="exportPdf">
					<el-icon><Document /></el-icon> 导出PDF
				</el-button>
				<el-button size="small" @click="showSettingsDrawer = true">
					<el-icon><Setting /></el-icon> 看板设置
				</el-button>
			</div>

			<div class="dashboard-grid">
				<template v-for="key in moduleOrder" :key="key">
					<div v-show="moduleSettings[key].visible !== false" :class="['dashboard-item', `size-${moduleSettings[key].size}`]">
						<el-card shadow="hover" class="module-card">
							<template #header>
								<div class="module-header">
									<span class="module-title">{{ moduleSettings[key].title }}</span>
									<div class="module-actions">
										<el-button v-if="moduleSettings[key].action === 'newEvent'" type="primary" size="small" link @click="$router.push({ name: 'eventAdd' })">
											新建事务
										</el-button>
										<el-dropdown @command="(cmd) => handleModuleAction(key, cmd)" trigger="click">
											<el-button type="primary" link size="small">
												<el-icon :size="14"><el-icon-setting /></el-icon>
											</el-button>
											<template #dropdown>
												<el-dropdown-menu>
													<el-dropdown-item v-for="w in widthOptions" :key="w.value" :command="'width-' + w.value">
														宽度 {{ w.label }}
													</el-dropdown-item>
													<el-dropdown-item divided command="refresh">刷新</el-dropdown-item>
													<el-dropdown-item command="resetLayout">重置布局</el-dropdown-item>
												</el-dropdown-menu>
											</template>
										</el-dropdown>
									</div>
								</div>
							</template>
							<div class="module-content">
								<weather v-if="key === 'weather'" ref="weatherRef" />
								<event-pie-chart v-else-if="key === 'eventPie'" ref="eventPieRef" />
								<event-list v-else-if="key === 'eventList'" ref="eventListRef" />
								<bar-chart v-else-if="key === 'barChart'" ref="barChartRef" />
								<word-cloud v-else-if="key === 'wordCloud'" ref="wordCloudRef" />
								<category-pie v-else-if="key === 'categoryPie'" ref="categoryPieRef" />
								<quick-actions v-else-if="key === 'quickActions'" ref="quickActionsRef" />
								<trend-chart v-else-if="key === 'trendChart'" ref="trendChartRef" />
								<event-trend-chart v-else-if="key === 'eventTrend'" ref="eventTrendRef" />
								<article-trend-chart v-else-if="key === 'articleTrend'" ref="articleTrendRef" />
							</div>
						</el-card>
					</div>
				</template>
			</div>
		</div>

		<!-- 看板设置抽屉 -->
		<el-drawer v-model="showSettingsDrawer" title="看板设置" size="320px">
			<div class="settings-drawer-content">
				<div class="settings-section-title">模块显隐与排序</div>
				<div class="settings-drag-list">
					<div v-for="(key, index) in moduleOrder" :key="key" class="settings-drag-item">
						<el-icon class="drag-handle"><Rank /></el-icon>
						<el-switch v-model="moduleSettings[key].visible" size="small" @change="saveSettings" />
						<span class="settings-item-title">{{ moduleSettings[key].title }}</span>
						<div class="settings-item-order">
							<el-button size="small" :disabled="index === 0" link @click="moveUp(index)"><el-icon><ArrowUp /></el-icon></el-button>
							<el-button size="small" :disabled="index === moduleOrder.length - 1" link @click="moveDown(index)"><el-icon><ArrowDown /></el-icon></el-button>
						</div>
					</div>
				</div>
				<el-button style="margin-top:16px;width:100%" @click="resetLayout">重置为默认布局</el-button>
			</div>
		</el-drawer>
	</div>
</template>

<script>
import { ref, reactive, onMounted } from 'vue'
import { Setting, Rank, ArrowUp, ArrowDown, Download, Document } from '@element-plus/icons-vue'
import PanelGroup from './components/PanelGroup.vue'
import BarChart from './components/BarChart.vue'
import Weather from './components/Weather.vue'
import EventPieChart from './components/EventPieChart.vue'
import EventList from './components/EventList.vue'
import WordCloud from './components/WordCloud.vue'
import CategoryPie from './components/CategoryPie.vue'
import QuickActions from './components/QuickActions.vue'
import TrendChart from './components/TrendChart.vue'
import EventTrendChart from './components/EventTrendChart.vue'
import ArticleTrendChart from './components/ArticleTrendChart.vue'
import request from '@/api/request'
import { ElMessage } from 'element-plus'
import html2canvas from 'html2canvas'
import jsPDF from 'jspdf'

export default {
	name: "dashboard",
	components: {
		PanelGroup, BarChart, Weather, EventPieChart, EventList,
		WordCloud, CategoryPie, QuickActions, TrendChart,
		EventTrendChart, ArticleTrendChart,
		Setting, Rank, ArrowUp, ArrowDown, Download, Document
	},
	setup() {
		const pageLoading = ref(true)
		const showSettingsDrawer = ref(false)
		const excelLoading = ref(false)
		const pdfLoading = ref(false)
		const DASHBOARD_SETTINGS_KEY = 'dashboard_settings'

		const widthOptions = [
			{ label: '25%', value: '1/4' },
			{ label: '50%', value: '1/2' },
			{ label: '75%', value: '3/4' },
			{ label: '100%', value: '1' }
		]

		const defaultSettings = {
			weather: { title: '天气预报', size: '1/2', visible: true, action: null },
			eventPie: { title: '事务状态分布', size: '1/2', visible: true, action: null },
			eventList: { title: '事务列表', size: '1', visible: true, action: 'newEvent' },
			barChart: { title: '文章数量统计', size: '1/2', visible: true, action: null },
			wordCloud: { title: '标签词云', size: '1/2', visible: true, action: null },
			categoryPie: { title: '分类占比', size: '1/2', visible: true, action: null },
			quickActions: { title: '快捷操作', size: '1/2', visible: true, action: null },
			trendChart: { title: '发布趋势', size: '1/2', visible: true, action: null },
			eventTrend: { title: '事务完成趋势', size: '1/2', visible: true, action: null },
			articleTrend: { title: '文章发布趋势', size: '1/2', visible: true, action: null }
		}

		const defaultOrder = Object.keys(defaultSettings)

		const moduleSettings = reactive({ ...defaultSettings })
		const moduleOrder = ref([...defaultOrder])

		const loadSettings = () => {
			const saved = localStorage.getItem(DASHBOARD_SETTINGS_KEY)
			if (saved) {
				try {
					const parsed = JSON.parse(saved)
					if (parsed.order) moduleOrder.value = parsed.order
					Object.keys(parsed.settings || {}).forEach(key => {
						if (moduleSettings[key]) {
							if (parsed.settings[key].size) moduleSettings[key].size = parsed.settings[key].size
							if (parsed.settings[key].visible !== undefined) moduleSettings[key].visible = parsed.settings[key].visible
						}
					})
				} catch (e) { /* 忽略解析错误 */ }
			}
		}

		const saveSettings = () => {
			const data = { order: moduleOrder.value, settings: {} }
			Object.keys(moduleSettings).forEach(key => {
				data.settings[key] = { size: moduleSettings[key].size, visible: moduleSettings[key].visible }
			})
			localStorage.setItem(DASHBOARD_SETTINGS_KEY, JSON.stringify(data))
			// 同步到后端
			request({
				url: '/system/config/dashboard/layout',
				method: 'post',
				data: { configKey: 'dashboard.layout', configValue: JSON.stringify(data) }
			}).catch(() => {})
		}

		const moveUp = (index) => {
			if (index <= 0) return
			const arr = [...moduleOrder.value];
			[arr[index - 1], arr[index]] = [arr[index], arr[index - 1]]
			moduleOrder.value = arr
			saveSettings()
		}

		const moveDown = (index) => {
			if (index >= moduleOrder.value.length - 1) return
			const arr = [...moduleOrder.value];
			[arr[index], arr[index + 1]] = [arr[index + 1], arr[index]]
			moduleOrder.value = arr
			saveSettings()
		}

		const resetLayout = () => {
			Object.keys(defaultSettings).forEach(key => {
				moduleSettings[key].size = defaultSettings[key].size
				moduleSettings[key].visible = defaultSettings[key].visible
			})
			moduleOrder.value = [...defaultOrder]
			localStorage.removeItem(DASHBOARD_SETTINGS_KEY)
		}

		loadSettings()

		const weatherRef = ref(null)
		const eventPieRef = ref(null)
		const eventListRef = ref(null)
		const barChartRef = ref(null)
		const wordCloudRef = ref(null)
		const categoryPieRef = ref(null)
		const quickActionsRef = ref(null)
		const trendChartRef = ref(null)
		const eventTrendRef = ref(null)
		const articleTrendRef = ref(null)

		const moduleRefMap = {
			weather: weatherRef,
			eventPie: eventPieRef,
			eventList: eventListRef,
			barChart: barChartRef,
			wordCloud: wordCloudRef,
			categoryPie: categoryPieRef,
			quickActions: quickActionsRef,
			trendChart: trendChartRef,
			eventTrend: eventTrendRef,
			articleTrend: articleTrendRef
		}

		const handleModuleAction = (key, action) => {
			if (action && action.startsWith('width-')) {
				const widthValue = action.replace('width-', '')
				moduleSettings[key].size = widthValue
				saveSettings()
			} else if (action === 'refresh') {
				const moduleRef = moduleRefMap[key]
				if (moduleRef && moduleRef.value && typeof moduleRef.value.refresh === 'function') {
					moduleRef.value.refresh()
				}
			} else if (action === 'resetLayout') {
				resetLayout()
			}
		}

		const exportExcel = async () => {
			excelLoading.value = true
			try {
				const res = await request({
					url: '/control/export/excel',
					method: 'get',
					responseType: 'blob'
				})
				const blob = new Blob([res], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
				const url = window.URL.createObjectURL(blob)
				const link = document.createElement('a')
				link.href = url
				link.download = `数据看板_${new Date().toLocaleDateString().replace(/\//g, '-')}.xlsx`
				link.click()
				window.URL.revokeObjectURL(url)
				ElMessage.success('Excel导出成功')
			} catch (e) {
				ElMessage.error('Excel导出失败')
			} finally {
				excelLoading.value = false
			}
		}

		const exportPdf = async () => {
			pdfLoading.value = true
			try {
				const el = document.querySelector('.dashboard-content')
				if (!el) {
					ElMessage.error('未找到看板内容')
					return
				}
				const canvas = await html2canvas(el, {
					scale: 2,
					useCORS: true,
					backgroundColor: '#f5f7fa'
				})
				const imgData = canvas.toDataURL('image/jpeg', 0.95)
				const imgWidth = 210
				const pageHeight = 297
				const imgHeight = (canvas.height * imgWidth) / canvas.width
				const pdf = new jsPDF('p', 'mm', 'a4')
				let heightLeft = imgHeight
				let position = 0
				pdf.addImage(imgData, 'JPEG', 0, position, imgWidth, imgHeight)
				heightLeft -= pageHeight
				while (heightLeft > 0) {
					position = heightLeft - imgHeight
					pdf.addPage()
					pdf.addImage(imgData, 'JPEG', 0, position, imgWidth, imgHeight)
					heightLeft -= pageHeight
				}
				pdf.save(`数据看板_${new Date().toLocaleDateString().replace(/\//g, '-')}.pdf`)
				ElMessage.success('PDF导出成功')
			} catch (e) {
				console.error(e)
				ElMessage.error('PDF导出失败')
			} finally {
				pdfLoading.value = false
			}
		}

		onMounted(() => {
			setTimeout(() => {
				pageLoading.value = false
			}, 500)
		})

		return {
			pageLoading, showSettingsDrawer, widthOptions,
			moduleSettings, moduleOrder,
			handleModuleAction, saveSettings, resetLayout,
			moveUp, moveDown,
			excelLoading, pdfLoading, exportExcel, exportPdf,
			weatherRef, eventPieRef, eventListRef, barChartRef,
			wordCloudRef, categoryPieRef, quickActionsRef, trendChartRef,
			eventTrendRef, articleTrendRef
		}
	}
}
</script>

<style lang="scss" scoped>
.dashboard-container {
	padding: 20px;
	background-color: var(--el-bg-color-page);
	min-height: 100vh;
}

.dashboard-content {
	max-width: 1400px;
	margin: 0 auto;
}

.dashboard-toolbar {
	display: flex;
	justify-content: flex-end;
	gap: 8px;
	margin-bottom: 12px;
}

.dashboard-grid {
	display: grid;
	grid-template-columns: repeat(12, 1fr);
	gap: 15px;
}

.dashboard-item {
	grid-column: span 12;

	&.size-1\/4 {
		grid-column: span 3;
	}

	&.size-1\/2 {
		grid-column: span 6;
	}

	&.size-3\/4 {
		grid-column: span 9;
	}

	&.size-1 {
		grid-column: span 12;
	}
}

.module-card {
	height: 400px;
	display: flex;
	flex-direction: column;

	:deep(.el-card__header) {
		flex-shrink: 0;
		padding: 10px 20px;
		border-bottom: 1px solid var(--el-border-color-lighter);
	}

	:deep(.el-card__body) {
		flex: 1;
		min-height: 0;
		overflow: hidden;
		padding: 0 20px;
		display: flex;
		flex-direction: column;
	}
}

.module-header {
	display: flex;
	align-items: center;
}

.module-title {
	font-size: 14px;
	font-weight: 600;
	color: #303133;
	flex: 1;
}

.module-actions {
	display: flex;
	gap: 5px;
	align-items: center;
	flex-shrink: 0;
}

.module-content {
	flex: 1;
	min-height: 0;
	overflow: hidden;
	display: flex;
	flex-direction: column;
}

.settings-drawer-content {
	padding: 0 4px;
}

.settings-section-title {
	font-size: 13px;
	color: #909399;
	margin-bottom: 12px;
}

.settings-drag-list {
	display: flex;
	flex-direction: column;
	gap: 4px;
}

.settings-drag-item {
	display: flex;
	align-items: center;
	gap: 8px;
	padding: 8px 10px;
	border: 1px solid #ebeef5;
	border-radius: 6px;
	background: #fafafa;
}

.drag-handle {
	cursor: grab;
	color: #c0c4cc;
	font-size: 16px;
}

.settings-item-title {
	flex: 1;
	font-size: 13px;
	color: #303133;
}

.settings-item-order {
	display: flex;
	gap: 2px;
}

@media (max-width: 992px) {
	.dashboard-item {
		grid-column: span 12 !important;
	}
}

@media (max-width: 768px) {
	.dashboard-container {
		padding: 10px;
	}

	.module-card {
		height: auto;
		min-height: 300px;
	}
}
</style>
