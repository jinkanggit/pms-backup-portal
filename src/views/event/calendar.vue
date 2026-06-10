<template>
	<el-main>
		<el-card shadow="never">
			<template #header>
				<div class="card-header">
					<span>日历视图</span>
					<el-button-group>
						<el-button size="small" @click="switchView('dayGridMonth')" :type="currentView === 'dayGridMonth' ? 'primary' : ''">
							月视图
						</el-button>
						<el-button size="small" @click="switchView('timeGridWeek')" :type="currentView === 'timeGridWeek' ? 'primary' : ''">
							周视图
						</el-button>
						<el-button size="small" @click="switchView('timeGridDay')" :type="currentView === 'timeGridDay' ? 'primary' : ''">
							日视图
						</el-button>
					</el-button-group>
					<el-button-group class="nav-group">
						<el-button size="small" @click="prev">
							<el-icon><ArrowLeft /></el-icon>
						</el-button>
						<el-button size="small" @click="today">今天</el-button>
						<el-button size="small" @click="next">
							<el-icon><ArrowRight /></el-icon>
						</el-button>
					</el-button-group>
					<span class="current-date">{{ currentDateLabel }}</span>
					<el-button type="primary" size="small" @click="$router.push({ name: 'eventAdd', query: { from: 'calendar' } })">
						<el-icon><Plus /></el-icon>新建事务
					</el-button>
				</div>
			</template>

			<div class="calendar-wrapper">
				<FullCalendar ref="fullCalendarRef" :options="calendarOptions" />
			</div>
		</el-card>

		<!-- 事件详情对话框 -->
		<el-dialog v-model="eventDialogVisible" :title="selectedEvent?.title || '事务详情'" width="600px" destroy-on-close>
			<div v-if="selectedEvent" class="event-detail">
				<el-descriptions :column="1" border>
					<el-descriptions-item label="事务标题">
						{{ selectedEvent.extendedProps?.eventTitle || selectedEvent.title }}
					</el-descriptions-item>
					<el-descriptions-item label="分类">
						<el-tag :type="categoryTagType(selectedEvent.extendedProps?.category)">
							{{ categoryLabel(selectedEvent.extendedProps?.category) }}
						</el-tag>
					</el-descriptions-item>
					<el-descriptions-item label="优先级">
						<el-tag :type="priorityTagType(selectedEvent.extendedProps?.priority)" size="small" effect="dark">
							{{ priorityLabel(selectedEvent.extendedProps?.priority) }}
						</el-tag>
					</el-descriptions-item>
					<el-descriptions-item label="状态">
						<span :style="{ color: statusColor(selectedEvent.extendedProps?.status) }">
							{{ statusLabel(selectedEvent.extendedProps?.status) }}
						</span>
					</el-descriptions-item>
					<el-descriptions-item label="开始时间">
						<el-icon><el-icon-time /></el-icon>
						{{ selectedEvent.extendedProps?.startTime }}
					</el-descriptions-item>
					<el-descriptions-item label="结束时间">
						<el-icon><el-icon-time /></el-icon>
						{{ selectedEvent.extendedProps?.endTime }}
					</el-descriptions-item>
					<el-descriptions-item label="全天事件">
						{{ selectedEvent.extendedProps?.allDay ? '是' : '否' }}
					</el-descriptions-item>
					<el-descriptions-item v-if="selectedEvent.extendedProps?.location" label="地点">
						<el-icon><el-icon-location /></el-icon>
						{{ selectedEvent.extendedProps.location }}
					</el-descriptions-item>
					<el-descriptions-item v-if="selectedEvent.extendedProps?.eventNotes" label="备注">
						{{ selectedEvent.extendedProps.eventNotes }}
					</el-descriptions-item>
				</el-descriptions>

				<div class="dialog-footer">
					<el-button v-if="selectedEvent.extendedProps?.status !== 'COMPLETED'" type="success" size="default" @click="handleComplete">
						完成
					</el-button>
					<el-button type="primary" size="default" @click="handleEdit">
						编辑
					</el-button>
					<el-button type="danger" size="default" @click="handleDelete">
						删除
					</el-button>
					<el-button size="default" @click="eventDialogVisible = false">
						关闭
					</el-button>
				</div>
			</div>
		</el-dialog>
	</el-main>
</template>

<script>
import FullCalendar from '@fullcalendar/vue3'
import dayGridPlugin from '@fullcalendar/daygrid'
import timeGridPlugin from '@fullcalendar/timegrid'
import interactionPlugin from '@fullcalendar/interaction'
import zhCnLocale from '@fullcalendar/core/locales/zh-cn'
import { getCalendarEvents, completeEvent, deleteEvent, updateEventTime } from '@/api/event'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, ArrowLeft, ArrowRight } from '@element-plus/icons-vue'

export default {
	name: 'EventCalendar',

	components: {
		FullCalendar,
		Plus,
		ArrowLeft,
		ArrowRight
	},

	data() {
		return {
			currentView: 'dayGridMonth',
			currentDateLabel: '',
			calendarOptions: {
				plugins: [dayGridPlugin, timeGridPlugin, interactionPlugin],
				initialView: 'dayGridMonth',
				locale: zhCnLocale,
				headerToolbar: false,
				height: 'auto',
				editable: true,
				selectable: true,
				selectMirror: true,
				dayMaxEvents: true,
				weekends: true,
				events: [],
				eventClassNames: this.getEventClassNames,
				select: this.handleDateSelect,
				eventClick: this.handleEventClick,
				eventDrop: this.handleEventDrop,
				datesSet: this.handleDatesSet
			},
			eventDialogVisible: false,
			selectedEvent: null
		}
	},

	created() {
		this.fetchEvents()
	},

	activated() {
		this.fetchEvents()
	},

	methods: {
		switchView(view) {
			this.currentView = view
			const calendarApi = this.$refs.fullCalendarRef.getApi()
			calendarApi.changeView(view)
		},

		prev() {
			const calendarApi = this.$refs.fullCalendarRef.getApi()
			calendarApi.prev()
		},

		next() {
			const calendarApi = this.$refs.fullCalendarRef.getApi()
			calendarApi.next()
		},

		today() {
			const calendarApi = this.$refs.fullCalendarRef.getApi()
			calendarApi.today()
		},

		updateDateLabel(dateInfo) {
			// 使用日历中间日期来确定当前月份
			const start = new Date(dateInfo.start)
			const end = new Date(dateInfo.end)
			const midTime = (start.getTime() + end.getTime()) / 2
			const midDate = new Date(midTime)
			if (this.currentView === 'dayGridMonth') {
				this.currentDateLabel = `${midDate.getFullYear()}年${midDate.getMonth() + 1}月`
			} else if (this.currentView === 'timeGridWeek') {
				end.setDate(end.getDate() - 1) // end是下一天的开始，减1得到最后一天
				const sMonth = start.getMonth() + 1
				const eMonth = end.getMonth() + 1
				if (start.getFullYear() !== end.getFullYear()) {
					this.currentDateLabel = `${start.getFullYear()}/${sMonth}/${start.getDate()} - ${end.getFullYear()}/${eMonth}/${end.getDate()}`
				} else if (sMonth !== eMonth) {
					this.currentDateLabel = `${start.getFullYear()}年${sMonth}月${start.getDate()}日 - ${eMonth}月${end.getDate()}日`
				} else {
					this.currentDateLabel = `${start.getFullYear()}年${sMonth}月${start.getDate()}日 - ${end.getDate()}日`
				}
			} else {
				this.currentDateLabel = `${midDate.getFullYear()}年${midDate.getMonth() + 1}月${midDate.getDate()}日`
			}
		},

		handleDatesSet(dateInfo) {
			this.updateDateLabel(dateInfo)
			this.fetchEventsByRange(dateInfo.startStr, dateInfo.endStr)
		},

		fetchEvents() {
			const now = new Date()
			const start = new Date(now.getFullYear(), now.getMonth() - 1, 1)
			const end = new Date(now.getFullYear(), now.getMonth() + 2, 0)

			const params = {
				userId: this.$store.state.userInfo?.userInfo?.userId,
				startDate: this.formatDate(start),
				endDate: this.formatDate(end)
			}

			getCalendarEvents(params).then(response => {
				const events = response.data || []
				this.calendarOptions.events = events.map(event => this.convertToCalendarEvent(event))
			}).catch(() => {
				ElMessage.error('加载日历事件失败')
			})
		},

		fetchEventsByRange(startDate, endDate) {
			const params = {
				userId: this.$store.state.userInfo?.userInfo?.userId,
				startDate: startDate.split('T')[0],
				endDate: endDate.split('T')[0]
			}

			getCalendarEvents(params).then(response => {
				const events = response.data || []
				this.calendarOptions.events = events.map(event => this.convertToCalendarEvent(event))
			}).catch(() => {
				ElMessage.error('加载日历事件失败')
			})
		},

		convertToCalendarEvent(event) {
			// 后端返回的时间格式为 "yyyy-MM-dd HH:mm:ss"，FullCalendar 需要 ISO 格式
			const toISO = (str) => str ? str.replace(' ', 'T') : null
			const bgColor = this.getDefaultColor(event.priority)
			return {
				id: event.eventId,
				title: event.eventTitle,
				start: toISO(event.startTime),
				end: toISO(event.endTime),
				allDay: event.allDay || false,
				backgroundColor: bgColor,
				borderColor: bgColor,
				textColor: this.getTextColor(bgColor),
				extendedProps: {
					eventId: event.eventId,
					eventTitle: event.eventTitle,
					eventNotes: event.eventNotes,
					category: event.category,
					priority: event.priority,
					status: event.status,
					startTime: event.startTime,
					endTime: event.endTime,
					allDay: event.allDay,
					location: event.location,
					eventColor: event.eventColor
				}
			}
		},

		getDefaultColor(priority) {
			const colors = {
				'URGENT': '#F56C6C',
				'HIGH': '#E6A23C',
				'MEDIUM': '#409EFF',
				'LOW': '#67C23A'
			}
			return colors[priority] || '#409EFF'
		},

		getTextColor(bgColor) {
			if (!bgColor) return '#FFFFFF'
			const color = bgColor.replace('#', '')
			const r = parseInt(color.substr(0, 2), 16)
			const g = parseInt(color.substr(2, 2), 16)
			const b = parseInt(color.substr(4, 2), 16)
			const brightness = (r * 299 + g * 587 + b * 114) / 1000
			return brightness > 128 ? '#303133' : '#FFFFFF'
		},

		getEventClassNames(arg) {
			const status = arg.event.extendedProps?.status
			const classes = []
			if (status === 'COMPLETED') classes.push('event-status-completed')
			else if (status === 'CANCELLED') classes.push('event-status-cancelled')
			else if (status === 'OVERDUE') classes.push('event-status-overdue')
			else if (status === 'IN_PROGRESS') classes.push('event-status-in-progress')
			return classes
		},

		handleDateSelect(selectInfo) {
			this.$router.push({
				name: 'eventAdd',
				query: {
					startTime: selectInfo.startStr,
					endTime: selectInfo.endStr,
					allDay: selectInfo.allDay,
					from: 'calendar'
				}
			})
		},

		handleEventClick(clickInfo) {
			this.selectedEvent = clickInfo.event
			this.eventDialogVisible = true
		},

		// eslint-disable-next-line no-unused-vars
		handleEventDrop(dropInfo) {
			const event = dropInfo.event
			const data = {
				eventId: parseInt(event.id),
				startTime: this.formatDateTime(event.start),
				endTime: event.end ? this.formatDateTime(event.end) : null
			}

			updateEventTime(data).then(() => {
				ElMessage.success('事件时间已更新')
				this.fetchEvents()
			}).catch(() => {
				ElMessage.error('更新时间失败，已恢复原位置')
				dropInfo.revert()
			})
		},

		formatDate(date) {
			if (!date) return ''
			const d = new Date(date)
			const year = d.getFullYear()
			const month = String(d.getMonth() + 1).padStart(2, '0')
			const day = String(d.getDate()).padStart(2, '0')
			return `${year}-${month}-${day}`
		},

		formatDateTime(date) {
			if (!date) return ''
			const d = new Date(date)
			const year = d.getFullYear()
			const month = String(d.getMonth() + 1).padStart(2, '0')
			const day = String(d.getDate()).padStart(2, '0')
			const hours = String(d.getHours()).padStart(2, '0')
			const minutes = String(d.getMinutes()).padStart(2, '0')
			const seconds = String(d.getSeconds()).padStart(2, '0')
			return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`
		},

		handleComplete() {
			ElMessageBox.confirm('确定将该事务标记为完成吗?', '提示', {
				confirmButtonText: '确定',
				cancelButtonText: '取消',
				type: 'success'
			}).then(() => {
				completeEvent(this.selectedEvent.extendedProps.eventId).then(() => {
					ElMessage.success('事务已标记为完成!')
					this.eventDialogVisible = false
					this.fetchEvents()
				})
			}).catch(() => {})
		},

		handleEdit() {
			this.$router.push({
				name: 'eventAdd',
				params: { eventId: this.selectedEvent.extendedProps.eventId },
				query: { from: 'calendar' }
			})
		},

		handleDelete() {
			ElMessageBox.confirm('确定要删除该事务吗?', '提示', {
				confirmButtonText: '确定',
				cancelButtonText: '取消',
				type: 'warning'
			}).then(() => {
				deleteEvent(this.selectedEvent.extendedProps.eventId).then(() => {
					ElMessage.success('删除成功!')
					this.eventDialogVisible = false
					this.fetchEvents()
				})
			}).catch(() => {
				ElMessage.info('已取消删除')
			})
		},

		categoryLabel(val) {
			const map = { WORK: '工作', PERSONAL: '个人', HEALTH: '健康', STUDY: '学习', FINANCE: '财务', SHOPPING: '购物', TRAVEL: '旅行', FAMILY: '家庭', SOCIAL: '社交', OTHER: '其他' }
			return map[val] || val || '其他'
		},

		categoryTagType(val) {
			const map = { WORK: '', PERSONAL: 'success', HEALTH: 'danger', STUDY: 'warning', FINANCE: '', SHOPPING: '', TRAVEL: '', FAMILY: '', SOCIAL: '', OTHER: 'info' }
			return map[val] || 'info'
		},

		priorityLabel(val) {
			const map = { URGENT: '紧急', HIGH: '高', MEDIUM: '中', LOW: '低' }
			return map[val] || val || '中'
		},

		priorityTagType(val) {
			const map = { URGENT: 'danger', HIGH: 'warning', MEDIUM: 'info', LOW: '' }
			return map[val] || 'info'
		},

		statusLabel(val) {
			const map = { PENDING: '待处理', IN_PROGRESS: '进行中', COMPLETED: '已完成', CANCELLED: '已取消', OVERDUE: '已逾期' }
			return map[val] || val || '待处理'
		},

		statusColor(val) {
			const map = { PENDING: '#E6A23C', IN_PROGRESS: '#409EFF', COMPLETED: '#67C23A', CANCELLED: '#909399', OVERDUE: '#F56C6C' }
			return map[val] || '#606266'
		}
	}
}
</script>

<style lang="scss" scoped>
.card-header {
	display: flex;
	align-items: center;
	gap: 12px;

	span {
		font-weight: 600;
		font-size: 16px;
	}

	.el-button-group {
		margin-left: auto;
	}

	.nav-group {
		margin-left: 12px;
	}

	.current-date {
		font-weight: 600;
		font-size: 15px;
		color: #303133;
		min-width: 120px;
		text-align: center;
	}
}

.calendar-wrapper {
	margin-top: 10px;

	:deep(.fc) {
		font-family: inherit;
	}

	:deep(.fc-button-primary) {
		background-color: #409EFF;
		border-color: #409EFF;

		&:hover {
			background-color: #66b1ff;
			border-color: #66b1ff;
		}
	}

	:deep(.fc-daygrid-event) {
		cursor: pointer;
		padding: 2px 4px;
		font-size: 12px;
		border-radius: 3px;
	}

	:deep(.fc-timegrid-event) {
		cursor: pointer;
		border-radius: 3px;
	}

	:deep(.fc-event) {
		border: none;
	}

	:deep(.fc-daygrid-day:hover) {
		background-color: #f5f7fa;
		cursor: pointer;
	}

	// 已完成：删除线 + 半透明
	:deep(.event-status-completed) {
		opacity: 0.55;
		.fc-event-title,
		.fc-event-title-container {
			text-decoration: line-through;
		}
		.fc-daygrid-event-dot {
			border-color: #909399 !important;
		}
	}

	// 已取消：灰色 + 删除线
	:deep(.event-status-cancelled) {
		opacity: 0.45;
		background-color: #C0C4CC !important;
		border-color: #C0C4CC !important;
		.fc-event-title,
		.fc-event-title-container {
			text-decoration: line-through;
		}
		.fc-daygrid-event-dot {
			border-color: #C0C4CC !important;
		}
	}

	// 已逾期：红色左边框 + 闪烁动画
	:deep(.event-status-overdue) {
		border-left: 3px solid #F56C6C !important;
		animation: overdue-blink 2s ease-in-out infinite;
	}

	// 进行中：左边框高亮
	:deep(.event-status-in-progress) {
		border-left: 3px solid #409EFF !important;
	}
}

@keyframes overdue-blink {
	0%, 100% { opacity: 1; }
	50% { opacity: 0.6; }
}

.event-detail {
	.el-descriptions {
		margin-bottom: 20px;
	}

	.dialog-footer {
		text-align: right;
		margin-top: 20px;
	}
}
</style>
