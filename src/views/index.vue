<template>
  <div class="app-container dashboard-page">
    <div class="dashboard-header">
      <div>
        <h2 class="dashboard-title">数据面板</h2>
        <p class="dashboard-subtitle">平台运行概况与预测指标总览</p>
      </div>
    </div>

    <div class="overview-grid">
      <div class="stat-card">
        <div class="stat-icon"><i class="el-icon-user" /></div>
        <div class="stat-content">
          <div class="stat-label">用户数</div>
          <div class="stat-value">{{ overview.userCount }}</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon"><i class="el-icon-connection" /></div>
        <div class="stat-content">
          <div class="stat-label">在线用户数</div>
          <div class="stat-value">{{ overview.onlineCount }}</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon"><i class="el-icon-s-order" /></div>
        <div class="stat-content">
          <div class="stat-label">预测任务数</div>
          <div class="stat-value">{{ overview.taskCount }}</div>
        </div>
      </div>
    </div>

    <div class="metric-section">
      <div class="metric-header">
        <div>
          <h3 class="metric-title">平均预测指标</h3>
          <p class="metric-subtitle">统计已完成任务的平均指标，可按模型与细胞系筛选</p>
        </div>
        <div class="filter-bar">
          <div class="filter-group">
            <span class="filter-label">模型</span>
            <div class="seg-group">
              <button
                v-for="item in modelOptions"
                :key="item"
                type="button"
                class="seg-item"
                :class="{ active: filterModel === item }"
                @click="handleFilterChange('model', item)"
              >{{ item }}</button>
            </div>
          </div>
          <div class="filter-group">
            <span class="filter-label">细胞系</span>
            <div class="seg-group">
              <button
                v-for="item in cellLineOptions"
                :key="item"
                type="button"
                class="seg-item"
                :class="{ active: filterCellLine === item }"
                @click="handleFilterChange('cellLine', item)"
              >{{ item }}</button>
            </div>
          </div>
        </div>
      </div>

      <div v-loading="statsLoading" class="metric-grid">
        <div class="metric-card">
          <div class="metric-label">平均 ACC</div>
          <div class="metric-value">{{ formatMetric(metrics.avgAcc) }}</div>
          <div class="metric-bar"><span :style="{ width: metricWidth(metrics.avgAcc) }" /></div>
        </div>
        <div class="metric-card">
          <div class="metric-label">平均 MCC</div>
          <div class="metric-value">{{ formatMetric(metrics.avgMcc) }}</div>
          <div class="metric-bar"><span :style="{ width: metricWidth(metrics.avgMcc) }" /></div>
        </div>
        <div class="metric-card">
          <div class="metric-label">平均 F1</div>
          <div class="metric-value">{{ formatMetric(metrics.avgF1) }}</div>
          <div class="metric-bar"><span :style="{ width: metricWidth(metrics.avgF1) }" /></div>
        </div>
        <div class="metric-card">
          <div class="metric-label">平均 AUPRC</div>
          <div class="metric-value">{{ formatMetric(metrics.avgAuprc) }}</div>
          <div class="metric-bar"><span :style="{ width: metricWidth(metrics.avgAuprc) }" /></div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { listUser } from '@/api/system/user'
import { list as listOnline } from '@/api/monitor/online'
import { getTaskStats } from '@/api/predict/task'
import { CELL_LINES, FILTER_MODELS, formatMetric } from '@/utils/predict'

export default {
  name: 'Index',
  data() {
    return {
      filterModel: '全部',
      filterCellLine: '全部',
      modelOptions: ['全部'].concat(FILTER_MODELS),
      cellLineOptions: ['全部'].concat(CELL_LINES),
      statsLoading: false,
      overview: {
        userCount: 0,
        onlineCount: 0,
        taskCount: 0
      },
      metrics: {
        avgAcc: null,
        avgMcc: null,
        avgF1: null,
        avgAuprc: null
      }
    }
  },
  created() {
    this.loadOverview()
    this.loadTaskStats()
  },
  methods: {
    formatMetric,
    metricWidth(value) {
      if (value === null || value === undefined || value === '') {
        return '0%'
      }
      const num = Number(value)
      if (Number.isNaN(num)) {
        return '0%'
      }
      const percent = Math.max(0, Math.min(100, num * 100))
      return percent.toFixed(2) + '%'
    },
    // 用户数、在线用户数复用现有系统接口的 total
    loadOverview() {
      listUser({ pageNum: 1, pageSize: 1 }).then(res => {
        this.overview.userCount = res.total || 0
      }).catch(() => {
        this.overview.userCount = 0
      })
      listOnline({ pageNum: 1, pageSize: 1 }).then(res => {
        this.overview.onlineCount = res.total || 0
      }).catch(() => {
        this.overview.onlineCount = 0
      })
    },
    loadTaskStats() {
      this.statsLoading = true
      const query = {}
      if (this.filterModel !== '全部') {
        query.modelName = this.filterModel
      }
      if (this.filterCellLine !== '全部') {
        query.cellLine = this.filterCellLine
      }
      getTaskStats(query).then(res => {
        const data = res.data || {}
        this.overview.taskCount = data.taskCount || 0
        this.metrics = {
          avgAcc: data.avgAcc,
          avgMcc: data.avgMcc,
          avgF1: data.avgF1,
          avgAuprc: data.avgAuprc
        }
      }).catch(() => {
        this.metrics = { avgAcc: null, avgMcc: null, avgF1: null, avgAuprc: null }
      }).finally(() => {
        this.statsLoading = false
      })
    },
    handleFilterChange(type, value) {
      if (type === 'model') {
        if (this.filterModel === value) return
        this.filterModel = value
      } else {
        if (this.filterCellLine === value) return
        this.filterCellLine = value
      }
      this.loadTaskStats()
    }
  }
}
</script>

<style scoped lang="scss">
.dashboard-page {
  .dashboard-header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    margin-bottom: 18px;
  }

  .dashboard-title {
    margin: 0;
    font-size: 18px;
    font-weight: 600;
    color: var(--text-primary);
  }

  .dashboard-subtitle {
    margin: 6px 0 0;
    font-size: 13px;
    color: var(--text-secondary);
  }
}

.overview-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
}

.stat-card {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 20px;
  background: #fff;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-card);
}

.stat-icon {
  width: 44px;
  height: 44px;
  border-radius: 10px;
  background: var(--color-primary-light);
  color: var(--color-primary);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  flex-shrink: 0;
}

.stat-label {
  font-size: 13px;
  color: var(--text-secondary);
}

.stat-value {
  margin-top: 4px;
  font-size: 26px;
  line-height: 1.2;
  font-weight: 600;
  color: var(--text-primary);
  font-variant-numeric: tabular-nums;
}

.metric-section {
  margin-top: 20px;
}

.metric-header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 14px;
}

.metric-title {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  color: var(--text-primary);
}

.metric-subtitle {
  margin: 4px 0 0;
  font-size: 12px;
  color: var(--text-secondary);
}

.filter-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
}

.filter-group {
  display: flex;
  align-items: center;
  gap: 8px;
}

.filter-label {
  font-size: 12px;
  color: var(--text-secondary);
  white-space: nowrap;
}

.seg-group {
  display: inline-flex;
  padding: 3px;
  gap: 2px;
  background: var(--bg-page);
  border: 1px solid var(--border-color);
  border-radius: 8px;
}

.seg-item {
  border: none;
  background: transparent;
  padding: 4px 10px;
  font-size: 12px;
  line-height: 18px;
  color: var(--text-secondary);
  border-radius: 6px;
  cursor: pointer;
  transition: background-color .18s, color .18s;
  outline: none;

  &:hover {
    color: var(--text-primary);
  }

  &.active {
    background: var(--color-primary-light);
    color: var(--color-primary);
    font-weight: 500;
  }
}

.metric-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
}

.metric-card {
  padding: 18px 20px;
  background: #fff;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-card);
}

.metric-label {
  font-size: 13px;
  color: var(--text-secondary);
}

.metric-value {
  margin-top: 8px;
  font-size: 24px;
  font-weight: 600;
  color: var(--text-primary);
  font-variant-numeric: tabular-nums;
}

.metric-bar {
  margin-top: 12px;
  height: 4px;
  border-radius: 2px;
  background: var(--bg-page);
  overflow: hidden;

  span {
    display: block;
    height: 100%;
    border-radius: 2px;
    background: var(--color-primary);
    transition: width .25s ease;
  }
}

@media (max-width: 1200px) {
  .metric-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 768px) {
  .overview-grid,
  .metric-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
