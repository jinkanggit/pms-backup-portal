<template>
    <div class="statistics-container">
        <el-card class="box-card">
            <template #header>
                <div class="clearfix">
                    <span>阅读统计</span>
                </div>
            </template>
            
            <el-row :gutter="20">
                <el-col :span="6">
                    <el-statistic title="今日阅读" :value="stats.todayRead || 0">
                        <template #suffix>篇</template>
                    </el-statistic>
                </el-col>
                <el-col :span="6">
                    <el-statistic title="本周阅读" :value="stats.weekRead || 0">
                        <template #suffix>篇</template>
                    </el-statistic>
                </el-col>
                <el-col :span="6">
                    <el-statistic title="本月阅读" :value="stats.monthRead || 0">
                        <template #suffix>篇</template>
                    </el-statistic>
                </el-col>
                <el-col :span="6">
                    <el-statistic title="本周阅读时长" :value="formatReadTime(stats.weekReadTime)">
                    </el-statistic>
                </el-col>
            </el-row>
            
            <el-divider content-position="left">阅读趋势</el-divider>
            
            <div class="chart-container">
                <div v-if="stats.dailyTrend && stats.dailyTrend.length > 0" class="trend-chart">
                    <div v-for="(item, index) in stats.dailyTrend" :key="index" class="trend-item">
                        <div class="trend-date">{{ item.date }}</div>
                        <div class="trend-bar">
                            <div 
                                class="trend-fill" 
                                :style="{ width: getBarWidth(item.count) + '%' }"
                            ></div>
                        </div>
                        <div class="trend-count">{{ item.count }}篇</div>
                    </div>
                </div>
                <el-empty v-else description="暂无数据" />
            </div>
            
            <el-divider content-position="left">订阅源阅读排行</el-divider>
            
            <div class="source-stats">
                <div v-if="stats.sourceStats && stats.sourceStats.length > 0">
                    <div v-for="(source, index) in stats.sourceStats" :key="index" class="source-item">
                        <span class="source-rank">{{ index + 1 }}</span>
                        <span class="source-name">{{ source.sourceName || '未知源' }}</span>
                        <el-tag type="info">{{ source.readCount }}篇</el-tag>
                    </div>
                </div>
                <el-empty v-else description="暂无数据" />
            </div>
        </el-card>
    </div>
</template>

<script>
import { getRssStats } from '@/api/rss'

export default {
    name: 'RssStatistics',
    data() {
        return {
            stats: {}
        }
    },
    created() {
        this.loadStats()
    },
    activated() {
        this.loadStats()
    },
    methods: {
        async loadStats() {
            try {
                const res = await getRssStats()
                if (res && res.data) {
                    this.stats = res.data
                }
            } catch (err) {
                console.error('加载统计数据失败', err)
            }
        },
        formatReadTime(seconds) {
            if (!seconds) return '0分钟'
            const mins = Math.floor(seconds / 60)
            const hrs = Math.floor(mins / 60)
            const remainingMins = mins % 60
            
            if (hrs > 0) {
                return `${hrs}小时${remainingMins}分钟`
            }
            return `${mins}分钟`
        },
        getBarWidth(count) {
            if (!count) return 0
            const max = Math.max(...this.stats.dailyTrend.map(d => d.count || 0))
            if (max === 0) return 0
            return (count / max) * 100
        }
    }
}
</script>

<style scoped>
.statistics-container {
    padding: 20px;
}

.box-card {
    margin-bottom: 20px;
}

.chart-container {
    margin: 20px 0;
}

.trend-chart {
    max-width: 800px;
}

.trend-item {
    display: flex;
    align-items: center;
    margin-bottom: 10px;
}

.trend-date {
    width: 100px;
    flex-shrink: 0;
    color: #909399;
    font-size: 13px;
}

.trend-bar {
    flex: 1;
    background: #f5f7fa;
    border-radius: 4px;
    height: 24px;
    overflow: hidden;
    margin: 0 15px;
}

.trend-fill {
    height: 100%;
    background: linear-gradient(90deg, #409eff, #67c23a);
    border-radius: 4px;
    transition: width 0.5s ease;
}

.trend-count {
    width: 60px;
    text-align: right;
    font-weight: bold;
    color: #409eff;
}

.source-stats {
    margin-top: 20px;
}

.source-item {
    display: flex;
    align-items: center;
    padding: 12px 0;
    border-bottom: 1px solid #f0f0f0;
}

.source-rank {
    width: 30px;
    height: 30px;
    line-height: 30px;
    text-align: center;
    background: #409eff;
    color: white;
    border-radius: 50%;
    margin-right: 15px;
    font-weight: bold;
}

.source-item:nth-child(2) .source-rank {
    background: #e6a23c;
}

.source-item:nth-child(3) .source-rank {
    background: #f56c6c;
}

.source-name {
    flex: 1;
}
</style>
