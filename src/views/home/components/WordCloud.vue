<template>
	<div class="word-cloud-wrap" v-loading="loading">
		<div v-if="tags.length === 0 && !loading" class="empty-tip">暂无标签数据</div>
		<div class="word-cloud-container" v-else>
			<span
				v-for="(tag, index) in tags"
				:key="index"
				class="word-item"
				:style="{
					fontSize: getFontSize(tag.value) + 'px',
					color: tag.color,
					backgroundColor: tag.bgColor,
					padding: getPadding(tag.value),
					margin: '4px',
					borderRadius: '6px',
					display: 'inline-block',
					cursor: 'default',
					transition: 'all 0.3s ease',
					lineHeight: '1.4'
				}"
			>
				{{ tag.tagName }}
				<span class="word-count" v-if="Number(tag.value) > 0">({{ tag.value }})</span>
			</span>
		</div>
	</div>
</template>

<script>
import { getWordCloud } from '@/api/control'

export default {
	name: 'WordCloud',
	data() {
		return {
			loading: true,
			tags: []
		}
	},
	created() {
		this.fetchData()
	},
	methods: {
		fetchData() {
			this.loading = true
			getWordCloud().then(res => {
				if (res && res.code === 200 && res.data) {
					this.tags = res.data
				} else {
					this.tags = []
				}
				this.loading = false
			}).catch(() => {
				this.tags = []
				this.loading = false
			})
		},
		refresh() {
			this.fetchData()
		},
		getFontSize(value) {
			const num = Number(value) || 0
			if (num >= 10) return 22
			if (num >= 5) return 18
			if (num >= 3) return 15
			if (num >= 1) return 13
			return 12
		},
		getPadding(value) {
			const num = Number(value) || 0
			if (num >= 10) return '8px 14px'
			if (num >= 5) return '6px 12px'
			if (num >= 1) return '4px 10px'
			return '3px 8px'
		}
	}
}
</script>

<style scoped lang="scss">
.word-cloud-wrap {
	height: 100%;
	display: flex;
	align-items: center;
	justify-content: center;
}

.empty-tip {
	color: #C0C4CC;
	font-size: 14px;
}

.word-cloud-container {
	text-align: center;
	padding: 10px;
	line-height: 2.2;
}

.word-item {
	&:hover {
		transform: scale(1.1);
		box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
	}
}

.word-count {
	font-size: 11px;
	opacity: 0.7;
}
</style>
