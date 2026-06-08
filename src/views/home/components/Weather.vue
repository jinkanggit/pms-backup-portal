<template>
	<div class="weather-wrap" v-loading="loading">
		<div v-if="error" class="weather-error">
			{{ error }}
		</div>
		<div v-else class="weather-content">
			<div class="weather-main">
				<div class="weather-icon">
					<span v-html="getWeatherIcon(currentWeather.weathercode)"></span>
				</div>
				<div class="weather-temp">
					<span class="temp-value">{{ currentWeather.temperature }}</span>
					<span class="temp-unit">°C</span>
				</div>
				<div class="weather-desc">{{ getWeatherDesc(currentWeather.weathercode) }}</div>
			</div>
			<div class="weather-details">
				<div class="weather-detail-item">
					<el-icon><el-icon-cloudy /></el-icon>
					<span class="detail-label">湿度</span>
					<span class="detail-value">{{ currentWeather.humidity }}%</span>
				</div>
				<div class="weather-detail-item">
					<el-icon><el-icon-position /></el-icon>
					<span class="detail-label">风速</span>
					<span class="detail-value">{{ currentWeather.windspeed }} km/h</span>
				</div>
			</div>
			<div class="weather-location">
				<el-icon><el-icon-location /></el-icon>
				<span>{{ location }}</span>
			</div>
			<div v-if="forecast.length > 0" class="weather-forecast">
				<div v-for="(day, index) in forecast" :key="index" class="forecast-item">
					<div class="forecast-date">{{ formatDate(day.date, index) }}</div>
					<div class="forecast-icon">{{ getWeatherIcon(day.weathercode) }}</div>
					<div class="forecast-temp">{{ day.temperatureMin }}° / {{ day.temperatureMax }}°</div>
				</div>
			</div>
		</div>
	</div>
</template>

<script>
import { getCurrentWeather } from '@/api/control'

export default {
	title: "天气预报",
	icon: "el-icon-cloudy",
	description: "当前天气及未来预报",
	data() {
		return {
			loading: true,
			error: null,
			location: '西安市',
			forecast: [],
			currentWeather: {
				temperature: '--',
				humidity: '--',
				windspeed: '--',
				weathercode: 0
			},
			weatherCodes: {
				0: { desc: '晴朗', icon: '☀️' },
				1: { desc: '大致晴朗', icon: '🌤️' },
				2: { desc: '多云', icon: '⛅' },
				3: { desc: '阴天', icon: '☁️' },
				45: { desc: '雾', icon: '🌫️' },
				48: { desc: '霜雾', icon: '🌫️' },
				51: { desc: '小毛毛雨', icon: '🌧️' },
				53: { desc: '中毛毛雨', icon: '🌧️' },
				55: { desc: '大毛毛雨', icon: '🌧️' },
				61: { desc: '小雨', icon: '🌧️' },
				63: { desc: '中雨', icon: '🌧️' },
				65: { desc: '大雨', icon: '🌧️' },
				71: { desc: '小雪', icon: '🌨️' },
				73: { desc: '中雪', icon: '🌨️' },
				75: { desc: '大雪', icon: '❄️' },
				77: { desc: '雪粒', icon: '🌨️' },
				80: { desc: '小阵雨', icon: '🌦️' },
				81: { desc: '中阵雨', icon: '🌦️' },
				82: { desc: '大阵雨', icon: '🌦️' },
				85: { desc: '小阵雪', icon: '🌨️' },
				86: { desc: '大阵雪', icon: '🌨️' },
				95: { desc: '雷暴', icon: '⛈️' },
				96: { desc: '雷暴伴冰雹', icon: '⛈️' },
				99: { desc: '雷暴大冰雹', icon: '⛈️' }
			}
		}
	},
	created() {
		this.fetchWeather()
	},
	methods: {
		async fetchWeather() {
			this.loading = true
			this.error = null
			try {
				const result = await getCurrentWeather()
				if (result && result.code === 200 && result.data) {
					this.currentWeather = {
						temperature: result.data.temperature != null ? result.data.temperature : '--',
						humidity: result.data.humidity != null ? result.data.humidity : '--',
						windspeed: result.data.windspeed != null ? result.data.windspeed : '--',
						weathercode: result.data.weathercode != null ? result.data.weathercode : 0
					}
					this.location = result.data.location || '西安市'
					this.forecast = result.data.forecast || []
				} else {
					this.setDefaultWeather()
				}
			} catch (err) {
				this.setDefaultWeather()
			} finally {
				this.loading = false
			}
		},
		setDefaultWeather() {
			this.currentWeather = { temperature: 25, humidity: 45, windspeed: 12, weathercode: 0 }
			this.location = '西安市'
			this.forecast = []
		},
		getWeatherIcon(code) {
			const weather = this.weatherCodes[code] || this.weatherCodes[0]
			return weather.icon
		},
		getWeatherDesc(code) {
			const weather = this.weatherCodes[code] || this.weatherCodes[0]
			return weather.desc
		},
		refresh() {
			this.fetchWeather()
		},
		formatDate(dateStr, index) {
			if (index === 0) return '今天'
			if (index === 1) return '明天'
			const date = new Date(dateStr)
			const day = date.getDay()
			const weekDays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
			return weekDays[day]
		}
	}
}
</script>

<style scoped lang="scss">
.weather-wrap {
	height: 100%;
	overflow: hidden;
	display: flex;
	flex-direction: column;
}

.weather-error {
	color: #909399;
	font-size: 14px;
	text-align: center;
	padding: 40px 0;
}

.weather-content {
	text-align: center;
	padding: 10px;
	flex: 1;
	display: flex;
	flex-direction: column;
	justify-content: center;
}

.weather-main {
	margin-bottom: 10px;
}

.weather-icon {
	font-size: 40px;
	margin-bottom: 4px;
}

.weather-temp {
	display: inline-block;
}

.temp-value {
	font-size: 32px;
	font-weight: bold;
	color: #303133;
}

.temp-unit {
	font-size: 16px;
	color: #606266;
}

.weather-desc {
	font-size: 14px;
	color: #606266;
	margin-top: 2px;
}

.weather-details {
	display: flex;
	justify-content: center;
	gap: 20px;
	margin: 8px 0;
}

.weather-detail-item {
	display: flex;
	align-items: center;
	gap: 5px;
	color: #606266;
	font-size: 14px;

	.el-icon {
		font-size: 18px;
		color: var(--el-color-primary);
	}
}

.detail-label {
	margin-right: 5px;
}

.detail-value {
	font-weight: bold;
	color: #303133;
}

.weather-location {
	color: #909399;
	font-size: 14px;
	margin-top: 8px;

	.el-icon {
		margin-right: 5px;
	}
}

.weather-forecast {
	display: flex;
	justify-content: center;
	gap: 15px;
	margin-top: 10px;
	padding-top: 8px;
	border-top: 1px solid var(--el-border-color-lighter);
}

.forecast-item {
	text-align: center;
	min-width: 60px;
}

.forecast-date {
	font-size: 12px;
	color: #606266;
	margin-bottom: 2px;
}

.forecast-icon {
	font-size: 20px;
	margin: 2px 0;
}

.forecast-temp {
	font-size: 11px;
	color: #909399;
}
</style>
