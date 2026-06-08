<template>
	<el-main>
		<el-card shadow="never">
			<template #header>
				<div class="card-header">
					<span>{{ isEdit ? '编辑事务' : '新建事务' }}</span>
				</div>
			</template>

			<el-form ref="eventForm" :model="event" :rules="rules" label-position="right" label-width="120px" style="max-width: 800px">
				<el-form-item label="事务标题" prop="eventTitle">
					<el-input v-model="event.eventTitle" placeholder="请输入事务标题" size="default" />
				</el-form-item>

				<el-row :gutter="20">
					<el-col :span="12">
						<el-form-item label="分类" prop="category">
							<el-select v-model="event.category" placeholder="选择分类" size="default" style="width: 100%">
								<el-option v-for="item in categoryOptions" :key="item.value" :label="item.label" :value="item.value" />
							</el-select>
						</el-form-item>
					</el-col>
					<el-col :span="12">
						<el-form-item label="优先级" prop="priority">
							<el-select v-model="event.priority" placeholder="选择优先级" size="default" style="width: 100%">
								<el-option v-for="item in priorityOptions" :key="item.value" :label="item.label" :value="item.value" />
							</el-select>
						</el-form-item>
					</el-col>
				</el-row>

				<el-row :gutter="20">
					<el-col :span="12">
						<el-form-item label="状态">
							<el-select v-model="event.status" placeholder="选择状态" size="default" style="width: 100%">
								<el-option v-for="item in statusOptions" :key="item.value" :label="item.label" :value="item.value" />
							</el-select>
						</el-form-item>
					</el-col>
					<el-col :span="12">
						<el-form-item label="显示颜色">
							<el-color-picker v-model="event.eventColor" size="default" show-alpha />
						</el-form-item>
					</el-col>
				</el-row>

				<el-form-item label="开始时间" prop="startTime">
					<el-date-picker
						v-model="event.startTime"
						type="datetime"
						placeholder="选择开始时间"
						value-format="YYYY-MM-DD HH:mm:ss"
						size="default"
						style="width: 100%"
					/>
				</el-form-item>

				<el-form-item label="结束时间" prop="endTime">
					<el-date-picker
						v-model="event.endTime"
						type="datetime"
						placeholder="选择结束时间"
						value-format="YYYY-MM-DD HH:mm:ss"
						size="default"
						style="width: 100%"
					/>
				</el-form-item>

				<el-form-item label="地点">
					<el-input v-model="event.location" placeholder="输入地点（可选）" size="default" />
				</el-form-item>

				<el-row :gutter="20">
					<el-col :span="12">
						<el-form-item label="重复">
							<el-select v-model="event.recurrenceType" placeholder="不重复" size="default" style="width: 100%">
								<el-option v-for="item in recurrenceOptions" :key="item.value" :label="item.label" :value="item.value" />
							</el-select>
						</el-form-item>
					</el-col>
					<el-col :span="12">
						<el-form-item label="重复间隔">
							<el-input-number v-model="event.recurrenceInterval" :min="1" :max="365" size="default" style="width: 100%" :disabled="!event.recurrenceType" />
						</el-form-item>
					</el-col>
				</el-row>

				<el-form-item v-if="event.recurrenceType" label="重复结束日期">
					<el-date-picker
						v-model="event.recurrenceEndDate"
						type="datetime"
						placeholder="不设置则永久重复"
						value-format="YYYY-MM-DD HH:mm:ss"
						size="default"
						style="width: 100%"
						:disabled="!event.recurrenceType"
					/>
				</el-form-item>

				<el-form-item label="全天事件">
					<el-switch v-model="event.allDay" active-text="是" inactive-text="否" />
				</el-form-item>

				<el-divider content-position="left">提醒设置</el-divider>

				<el-row :gutter="20">
					<el-col :span="12">
						<el-form-item label="提醒方式">
							<el-select v-model="event.reminderType" placeholder="选择提醒方式" size="default" style="width: 100%">
								<el-option v-for="item in reminderOptions" :key="item.value" :label="item.label" :value="item.value" />
							</el-select>
						</el-form-item>
					</el-col>
					<el-col :span="12">
						<el-form-item label="提前提醒">
							<el-select v-model="event.reminderMinutesBefore" placeholder="提前多久" size="default" style="width: 100%">
								<el-option v-for="item in reminderTimeOptions" :key="item.value" :label="item.label" :value="item.value" />
							</el-select>
						</el-form-item>
					</el-col>
				</el-row>

				<el-form-item v-if="event.reminderType === 'EMAIL'" label="邮件地址" prop="reminderEmail">
					<el-input v-model="event.reminderEmail" placeholder="多个邮箱用逗号分隔，如: a@example.com,b@example.com" size="default" />
				</el-form-item>

				<el-divider content-position="left">子任务/检查清单</el-divider>

				<el-form-item label="添加子任务">
					<div v-for="(task, index) in subTasks" :key="index" class="subtask-item">
						<el-input v-model="task.title" placeholder="输入子任务" size="default" style="flex: 1; margin-right: 8px;">
							<template #append>
								<el-checkbox v-model="task.completed" @change="updateSubTask(index)" />
							</template>
						</el-input>
						<el-button size="small" type="danger" icon="el-icon-delete" @click="removeSubTask(index)" />
					</div>
					<el-button size="small" icon="el-icon-plus" @click="addSubTask" style="margin-top: 8px;">添加子任务</el-button>
					<div class="subtask-summary" v-if="subTasks.length > 0">
						<span>已完成: {{ completedSubTasksCount }} / {{ subTasks.length }}</span>
					</div>
				</el-form-item>

				<el-form-item label="备注">
					<el-input v-model="event.eventNotes" type="textarea" :rows="4" placeholder="备注说明（可选）" size="default" />
				</el-form-item>

				<el-form-item>
					<el-button type="primary" size="default" @click="handleSubmit" :loading="submitting">
						{{ isEdit ? '保存修改' : '创建事务' }}
					</el-button>
					<el-button size="default" @click="handleCancel">取 消</el-button>
				</el-form-item>
			</el-form>
		</el-card>
	</el-main>
</template>

<script>
import { createEvent, updateEvent, getEventById } from '@/api/event'
import { ElNotification } from 'element-plus'
import notificationUtil from '@/utils/notification'

export default {
	name: 'EventAdd',

	created() {
		// 请求通知权限
		this.requestNotificationPermission()

		const eventId = this.$route.params.eventId
		if (eventId && !isNaN(Number(eventId))) {
			this.isEdit = true
			getEventById(eventId).then((res) => {
				this.event = (res && res.data) ? res.data : this.event
				// 编辑模式下检查是否需要设置本地提醒
				if (this.event.reminderType === 'APP_PUSH' && this.event.startTime) {
					this.setupLocalReminder()
				}
			}).catch(() => {
				ElNotification({ title: '错误', message: '获取事务信息失败', type: 'error' })
			})
		} else {
			this.setDefaultValues()
		}
	},

	data() {
		return {
			isEdit: false,
			submitting: false,
			subTasks: [],
			event: {
				eventTitle: '',
				eventNotes: '',
				userId: null,
				category: null,
				priority: null,
				status: 'PENDING',
				startTime: '',
				endTime: '',
				allDay: false,
				location: '',
				recurrenceType: null,
				recurrenceInterval: null,
				recurrenceEndDate: null,
				reminderType: null,
				reminderMinutesBefore: 30,
				reminderSent: false,
				reminderEmail: '',
				eventColor: '#409EFF'
			},
			rules: {
				eventTitle: [{ required: true, message: '请输入事务标题', trigger: 'blur' }],
				category: [{ required: true, message: '请选择分类', trigger: 'change' }],
				priority: [{ required: true, message: '请选择优先级', trigger: 'change' }],
				startTime: [{ required: true, message: '请选择开始时间', trigger: 'change' }],
				endTime: [{ required: true, message: '请选择结束时间', trigger: 'change' }],
				reminderEmail: [
					{
						validator: (rule, value, callback) => {
							if (!value || value.trim() === '') {
								callback()
								return
							}
							const emails = value.split(',')
							const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/
							for (const email of emails) {
								const trimmed = email.trim()
								if (trimmed && !emailRegex.test(trimmed)) {
									callback(new Error('请输入正确的邮箱地址格式'))
									return
								}
							}
							callback()
						},
						trigger: 'blur'
					}
				]
			},
			categoryOptions: [
				{ label: '工作', value: 'WORK' },
				{ label: '个人', value: 'PERSONAL' },
				{ label: '健康', value: 'HEALTH' },
				{ label: '学习', value: 'STUDY' },
				{ label: '财务', value: 'FINANCE' },
				{ label: '购物', value: 'SHOPPING' },
				{ label: '旅行', value: 'TRAVEL' },
				{ label: '家庭', value: 'FAMILY' },
				{ label: '社交', value: 'SOCIAL' },
				{ label: '其他', value: 'OTHER' }
			],
			priorityOptions: [
				{ label: '紧急', value: 'URGENT' },
				{ label: '高', value: 'HIGH' },
				{ label: '中', value: 'MEDIUM' },
				{ label: '低', value: 'LOW' }
			],
			statusOptions: [
				{ label: '待处理', value: 'PENDING' },
				{ label: '进行中', value: 'IN_PROGRESS' },
				{ label: '已完成', value: 'COMPLETED' },
				{ label: '已取消', value: 'CANCELLED' }
			],
			recurrenceOptions: [
				{ label: '不重复', value: null },
				{ label: '每天', value: 'DAILY' },
				{ label: '每周', value: 'WEEKLY' },
				{ label: '每月', value: 'MONTHLY' },
				{ label: '每年', value: 'YEARLY' }
			],
			reminderOptions: [
				{ label: '不提醒', value: null },
				{ label: '邮件提醒', value: 'EMAIL' },
				{ label: '浏览器推送', value: 'APP_PUSH' }
			],
			reminderTimeOptions: [
				{ label: '事件开始时', value: 0 },
				{ label: '提前5分钟', value: 5 },
				{ label: '提前15分钟', value: 15 },
				{ label: '提前30分钟', value: 30 },
				{ label: '提前1小时', value: 60 },
				{ label: '提前2小时', value: 120 },
				{ label: '提前1天', value: 1440 },
				{ label: '提前2天', value: 2880 },
				{ label: '提前1周', value: 10080 }
			]
		}
	},

	computed: {
		completedSubTasksCount() {
			return this.subTasks.filter(task => task.completed).length
		}
	},

	methods: {
		setDefaultValues() {
			const now = new Date()
			this.event.startTime = this.formatDate(now)

			const tomorrow = new Date(now)
			tomorrow.setDate(tomorrow.getDate() + 1)
			this.event.endTime = this.formatDate(tomorrow)

			// 获取当前用户邮箱
			const userInfo = this.$store.state.userInfo?.userInfo
			if (userInfo && userInfo.email) {
				this.event.reminderEmail = userInfo.email
			} else {
				this.$store.dispatch('userInfo/getUserInfo').then(info => {
					if (info && info.email) {
						this.event.reminderEmail = info.email
					}
				}).catch(() => {})
			}
		},

		formatDate(date) {
			const year = date.getFullYear()
			const month = String(date.getMonth() + 1).padStart(2, '0')
			const day = String(date.getDate()).padStart(2, '0')
			const hours = String(date.getHours()).padStart(2, '0')
			const minutes = String(date.getMinutes()).padStart(2, '0')
			const seconds = String(date.getSeconds()).padStart(2, '0')
			return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`
		},

		handleSubmit() {
			this.$refs.eventForm.validate((valid) => {
				if (!valid) return

				this.submitting = true
				const data = { ...this.event }
				if (!data.recurrenceType) {
					data.recurrenceType = null
				}
				if (!data.reminderType) {
					data.reminderType = null
				}

				if (this.isEdit) {
					updateEvent(data).then(() => {
						ElNotification({ title: '提示', message: `事务《${this.event.eventTitle}》更新成功`, type: 'success' })
						// 如果设置了 APP_PUSH 提醒，设置本地提醒
						if (this.event.reminderType === 'APP_PUSH') {
							this.setupLocalReminder()
						}
						this.$router.push('/event/list')
					}).catch(() => {
						ElNotification({ title: '错误', message: '更新事务失败', type: 'error' })
					}).finally(() => { this.submitting = false })
				} else {
					createEvent(data).then(() => {
						ElNotification({ title: '提示', message: `事务《${this.event.eventTitle}》创建成功`, type: 'success' })
						// 如果设置了 APP_PUSH 提醒，设置本地提醒
						if (this.event.reminderType === 'APP_PUSH') {
							this.setupLocalReminder()
						}
						this.$router.push('/event/list')
					}).catch(() => {
						ElNotification({ title: '错误', message: '创建事务失败', type: 'error' })
					}).finally(() => { this.submitting = false })
				}
			})
		},

		handleCancel() {
			this.$router.push('/event/list')
		},

		async requestNotificationPermission() {
			const permission = await notificationUtil.requestPermission()
			if (permission === 'granted') {
				console.log('浏览器通知权限已授权')
			} else if (permission === 'denied') {
				ElNotification({
					title: '通知权限提示',
					message: '浏览器通知权限被拒绝，如需使用应用推送提醒，请在浏览器设置中开启通知权限',
					type: 'warning',
					duration: 5000
				})
			}
		},

		setupLocalReminder() {
			if (this.event.reminderType !== 'APP_PUSH' || !this.event.startTime) {
				return
			}

			const minutesBefore = this.event.reminderMinutesBefore || 0
			const startTime = new Date(this.event.startTime)
			const reminderTime = new Date(startTime.getTime() - minutesBefore * 60 * 1000)

			// 检查提醒时间是否已过
			if (reminderTime <= new Date()) {
				console.log('提醒时间已过，跳过设置本地提醒')
				return
			}

			notificationUtil.scheduleNotification({
				title: `即将开始: ${this.event.eventTitle}`,
				body: `事务将在 ${minutesBefore > 0 ? minutesBefore + '分钟后' : '现在开始'}开始`,
				triggerTime: reminderTime,
				tag: `event-reminder-${this.event.eventId || 'new'}`,
				url: `/event/list`
			})

			ElNotification({
				title: '提醒已设置',
				message: `将在 ${this.formatReminderTime(reminderTime)} 发送浏览器通知提醒`,
				type: 'success',
				duration: 3000
			})
		},

		addSubTask() {
			this.subTasks.push({
				title: '',
				completed: false,
				order: this.subTasks.length
			})
		},

		removeSubTask(index) {
			this.subTasks.splice(index, 1)
			// 重新排序
			this.subTasks.forEach((task, i) => {
				task.order = i
			})
		},

		updateSubTask(index) {
			// 可以在这里添加自动保存逻辑
			console.log('子任务更新:', this.subTasks[index])
		},

		formatReminderTime(date) {
			const d = new Date(date)
			const year = d.getFullYear()
			const month = String(d.getMonth() + 1).padStart(2, '0')
			const day = String(d.getDate()).padStart(2, '0')
			const hours = String(d.getHours()).padStart(2, '0')
			const minutes = String(d.getMinutes()).padStart(2, '0')
			return `${year}-${month}-${day} ${hours}:${minutes}`
		}
	}
}
</script>

<style lang="scss" scoped>
.card-header {
	display: flex;
	align-items: center;

	span {
		font-weight: 600;
		font-size: 16px;
	}
}

.subtask-item {
	display: flex;
	align-items: center;
	margin-bottom: 8px;

	&:last-child {
		margin-bottom: 0;
	}
}

.subtask-summary {
	margin-top: 8px;
	font-size: 14px;
	color: #67C23A;
}
</style>
